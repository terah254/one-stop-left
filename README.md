# One Stop Left

**A new matatu route puzzle every day, with a new twist through the week.**

One Stop Left is an untimed daily route puzzle for Reddit, inspired by Nairobi's matatu culture. Plan a route, finish every errand, then see which lines other riders used. The maps are fictional, not real transport advice.

## Play

1. You start at **Terminus**. Tap a glowing stop to ride there. **Each line costs one move.**
2. Visit every **★ errand** in any order before you run out of moves. You do not need to return to Terminus.
3. **Arrow lines** only run one way. **Numbered lines** close after that many moves, and Undo reopens them.
4. Earn up to three stars: finish, use the shortest route, and never use Undo or Retry.

Practice teaches the first tap. **Exact Route mode** cuts the budget to the minimum and hides the hints.

## The week

| Day | Theme |
| --- | --- |
| Mon | Monday Commute |
| Tue | Transfer Tuesday |
| Wed | **One-Way Wednesday**: arrow lines run one way |
| Thu | Long-Haul Thursday |
| Fri | **Rush-Hour Friday**: lines close during your ride |
| Sat | Full-House Saturday: four errands, no spare moves |
| Sun | Sunday Showdown: the toughest map of the week |

## Conductor's Run: 30 levels

These levels are separate from the daily routes and can be played at any time. Finish one to unlock the next.

| Levels | Chapter | What's new |
| --- | --- | --- |
| 1–6 | First Gear | Route planning on 9 stops |
| 7–12 | One Way | Arrow lines; always going to the nearest errand no longer works |
| 13–18 | Rush Hour | Closing lines on 12 stops |
| 19–24 | Crosstown | Arrows and closing lines together, with 5 errands |
| 25–30 | Last Matatu | 16 stops, 6 errands and up to 14 moves |

Difficulty rises at every step. Tests check that random legal moves are less likely to win each level than the one before, and that the shortest route never gets shorter. Levels 1 and 2 allow one spare move. The rest allow none.

## Made for Reddit

- **Where everyone rode:** after you win, a map shows the share of riders who used each line and names your rarest one. The server sends it only after checking a winning route, so it cannot spoil the puzzle early.
- **A post for each day:** every daily post keeps its own route and comments, with a pinned discussion prompt. The main post always opens today's route.
- **Spoiler-free sharing:** share an emoji pattern with no stop names. Nothing is posted for you.
- **Streaks and a season ticket:** signed-in players build a daily streak. Everyone can replay past routes for stars. Future routes stay locked.
- **Guest support:** the code lets guests play and saves their progress on the device. This has not been confirmed on Reddit (see below).

## Deployment status

Version **0.0.2** was uploaded and installed in **r/one_stop_left_dev** on December 1, 2026. The subreddit was made public after this install, and the main post page now opens without logging in. The main post uses 0.0.2 when the owner is logged in, and the owner reported no issues with the game on December 1. **The game area was empty in a logged-out check**, and the cause is not known. No test from another account has been recorded. The app has **not** been sent for publishing review.

| Link | Status |
| --- | --- |
| Source repository | https://github.com/terah254/one-stop-left |
| Devvit app listing | https://developers.reddit.com/apps/one-stop-left |
| Public test subreddit | https://www.reddit.com/r/one_stop_left_dev/ |
| Main playable post | https://www.reddit.com/r/one_stop_left_dev/comments/1y49g7g/one_stop_left_three_errands_six_moves_one_matatu/ |
| Access from another account | **Not tested yet** |

Local tests do not prove that Reddit features work. Redis, daily posts, the pinned comment, sharing and expanded view still need testing on Reddit. See [SUBMISSION.md](SUBMISSION.md), [docs/VERIFICATION.md](docs/VERIFICATION.md) and [docs/PLAYTEST.md](docs/PLAYTEST.md).

## Setup

This project is based on Reddit's [Devvit Web React starter](https://github.com/reddit/devvit-template-react). It uses React 19, TypeScript, Vite, Hono and Devvit 0.15.4, with Hono REST endpoints rather than tRPC.

Use **Node 24.18+**.

```sh
npm ci
npx playwright install chromium
npm run verify
```

`verify` runs type checks, lint, unit tests, puzzle checks, browser tests and the production build.

### Local preview

```sh
npm run preview:local
```

Open the printed URL followed by `/game.html` or `/splash.html`. The preview does not connect to Reddit. These options only work in the preview:

