import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { liveStreak, nextStreak, parseProgress } from './api.ts';
import {
  completed,
  edgeKey,
  endpoints,
  initial,
  lost,
  move,
  moves,
  neighbors,
  options,
  restore,
  riddenEdges,
  routePattern,
  shareText,
  starCount,
  undo,
  utcDate,
  won,
} from './game.ts';
import type { Puzzle } from './game.ts';
import {
  chapters,
  levelAt,
  levels,
  levelsIn,
  unlockedLevel,
} from './levels.ts';
import {
  dateFor,
  dayIndex,
  isDate,
  original,
  pickDate,
  practice,
  puzzles,
  scheduled,
  themeFor,
} from './puzzles.ts';
import { solve, validate } from './solver.ts';

const line: Puzzle = {
  ...practice,
  id: 'line',
  edges: [
    ['T', 'M'],
    ['M', 'L'],
  ],
};

void describe('route rules', () => {
  const p = puzzles[0]!;
  void it('allows only adjacent moves and ignores the current stop', () => {
    const s = initial(p);
    assert.equal(move(p, s, 'C'), s);
    assert.equal(move(p, s, 'T'), s);
    assert.equal(move(p, s, 'unknown'), s);
    assert.deepEqual(move(p, s, 'M').route, ['T', 'M']);
  });
  void it('undo restores position, move count, and errand completion exactly', () => {
    const before = move(p, initial(p), 'J');
    const after = move(p, before, 'L');
    assert.deepEqual(completed(p, after), ['L']);
    assert.deepEqual(undo(after), before);
    assert.deepEqual(completed(p, undo(after)), []);
    const revisited = restore(p, ['T', 'M', 'T', 'M'])!;
    assert.deepEqual(completed(p, undo(revisited)), ['M']);
    assert.equal(moves(undo(revisited)), 2);
    assert.deepEqual(undo(initial(p)), initial(p));
  });
  void it('supports exact-budget and early wins, then blocks further travel', () => {
    const s = restore(p, solve(p))!;
    assert.ok(won(p, s));
    assert.equal(moves(s), 6);
    assert.equal(move(p, s, neighbors(p, s.route.at(-1)!)[0]!), s);
    const early = restore(practice, solve(practice))!;
    assert.ok(won(practice, early));
    assert.equal(moves(early), 2);
    assert.equal(move(practice, early, 'M'), early);
  });
  void it('runs out of moves and can be rescued with undo', () => {
    const s = restore(p, ['T', 'M', 'T', 'M', 'T', 'M', 'T'])!;
    assert.ok(lost(p, s));
    assert.equal(move(p, s, 'J'), s);
    assert.equal(lost(p, undo(s)), false);
  });
  void it('rejects corrupt, invalid, oversized and post-win saved routes', () => {
    for (const bad of [
      null,
      {},
      [],
      ['C'],
      ['T', 'L'],
      ['T', 3],
      Array(20).fill('T'),
    ])
      assert.equal(restore(p, bad), undefined);
    assert.equal(restore(practice, ['T', 'M', 'L', 'M']), undefined);
  });
  void it('blocks travel against a one-way line', () => {
    const oneWay: Puzzle = { ...line, oneWay: [['T', 'M']] };
    assert.deepEqual(neighbors(oneWay, 'T'), ['M']);
    assert.deepEqual(neighbors(oneWay, 'M'), ['L']);
    assert.equal(restore(oneWay, ['T', 'M', 'T']), undefined);
  });
  void it('closes a line once its moves are used, and undo reopens it', () => {
    const rush: Puzzle = {
      ...line,
      budget: 4,
      closures: [{ edge: ['L', 'M'], after: 2 }],
    };
    const open = restore(rush, ['T', 'M'])!;
    assert.deepEqual(options(rush, open), ['T', 'L']);
    const shut = restore(rush, ['T', 'M', 'T'])!;
    const back = move(rush, shut, 'M');
    assert.deepEqual(options(rush, back), ['T']);
    assert.ok(options(rush, undo(undo(back))).includes('L'));
  });
  void it('ends the ride when no open line is left', () => {
    const stuck: Puzzle = {
      ...line,
      edges: [
        ['T', 'M'],
        ['T', 'L'],
      ],
      oneWay: [['T', 'M']],
    };
    const s = move(stuck, initial(stuck), 'M');
    assert.deepEqual(options(stuck, s), []);
    assert.ok(moves(s) < stuck.budget);
    assert.ok(lost(stuck, s));
  });
});

