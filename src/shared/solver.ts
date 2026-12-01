import type { Puzzle } from './game.ts';
import { neighbors } from './game.ts';

// Breadth-first search on (current stop, completed-errand bitmask, moves used
// while lines can still close).
export const solve = (p: Puzzle, first?: string): string[] | undefined => {
  const bit = (id: string) => {
    const i = p.errands.indexOf(id);
    return i < 0 ? 0 : 1 << i;
  };
  const goal = (1 << p.errands.length) - 1;
  if (first && !neighbors(p, p.start).includes(first)) return;
  const path = first ? [p.start, first] : [p.start];
  const queue = [
    {
      at: first ?? p.start,
      mask: path.reduce((m, id) => m | bit(id), 0),
      path,
    },
  ];
  const lastClosure = Math.max(0, ...(p.closures ?? []).map((c) => c.after));
  const seen = new Set<string>();
  for (let i = 0; i < queue.length; i++) {
    const entry = queue[i]!;
    if (entry.mask === goal) return entry.path;
    const used = entry.path.length - 1;
    // The network stops changing once the final closure has happened.
    const phase = Math.min(used + 1, lastClosure);
    for (const next of neighbors(p, entry.at, used)) {
      const mask = entry.mask | bit(next);
      // The first visit is always the shortest, so later ones can be skipped.
      const key = `${next}:${mask}:${phase}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ at: next, mask, path: [...entry.path, next] });
    }
  }
};

const lengths = new WeakMap<Puzzle, number>();
/** Fewest moves needed to finish. Remembered, because large maps are slow. */
export const shortestLength = (p: Puzzle): number => {
  const known = lengths.get(p);
  if (known !== undefined) return known;
  const route = solve(p);
  if (!route) throw new Error(`${p.id}: no route`);
  lengths.set(p, route.length - 1);
  return route.length - 1;
};
export const validate = (p: Puzzle): number => {
  if (!Number.isInteger(p.budget) || p.budget < 1)
    throw new Error(`${p.id}: invalid budget`);
  if (p.errands.length < 1 || p.errands.length > 30)
    throw new Error(`${p.id}: invalid errand count`);
  const ids = new Set(p.stops.map((s) => s.id));
  if (ids.size !== p.stops.length || !ids.has(p.start))
    throw new Error(`${p.id}: invalid stops`);
  if (
    p.stops.some(
      (s) =>
        !s.id ||
        !s.name ||
        !Number.isFinite(s.x) ||
        !Number.isFinite(s.y) ||
        s.x < 40 ||
        s.x > 320 ||
        s.y < 40 ||
        s.y > 320
    )
  )
    throw new Error(`${p.id}: invalid layout`);
  if (
    new Set(p.errands).size !== p.errands.length ||
    p.errands.some((id) => !ids.has(id))
  )
    throw new Error(`${p.id}: invalid errands`);
  const edges = new Set<string>();
  for (const [a, b] of p.edges) {
    const key = [a, b].sort().join('-');
    if (a === b || !ids.has(a) || !ids.has(b) || edges.has(key))
      throw new Error(`${p.id}: invalid edge`);
    edges.add(key);
  }
  const twisted = new Set<string>();
  for (const [a, b] of [
    ...(p.oneWay ?? []),
    ...(p.closures ?? []).map((c) => c.edge),
  ]) {
    const key = [a, b].sort().join('-');
    if (!edges.has(key) || twisted.has(key))
      throw new Error(`${p.id}: invalid twist`);
    twisted.add(key);
  }
  if (
    p.closures?.some(
      (c) => !Number.isInteger(c.after) || c.after < 1 || c.after >= p.budget
    )
  )
    throw new Error(`${p.id}: invalid closure time`);
  const reached = new Set([p.start]);
  for (const at of reached)
    for (const next of neighbors(p, at)) reached.add(next);
  if (reached.size !== ids.size) throw new Error(`${p.id}: disconnected map`);
  const route = solve(p);
  if (!route || route.length - 1 > p.budget)
    throw new Error(`${p.id}: unsolvable within budget`);
  return route.length - 1;
};
