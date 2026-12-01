# One Stop Left — submission kit

## Title and one-line pitch

**One Stop Left**

**A new matatu route puzzle every day, with a new twist through the week.**

## English project description

### Inspiration

Which errand should you do first? One Stop Left turns that everyday question into a daily puzzle inspired by Nairobi's matatu culture. The nearest errand is often the wrong place to start.

### How to play

Guide a conductor from stop to stop and finish every errand before you run out of moves. Each line costs one move, and there is no timer. Earn one star for finishing, one for using the shortest route, and one for never using Undo or Retry. The puzzle and its controls are designed to fit on one phone screen. A short practice route teaches the first tap, and Exact Route mode removes spare moves and hints.

### A fresh daily route

The season has 28 different routes, and every weekday has its own theme. On **One-Way Wednesday**, arrow lines only run in one direction. On **Rush-Hour Friday**, lines count down and close while you ride. Saturday has four errands and no spare moves, and Sunday is the toughest map of the week. Each twist changes the best answer: our tests check that every one-way and rush-hour map has a longer shortest route than the same map without its twist. Missed a day? The season ticket keeps past routes open and shows which themes are coming next.

### 30 levels that keep getting harder

The **Conductor's Run** is ready to play at any time. It starts with small maps, then adds arrow lines, closing lines and finally both together on a 16-stop network with six errands. From level 7, always going to the nearest errand never works. We also measured the difficulty: random legal moves are less likely to win each level than the one before, falling from about 1 in 11 on level 1 to about 1 in 280,000 on level 30.

### Made for Reddit

After you win, **Where everyone rode** shows how many riders used each line and names your rarest one. It gives the comments something specific to discuss: who found the unusual route, and which line fooled people? The server checks a winning route before sending this map, so it cannot spoil the puzzle early.

The app is built to create a post for each day, keeping that day's route, comments and discussion prompt together. The feed shows the day's real map before you tap. You can share an emoji result with no stop names and build a daily streak. The game never posts or comments from your account.

### How it was built

We used Devvit Web, React, TypeScript, Hono, Redis and Devvit's scheduler. The same rules run in the game, on the server and in the tests. The server replays each submitted route and counts each signed-in player once per route. The solver tracks your stop, finished errands and, on rush-hour maps, the number of moves used. Separate searches confirm its answers. A computer search suggested networks for the harder daily maps, and we chose the final set. For the 30 levels, a search script found and selected the networks using fixed difficulty rules, and separate tests check the results. The SVG artwork and short sound effects are made in code, and sound is off until you turn it on. The game supports keyboards, screen readers, dark mode and reduced motion.

### The hardest design problem

Our first map taught the wrong lesson. The nearest errand was meant to be a trap, but our solver showed it was the best first move. We redrew the map so that the obvious start now takes one move too many. We then held the twists to the same standard: if the arrows or closing lines did not make the best route longer, the map did not make the season.

This project was developed with AI coding assistance from the entrant's game brief.

---

**Stop copying here. The rest of this file is for the entrant only.** On December 1, the owner reported no issues with the game. A test from another account and the five-player test are not recorded, so do not claim them. Do not say that the game works while logged out: its area was empty in the only logged-out check.

## Required live URLs — replace after deployment

| Field | Value |
| --- | --- |
| Devvit app listing | https://developers.reddit.com/apps/one-stop-left |
| Public test subreddit | https://www.reddit.com/r/one_stop_left_dev/ is public. The post page was checked while logged out after the change. It had 2 members on November 24. |
| Exact public playable Reddit post | https://www.reddit.com/r/one_stop_left_dev/comments/1y49g7g/one_stop_left_three_errands_six_moves_one_matatu/ |
| Installed version | 0.0.2, installed December 1, 2026. The main post uses this version, and the owner reported no issues with the game that day. The game area was empty in a logged-out check. Still test it with a logged-in account that is not a moderator. |
| Independent account verification | **PENDING — account outside the development team** |
| Optional public source repository | https://github.com/terah254/one-stop-left |
| Optional public video | **PENDING RECORDING / UPLOAD** |

Do not submit placeholders.

## Optional demo — 50-second shot list and voiceover

Record real gameplay on the **public Reddit post** after uploading the current build. Route #001 is available as a preview now and runs on December 7. One-Way opens on December 9 at 00:00 UTC, only two hours before submissions close, and Rush Hour opens on December 11. To show both twists on Reddit before then, play the levels: arrows start at level 7 and closing lines at level 13. Label any clip from the local preview clearly.

| Time | Shot | Voiceover |
| --- | --- | --- |
| 0–6s | Show the real map in the Reddit feed, then tap **Ride this route**. | “This is One Stop Left, a new matatu puzzle every day on Reddit.” |
| 6–14s | On #001, go to Market first and run out of moves. | “Market is right there. It's also a trap.” |
| 14–28s | Retry: Junction, Library, Junction, Market, Depot, Clinic. | “Clear the Library first, then cross town. Three errands in exactly six moves.” |
| 28–40s | Show the stars, emoji result and real community map. | “Now see where everyone rode, and which of your lines was the rarest.” |
| 40–50s | Open a level with arrows and closing lines (19 or later), then show the level list. | “Lines can run one way or close as you ride. Play a new route each day, plus 30 levels that keep getting harder.” |

