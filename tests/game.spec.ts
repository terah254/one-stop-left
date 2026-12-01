import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Puzzle } from '../src/shared/game';
import { levels } from '../src/shared/levels';
import { dateFor, puzzles, themeFor } from '../src/shared/puzzles';
import { solve } from '../src/shared/solver';

const routeNames = (p: Puzzle) =>
  solve(p)!
    .slice(1)
    .map((id) => p.stops.find((s) => s.id === id)!.name);
const levelTab = (page: Page) =>
  page.getByRole('button', { name: '30 levels', exact: true });
const levelButton = (page: Page, level: number) =>
  page.getByRole('button', { name: new RegExp(`^Level ${level},`) });
/** Saves one star on every level so the whole run is unlocked. */
const unlockAll = (page: Page) =>
  page.addInitScript(
    (stars) => localStorage.setItem('osl:v2:local:levels', stars),
    JSON.stringify(Object.fromEntries(levels.map((p) => [p.id, 1])))
  );
/** Fails if the page scrolls sideways, stops overlap or a badge hides a stop. */
const checkLayout = async (page: Page, label: string) => {
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth)
      found.push('page scrolls sideways');
    const boxes = (selector: string) =>
      [...document.querySelectorAll(selector)].map((el) => ({
        text: el.textContent,
        box: el.getBoundingClientRect(),
      }));
    const stops = boxes('.stop');
    for (const [i, a] of stops.entries()) {
      if (a.box.width < 44 || a.box.height < 44)
        found.push(`${a.text} is too small`);
      for (const b of stops.slice(i + 1))
        if (
          a.box.right > b.box.left &&
          b.box.right > a.box.left &&
          a.box.bottom > b.box.top &&
          b.box.bottom > a.box.top
        )
          found.push(`${a.text} overlaps ${b.text}`);
    }
    const map = document.querySelector('.map')!.getBoundingClientRect();
    const solid = boxes('.map .stop-label, .map .station-icon');
    for (const { text, box } of solid)
      if (
        box.left < map.left ||
        box.right > map.right ||
        box.top < map.top ||
        box.bottom > map.bottom
      )
        found.push(`${text} is cut off`);
    const badges = boxes('.map .closure circle, .map .one-way circle');
    for (const badge of badges) {
      const x = badge.box.left + badge.box.width / 2;
      const y = badge.box.top + badge.box.height / 2;
      const radius = (12 / 360) * map.width;
      for (const { text, box } of solid) {
        const dx = x - Math.max(box.left, Math.min(x, box.right));
        const dy = y - Math.max(box.top, Math.min(y, box.bottom));
        if (Math.hypot(dx, dy) < radius - 0.5)
          found.push(`a badge touches ${text || 'a stop'}`);
      }
    }
    for (const { text, box } of boxes('.errands li'))
      if (box.right > window.innerWidth) found.push(`${text} is cut off`);
    for (const item of document.querySelectorAll('.errands li'))
      if (item.scrollWidth > item.clientWidth)
        found.push(`${item.textContent} does not fit`);
    return found;
  });
  expect(problems, label).toEqual([]);
};
const checkEveryScreen = async (page: Page, label: string) => {
  for (const width of [320, 390, 1280])
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await checkLayout(page, `${label}, ${width}px, ${colorScheme}`);
    }
};