void describe('scoring, sharing and saved data', () => {
  const p = puzzles[0]!;
  void it('awards one star each for finishing, shortest route and no takebacks', () => {
    assert.equal(starCount(6, 6, 0), 3);
    assert.equal(starCount(6, 6, 1), 2);
    assert.equal(starCount(7, 6, 0), 2);
    assert.equal(starCount(7, 6, 4), 1);
  });
  void it('shares a pattern without any stop names', () => {
    const s = restore(p, solve(p))!;
    assert.equal(routePattern(p, s), '🟨🟩🟨🟩🟨🟩');
    const text = shareText(p, s, 3);
    assert.match(text, /⭐⭐⭐/);
    assert.match(text, /in 6 moves/);
    for (const stop of p.stops) assert.ok(!text.includes(stop.name));
    assert.match(shareText(p, s, 3, true), /Exact Route/);
  });
  void it('counts each ridden line once, in either direction', () => {
    assert.deepEqual(riddenEdges(['T', 'J', 'L', 'J', 'M']), [
      'J-T',
      'J-L',
      'J-M',
    ]);
    assert.deepEqual(riddenEdges(['T']), []);
    assert.equal(edgeKey('T', 'J'), edgeKey('J', 'T'));
  });
  void it('continues, keeps, resets and expires streaks', () => {
    assert.equal(nextStreak(undefined, 0, '2026-12-07'), 1);
    assert.equal(nextStreak('2026-12-07', 1, '2026-12-08'), 2);
    assert.equal(nextStreak('2026-12-08', 2, '2026-12-08'), 2);
    assert.equal(nextStreak('2026-12-08', 2, '2026-12-10'), 1);
    assert.equal(nextStreak('2026-12-31', 5, '2027-01-01'), 6);
    assert.equal(liveStreak('2026-12-08', 2, '2026-12-09'), 2);
    assert.equal(liveStreak('2026-12-08', 2, '2026-12-10'), 0);
    assert.equal(liveStreak(undefined, 0, '2026-12-10'), 0);
  });
  void it('cleans untrusted progress', () => {
    for (const bad of [null, 'text', ['T'], {}])
      assert.equal(parseProgress(bad), undefined);
    assert.deepEqual(parseProgress({ route: ['T'], takebacks: 2, exact: true }), {
      route: ['T'],
      takebacks: 2,
      exact: true,
    });
    for (const takebacks of [-1, 1.5, '3', null])
      assert.equal(parseProgress({ route: [], takebacks })?.takebacks, 0);
    assert.equal(parseProgress({ route: [], takebacks: 1e9 })?.takebacks, 999);
  });
});

/** Chance that random legal moves win, worked out with the game's own rules. */
const randomWinChance = (p: Puzzle): number => {
  const memo = new Map<string, number>();
  const visit = (at: string, done: string[], used: number): number => {
    if (done.length === p.errands.length) return 1;
    if (used === p.budget) return 0;
    const key = `${at}|${done.join('')}|${used}`;
    const known = memo.get(key);
    if (known !== undefined) return known;
    const open = neighbors(p, at, used);
    const chance = open.reduce((sum, to) => {
      const isNew = p.errands.includes(to) && !done.includes(to);
      const after = isNew ? [...done, to].sort() : done;
      return sum + visit(to, after, used + 1) / open.length;
    }, 0);
    memo.set(key, chance);
    return chance;
  };
  return visit(p.start, [], 0);
};

