import type { Puzzle } from '../src/shared/game.ts';
import { chapterFor, levels } from '../src/shared/levels.ts';
import {
  dateFor,
  original,
  puzzles,
  SCHEDULE_START,
  themeFor,
} from '../src/shared/puzzles.ts';
import { solve, validate } from '../src/shared/solver.ts';

const describe = (p: Puzzle): string => {
  const { oneWay, closures, ...plain } = p;
  const twist =
    oneWay || closures
      ? ` · ${solve(plain)!.length - 1} without twists`
      : '';
  return `${p.title} (${p.difficulty}): ${validate(p)}/${p.budget}${twist} · ${solve(p)?.join(' → ')}`;
};

for (const [i, p] of puzzles.entries())
  console.log(
    `${dateFor(i)} #${p.id} ${themeFor(i).name} · ${describe(p)}\n  ${p.note}`
  );
for (const p of levels)
  console.log(
    `Level ${p.level} ${chapterFor(p.level ?? 1).name} · ${describe(p)}`
  );
console.log(
  'Original:',
  validate(original),
  'Market-first:',
  solve(original, 'M')!.length - 1,
  'Junction-first:',
  solve(original, 'J')!.length - 1
);
console.log(
  'Revised:',
  'Market-first:',
  solve(puzzles[0]!, 'M')!.length - 1,
  'Junction-first:',
  solve(puzzles[0]!, 'J')!.length - 1
);
console.log(
  `Coverage: ${SCHEDULE_START} through ${dateFor(puzzles.length - 1)} inclusive, plus ${levels.length} levels.`
);
