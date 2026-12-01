# Puzzle review (spoilers)

This is a solver and developer review, **not a player test**. Run `npm run validate:puzzles` for a sample shortest route and the design note for every map.

## How the season works

The season has four weeks, each running from Monday to Sunday. Every weekday has a theme, so players know what kind of puzzle is coming without seeing the map.

Judges score entries from December 9 to 17 UTC. The earlier schedule saved every Hard and Expert map for December 21 or later, after judging. The new schedule shows One-Way on December 9, Rush Hour on December 11, Hard on December 12 and Expert on December 13. A test checks that both twists and an Expert map stay in that window.

Four maps with at least two spare moves were removed: Along the line, Across the yard, Two bridges and The long way home.

## Calendar

"Best / budget" is the fewest moves needed, then the moves allowed. "No twist" is the fewest moves needed if every line ran both ways and never closed.

| Date | # | Title | Difficulty | Best / budget | No twist |
| --- | --- | --- | --- | --- | --- |
| Mon Dec 7 | 001 | The Market temptation | Medium | 6/6 | |
| Tue Dec 8 | 002 | Cross-town | Easy | 5/6 | |
| Wed Dec 9 | 003 | Against traffic | Hard | 7/7 | 6 |
| Thu Dec 10 | 004 | Bridge market | Medium | 6/6 | |
| Fri Dec 11 | 005 | Beat the jam | Hard | 7/7 | 6 |
| Sat Dec 12 | 006 | Fork in the road | Hard | 7/7 | |
| Sun Dec 13 | 007 | Double back | Expert | 8/8 | |
| Mon Dec 14 | 008 | Park and ride | Easy | 5/6 | |
| Tue Dec 15 | 009 | End of the line | Easy | 5/6 | |
| Wed Dec 16 | 010 | No way back | Hard | 7/7 | 6 |
| Thu Dec 17 | 011 | Last connection | Medium | 6/6 | |
| Fri Dec 18 | 012 | Last call for Clinic | Hard | 7/7 | 5 |
| Sat Dec 19 | 013 | Bridge toll | Hard | 7/7 | |
| Sun Dec 20 | 014 | No spare seat | Expert | 8/8 | |
| Mon Dec 21 | 015 | One more transfer | Easy | 5/6 | |
| Tue Dec 22 | 016 | Return ticket | Medium | 6/6 | |
| Wed Dec 23 | 017 | Uphill only | Expert | 8/8 | 7 |
| Thu Dec 24 | 018 | Hillside switchback | Expert | 8/8 | |
| Fri Dec 25 | 019 | Depot shutdown | Expert | 8/8 | 6 |
| Sat Dec 26 | 020 | Platform change | Hard | 7/7 | |
| Sun Dec 27 | 021 | Depot decoy | Expert | 8/8 | |
| Mon Dec 28 | 022 | Three corners | Easy | 5/6 | |
| Tue Dec 29 | 023 | Branch office | Medium | 6/6 | |
| Wed Dec 30 | 024 | The long loop | Expert | 8/8 | 6 |
| Thu Dec 31 | 025 | Clinic loop | Expert | 8/8 | |
| Fri Jan 1 | 026 | Final boarding | Expert | 8/8 | 6 |
| Sat Jan 2 | 027 | Last bus east | Hard | 7/7 | |
| Sun Jan 3 | 028 | Final transfer | Expert | 8/8 | |

## The opening map

The first version was meant to make Market a tempting mistake. The solver found the opposite: starting at Market took 5 moves, while starting at Junction took 7. In the redrawn map, Junction takes 6 moves and Market takes 7, which is over the budget. The original map is still used in tests.

## How the harder maps were chosen

A computer search suggested networks for the 18 four-errand maps. The final maps were chosen by reviewing those results, and then given titles, layouts and places in the season. Tests require each map to have:

- no spare moves
- at least one first move that can win and one that cannot

For one-way and rush-hour maps, the twist must also make the shortest route longer. Lines do not cross on these eight maps, so arrows and countdowns never overlap.

## Conductor's Run

`src/shared/levels.ts` contains 30 levels in five chapters. `scripts/find-levels.ts 2026` found and selected the networks. Their titles and chapters were added afterwards.

Difficulty is based on the chance that random legal moves win within the budget. It is a consistent measure, but **not proof of how hard people will find each level**. The score is the negative base-2 logarithm of that chance, so one extra point halves the odds. It rises from 3.5 on level 1 to 18.1 on level 30.

Tests use the game's own rules, not the search script, to check that:

- the chance of winning at random falls at every level
- the shortest route never gets shorter, going from 4 to 14 moves
- levels 1 and 2 have one spare move, and the rest have none
- every level has a first move that can win and one that cannot
- from level 7, always going to a nearest unfinished errand cannot win, even when ties are broken in the best way
- each type of twist in a level makes the shortest route longer
- lines never cross and only join neighbouring stops

## Checks

1. `npm run validate:puzzles` checks each map and prints a shortest route.
2. `npm test` compares the solver with separate searches of all legal play and checks the levels, the schedule, themes, twists and first moves. It also checks that lines do not pass through other stops.
3. `npm run test:browser` completes every map using the real controls and checks phone and desktop layouts.
4. Five first-time players still need to test the game. Do not describe the difficulty as player-tested until their sessions are recorded in `PLAYTEST.md`.