/** Whether always heading for a nearest unfinished errand can win. */
const nearestErrandWins = (
  p: Puzzle,
  at = p.start,
  left = p.errands,
  used = 0
): boolean => {
  if (left.length === 0) return true;
  let reached = [at];
  for (let time = used; time < p.budget; time++) {
    reached = [...new Set(reached.flatMap((id) => neighbors(p, id, time)))];
    const nearest = left.filter((id) => reached.includes(id));
    if (nearest.length > 0)
      return nearest.some((errand) =>
        nearestErrandWins(
          p,
          errand,
          left.filter((id) => id !== errand),
          time + 1
        )
      );
  }
  return false;
};

void describe('Conductor’s Run levels', () => {
  void it('has 30 valid, different levels with clear line layouts', () => {
    assert.equal(levels.length, 30);
    assert.equal(chapters.length, 5);
    assert.deepEqual(
      chapters.flatMap((_, i) => levelsIn(i)),
      levels
    );
    const all = [...levels, ...puzzles];
    assert.equal(new Set(all.map((p) => p.id)).size, all.length);
    assert.equal(new Set(all.map((p) => p.title)).size, all.length);
    assert.equal(
      new Set(levels.map((p) => JSON.stringify([p.stops, p.edges]))).size,
      30
    );
    for (const [i, p] of levels.entries()) {
      assert.equal(p.level, i + 1);
      const minimum = validate(p);
      assert.equal(p.budget - minimum, i < 2 ? 1 : 0, p.id);
      const ridden = restore(p, solve(p));
      assert.ok(ridden && won(p, ridden), p.id);
      assert.ok(
        p.stops.every((s) => s.name),
        p.id
      );
      assert.equal(new Set(p.stops.map((s) => `${s.x},${s.y}`)).size, p.stops.length);
      const middles = p.edges.map(([a, b]) => {
        const [from, to] = endpoints(p, a, b);
        const spacing = (count: number) => (count === 4 ? 90 : 120);
        const columns = new Set(p.stops.map((s) => s.x)).size;
        const rows = new Set(p.stops.map((s) => s.y)).size;
        assert.ok(Math.abs(from.x - to.x) <= spacing(columns), p.id);
        assert.ok(Math.abs(from.y - to.y) <= spacing(rows), p.id);
        return `${from.x + to.x},${from.y + to.y}`;
      });
      assert.equal(new Set(middles).size, middles.length, `${p.id} crosses`);
    }
  });
  void it('gets harder at every step', () => {
    const ranks = ['Easy', 'Medium', 'Hard', 'Expert', 'Master'];
    for (const [i, p] of levels.entries()) {
      const before = levels[i - 1];
      if (!before) continue;
      assert.ok(randomWinChance(p) < randomWinChance(before), p.id);
      assert.ok(solve(p)!.length >= solve(before)!.length, p.id);
      assert.ok(
        ranks.indexOf(p.difficulty) >= ranks.indexOf(before.difficulty),
        p.id
      );
    }
    assert.equal(levels.at(-1)!.difficulty, 'Master');
  });
  void it('has no shorter route when every route is searched separately', () => {
    for (const p of levels) {
      // Tracks every reachable position one move at a time, without the solver.
      let layer = new Set([`${p.start}|`]);
      let length = 0;
      const isDone = (key: string) =>
        key.split('|')[1]!.length === p.errands.length;
      while (![...layer].some(isDone)) {
        const next = new Set<string>();
        for (const key of layer) {
          const [at = '', done = ''] = key.split('|');
          for (const to of neighbors(p, at, length)) {
            const isNew = p.errands.includes(to) && !done.includes(to);
            next.add(`${to}|${isNew ? [...done, to].sort().join('') : done}`);
          }
        }
        assert.ok(next.size > 0 && length < p.budget, p.id);
        layer = next;
        length++;
      }
      assert.equal(length, solve(p)!.length - 1, p.id);
    }
  });
  void it('punishes a wrong first move, and the nearest errand from level 7', () => {
    for (const [i, p] of levels.entries()) {
      const lengths = neighbors(p, p.start).map(
        (id) => (solve(p, id)?.length ?? Infinity) - 1
      );
      assert.ok(
        lengths.some((length) => length <= p.budget),
        p.id
      );
      assert.ok(
        lengths.some((length) => length > p.budget),
        p.id
      );
      if (i >= 6) assert.equal(nearestErrandWins(p), false, p.id);
    }
  });
  void it('adds each twist in turn, and every type of twist matters', () => {
    for (const [i, p] of levels.entries()) {
      const chapter = Math.floor(i / 6);
      assert.equal(Boolean(p.oneWay), [1, 3, 4].includes(chapter), p.id);
      assert.equal(Boolean(p.closures), chapter >= 2, p.id);
      const { oneWay, closures, ...plain } = p;
      const length = solve(p)!.length;
      if (oneWay)
        assert.ok(
          solve({ ...plain, ...(closures && { closures }) })!.length < length,
          p.id
        );
      if (closures)
        assert.ok(
          solve({ ...plain, ...(oneWay && { oneWay }) })!.length < length,
          p.id
        );
    }
  });
  void it('unlocks one level at a time', () => {
    assert.equal(unlockedLevel({}), 1);
    assert.equal(unlockedLevel({ L01: 1 }), 2);
    assert.equal(unlockedLevel({ L01: 3, L02: 1, '2026-12-07': 3 }), 3);
    assert.equal(unlockedLevel({ L30: 1 }), 30);
    for (const bad of [0, 31, 1.5, '1', undefined, null])
      assert.equal(levelAt(bad), undefined);
    assert.equal(levelAt(30)?.title, 'One stop left');
  });
  void it('names the level in shared results', () => {
    const p = levels[6]!;
    const text = shareText(p, restore(p, solve(p))!, 3);
    assert.match(text, /^One Stop Left Level 7 · Hard/);
    for (const stop of p.stops) assert.ok(!text.includes(stop.name));
  });
});