Show only real results. The community map needs at least two signed-in finishers, so ask testers to play before you record. Do not change the live game's date for judges.

Public video URL: **[PENDING]**. Rules say video is optional, should be under one minute, and if supplied must be public on YouTube, Vimeo, Facebook Video or Youku.

## Final checklist

### Formal fields and access

- [x] Registered; Devpost draft exists (reported by entrant).
- [x] Root README describes game, controls and setup.
- [x] English description and title drafted above.
- [ ] Confirm personal/team eligibility against official rules; original project, not a port.
- [x] Registered slug `one-stop-left`.
- [x] Upload version 0.0.2 and install it in r/one_stop_left_dev (December 1, 2026).
- [x] Check that the main Reddit post uses version 0.0.2 (confirmed from the frame address in the owner's account).
- [x] Owner's game check: no issues reported on December 1. Results for individual steps were not recorded.
- [ ] Check that progress appears on a second device using the same account.
- [ ] Ask the organizers whether judges will be logged in to Reddit.
- [ ] On December 7, check that the first daily post and its pinned comment appear.
- [x] Supply actual app listing URL.
- [x] Supply actual public subreddit URL and exact playable post URL.
- [x] Make the subreddit public, then open the post page while logged out.
- [x] Check that the subreddit has fewer than 200 members (2 when last checked, after it became public).
- [ ] Verify a non-team, non-moderator account can open the normal permalink and play without developer help.
- [ ] Verify mobile Reddit and desktop Reddit, launch, save/refresh and result discussion.
- [ ] Complete all remaining required fields in the actual Devpost form.
- [ ] Keep app and playable post free and accessible through **December 17, 2026 at 05:00 EAT**.
- [ ] Owner completes final Devpost submission by internal target **December 7**; official cutoff **December 9 at 05:00 EAT**.

### Quality and optional materials

- [ ] Recruit five first-time mobile players; record real observations and fix the biggest onboarding problems.
- [ ] Review `docs/VERIFICATION.md`; resolve remaining live-only checks.
- [ ] Record/upload the optional 45–55 second demo and replace its link.
- [ ] Add genuine gameplay screenshots, including a mobile map and result card.
- [x] Public repository linked: https://github.com/terah254/one-stop-left
- [ ] Verify rights to all final assets and video/audio; retain starter license.
- [ ] Optional feedback survey, one form per entrant, by the same deadline.
- [ ] **Do not send the app for publishing review until after the hackathon.**
- [ ] Recheck official rules for updates before submission.

### Organizer recommendations versus rules

Rules govern. The overview's abbreviated list omits the formally required text description and README. The overview emphasizes judging the demo link; the rules allow judges to rely solely on submitted materials, so make both the public game and description strong. Public repo and video are optional. The rules also allow a private admin-approved subreddit, but our acceptance test is a public post in a public subreddit under 200 members. The overview asks entrants to delay app publishing review; an uploaded, unpublished app qualifies. See `docs/RULES.md` for scoring language and source links.

## Optional Developer Platform feedback survey draft

**Scope:** Genuine setup and build observations only. The draft does not make claims about how the game runs on Reddit. Before sending it, update its last paragraph with your own Reddit test results.

“I built a TypeScript daily route puzzle from `reddit/devvit-template-react`, using Devvit 0.15.4 on Windows PowerShell and Node 24.21.0.

1. Reproduction: clone the current React template, install dependencies and run `npm run lint` on Windows. Its single-quoted glob is passed literally, producing `No files matching the pattern \"'src/**/*.{ts,tsx}'\"`. Changing the package script to use escaped double quotes fixes the command. Suggest shipping a cross-platform script or `eslint src`.

2. Documentation/entrypoint guidance: the hackathon overview explicitly asks entrants to upload/playtest rather than submit for publishing review, while the general quickstart ends with a launch/publish instruction. The starter includes a `launch` script that chains upload and publish. Suggest a hackathon-specific quickstart with clearly separated `upload`, `install`, `playtest` and later `publish` steps.

3. Public judge access: playtest documentation says the automatically created subreddit is private. The competition emphasizes public demo access. Suggest an explicit visibility checklist in the hackathon deployment guide and an outside-account permalink check.

The `(current stop, errand mask)` game logic and local browser tests are working independently of the platform. I still need to test the installed game, Redis persistence and navigation on real Reddit clients; I have not inferred those results from local mocks.”

Feedback is judged on completeness, viability and potential impact. There are **five $200 awards**. Submit only observations still accurate after completing deployment; append reproducible live findings if any. Use the survey linked from the official overview/rules, not an invented URL.