const stop = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name}\\.`) });
const ride = async (page: Page, names: string[]) => {
  for (const name of names) await stop(page, name).click();
};
const solution = (index: number) => routeNames(puzzles[index]!);
const undo = (page: Page) => page.getByRole('button', { name: 'Undo' });
const retry = (page: Page) => page.getByRole('button', { name: 'Retry' });
const movesLeft = (page: Page) => page.locator('.moves strong');
const opening = [
  'Junction',
  'Library',
  'Junction',
  'Market',
  'Depot',
  'Clinic',
];

test('loss, retry, win, undo, refresh, stars and spoiler-free sharing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/game.html?date=2026-12-07');
  await stop(page, 'Clinic').click();
  await expect(page.getByText('No direct connection.')).toBeVisible();
  await expect(movesLeft(page)).toHaveText('6');
  await ride(page, [
    'Market',
    'Terminus',
    'Market',
    'Terminus',
    'Market',
    'Terminus',
  ]);
  await expect(
    page.getByRole('heading', { name: 'One detour too many.' })
  ).toBeVisible();
  await retry(page).click();
  await ride(page, opening);
  await expect(
    page.getByRole('region', { name: 'Your completed ride' })
  ).toBeFocused();
  await expect(
    page.getByText('6/6 moves · Shortest possible: 6')
  ).toBeVisible();
  // The retry costs the third star.
  await expect(page.locator('.goals .met')).toHaveCount(2);

  await undo(page).click();
  await expect(movesLeft(page)).toHaveText('1');
  await expect(page.locator('.errands .done')).toHaveCount(2);
  await expect(page.locator('.result')).toHaveCount(0);
  await stop(page, 'Clinic').click();
  await page.reload();
  await expect(page.locator('.goals .met')).toHaveCount(2);

  const text = page.locator('#share');
  await expect(text).toHaveValue(/🚐🟨🟩🟨🟩🟨🟩 ⭐⭐/u);
  await expect(text).not.toHaveValue(/Junction|Market|Clinic|Library|Depot/);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy result' }).click();
  await expect(page.getByText('Copied!', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    'All 3 errands in 6 moves'
  );
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('Blocked')) },
    });
  });
  await page.getByRole('button', { name: 'Copy result' }).click();
  await expect(
    page.getByText('Select the result text above and copy it.')
  ).toBeVisible();
});

test('a clean shortest ride earns three stars and stamps the season ticket', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-07');
  await ride(page, opening);
  await expect(
    page.getByRole('heading', { name: 'Perfect ride, conductor!' })
  ).toBeVisible();
  await expect(page.locator('.goals .met')).toHaveCount(3);
  await expect(
    page.getByRole('button', { name: /^Route 001.*3 of 3 stars/ })
  ).toBeVisible();
  // Replaying worse never lowers the stamp.
  await retry(page).click();
  await ride(page, opening);
  await expect(page.locator('.goals .met')).toHaveCount(2);
  await page.reload();
  await expect(
    page.getByRole('button', { name: /^Route 001.*3 of 3 stars/ })
  ).toBeVisible();
});

test('the season ticket opens past routes, locks future ones and returns', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-09');
  await expect(
    page.getByRole('heading', { name: 'Against traffic' })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Route 004.*Not open yet/ })
  ).toBeDisabled();
  await page.getByRole('button', { name: /^Route 001/ }).click();
  await expect(
    page.getByRole('heading', { name: 'The Market temptation' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Open today’s puzzle' }).click();
  await expect(
    page.getByRole('heading', { name: 'Against traffic' })
  ).toBeVisible();
});

test('the archive still works after the final day', async ({ page }) => {
  await page.goto('/game.html?date=2027-01-04');
  await expect(
    page.getByRole('heading', { name: 'Route unavailable' })
  ).toBeVisible();
  await page.getByRole('button', { name: /^Route 028/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Final transfer' })
  ).toBeVisible();
  await levelTab(page).click();
  await expect(
    page.getByRole('heading', { name: levels[0]!.title })
  ).toBeVisible();
});

test('one-way lines explain themselves and block the wrong direction', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-09');
  await expect(page.getByText('Lines with arrows only run one way.')).toBeVisible();
  await expect(page.locator('.map .one-way')).toHaveCount(3);
  await ride(page, ['Junction', 'Market', 'Depot']);
  await expect(
    page.getByText('That line only runs the other way.')
  ).toBeVisible();
  await expect(movesLeft(page)).toHaveText('5');
});

test('rush-hour lines count down, close, and reopen on undo', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-11');
  const badges = page.locator('.map .closure');
  // Badges follow the map's line order: Market–Clinic, then Park–Library.
  await expect(badges).toHaveText(['2', '4']);
  await ride(page, ['Junction', 'Market']);
  await expect(badges).toHaveText(['×', '2']);
  await expect(page.getByText('has closed.', { exact: false })).toBeVisible();
  await stop(page, 'Clinic').click();
  await expect(
    page.getByText('That line has closed for this ride.')
  ).toBeVisible();
  await undo(page).click();
  await expect(badges).toHaveText(['1', '3']);
});

test('practice teaches the first tap and keeps the daily ride', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-07');
  await stop(page, 'Junction').click();
  await page.getByRole('button', { name: 'First ride? Try practice' }).click();
  await expect(
    page.getByText('Tap Market, the connected stop with a star.')
  ).toBeVisible();
  await ride(page, ['Market', 'Library']);
  await expect(
    page.getByText('2/3 moves · Shortest possible: 2')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Play today’s puzzle' }).click();
  await expect(movesLeft(page)).toHaveText('5');
  await expect(page.locator('[aria-current="location"]')).toHaveAccessibleName(
    /^Junction/
  );
});

test('keyboard-only route and visible focus', async ({ page }) => {
  await page.goto('/game.html?date=2026-12-07');
  await expect(page.locator('.stop')).toHaveCount(7);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Sound' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(levelTab(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.stop').first()).toBeFocused();
  expect(
    await page
      .locator('.stop')
      .first()
      .evaluate((el) => getComputedStyle(el).outlineStyle)
  ).toBe('solid');
  for (const name of opening) {
    for (let i = 0; i < 60; i++) {
      const label = await page.evaluate(() =>
        document.activeElement?.getAttribute('aria-label')
      );
      if (label?.startsWith(`${name}.`)) break;
      await page.keyboard.press('Tab');
    }
    await expect(page.locator(':focus')).toHaveAccessibleName(
      new RegExp(`^${name}\\.`)
    );
    await page.keyboard.press('Enter');
  }
  await expect(
    page.getByRole('region', { name: 'Your completed ride' })
  ).toBeFocused();
});

test('hovering and pressing map stops never moves their hit targets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/game.html?date=2026-12-07');
  const market = stop(page, 'Market');
  const before = await market.boundingBox();
  expect(before).not.toBeNull();
  await market.hover();
  expect(await market.boundingBox()).toEqual(before);
  await page.mouse.down();
  expect(await market.boundingBox()).toEqual(before);
  await page.mouse.up();
  await expect(page.locator('[aria-current="location"]')).toHaveAccessibleName(
    /^Market/
  );
});

test('Exact Route mode survives a refresh and the avatar rides between stops', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-08');
  await expect(movesLeft(page)).toHaveText('6');
  const avatar = page.locator('.player-token');
  const before = await avatar.boundingBox();
  const exact = page.getByRole('button', { name: 'Exact Route mode' });
  await exact.click();
  await expect(movesLeft(page)).toHaveText('5');
  await expect(page.locator('.stop.available')).toHaveCount(0);
  await stop(page, 'Clinic').click();
  await expect(exact).toBeDisabled();
  await expect
    .poll(async () => (await avatar.boundingBox())?.y)
    .not.toBe(before!.y);
  await page.reload();
  await expect(exact).toHaveAttribute('aria-pressed', 'true');
  await expect(movesLeft(page)).toHaveText('4');
});

test('the whole puzzle fits on one phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const date of ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-13']) {
    await page.goto(`/game.html?date=${date}`);
    const box = await page.locator('.controls').boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  }
  await unlockAll(page);
  await page.reload();
  await levelTab(page).click();
  for (const level of [1, 18, 30]) {
    await levelButton(page, level).click();
    await expect(
      page.getByRole('heading', {
        name: levels[level - 1]!.title,
        exact: true,
      })
    ).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    const box = await page.locator('.controls').boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  }
});

test('all daily maps fit mobile and desktop in light and dark', async ({
  page,
}) => {
  for (const [i, p] of puzzles.entries()) {
    await page.goto(`/game.html?date=${dateFor(i)}`);
    await expect(
      page.getByRole('heading', { name: p.title, exact: true })
    ).toBeVisible();
    await checkEveryScreen(page, `#${p.id}`);
  }
});

