# Verification ledger

## Local checks

Verified November 23, 2026 (Node 24.21.0, Windows):

- `npm run build`: passed after removing an invalid CSS import.
- `npm run type-check`: passed after enabling TypeScript relative-import rewriting and Node types for rule tests.
- `npm test`: 13 tests passed, including all authored maps and independent exhaustive path enumeration.
- `npm run validate:puzzles`: all 14 scheduled maps plus original-map regression valid; coverage December 7–20 UTC.
- `npm run lint`: passed after fixing the starter's Windows quoting issue and marking Node test registration promises explicitly.
- `npm run test:browser`: **8 passed** in Chromium 159. All 14 maps won using rendered controls; mobile loss/retry/undo/win/share/refresh; practice; keyboard-only completion and focus; all maps at 320/390/1280px in light/dark with reduced-motion preference; no horizontal overflow or overlapping stop hitboxes; mocked API failure recovery, save order, expired saves and unavailable storage; midnight keeps old session and opens a clean new day.
- Screenshots reviewed: 320px light, 390px dark and 1280px desktop. Files generated under `test-results/`.
- Initial keyboard test incorrectly waited for `:focus` while focus was between the page and browser chrome. Fixed the test's inspection (using `document.activeElement`), then the complete browser suite passed. This was a test harness issue, not a claimed game fix.
- `npm audit --omit=dev`: **0 vulnerabilities** after moving the CLI to devDependencies per official guidance. The full installation still reports 14 advisories in development tooling; do not force-upgrade Devvit across major versions to silence them.

Browser API responses are mocked for error/save/rollover cases. These results do not verify real Devvit services.

### Polish follow-up

After adding the original matatu mark, move punches, route history, traveled lines and score receipt:

- Build, type checks and lint passed.
- All 8 browser tests passed again, including every map and both color schemes.
- Added checks for automatic result focus, the shortest-route stamp, successful clipboard copying and the blocked-clipboard fallback.
- Visually reviewed the 390px dark map and the mobile result receipt. `test-results/result-mobile.png` is a local UI capture, not a Reddit deployment screenshot.
- The 13 rule tests remain applicable; the rules, solver and schedule were unchanged by this polish pass.
- November 24: added a ninth browser regression proving hover/press never moves stop hit targets; all 9 browser tests passed.

### Challenge-run follow-up

Verified November 26, 2026:

- Added 10 original Hard/Expert maps, extending unique daily content to 24 maps through December 30.
- Every new map has four errands, an exact seven- or eight-move optimum, and at least one first move that cannot finish within budget.
- `npm run type-check`, `npm run lint`, `npm run build`, and `npm run validate:puzzles` passed.
- `npm test`: **14 passed**, including exhaustive legal-path enumeration and challenge trap checks.
- `npm run test:browser`: **9 passed**. All 24 maps were completed through rendered controls and fit without overflow or overlapping stop targets at 320, 390 and 1280 px in light/dark themes.

### Visual refresh follow-up

Verified November 26, 2026:

- Added a circular remaining-moves gauge, clearer `GO` markers, four-color errand cards, animated active routes/stops, ticket notches, a stronger result receipt and a wider desktop game sheet.
- Confirmed the Expert four-errand layout visually at 390 px and the opening map at 1280 px.
- Reduced-motion mode disables the new pulses and route animation.
- Type checks, lint, build, 14 unit/solver tests and all 9 browser tests passed after the refresh.

### Avatar and Exact Route follow-up

Verified November 26, 2026:

- Added an original inline-SVG conductor avatar that transitions between the current and destination stops without intercepting map input.
- Added optional Exact Route mode: the move budget becomes the BFS minimum, visual `GO` markers and active-line hints are hidden, and the mode locks after the first ride.
- Keyboard focus reaches the mode control before the map; station buttons retain their full accessible connection descriptions.
- Type checks, lint, build, 14 unit/solver tests and all 10 browser scenarios passed.

### Weekly themes, community features and 30 levels

Verified November 29, 2026 with `npm run verify` (exit code 0). Earlier sections describe older builds. No code changed between this run and the commit.

