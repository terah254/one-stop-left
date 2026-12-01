export type Stop = { id: string; name: string; x: number; y: number };
export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master';
export type Closure = { edge: [string, string]; after: number };
export type Puzzle = {
  id: string;
  /** Set for Conductor's Run levels, not daily routes. */
  level?: number;
  title: string;
  difficulty: Difficulty;
  stops: Stop[];
  edges: [string, string][];
  /** Lines that can only be ridden from the first stop to the second. */
  oneWay?: [string, string][];
  /** Lines that shut once this many moves have been used. */
  closures?: Closure[];
  start: string;
  errands: string[];
  budget: number;
  note: string;
};
export type State = { route: string[] };

export const edgeKey = (a: string, b: string) => [a, b].sort().join('-');
export const endpoints = (p: Puzzle, a: string, b: string): [Stop, Stop] => [
  p.stops.find((s) => s.id === a)!,
  p.stops.find((s) => s.id === b)!,
];
export const initial = (p: Puzzle): State => ({ route: [p.start] });
export const current = (s: State) => s.route[s.route.length - 1]!;
export const moves = (s: State) => s.route.length - 1;

export const closureFor = (p: Puzzle, a: string, b: string) =>
  p.closures?.find((c) => edgeKey(...c.edge) === edgeKey(a, b));
export const isClosed = (p: Puzzle, a: string, b: string, used: number) => {
  const closure = closureFor(p, a, b);
  return closure !== undefined && used >= closure.after;
};
export const isWrongWay = (p: Puzzle, from: string, to: string) =>
  p.oneWay?.some(([a, b]) => a === to && b === from) ?? false;

/** Stops that can be ridden to from `id` once `used` moves have been spent. */
export const neighbors = (p: Puzzle, id: string, used = 0): string[] =>
  p.edges
    .flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
    .filter((to) => !isWrongWay(p, id, to) && !isClosed(p, id, to, used));
export const options = (p: Puzzle, s: State) =>
  neighbors(p, current(s), moves(s));

export const completed = (p: Puzzle, s: State) =>
  p.errands.filter((id) => s.route.includes(id));
export const won = (p: Puzzle, s: State) =>
  completed(p, s).length === p.errands.length;
/** Out of moves, or stranded with no open line. */
export const lost = (p: Puzzle, s: State) =>
  !won(p, s) && (moves(s) >= p.budget || options(p, s).length === 0);
export const move = (p: Puzzle, s: State, to: string): State =>
  won(p, s) || moves(s) >= p.budget || !options(p, s).includes(to)
    ? s
    : { route: [...s.route, to] };
export const undo = (s: State): State =>
  s.route.length > 1 ? { route: s.route.slice(0, -1) } : s;
export const restore = (p: Puzzle, value: unknown): State | undefined => {
  if (
    !Array.isArray(value) ||
    value[0] !== p.start ||
    value.length > p.budget + 1
  )
    return;
  let s = initial(p);
  for (const id of value.slice(1)) {
    if (typeof id !== 'string') return;
    const next = move(p, s, id);
    if (next === s) return;
    s = next;
  }
  return s;
};

/** Distinct lines ridden, used for the community heatmap. */
export const riddenEdges = (route: string[]): string[] => [
  ...new Set(route.slice(1).map((id, i) => edgeKey(route[i]!, id))),
];

/** One star each: finished, used the fewest moves, and never took a move back. */
export const starCount = (used: number, minimum: number, takebacks: number) =>
  1 + (used === minimum ? 1 : 0) + (takebacks === 0 ? 1 : 0);

export const utcDate = (date = new Date()) => date.toISOString().slice(0, 10);

/** One square per ride: an errand ticked off, or a ride in between. */
export const routePattern = (p: Puzzle, s: State) =>
  s.route
    .slice(1)
    .map((id, i) =>
      p.errands.includes(id) && !s.route.slice(0, i + 1).includes(id)
        ? '🟩'
        : '🟨'
    )
    .join('');

export const routeLabel = (p: Puzzle) =>
  p.level ? `Level ${p.level}` : `#${p.id}`;

export const shareText = (
  p: Puzzle,
  s: State,
  stars: number,
  exact = false
) =>
  [
    `One Stop Left ${routeLabel(p)} · ${p.difficulty}${exact ? ' · Exact Route' : ''}`,
    `🚐${routePattern(p, s)} ${'⭐'.repeat(stars)}`,
    `All ${p.errands.length} errands in ${moves(s)} moves. Can you match it?`,
  ].join('\n');
