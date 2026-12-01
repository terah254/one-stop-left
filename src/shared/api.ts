/** Saved state for one day's puzzle. */
export type Progress = { route: string[]; takebacks: number; exact: boolean };

/** Anonymous totals for one route. Only sent to players who have finished it. */
export type Community = {
  riders: number;
  perfect: number;
  /** Riders who used each line, keyed by `edgeKey`. */
  edges: Record<string, number>;
};

/** A signed-in player's own record. */
export type Player = {
  /** Best star count per finished date. */
  days: Record<string, number>;
  /** Best star count per finished level, keyed by puzzle ID. */
  levels: Record<string, number>;
  streak: number;
};

export type InitResponse = {
  date: string;
  today: string;
  player: string;
  canSave: boolean;
  thread: string;
  riders: number;
  progress?: unknown;
  record?: Player;
  storageError: boolean;
};

export type FinishResponse = { community: Community; record?: Player };

export const parseProgress = (value: unknown) => {
  if (!value || typeof value !== 'object' || !('route' in value)) return;
  const takebacks = 'takebacks' in value ? value.takebacks : 0;
  return {
    route: value.route,
    takebacks:
      typeof takebacks === 'number' &&
      Number.isInteger(takebacks) &&
      takebacks >= 0
        ? Math.min(takebacks, 999)
        : 0,
    exact: 'exact' in value && value.exact === true,
  };
};

const dayBefore = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) - 86400000)
    .toISOString()
    .slice(0, 10);

/** A streak only survives if the player rode today or yesterday. */
export const liveStreak = (
  last: string | undefined,
  streak: number,
  today: string
) => (last === today || last === dayBefore(today) ? streak : 0);

/** The streak after finishing `today`, given the last finished day. */
export const nextStreak = (
  last: string | undefined,
  streak: number,
  today: string
) => (last === today ? streak : liveStreak(last, streak, today) + 1);
