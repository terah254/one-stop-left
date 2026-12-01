import type { Closure, Difficulty, Puzzle, Stop } from './game.ts';
import { solve } from './solver.ts';

export const stopNames: Record<string, string> = {
  T: 'Terminus',
  M: 'Market',
  C: 'Clinic',
  L: 'Library',
  J: 'Junction',
  D: 'Depot',
  P: 'Park',
  B: 'Bridge',
  H: 'Hill',
  S: 'School',
  K: 'Bakery',
  G: 'Garage',
  A: 'Arena',
  U: 'Museum',
  O: 'Office',
  N: 'Nursery',
};
type Twist = { oneWay?: [string, string][]; closures?: Closure[] };
const make = (
  id: string,
  title: string,
  layout: string,
  edges: string,
  errands: string,
  note: string,
  options: Twist & { budget?: number; difficulty?: Difficulty } = {}
): Puzzle => ({
  id,
  title,
  difficulty: options.difficulty ?? 'Medium',
  start: 'T',
  budget: options.budget ?? 6,
  note,
  ...(options.oneWay && { oneWay: options.oneWay }),
  ...(options.closures && { closures: options.closures }),
  stops: layout.split(' ').map((part) => {
    const [id, x, y] = part.split(':');
    return { id: id!, name: stopNames[id!]!, x: Number(x), y: Number(y) };
  }),
  edges: edges.split(' ').map((pair) => [pair[0]!, pair[1]!]),
  errands: errands.split(''),
});

const challengeLayout = (turns: number): string => {
  const layout = [
    ['T', 60, 60],
    ['J', 180, 60],
    ['M', 300, 60],
    ['B', 60, 180],
    ['D', 180, 180],
    ['C', 300, 180],
    ['H', 60, 300],
    ['P', 180, 300],
    ['L', 300, 300],
  ] as const;
  return layout
    .map(([id, initialX, initialY]) => {
      let x: number = initialX;
      let y: number = initialY;
      for (let i = 0; i < turns % 4; i++) [x, y] = [360 - y, x];
      return `${id}:${x}:${y}`;
    })
    .join(' ');
};

/** Four errands, nine stops and no spare moves. */
const challenge = (
  id: string,
  title: string,
  edges: string,
  budget: 7 | 8,
  note: string,
  turns: number,
  twist: Twist = {}
) =>
  make(id, title, challengeLayout(turns), edges, 'MCLP', note, {
    budget,
    difficulty: budget === 8 ? 'Expert' : 'Hard',
    ...twist,
  });

// Original supplied map retained as a solver regression, not scheduled.
export const original = make(
  'original',
  'Original brief',
  'T:60:55 M:180:55 C:180:180 L:300:300 J:60:180 D:60:300 P:300:180',
  'TM TJ MC JC JD DL CP',
  'MCL',
  'Market first is actually optimal in the original graph.'
);

