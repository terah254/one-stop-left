import { reddit, redis } from '@devvit/web/server';
import {
  dayIndex,
  puzzles,
  SCHEDULE_START,
  themeFor,
} from '../../shared/puzzles';

const POSTS = 'dailyPosts:v1';
const FALLBACK =
  'One Stop Left is an interactive puzzle. Open this post in the Reddit app or on www.reddit.com to play.';

/** The evergreen post. It has no date attached, so it always opens today's route. */
export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: 'One Stop Left · A new matatu route puzzle every day',
    textFallback: { text: FALLBACK },
  });
};

/**
 * Creates the post for one season day, at most once. The date is attached to
 * the post so its route and its comments always belong together.
 */
export const createDailyPost = async (date: string) => {
  const index = dayIndex(date);
  const puzzle = puzzles[index];
  if (date < SCHEDULE_START || !puzzle) return;
  if ((await redis.hSetNX(POSTS, date, 'pending')) !== 1) return;

  const theme = themeFor(index);
  let post;
  try {
    post = await reddit.submitCustomPost({
      title: `One Stop Left #${puzzle.id} · ${theme.name}: ${puzzle.title}`,
      postData: { date },
      textFallback: { text: FALLBACK },
    });
  } catch (error) {
    // Release the claim so the next scheduled run can try again.
    await redis.hDel(POSTS, [date]);
    throw error;
  }
  await redis.hSet(POSTS, { [date]: post.id });

  try {
    const comment = await post.addComment({
      text: [
        `**${theme.icon} ${theme.name} · ${puzzle.difficulty}** · ${puzzle.errands.length} errands, ${puzzle.budget} moves`,
        theme.rule,
        'Which line tempted you into a dead end? Share your emoji result, and put stop names in spoiler tags: `>!like this!<`',
      ].join('\n\n'),
    });
    await comment.distinguish(true);
  } catch (error) {
    console.error(`Daily post ${post.id} has no pinned comment: ${error}`);
  }
  return post;
};