test('all levels fit mobile and desktop in light and dark', async ({
  page,
}) => {
  await unlockAll(page);
  await page.goto('/game.html?date=2026-12-07');
  await levelTab(page).click();
  for (const p of levels) {
    await levelButton(page, p.level!).click();
    await expect(
      page.getByRole('heading', { name: p.title, exact: true })
    ).toBeVisible();
    await checkEveryScreen(page, p.id);
  }
});

test('the full run can be played from level 1 to 30', async ({ page }) => {
  test.setTimeout(240000);
  await page.goto('/game.html?date=2026-12-07');
  await levelTab(page).click();
  for (const p of levels) {
    await expect(
      page.getByRole('heading', { name: p.title, exact: true })
    ).toBeVisible();
    await expect(movesLeft(page)).toHaveText(String(p.budget));
    if (p.level! < levels.length)
      await expect(levelButton(page, p.level! + 1)).toBeDisabled();
    await ride(page, routeNames(p));
    await expect(page.locator('.goals .met')).toHaveCount(3);
    const next = page.getByRole('button', { name: /^Next: level/ });
    if (p.level! < levels.length) await next.click();
    else await expect(next).toHaveCount(0);
  }
  await expect(
    page.getByText('You finished the Conductor’s Run!', { exact: false })
  ).toBeVisible();
  await expect(page.getByText('90/90 ★')).toBeVisible();
});

