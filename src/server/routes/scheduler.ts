import { Hono } from 'hono';
import type { TaskResponse } from '@devvit/web/server';
import { utcDate } from '../../shared/game';
import { createDailyPost } from '../core/post';

export const scheduler = new Hono();

// Runs hourly. Only the first successful run each UTC day creates a post, so a
// missed or failed midnight run is picked up an hour later.
scheduler.post('/daily-post', async (c) => {
  try {
    await createDailyPost(utcDate());
    return c.json<TaskResponse>({ status: 'ok' }, 200);
  } catch (error) {
    console.error(`Error creating daily post: ${error}`);
    return c.json<TaskResponse>({ status: 'error' }, 500);
  }
});
