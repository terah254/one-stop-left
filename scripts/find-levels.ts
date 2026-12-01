// Searches for Conductor's Run maps and prints one data row per level.
// Usage: node --experimental-strip-types scripts/find-levels.ts [seed]
// Level tests check the chosen maps separately, using the game's own rules.

const LETTERS = 'TJMBDCHPLSKGAUON';
let seed = Number(process.argv[2] ?? 2026);
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (max: number) => Math.floor(random() * max);
const shuffle = <T>(items: T[]): T[] => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = int(i + 1);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
};

type Arc = { to: number; until: number };
type Graph = {
  edges: [number, number][];
  oneWay: [number, number][];
  closures: { edge: [number, number]; after: number }[];
};
const same = (a: [number, number], b: [number, number]) =>
  (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

const arcsFor = (size: number, g: Graph): Arc[][] => {
  const arcs: Arc[][] = Array.from({ length: size }, () => []);
  for (const edge of g.edges) {
    const until = g.closures.find((c) => same(c.edge, edge))?.after ?? 99;
    const only = g.oneWay.find((o) => same(o, edge));
    const [a, b] = only ?? edge;
    arcs[a]!.push({ to: b, until });
    if (!only) arcs[b]!.push({ to: a, until });
  }
  return arcs;
};

/** Shortest length and number of shortest routes. */
const shortest = (
  arcs: Arc[][],
  errands: number[],
  start: number,
  limit: number,
  first?: number
) => {
  const goal = (1 << errands.length) - 1;
  const bits = arcs.map((_, i) => {
    const at = errands.indexOf(i);
    return at < 0 ? 0 : 1 << at;
  });
  let layer = new Map<number, number>();
  layer.set(first === undefined ? start * 64 : first * 64 + bits[first]!, 1);
  for (let t = first === undefined ? 0 : 1; t <= limit; t++) {
    let count = 0;
    const next = new Map<number, number>();
    for (const [key, ways] of layer) {
      const mask = key & 63;
      if (mask === goal) {
        count += ways;
        continue;
      }
      for (const arc of arcs[key >> 6]!) {
        if (t >= arc.until) continue;
        const to = arc.to * 64 + (mask | bits[arc.to]!);
        next.set(to, (next.get(to) ?? 0) + ways);
      }
    }
    if (count > 0) return { length: t, count };
    layer = next;
  }
  return { length: Infinity, count: 0 };
};

/** Chance that uniformly random legal moves win within the budget. */
const randomWin = (
  arcs: Arc[][],
  errands: number[],
  start: number,
  budget: number
) => {
  const goal = (1 << errands.length) - 1;
  let layer = new Map<number, number>([[start * 64, 1]]);
  let chance = 0;
  for (let t = 0; t <= budget; t++) {
    const next = new Map<number, number>();
    for (const [key, weight] of layer) {
      const mask = key & 63;
      if (mask === goal) {
        chance += weight;
        continue;
      }
      const open = arcs[key >> 6]!.filter((arc) => t < arc.until);
      for (const { to } of open) {
        const at = errands.indexOf(to);
        const id = to * 64 + (at < 0 ? mask : mask | (1 << at));
        next.set(id, (next.get(id) ?? 0) + weight / open.length);
      }
    }
    layer = next;
  }
  return chance;
};

/** True if always riding to a nearest unfinished errand can win. */
const nearestWins = (
  arcs: Arc[][],
  errands: number[],
  at: number,
  left: number[],
  used: number,
  budget: number
): boolean => {
  if (left.length === 0) return used <= budget;
  let reached = new Set([at]);
  for (let t = used; t < budget; t++) {
    const next = new Set<number>();
    for (const stop of reached)
      for (const arc of arcs[stop]!) if (t < arc.until) next.add(arc.to);
    const found = left.filter((errand) => next.has(errand));
    if (found.length > 0)
      return found.some((errand) =>
        nearestWins(
          arcs,
          errands,
          errand,
          left.filter((other) => other !== errand),
          t + 1,
          budget
        )
      );
    reached = next;
  }
  return false;
};

type Spec = {
  columns: number;
  rows: number;
  errands: number;
  length: number;
  spare: number;
  oneWay: number;
  closures: number;
};
const lengths = [
  4, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 9, 10, 10, 10, 10, 11, 11, 11, 12,
  12, 12, 13, 13, 13, 14, 14,
];
const specFor = (i: number): Spec => {
  const chapter = Math.floor(i / 6);
  const step = i % 6;
  const [columns, rows] =
    chapter < 2 ? [3, 3] : chapter < 4 ? [4, 3] : [4, 4];
  return {
    columns,
    rows,
    errands: [i < 3 ? 3 : 4, 4, step < 3 ? 4 : 5, 5, 6][chapter]!,
    length: lengths[i]!,
    spare: i < 2 ? 1 : 0,
    oneWay: [0, step < 3 ? 2 : 3, 0, 2, 3][chapter]!,
    closures: [0, 0, 2, 2, 3][chapter]!,
  };
};

const attempt = (spec: Spec, i: number) => {
  const size = spec.columns * spec.rows;
  const cell = (stop: number) =>
    [stop % spec.columns, Math.floor(stop / spec.columns)] as const;
  const pairs: [number, number][] = [];
  for (let a = 0; a < size; a++)
    for (let b = a + 1; b < size; b++) {
      const [ax, ay] = cell(a);
      const [bx, by] = cell(b);
      if (Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1) pairs.push([a, b]);
    }
  // Two lines cross only when they share a midpoint.
  const middle = ([a, b]: [number, number]) =>
    cell(a)
      .map((value, axis) => value + cell(b)[axis]!)
      .join();
  const target = size + int(Math.ceil(size / 2));
  const edges: [number, number][] = [];
  for (const pair of shuffle(pairs)) {
    if (edges.length === target) break;
    if (!edges.some((edge) => middle(edge) === middle(pair))) edges.push(pair);
  }
  const twisted = shuffle([...edges]).slice(0, spec.oneWay + spec.closures);
  const oneWay = twisted
    .slice(0, spec.oneWay)
    .map(([a, b]): [number, number] => (random() < 0.5 ? [a, b] : [b, a]));
  const closures = twisted.slice(spec.oneWay).map((edge) => ({
    edge,
    after: 2 + int(Math.max(2, spec.length - 4)),
  }));
  const graph: Graph = { edges, oneWay, closures };
  const order = shuffle(Array.from({ length: size }, (_, stop) => stop));
  const start = order[0]!;
  const errands = order.slice(1, spec.errands + 1);
  const arcs = arcsFor(size, graph);

  const seen = new Set([start]);
  for (const stop of seen) for (const arc of arcs[stop]!) seen.add(arc.to);
  if (seen.size !== size) return;

  const best = shortest(arcs, errands, start, spec.length);
  if (best.length !== spec.length || best.count > (i < 6 ? 4 : 2)) return;
  const budget = spec.length + spec.spare;
  const firsts = arcs[start]!.map(
    ({ to }) => shortest(arcs, errands, start, budget, to).length
  );
  if (firsts.length < 2 || !firsts.includes(Infinity)) return;
  if (i >= 6 && nearestWins(arcs, errands, start, errands, 0, budget)) return;
  const lengthWithout = (change: Partial<Graph>) =>
    shortest(
      arcsFor(size, { ...graph, ...change }),
      errands,
      start,
      spec.length
    ).length;
  if (spec.oneWay && lengthWithout({ oneWay: [] }) >= spec.length) return;
  if (spec.closures && lengthWithout({ closures: [] }) >= spec.length) return;

  const score = -Math.log2(randomWin(arcs, errands, start, budget));
  // Place the start first, then shuffle the other names across the map.
  const letters: string[] = [];
  const names = shuffle(LETTERS.slice(1, size).split(''));
  for (let stop = 0; stop < size; stop++)
    letters.push(stop === start ? 'T' : names.pop()!);
  const pair = ([a, b]: [number, number]) => letters[a]! + letters[b]!;
  const row = [
    letters.join(''),
    edges.map(pair).join(' '),
    errands.map((stop) => letters[stop]).join(''),
    budget,
    oneWay.map(pair).join(' '),
    closures.map((c) => `${pair(c.edge)}${c.after}`).join(' '),
  ];
  return { score, row };
};

const rows: string[] = [];
let previous = 0;
for (let i = 0; i < lengths.length; i++) {
  const spec = specFor(i);
  // Keep the closest match above the previous score.
  const goal = 3.5 + i * 0.5;
  let chosen: { score: number; row: (string | number)[] } | undefined;
  for (let tries = 0; tries < 400000; tries++) {
    const found = attempt(spec, i);
    if (!found || found.score < previous + 0.1) continue;
    if (
      !chosen ||
      Math.abs(found.score - goal) < Math.abs(chosen.score - goal)
    )
      chosen = found;
    if (Math.abs(chosen.score - goal) < 0.1) break;
  }
  if (!chosen) {
    console.error(`Level ${i + 1}: nothing found above ${previous.toFixed(2)}`);
    process.exit(1);
  }
  previous = chosen.score;
  rows.push(`  ${JSON.stringify(chosen.row)},`);
  console.error(`Level ${i + 1}: ${chosen.score.toFixed(2)}`);
}
console.log(rows.join('\n'));