test('level progress survives a refresh and stays separate from the daily ride', async ({
  page,
}) => {
  await page.goto('/game.html?date=2026-12-07');
  await stop(page, 'Junction').click();
  await levelTab(page).click();
  const first = levels[0]!;
  await ride(page, routeNames(first));
  await expect(page.locator('#share')).toHaveValue(/One Stop Left Level 1/);
  await page.getByRole('button', { name: 'Next: level 2' }).click();
  const [opener] = routeNames(levels[1]!);
  await stop(page, opener!).click();
  await undo(page).click();
  await stop(page, opener!).click();

  await page.getByRole('button', { name: 'Daily route' }).click();
  await expect(movesLeft(page)).toHaveText('5');
  await expect(page.locator('[aria-current="location"]')).toHaveAccessibleName(
    /^Junction/
  );
  await page.reload();
  await expect(movesLeft(page)).toHaveText('5');
  await levelTab(page).click();
  await expect(
    page.getByRole('heading', { name: levels[1]!.title })
  ).toBeVisible();
  await expect(movesLeft(page)).toHaveText(String(levels[1]!.budget - 1));
  await ride(page, routeNames(levels[1]!).slice(1));
  // The undo before the refresh still costs the third star.
  await expect(page.locator('.goals .met')).toHaveCount(2);
  await expect(levelButton(page, 1)).toHaveAccessibleName(/3 of 3 stars/);
});

test('saved levels load from the server and wins are sent for checking', async ({
  page,
}) => {
  const finishes: unknown[] = [];
  const record = { days: {}, levels: { L01: 3, L02: 2 }, streak: 2 };
  await page.route('**/api/init*', (route) =>
    route.fulfill({
      json: {
        date: '2026-12-07',
        today: '2026-12-07',
        player: 'rider',
        canSave: true,
        riders: 8,
        record,
      },
    })
  );
  await page.route('**/api/level-finish', (route) => {
    finishes.push(route.request().postDataJSON());
    return route.fulfill({
      json: {
        community: { riders: 4, perfect: 1, edges: {} },
        record: { ...record, levels: { ...record.levels, L03: 3 } },
      },
    });
  });
  await page.goto('/game.html?server');
  await levelTab(page).click();
  const third = levels[2]!;
  await expect(page.getByRole('heading', { name: third.title })).toBeVisible();
  await expect(levelButton(page, 2)).toHaveAccessibleName(/2 of 3 stars/);
  await ride(page, routeNames(third));
  await expect(page.locator('.community')).toContainText('4 riders finished');
  expect(finishes).toEqual([
    { level: 3, route: solve(third), takebacks: 0 },
  ]);
  // Results from a level never appear on the daily route.
  await page.getByRole('button', { name: 'Daily route' }).click();
  await expect(page.getByText('8 riders finished')).toBeVisible();
  await expect(page.locator('.result')).toHaveCount(0);
});

test('every map is winnable through the rendered controls', async ({
  page,
}) => {
  test.setTimeout(240000);
  await page.goto(`/game.html?date=${dateFor(puzzles.length - 1)}`);
  for (const [i, p] of puzzles.entries()) {
    await page
      .getByRole('button', { name: new RegExp(`^Route ${p.id}`) })
      .click();
    await expect(
      page.getByText(`#${p.id} · ${themeFor(i).name}`, { exact: true })
    ).toBeVisible();
    await ride(page, solution(i));
    await expect(page.locator('.goals .met')).toHaveCount(3);
  }
});