- Type checks and the production build passed. Lint had no warnings.
- `npm test`: **30 passed**. Tests cover one-way and closing lines, stars, streak calculations, saved-data checks, the schedule and all 30 levels. The level tests check that difficulty rises at every step without using the search script.
- `npm run validate:puzzles`: all 28 daily maps (December 7, 2026 to January 3, 2027) and 30 levels are valid.
- `npm run test:browser`: **22 passed**.
  - All 28 daily maps and all 30 levels were won using the real controls. The levels were played in order from 1 to 30.
  - All 58 maps passed layout checks at 320, 390 and 1280 px in light and dark mode. The checks cover sideways scrolling, overlapping or small stops, cut-off names, and badges covering stops or names.
  - On a 390×844 screen, the map and buttons fit without scrolling on four daily routes and levels 1, 18 and 30.
- Earlier runs had test failures: two time limits, one wrong badge order and one heading search that matched two headings. The tests were corrected, and the final full run passed.
- A code review found that large maps were solved repeatedly after a win. The solver now skips repeated positions and remembers each map's shortest length. This has not been timed on a phone.

The browser tests use mock server responses. **These features have not been tested on Reddit:** Redis totals, stars and streaks, the rider map, hourly daily posts, pinned comments, sharing, the login prompt and the server's route checks. Version 0.0.2, installed on December 1, includes them, but they still need testing there.

## Real Reddit — PARTIALLY VERIFIED

Verified November 24, 2026, as u/Late-Towel-5495:

- [x] App registered and uploaded — slug `one-stop-left`, version 0.0.1, 1 install. https://developers.reddit.com/apps/one-stop-left
- [x] Public test subreddit. The owner later made it public, and the main post page opened while logged out. **The game did not load in that check.** Reddit marked the post as `customPost`, but its media area was empty and no game frame was found. The cause is unknown. Reddit's `subreddit_type` field later showed `public`, with 2 members.
- [x] The main post uses version 0.0.2 for u/Late-Towel-5495, who moderates the subreddit. It contained a 413×512 frame for `splash.html` from the app's `0-0-2` web address, so an existing post can use the new version.
- [ ] Starting the game. **Test inconclusive:** the in-app browser could not read the game frame or take a screenshot. After focusing the frame and pressing Tab and Enter, it still showed `splash.html`. The keys may not have reached the game, or the button may not work. A 60-second check of the app logs showed nothing, not even a connection message, so it does not rule out errors. This automated check did not test playing, saving or sharing.
- [x] **Owner's report, December 1:** "There are no issue in the game." This was the owner's reply after being asked to play the Reddit post, finish a route, reopen it, share and try the levels. The owner did not list results for each step, so the individual items below stay unticked. No result from a second account or second device was reported.
- **Correction, December 1:** r/one_stop_left_dev was private until that change. A logged-out browser showed "r/one_stop_left_dev is private" instead of the post. The November 24 check used `over18`, which only shows whether a subreddit is marked adult. It also missed a 403 error from a logged-out request. The count of 2 members came from the same response and was correct then.
- [x] Version 0.0.2 uploaded from commit `69109ab` and installed on December 1. `devvit list installs` shows `one-stop-left (v0.0.2)`. The game has not been confirmed to load in a Reddit post.
- [x] App installed — install count 1.
- [x] Interactive Post created and public permalink recorded — https://www.reddit.com/r/one_stop_left_dev/comments/1y49g7g/one_stop_left_three_errands_six_moves_one_matatu/
- [ ] Inline launch → expanded game
- [ ] Authenticated context and server UTC date
- [ ] Redis persistence after refresh/update
- [ ] Guest/no-account flow where supported by Reddit
- [ ] `navigateTo` opens this post's discussion on mobile/desktop
- [ ] Reddit light/dark settings (OS preference emulation is not enough)
- [ ] Independent account outside development team opens and completes game
- [ ] Five first-time mobile playtests

The permalink opened as a Reddit post page in the owner's signed-in browser. That is **not** proof that the game is playable from an outside account, and no independent-account or mobile playtest result is claimed. The owner's earlier blocker (`npx devvit whoami` reporting no account) is resolved; the CLI now reports u/Late-Towel-5495.

## Honest acceptance threshold

“Someone can open the public Reddit post and play without my help” remains **unmet until the live post and independent-account check above pass**. A successful local build, API mock or screenshot does not satisfy this.
