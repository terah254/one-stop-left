import { redis } from '@devvit/web/server';
import { liveStreak, nextStreak } from '../../shared/api';
import type { Community, Player } from '../../shared/api';
import { riddenEdges } from '../../shared/game';
import { SCHEDULE_START } from '../../shared/puzzles';

const TTL_SECONDS = 90 * 86400;
const EDGE = 'edge:';
const DAY = 'day:';
const LEVEL = 'level:';
// A route is a date for daily puzzles, or a puzzle ID for levels.
const statsKey = (route: string) => `stats:v1:${route}`;
const finishersKey = (route: string) => `finishers:v1:${route}`;
const playerKey = (userId: string) => `player:v1:${userId}`;

/** Reads the numeric hash fields that start with a prefix. */
const numbersFor = (
  saved: Record<string, string>,
  prefix: string
): Record<string, number> =>
  Object.fromEntries(
    Object.entries(saved)
      .filter(([field]) => field.startsWith(prefix))
      .map(([field, value]) => [field.slice(prefix.length), Number(value)])
  );

export const riderCount = async (route: string): Promise<number> =>
  Number((await redis.hGet(statsKey(route), 'riders')) ?? 0);

export const getCommunity = async (route: string): Promise<Community> => {
  const stats = await redis.hGetAll(statsKey(route));
  return {
    riders: Number(stats.riders ?? 0),
    perfect: Number(stats.perfect ?? 0),
    edges: numbersFor(stats, EDGE),
  };
};

export const getPlayer = async (
  userId: string,
  today: string
): Promise<Player> => {
  const saved = await redis.hGetAll(playerKey(userId));
  return {
    days: numbersFor(saved, DAY),
    levels: numbersFor(saved, LEVEL),
    streak: liveStreak(saved.last, Number(saved.streak ?? 0), today),
  };
};

/** Adds a rider to a route's totals once, using their first finish. */
const countRider = async (
  userId: string,
  route: string,
  path: string[],
  stars: number
) => {
  const added = await redis.hSetNX(finishersKey(route), userId, String(stars));
  if (added !== 1) return;
  const fields = [
    'riders',
    ...(stars === 3 ? ['perfect'] : []),
    ...riddenEdges(path).map((edge) => EDGE + edge),
  ];
  await Promise.all(
    fields.map((field) => redis.hIncrBy(statsKey(route), field, 1))
  );
  await Promise.all([
    redis.expire(statsKey(route), TTL_SECONDS),
    redis.expire(finishersKey(route), TTL_SECONDS),
  ]);
};

/** Saves a verified daily finish. Replays can only raise the player's stars. */
export const recordDay = async (
  userId: string,
  date: string,
  today: string,
  path: string[],
  stars: number
): Promise<void> => {
  await countRider(userId, date, path, stars);
  if (date < SCHEDULE_START) return; // Pre-launch previews are not part of the season.
  const key = playerKey(userId);
  const saved = await redis.hGetAll(key);
  const update: Record<string, string> = {
    [DAY + date]: String(Math.max(stars, Number(saved[DAY + date] ?? 0))),
  };
  // Archive rides earn stars, but only today's route extends a streak.
  if (date === today) {
    update.streak = String(
      nextStreak(saved.last, Number(saved.streak ?? 0), today)
    );
    update.last = today;
  }
  await redis.hSet(key, update);
  await redis.expire(key, TTL_SECONDS);
};

/** Saves a verified level finish. Levels never change the daily streak. */
export const recordLevel = async (
  userId: string,
  id: string,
  path: string[],
  stars: number
): Promise<void> => {
  await countRider(userId, id, path, stars);
  const key = playerKey(userId);
  const best = Number((await redis.hGet(key, LEVEL + id)) ?? 0);
  await redis.hSet(key, { [LEVEL + id]: String(Math.max(stars, best)) });
  await redis.expire(key, TTL_SECONDS);
};