test('the community map appears only after a win', async ({ page }) => {
  const finishes: unknown[] = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/init*', (route) =>
    route.fulfill({
      json: {
        date: '2026-12-07',
        today: '2026-12-07',
        player: 'rider',
        canSave: true,
        riders: 49,
        thread: 'https://www.reddit.com/comments/example/',
        record: { days: {}, streak: 0 },
      },
    })
  );
  await page.route('**/api/progress', (route) =>
    route.fulfill({ json: { ok: true } })
  );
  await page.route('**/api/finish', (route) => {
    finishes.push(route.request().postDataJSON());
    return route.fulfill({
      json: {
        community: {
          riders: 50,
          perfect: 10,
          edges: {
            'J-T': 50,
            'J-L': 50,
            'J-M': 45,
            'D-M': 50,
            'C-D': 50,
            'M-T': 5,
          },
        },
        record: { days: { '2026-12-07': 3 }, streak: 4 },
      },
    });
  });
  await page.goto('/game.html?server');
  await expect(page.getByText('49 riders finished')).toBeVisible();
  await ride(page, opening.slice(0, -1));
  await expect(page.locator('.community')).toHaveCount(0);
  expect(finishes).toEqual([]);
  await stop(page, 'Clinic').click();
  await expect(page.locator('.community')).toContainText('50 riders finished');
  await expect(page.locator('.community')).toContainText('20%');
  await expect(page.locator('.community')).toContainText('used by 90%');
  await expect(page.getByText('4-day streak.', { exact: false })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Share', exact: true })
  ).toBeVisible();
  expect(finishes).toEqual([
    {
      date: '2026-12-07',
      route: ['T', 'J', 'L', 'J', 'M', 'D', 'C'],
      takebacks: 0,
      exact: false,
    },
  ]);
  await undo(page).click();
  await expect(page.locator('.community')).toHaveCount(0);
});

test('session errors recover and cloud saves stay in order', async ({
  page,
}) => {
  let fail = true;
  const saves: { route: string[]; takebacks: number }[] = [];
  await page.route('**/api/init*', (route) =>
    route.fulfill({
      status: fail ? 503 : 200,
      json: { date: '2026-12-07', player: 'test-player', canSave: true },
    })
  );
  await page.route('**/api/progress', async (route) => {
    const { route: path, takebacks } = route.request().postDataJSON();
    saves.push({ route: path, takebacks });
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/game.html?server');
  await expect(
    page.getByRole('heading', { name: 'Route unavailable' })
  ).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Try loading again' }).click();
  await ride(page, ['Junction', 'Library']);
  await undo(page).click();
  await expect.poll(() => saves.length).toBe(3);
  expect(saves).toEqual([
    { route: ['T', 'J'], takebacks: 0 },
    { route: ['T', 'J', 'L'], takebacks: 0 },
    { route: ['T', 'J'], takebacks: 1 },
  ]);
});

test('midnight keeps the active puzzle until the player opens the new one', async ({
  page,
}) => {
  let date = '2026-12-07';
  await page.clock.install({ time: new Date('2026-12-07T23:59:50Z') });
  await page.route('**/api/init*', (route) =>
    route.fulfill({
      json: { date, today: date, player: 'rollover', canSave: false },
    })
  );
  await page.goto('/game.html?server');
  await stop(page, 'Junction').click();
  date = '2026-12-08';
  await page.clock.fastForward(31000);
  await expect(movesLeft(page)).toHaveText('5');
  await page.getByRole('button', { name: 'Open today’s puzzle' }).click();
  await expect(page.getByRole('heading', { name: 'Cross-town' })).toBeVisible();
  await expect(movesLeft(page)).toHaveText('6');
  await expect(page.locator('.errands .done')).toHaveCount(0);
});

test('bad saves and broken storage leave the route playable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('Storage unavailable');
    };
  });
  await page.route('**/api/init*', (route) =>
    route.fulfill({
      json: {
        date: '2026-12-07',
        player: 'expired',
        canSave: true,
        progress: { route: ['T', 'not-a-stop'], takebacks: 0 },
      },
    })
  );
  await page.route('**/api/progress', (route) =>
    route.fulfill({ status: 410, json: { error: 'Expired' } })
  );
  await page.goto('/game.html?server');
  await expect(movesLeft(page)).toHaveText('6');
  await stop(page, 'Junction').click();
  await expect(
    page.getByText('Session expired for cloud saving.', { exact: false })
  ).toBeVisible();
  await stop(page, 'Library').click();
  await expect(movesLeft(page)).toHaveText('4');
  await expect(page.locator('.errands .done')).toHaveCount(1);
});

test('the feed view fits its frame without scrolling', async ({ page }) => {
  for (const size of [
    { width: 320, height: 512 },
    { width: 390, height: 320 },
    { width: 700, height: 512 },
  ]) {
    await page.setViewportSize(size);
    await page.goto('/splash.html');
    const button = page.getByRole('button', { name: 'Ride this route' });
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight <= window.innerHeight
      )
    ).toBe(true);
  }
});