void describe('daily content and solver', () => {
  void it('validates every map and enumerates all legal play paths', () => {
    for (const p of [...puzzles, practice]) {
      const minimum = validate(p);
      const queue = [initial(p)];
      let actualMinimum = Infinity;
      for (let i = 0; i < queue.length; i++) {
        const s = queue[i]!;
        if (won(p, s)) {
          actualMinimum = Math.min(actualMinimum, moves(s));
          continue;
        }
        if (moves(s) === p.budget) continue;
        for (const id of options(p, s)) {
          const next = move(p, s, id);
          assert.equal(moves(next), moves(s) + 1);
          assert.deepEqual(undo(next), s);
          queue.push(next);
        }
      }
      assert.equal(actualMinimum, minimum, p.id);
      assert.ok(restore(p, solve(p)), p.id);
    }
  });
  void it('keeps the Market temptation as the opening lesson', () => {
    assert.equal(solve(original, 'M')!.length - 1, 5);
    assert.equal(solve(original, 'J')!.length - 1, 7);
    assert.equal(solve(puzzles[0]!, 'M')!.length - 1, 7);
    assert.equal(solve(puzzles[0]!, 'J')!.length - 1, 6);
  });
  void it('rejects broken maps, twists and unreachable errands', () => {
    const p = puzzles[0]!;
    assert.throws(() => validate({ ...p, edges: [...p.edges, ['T', 'T']] }));
    assert.throws(() => validate({ ...p, edges: [...p.edges, ['M', 'T']] }));
    assert.throws(() => validate({ ...p, edges: [['T', 'M']] }));
    assert.throws(() => validate({ ...p, budget: 1 }));
    assert.throws(() => validate({ ...p, oneWay: [['T', 'C']] }));
    assert.throws(() =>
      validate({ ...p, closures: [{ edge: ['T', 'M'], after: 0 }] })
    );
    assert.equal(solve({ ...p, edges: [['T', 'M']] }), undefined);
  });
  void it('has 28 different maps whose lines never pass through another stop', () => {
    assert.equal(puzzles.length, 28);
    for (const key of ['id', 'title'] as const)
      assert.equal(new Set(puzzles.map((p) => p[key])).size, 28);
    assert.equal(
      new Set(
        puzzles.map((p) =>
          JSON.stringify([
            [...p.errands].sort(),
            p.edges.map((e) => edgeKey(...e)).sort(),
            p.oneWay,
            p.closures,
          ])
        )
      ).size,
      28
    );
    for (const p of puzzles)
      for (const [a, b] of p.edges) {
        const from = p.stops.find((s) => s.id === a)!;
        const to = p.stops.find((s) => s.id === b)!;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const lengthSquared = dx * dx + dy * dy;
        for (const stop of p.stops.filter((s) => s.id !== a && s.id !== b)) {
          const along =
            ((stop.x - from.x) * dx + (stop.y - from.y) * dy) / lengthSquared;
          if (along <= 0 || along >= 1) continue;
          const distance =
            Math.abs((stop.x - from.x) * dy - (stop.y - from.y) * dx) /
            Math.sqrt(lengthSquared);
          assert.ok(
            distance >= 35,
            `${p.id}: ${a}-${b} passes through ${stop.name}`
          );
        }
      }
  });
  void it('gives every Hard and Expert map no spare moves and a first-move trap', () => {
    const tough = puzzles.filter((p) => p.errands.length === 4);
    assert.equal(tough.length, 18);
    for (const p of tough) {
      assert.equal(validate(p), p.budget, p.id);
      assert.equal(p.difficulty, p.budget === 8 ? 'Expert' : 'Hard', p.id);
      const lengths = neighbors(p, p.start).map(
        (id) => (solve(p, id)?.length ?? Infinity) - 1
      );
      assert.ok(lengths.includes(p.budget), p.id);
      assert.ok(
        lengths.some((length) => length > p.budget),
        p.id
      );
    }
  });
  void it('matches each theme, and every twist changes the best route', () => {
    for (const [i, p] of puzzles.entries()) {
      const { name } = themeFor(i);
      assert.equal(Boolean(p.oneWay), name === 'One-Way Wednesday', p.id);
      assert.equal(Boolean(p.closures), name === 'Rush-Hour Friday', p.id);
      if (name === 'Sunday Showdown') assert.equal(p.difficulty, 'Expert');
      if (name === 'Full-House Saturday') assert.equal(p.errands.length, 4);
      const { oneWay, closures, ...plain } = p;
      if (oneWay || closures)
        assert.ok(solve(plain)!.length < solve(p)!.length, p.id);
      assert.equal(new Date(dateFor(i)).getUTCDay(), (i + 1) % 7);
    }
  });
  void it('shows every mechanic and an Expert map during judging', () => {
    const judging = puzzles.filter(
      (_, i) => dateFor(i) >= '2026-12-09' && dateFor(i) <= '2026-12-17'
    );
    assert.equal(judging.length, 9);
    assert.ok(judging.some((p) => p.oneWay));
    assert.ok(judging.some((p) => p.closures));
    assert.ok(judging.some((p) => p.difficulty === 'Expert'));
  });
  void it('covers every season day once, then ends', () => {
    const seen = puzzles.map((_, i) => scheduled(dateFor(i))!.id);
    assert.equal(new Set(seen).size, 28);
    assert.equal(dateFor(27), '2027-01-03');
    assert.equal(scheduled('2027-01-04'), undefined);
    assert.equal(scheduled('2026-11-23')?.id, '001');
    assert.equal(dayIndex('2026-12-07'), 0);
  });
  void it('opens only past or current season days from the archive', () => {
    const today = '2026-12-10';
    assert.equal(pickDate('2026-12-07', today), '2026-12-07');
    assert.equal(pickDate(today, today), today);
    for (const bad of ['2026-12-11', '2026-12-06', 'today', '', undefined, 7])
      assert.equal(pickDate(bad, today), today);
    assert.equal(pickDate('2026-12-07', '2026-11-29'), '2026-11-29');
    for (const bad of ['2026-02-30', '2026-13-01', '2026-1-1', null])
      assert.equal(isDate(bad), false);
  });
  void it('changes the puzzle at midnight UTC', () => {
    const before = utcDate(new Date('2026-12-08T02:59:59+03:00'));
    const after = utcDate(new Date('2026-12-08T03:00:00+03:00'));
    assert.equal(before, '2026-12-07');
    assert.equal(after, '2026-12-08');
    assert.notEqual(scheduled(before)!.id, scheduled(after)!.id);
  });
});