// Authored maps by working key. `season` below decides when each one runs.
const pool: Puzzle[] = [
  make(
    'temptation',
    'The Market temptation',
    'T:60:55 M:180:55 D:300:55 J:60:180 C:300:180 L:60:305 P:300:305',
    'TM TJ MJ MD CD CP LJ',
    'MCL',
    'Market first requires 7 and fails the budget; Junction first finishes in 6. Clear the Library spur before crossing town.'
  ),
  make(
    'return',
    'Return ticket',
    'T:60:55 J:180:55 M:300:55 C:180:180 D:60:180 L:60:305 P:300:180',
    'TJ JM JC CD DL CP',
    'MCL',
    'Market is a spur: clear it before committing to the long Library branch.'
  ),
  make(
    'branch',
    'Branch office',
    'T:180:55 J:180:180 M:60:180 C:300:180 L:180:305 P:60:305 D:300:305',
    'TJ JM JC JL MP LD DC',
    'MCL',
    'Three arms require deliberate backtracking; the outer bypass consumes an extra move.'
  ),
  make(
    'parkride',
    'Park and ride',
    'T:60:55 J:180:55 M:300:55 P:60:180 C:180:180 D:300:180 L:180:305',
    'TJ JM TP PC CD DM CL PL',
    'MCL',
    'Park offers a second approach to Library; Market is at the opposite end.'
  ),
  make(
    'crosstown',
    'Cross-town',
    'T:60:55 M:180:55 J:300:55 C:60:180 D:180:180 L:300:180 P:180:305',
    'TM MJ TC CD DJ JL DP PL',
    'MCL',
    'Clinic and Market compete for the first move; use the middle connector.'
  ),
  make(
    'transfer',
    'One more transfer',
    'T:60:55 J:180:55 C:300:55 M:60:180 D:180:180 L:300:180 P:180:305',
    'TJ JC TM MD DC DL MP PL',
    'MCL',
    'A tempting outer detour competes with a transfer through Depot.'
  ),
  make(
    'endline',
    'End of the line',
    'T:60:55 J:180:55 M:300:55 P:60:180 D:180:180 C:300:180 L:180:305',
    'TJ JM JP PD DC CM DL',
    'MCL',
    'Library is the terminal branch; visiting it too soon adds a return trip.'
  ),
  make(
    'corners',
    'Three corners',
    'T:180:55 M:60:55 C:300:55 J:60:180 D:180:180 P:300:180 L:180:305',
    'TM TC MJ JD DP PC DL JL LP',
    'MCL',
    'A wide perimeter versus the central transfer: finish at a corner.'
  ),
  make(
    'bridge',
    'Bridge market',
    'T:60:55 J:180:55 C:300:55 M:60:180 B:180:180 D:300:180 P:60:305 L:180:305',
    'TJ JC TM MB BC BD DL MP PL',
    'MCL',
    'Eight stops introduce a bridge with two ways to approach Library.'
  ),
  make(
    'connection',
    'Last connection',
    'T:60:55 M:180:55 J:300:55 D:60:180 C:180:180 B:300:180 P:60:305 H:180:305 L:300:305',
    'TM MJ TD DC CB BJ DP PH HL BL CH',
    'MCL',
    'Nine stops: the hillside route looks scenic but the eastern connection is shorter.'
  ),
  challenge(
    'fork',
    'Fork in the road',
    'BH CL DC HP JD JM PL TD TJ',
    7,
    'The first fork is decisive. The Depot side costs two extra rides, while the Junction route clears the northern errands before crossing south.',
    1
  ),
  challenge(
    'toll',
    'Bridge toll',
    'BD BP DH JC JM MC MD PL TB TJ',
    7,
    'Bridge looks like progress but costs a ride. Thread the centre before finishing on the Park–Library line.',
    2
  ),
  challenge(
    'spare',
    'No spare seat',
    'BD DH DL JC JD JM PL TB TD TJ',
    8,
    'Four errands and no spare move. Depot is useful later, but choosing it first forces an extra transfer.',
    3
  ),
  challenge(
    'hillside',
    'Hillside switchback',
    'BD CL DH DL HP JC JD JM TD TJ',
    8,
    'Visit the lower errands in the wrong order and the hill demands a return trip.',
    0
  ),
  challenge(
    'platform',
    'Platform change',
    'BP CL DH DL HP JB MC TB TD TJ',
    7,
    'Bridge is the productive first ride. Depot is connected, tempting, and two moves too expensive.',
    1
  ),
  challenge(
    'double',
    'Double back',
    'BH CL DH DP JM MC TD TJ',
    8,
    'A tiny-looking network with a sharp trap: starting through Junction needs ten rides. Double back through Depot at the right moment.',
    2
  ),
  challenge(
    'lastbus',
    'Last bus east',
    'BD BH CP DL DP JC JD JM TB TJ',
    7,
    'Clear the northern pair before taking the Clinic–Park link. Bridge first leaves the final errand out of reach.',
    3
  ),
  challenge(
    'loop',
    'Clinic loop',
    'BP CL DC DH HP JM MC TD TJ',
    8,
    'The Clinic–Library connection looks like the finish, but entering the loop from Depot adds a ninth ride.',
    0
  ),
  challenge(
    'decoy',
    'Depot decoy',
    'BD BP DH JB JD MC MD PL TD TJ',
    8,
    'Depot is the correct opening, but its first obvious exit is not. Cross Market before returning to the lower line.',
    1
  ),
  challenge(
    'final',
    'Final transfer',
    'BP CL DL HP JM MC TB TD',
    8,
    'Two opening choices, one exact route. Depot first needs ten moves; Bridge first links every errand in eight.',
    2
  ),

  // One-Way Wednesdays
  challenge(
    'oneway1',
    'Against traffic',
    'TJ TD JM MD BD BP DP DL CL HP PL',
    7,
    'Market cannot be used to head south: that line only runs up from Depot. Clear the south first and finish at Market.',
    0,
    {
      oneWay: [
        ['D', 'M'],
        ['P', 'L'],
        ['P', 'B'],
      ],
    }
  ),
  challenge(
    'oneway2',
    'No way back',
    'TJ TB TD MC BD DC DP DL CL HP',
    7,
    'Park is easy to enter, but there is no line back to Depot, so it has to be the last errand.',
    3,
    {
      oneWay: [
        ['D', 'P'],
        ['D', 'L'],
        ['P', 'H'],
      ],
    }
  ),
  challenge(
    'oneway3',
    'Uphill only',
    'TJ TD JM JD JC MC BH DH DL CL HP',
    8,
    'Junction looks like the fast start, but the arrows leave Park too far away. Clear the Hill branch first.',
    1,
    {
      oneWay: [
        ['J', 'C'],
        ['D', 'J'],
        ['D', 'L'],
      ],
    }
  ),
  challenge(
    'oneway4',
    'The long loop',
    'TJ TB JM JB MD BH DC DH DP CP HP PL',
    8,
    'Going straight to Market costs an extra ride. Loop around the Hill to meet the one-way lines from the right side.',
    2,
    {
      oneWay: [
        ['M', 'J'],
        ['J', 'B'],
        ['C', 'P'],
      ],
    }
  ),

  // Rush-Hour Fridays
  challenge(
    'rush1',
    'Beat the jam',
    'TJ TD JM JC MC BH BP DC DP DL HP PL',
    7,
    'The Market–Clinic shortcut shuts before it helps. Ride Park–Library early, then come north through Clinic.',
    0,
    {
      closures: [
        { edge: ['P', 'L'], after: 4 },
        { edge: ['M', 'C'], after: 2 },
      ],
    }
  ),
  challenge(
    'rush2',
    'Last call for Clinic',
    'TJ TB JM JD JC MC BH BP DP CL HP PL',
    7,
    'Both northern lines into Clinic close after two moves. Use one while it lasts and leave Market until the end.',
    3,
    {
      closures: [
        { edge: ['M', 'C'], after: 2 },
        { edge: ['J', 'C'], after: 2 },
      ],
    }
  ),
  challenge(
    'rush3',
    'Depot shutdown',
    'TJ TB JM JB MC BD DC DH DP DL CL HP',
    8,
    'Depot loses two lines early. Sweep the northern errands and reach Park over the Hill.',
    1,
    {
      closures: [
        { edge: ['D', 'L'], after: 2 },
        { edge: ['D', 'P'], after: 3 },
      ],
    }
  ),
  challenge(
    'rush4',
    'Final boarding',
    'TJ TB TD JM MD MC BP DL HP PL',
    8,
    'Catch the Depot–Library line before it shuts, then pass back through Terminus to finish in the north.',
    2,
    {
      closures: [
        { edge: ['M', 'D'], after: 4 },
        { edge: ['D', 'L'], after: 2 },
      ],
    }
  ),
];

