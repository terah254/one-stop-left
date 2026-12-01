import { Hono } from 'hono';
import { context, redis } from '@devvit/web/server';
import { parseProgress } from '../../shared/api';
import type {
  FinishResponse,
  InitResponse,
  Progress,
} from '../../shared/api';
import { moves, restore, starCount, utcDate, won } from '../../shared/game';
import { levelAt } from '../../shared/levels';
import { isDate, pickDate, scheduled } from '../../shared/puzzles';
import { shortestLength } from '../../shared/solver';
import {
  getCommunity,
  getPlayer,
  recordDay,
  recordLevel,
  riderCount,
} from '../core/community';

const progressKey = (userId: string, date: string) =>
  `progress:v2:${userId}:${date}`;

/** Checks a submitted ride against the rules. Never trusts the client's result. */
const readRide = (body: unknown, today: string) => {
  const progress = parseProgress(body);
  if (
    !progress ||
    !body ||
    typeof body !== 'object' ||
    !('date' in body) ||
    !isDate(body.date)
  )
    return { error: 'Invalid progress', status: 400 } as const;
  const { date } = body;
  if (pickDate(date, today) !== date)
    return {
      error: 'Session expired. Open today’s puzzle.',
      status: 410,
    } as const;
  const puzzle = scheduled(date);
  const state = puzzle && restore(puzzle, progress.route);
  if (!puzzle || !state)
    return { error: 'Invalid route', status: 400 } as const;
  return { date, puzzle, state, progress };
};

export const api = new Hono();

api.get('/init', async (c) => {
  if (!context.postId)
    return c.json({ error: 'Open this game from its Reddit post.' }, 400);
  const { userId } = context;
  const today = utcDate();
  // An explicit choice wins. Otherwise daily posts open the route they were made for.
  const date = pickDate(c.req.query('date') ?? context.postData?.date, today);
  const response: InitResponse = {
    date,
    today,
    player: userId ?? 'guest',
    canSave: Boolean(userId),
    thread: `https://www.reddit.com/comments/${context.postId.replace('t3_', '')}/`,
    riders: 0,
    storageError: false,
  };
  try {
    response.riders = await riderCount(date);
    if (userId) {
      const saved = await redis.get(progressKey(userId, date));
      if (saved) response.progress = JSON.parse(saved);
      response.record = await getPlayer(userId, today);
    }
  } catch (error) {
    console.error(`Error loading session: ${error}`);
    response.storageError = Boolean(userId);
  }
  return c.json<InitResponse>(response);
});

api.post('/progress', async (c) => {
  const { userId } = context;
  if (!userId)
    return c.json({ error: 'Guest progress stays on this device.' }, 401);
  const ride = readRide(await c.req.json(), utcDate());
  if ('error' in ride) return c.json({ error: ride.error }, ride.status);
  const progress: Progress = { ...ride.progress, route: ride.state.route };
  await redis.set(
    progressKey(userId, ride.date),
    JSON.stringify(progress),
    { expiration: new Date(Date.now() + 30 * 86400000) }
  );
  return c.json({ ok: true });
});

// Totals stay hidden until the caller submits a winning route, because the
// line map gives away the solution.
api.post('/finish', async (c) => {
  const { userId } = context;
  const today = utcDate();
  const ride = readRide(await c.req.json(), today);
  if ('error' in ride) return c.json({ error: ride.error }, ride.status);
  const { date, puzzle, state, progress } = ride;
  if (!won(puzzle, state))
    return c.json({ error: 'Finish the route first.' }, 400);
  if (userId) {
    const minimum = shortestLength(puzzle);
    const stars = starCount(moves(state), minimum, progress.takebacks);
    await recordDay(userId, date, today, state.route, stars);
  }
  return c.json<FinishResponse>({
    community: await getCommunity(date),
    ...(userId && { record: await getPlayer(userId, today) }),
  });
});

api.post('/level-finish', async (c) => {
  const { userId } = context;
  const body: unknown = await c.req.json();
  const progress = parseProgress(body);
  const puzzle =
    body && typeof body === 'object' && 'level' in body
      ? levelAt(body.level)
      : undefined;
  const state = puzzle && restore(puzzle, progress?.route);
  if (!progress || !puzzle || !state || !won(puzzle, state))
    return c.json({ error: 'Invalid level result' }, 400);
  if (userId) {
    const minimum = shortestLength(puzzle);
    const stars = starCount(moves(state), minimum, progress.takebacks);
    await recordLevel(userId, puzzle.id, state.route, stars);
  }
  return c.json<FinishResponse>({
    community: await getCommunity(puzzle.id),
    ...(userId && { record: await getPlayer(userId, utcDate()) }),
  });
});