- `/game.html?date=2026-12-07`: opening route
- `/game.html?date=2026-12-09`: first one-way route
- `/game.html?date=2026-12-11`: first rush-hour route
- `/game.html?date=2027-01-03`: final Expert route
- `/game.html?server`: use API responses, for browser tests

Never present the local preview as the game running on Reddit.

## Run on Reddit

See the current [quickstart](https://developers.reddit.com/docs/quickstart), [CLI guide](https://developers.reddit.com/docs/guides/tools/devvit_cli) and [playtest guide](https://developers.reddit.com/docs/guides/tools/playtest).

1. Log in with `npm run login`, then check the account with `npx devvit whoami`.
2. Use a **public** subreddit that you moderate and that has **fewer than 200 members**.
3. Upload and install the app:

   ```sh
   npm run deploy
   npx devvit install one_stop_left_dev
   ```

4. The first install creates the main post. Moderators can make another from the subreddit menu with **Create One Stop Left**.
5. From December 7, the scheduled task creates a post each day and tries to pin a comment on it. It runs at one minute past every hour.
6. Test the main post on mobile and desktop, then from an account that is not a developer or moderator. Do not use a `?playtest=` link.
7. Record the installed version and results in `SUBMISSION.md`. Keep the post available until **2026-12-17 02:00 UTC / 05:00 EAT**.

**Do not run `devvit publish` during the hackathon.** The organizers ask entrants to upload and playtest without submitting the app for review.

## Daily schedule and saved data

- Routes change at **00:00 UTC** (03:00 EAT). An open ride stays on screen until the player chooses the new route.
- **28 routes run from December 7, 2026 to January 3, 2027**, with no repeats. Before launch, the first route is labelled as a preview. After the last day, every route stays open in the season ticket.
- Redis records each date before its post is created, so each day gets at most one post. If Reddit rejects a post, the next hourly run tries again.
- Rides save on the device. Signed-in rides also save to Redis for 30 days. Daily totals, stars and streaks expire after 90 days without an update.
- The server replays every submitted route against the rules. Each signed-in player counts once per day, using their first recorded finish. Logged-out rides are not counted.
- Undo and Retry counts come from the player's device, so the third star is for fun and not a secure competitive score.
- Only finishing today's route extends a streak. Archive rides earn stars.
- Unfinished level rides save only on the device. Signed-in players' level stars also save to Redis after the server checks the winning route. Levels do not affect daily streaks.
- The level order is locked in the game, but the server does not enforce it.

## How the maps are made and checked

The three-errand daily maps were drawn from scratch. A computer search suggested networks for the four-errand daily maps, and the final set was chosen for misleading first moves, variety and clear layouts. `scripts/find-levels.ts` found and selected the 30 level networks using fixed rules and seed 2026. The titles and chapters were added afterwards. No maps are generated while you play.

`src/shared/solver.ts` uses breadth-first search over the current stop, finished errands and, while lines can still close, moves used. Tests also check that:

- a separate search of all legal positions gives the same shortest length as the solver
- levels get harder at every step, and each type of twist in a level makes its best route longer
- each of the 18 Hard and Expert daily maps has no spare moves and at least one losing first move
- each one-way or rush-hour twist makes the shortest route longer than it would be without the twist
- both twists and an Expert map appear during judging

Run `npm run validate:puzzles` to see the solutions. The [puzzle review](docs/PUZZLES.md) also contains spoilers.

## Project structure

- `src/client/game.tsx`: loading, saving and the main game screen
- `src/client/components/`: map, result card, community map, season ticket and avatar
- `src/client/splash.tsx`: feed view showing the day's actual map
- `src/server/routes/`: game API, hourly post task, install trigger and moderator menu
- `src/server/core/`: community totals, streaks and post creation
- `src/shared/`: game rules, puzzles, solver and shared data types
- `tests/`: browser tests
- `docs/`: rules review, puzzle review, playtest plan and test records

## Rights and credits

The maps, layout, text, CSS/SVG artwork and code-made sound effects were created for this project. It uses system fonts and has no downloaded artwork, music, photos or real operator branding. The starter's BSD-3-Clause notice is in `LICENSE`. See [ASSETS.md](ASSETS.md) for details.

This project was developed with AI coding assistance from the entrant's game brief. The game does not use AI while it runs. No player study or engagement results are claimed.