// Four weeks, Monday to Sunday. The columns follow `themes` below.
const season = [
  ['temptation', 'crosstown', 'oneway1', 'bridge', 'rush1', 'fork', 'double'],
  ['parkride', 'endline', 'oneway2', 'connection', 'rush2', 'toll', 'spare'],
  ['transfer', 'return', 'oneway3', 'hillside', 'rush3', 'platform', 'decoy'],
  ['corners', 'branch', 'oneway4', 'loop', 'rush4', 'lastbus', 'final'],
].flat();

/** Daily puzzles in calendar order, numbered by the day they run. */
export const puzzles: Puzzle[] = season.map((key, day) => {
  const p = pool.find((candidate) => candidate.id === key)!;
  const spare = p.budget - (solve(p)!.length - 1);
  return {
    ...p,
    id: String(day + 1).padStart(3, '0'),
    difficulty: spare > 0 ? 'Easy' : p.difficulty,
  };
});

export const practice: Puzzle = {
  id: 'practice',
  title: 'Your first ride',
  difficulty: 'Easy',
  start: 'T',
  budget: 3,
  stops: [
    { id: 'T', name: 'Terminus', x: 60, y: 130 },
    { id: 'M', name: 'Market', x: 180, y: 130 },
    { id: 'L', name: 'Library', x: 300, y: 130 },
  ] satisfies Stop[],
  edges: [
    ['T', 'M'],
    ['M', 'L'],
  ],
  errands: ['M', 'L'],
  note: 'Tap Market, the connected stop with a star.',
};

export type Theme = { name: string; icon: string; rule: string };
const themes: [Theme, Theme, Theme, Theme, Theme, Theme, Theme] = [
  {
    name: 'Monday Commute',
    icon: '🚏',
    rule: 'Visit every ★ before you run out of moves.',
  },
  {
    name: 'Transfer Tuesday',
    icon: '🔁',
    rule: 'Plan where you change direction.',
  },
  {
    name: 'One-Way Wednesday',
    icon: '➡️',
    rule: 'Lines with arrows only run one way.',
  },
  {
    name: 'Long-Haul Thursday',
    icon: '🧭',
    rule: 'A longer network with no spare moves.',
  },
  {
    name: 'Rush-Hour Friday',
    icon: '⏳',
    rule: 'Numbered lines close after that many moves.',
  },
  {
    name: 'Full-House Saturday',
    icon: '🎟️',
    rule: 'Four errands and no spare moves.',
  },
  {
    name: 'Sunday Showdown',
    icon: '🏆',
    rule: 'The toughest map of the week.',
  },
];

export const SCHEDULE_START = '2026-12-07'; // a Monday
const DAY = 86400000;
const START = Date.parse(`${SCHEDULE_START}T00:00:00Z`);

export const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    Number.isFinite(time) && new Date(time).toISOString().startsWith(value)
  );
};
export const dayIndex = (date: string) =>
  Math.floor((Date.parse(`${date}T00:00:00Z`) - START) / DAY);
export const dateFor = (index: number) =>
  new Date(START + index * DAY).toISOString().slice(0, 10);
export const themeFor = (index: number): Theme =>
  themes[Math.max(0, index) % 7] ?? themes[0];

export const scheduled = (date: string): Puzzle | undefined =>
  // Pre-launch preview is explicitly labelled, never cycles the actual calendar.
  puzzles[Math.max(0, dayIndex(date))];

/** Only season days that have already arrived can be opened from the archive. */
export const pickDate = (requested: unknown, today: string): string =>
  isDate(requested) && requested >= SCHEDULE_START && requested <= today
    ? requested
    : today;
