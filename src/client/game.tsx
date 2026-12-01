import './index.css';
import {
  StrictMode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import { parseProgress } from '../shared/api';
import type {
  Community,
  FinishResponse,
  InitResponse,
  Progress,
} from '../shared/api';
import {
  closureFor,
  completed,
  current,
  initial,
  isClosed,
  isWrongWay,
  lost,
  move,
  moves,
  restore,
  routeLabel,
  starCount,
  undo,
  utcDate,
  won,
} from '../shared/game';
import type { Puzzle, State } from '../shared/game';
import {
  chapterFor,
  levelAt,
  levels,
  unlockedLevel,
} from '../shared/levels';
import {
  dayIndex,
  pickDate,
  practice,
  scheduled,
  SCHEDULE_START,
  themeFor,
} from '../shared/puzzles';
import { shortestLength } from '../shared/solver';
import { LevelCard } from './components/LevelCard';
import { MatatuMark } from './components/MatatuMark';
import { ResultCard } from './components/ResultCard';
import { RouteMap } from './components/RouteMap';
import { SeasonCard } from './components/SeasonCard';
import { playSound } from './sound';

declare const __LOCAL_PREVIEW__: boolean;
const local = typeof __LOCAL_PREVIEW__ !== 'undefined' && __LOCAL_PREVIEW__;
// Development-only fixtures. Neither date overrides nor API mocking are enabled in Reddit builds.
const previewParams = local
  ? new URLSearchParams(window.location.search)
  : undefined;
const useLocalFixture = local && !previewParams?.has('server');

type Stars = Record<string, number>;
type Mode = 'daily' | 'levels' | 'practice';
type Ride = { p: Puzzle; state: State; takebacks: number };
type Profile = { player: string; thread?: string | undefined };
type Session = Ride & {
  date: string;
  today: string;
  exact: boolean;
  riders: number;
  player: string;
  canSave: boolean;
};

const newRide = (p: Puzzle): Ride => ({ p, state: initial(p), takebacks: 0 });
const exactPuzzle = (p: Puzzle): Puzzle => ({
  ...p,
  budget: shortestLength(p),
});
const starsFor = ({ p, state, takebacks }: Ride) =>
  starCount(moves(state), shortestLength(p), takebacks);

const readStorage = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return undefined;
  }
};
const writeStorage = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
const saveKey = (session: Session) =>
  `osl:v2:${session.player}:${session.date}:${session.p.id}`;
const levelKey = (player: string, p: Puzzle) => `osl:v2:${player}:${p.id}`;
const daysKey = (player: string) => `osl:v2:${player}:days`;
const levelsKey = (player: string) => `osl:v2:${player}:levels`;
const SOUND_KEY = 'osl:sound';

const readStars = (key: string): Stars => {
  const saved = readStorage(key);
  const stars: Stars = {};
  if (saved && typeof saved === 'object')
    for (const [id, count] of Object.entries(saved))
      if (count === 1 || count === 2 || count === 3) stars[id] = count;
  return stars;
};
const mergeStars = (a: Stars, b: Stars = {}): Stars => {
  const merged = { ...a };
  for (const [id, count] of Object.entries(b))
    merged[id] = Math.max(count, merged[id] ?? 0);
  return merged;
};
const toProgress = (session: Session): Progress => ({
  route: session.state.route,
  takebacks: session.takebacks,
  exact: session.exact,
});

const post = (path: string, body: object) =>
  fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

export const App = () => {
  const [mode, setMode] = useState<Mode>('daily');
  const [profile, setProfile] = useState<Profile>();
  const [session, setSession] = useState<Session>();
  const [levelRide, setLevelRide] = useState<Ride>();
  const [practiceRide, setPracticeRide] = useState(newRide(practice));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState('');
  const [request, setRequest] = useState<{ date?: string }>({});
  const [clock, setClock] = useState(utcDate());
  const [days, setDays] = useState<Stars>({});
  const [levelStars, setLevelStars] = useState<Stars>({});
  const [streak, setStreak] = useState(0);
  // Keyed by date or level ID, so a late response cannot reach another map.
  const [communities, setCommunities] = useState<Record<string, Community>>(
    {}
  );
  const [celebrate, setCelebrate] = useState(false);
  const [sound, setSound] = useState(() => readStorage(SOUND_KEY) === true);
  const saveQueue = useRef(Promise.resolve());
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setClock(utcDate()), 30000);
    return () => clearInterval(timer);
  }, []);

  /** Asks the server to check a win, then shows that route's rider map. */
  const reportFinish = async (path: string, route: string, body: object) => {
    if (useLocalFixture) return;
    try {
      const response = await post(path, body);
      if (!response.ok) return;
      const { community, record }: FinishResponse = await response.json();
      setCommunities((before) => ({ ...before, [route]: community }));
      if (!record) return;
      setStreak(record.streak);
      setDays((before) => mergeStars(before, record.days));
      setLevelStars((before) => mergeStars(before, record.levels));
    } catch {
      // The result still counts on this device. Reopening the route retries.
    }
  };

  const finishDay = (finished: Session) => {
    const { date, player } = finished;
    if (date >= SCHEDULE_START) {
      const earned = { [date]: starsFor(finished) };
      writeStorage(
        daysKey(player),
        mergeStars(readStars(daysKey(player)), earned)
      );
      setDays((before) => mergeStars(before, earned));
    }
    void reportFinish('/api/finish', date, { date, ...toProgress(finished) });
  };

  const finishLevel = (player: string, finished: Ride) => {
    const { p, state, takebacks } = finished;
    const earned = { [p.id]: starsFor(finished) };
    const key = levelsKey(player);
    writeStorage(key, mergeStars(readStars(key), earned));
    setLevelStars((before) => mergeStars(before, earned));
    void reportFinish('/api/level-finish', p.id, {
      level: p.level,
      route: state.route,
      takebacks,
    });
  };

  const onLoadedWin = useEffectEvent(finishDay);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const query = request.date ? `?date=${request.date}` : '';
        const response = useLocalFixture
          ? undefined
          : await fetch(`/api/init${query}`, {
              signal: AbortSignal.any([
                controller.signal,
                AbortSignal.timeout(12000),
              ]),
            });
        if (response && !response.ok)
          throw new Error(
            'Could not load your Reddit session. Try again, or reopen the post.'
          );
        const localToday = previewParams?.get('date') ?? utcDate();
        const data: Partial<InitResponse> = response
          ? await response.json()
          : {
              date: pickDate(request.date, localToday),
              today: localToday,
              player: 'local',
            };
        const { date, player } = data;
        if (typeof date !== 'string' || typeof player !== 'string')
          throw new Error('Unexpected session response. Reopen the post.');
        if (controller.signal.aborted) return;

        // Levels and past routes stay available after the season ends.
        setProfile({ player, thread: data.thread });
        setStreak(data.record?.streak ?? 0);
        setDays(mergeStars(readStars(daysKey(player)), data.record?.days));
        setLevelStars(
          mergeStars(readStars(levelsKey(player)), data.record?.levels)
        );
        setSaving(
          data.storageError
            ? 'Cloud save unavailable. Progress stays on this device.'
            : ''
        );
        const p = scheduled(date);
        if (!p)
          throw new Error(
            'This season has finished. Replay any route below, or try the levels.'
          );

        const next: Session = {
          ...newRide(p),
          date,
          today: data.today ?? date,
          exact: false,
          riders: data.riders ?? 0,
          player,
          canSave: data.canSave === true,
        };
        for (const saved of [readStorage(saveKey(next)), data.progress]) {
          const progress = parseProgress(saved);
          if (!progress) continue;
          const restored = restore(
            progress.exact ? exactPuzzle(p) : p,
            progress.route
          );
          if (!restored) continue;
          next.state = restored;
          next.takebacks = progress.takebacks;
          next.exact = progress.exact;
          break;
        }
        setSession(next);
        setError('');
        if (won(p, next.state)) onLoadedWin(next);
      } catch (err) {
        if (!controller.signal.aborted)
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load. Please try again.'
          );
      }
    }
    void load();
    return () => controller.abort();
  }, [request]);

  const show = (next: Mode) => {
    setMode(next);
    setNotice('');
    setCelebrate(false);
  };

  const openDate = (date: string) => {
    show('daily');
    setSession(undefined);
    setError('');
    setRequest({ date });
    window.scrollTo({ top: 0 });
  };

  const openLevel = (level: number) => {
    const p = levelAt(level);
    if (!p || !profile) return;
    const next = newRide(p);
    const progress = parseProgress(readStorage(levelKey(profile.player, p)));
    const restored = progress && restore(p, progress.route);
    if (progress && restored) {
      next.state = restored;
      next.takebacks = progress.takebacks;
    }
    show('levels');
    setLevelRide(next);
    window.scrollTo({ top: 0 });
    if (won(p, next.state)) finishLevel(profile.player, next);
  };

  const isDaily = mode === 'daily';
  const ride: Ride | undefined =
    mode === 'practice'
      ? practiceRide
      : mode === 'levels'
        ? levelRide
        : session;
  const exact = isDaily && session?.exact === true;
  const p = ride && (exact ? exactPuzzle(ride.p) : ride.p);
  const state = ride?.state;
  const routeKey = isDaily ? session?.date : ride?.p.id;

  const saveSession = (updated: Session) => {
    setSession(updated);
    if (!writeStorage(saveKey(updated), toProgress(updated)))
      setSaving('Device saving unavailable. Keep this game open to finish.');
    if (!updated.canSave) return;
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        const result = await post('/api/progress', {
          date: updated.date,
          ...toProgress(updated),
        });
        if (result.status === 410)
          setSaving(
            'Session expired for cloud saving. Finish here, then open today’s puzzle.'
          );
        else if (!result.ok) throw new Error('Save failed');
        else setSaving('');
      } catch {
        setSaving('Cloud save unavailable. Progress stays on this device.');
      }
    });
  };

  const update = (next: State, isTakeback: boolean) => {
    if (!ride) return;
    setNotice('');
    setCelebrate(false);
    const change = {
      state: next,
      takebacks: ride.takebacks + (isTakeback ? 1 : 0),
    };
    const isWin = won(ride.p, next);
    if (mode === 'practice') {
      setPracticeRide({ ...practiceRide, ...change });
    } else if (mode === 'levels') {
      if (!profile) return;
      const updated = { ...ride, ...change };
      setLevelRide(updated);
      const saved = writeStorage(levelKey(profile.player, ride.p), {
        route: next.route,
        takebacks: change.takebacks,
      });
      if (!saved)
        setSaving('Device saving unavailable. Keep this game open to finish.');
      if (isWin) finishLevel(profile.player, updated);
    } else if (session) {
      const updated = { ...session, ...change };
      saveSession(updated);
      if (isWin) finishDay(updated);
    }
  };

  const explainBlocked = (to: string): string => {
    if (!p || !state) return '';
    const from = current(state);
    if (won(p, state)) return 'All done! Retry to explore another route.';
    if (lost(p, state)) return 'This ride is over. Undo a move or retry.';
    if (to === from) return 'You are here. Choose a connected stop.';
    if (isWrongWay(p, from, to)) return 'That line only runs the other way.';
    if (isClosed(p, from, to, moves(state)))
      return 'That line has closed for this ride.';
    return 'No direct connection. Follow a line from your stop.';
  };

  const takeRide = (id: string) => {
    if (!p || !state) return;
    const next = move(p, state, id);
    if (next === state) {
      setNotice(explainBlocked(id));
      return;
    }
    update(next, false);
    const nameOf = (stop: string) => p.stops.find((s) => s.id === stop)!.name;
    const isErrand = p.errands.includes(id) && !state.route.includes(id);
    const justClosed = p.edges.filter(
      ([a, b]) => closureFor(p, a, b)?.after === moves(next)
    );
    const isWin = won(p, next);
    setNotice(
      [
        `${isErrand ? '✓ Errand done at' : 'Arrived at'} ${nameOf(id)}.`,
        ...(isWin
          ? []
          : justClosed.map((edge) => `${edge.map(nameOf).join('–')} has closed.`)),
      ].join(' ')
    );
    if (isWin) setCelebrate(true);
    if (sound)
      playSound(
        isWin ? 'win' : lost(p, next) ? 'lose' : isErrand ? 'errand' : 'ride'
      );
  };

  const finished = Boolean(p && state && (won(p, state) || lost(p, state)));
  useEffect(() => {
    if (finished) resultRef.current?.focus();
  }, [finished, mode, routeKey]);

  const index = session ? dayIndex(session.date) : 0;
  const theme = themeFor(index);
  const level = mode === 'levels' ? (ride?.p.level ?? 0) : 0;
  const chapter = level ? chapterFor(level) : undefined;
  const used = state ? moves(state) : 0;
  const left = p ? p.budget - used : 0;
  const community = routeKey ? communities[routeKey] : undefined;
  const riders = community?.riders ?? (isDaily ? (session?.riders ?? 0) : 0);
  // The date shown before loading finishes, or after the season ends.
  const today =
    session?.today ??
    (useLocalFixture ? (previewParams?.get('date') ?? clock) : clock);
  const isOldRoute =
    session !== undefined &&
    session.date >= SCHEDULE_START &&
    (clock > session.date || session.today > session.date);
  const next =
    mode === 'practice'
      ? { label: 'Play today’s puzzle', onClick: () => show('daily') }
      : level && level < levels.length
        ? {
            label: `Next: level ${level + 1}`,
            onClick: () => openLevel(level + 1),
          }
        : undefined;

  return (
    <main className="game">
      <header className="masthead">
        <div className="brand-mark" aria-hidden="true">
          <MatatuMark />
        </div>
        <h1>
          One Stop Left<span>.</span>
        </h1>
        {streak > 0 && (
          <span className="streak-chip" title="Daily streak">
            <span aria-hidden="true">🔥 {streak}</span>
            <span className="sr-only">{streak}-day streak</span>
          </span>
        )}
        <button
          className="icon-button"
          aria-label="Sound"
          aria-pressed={sound}
          onClick={() => {
            setSound(!sound);
            writeStorage(SOUND_KEY, !sound);
            if (!sound) playSound('errand');
          }}
        >
          <span aria-hidden="true">{sound ? '🔊' : '🔇'}</span>
        </button>
      </header>

      <nav className="tabs" aria-label="Game modes">
        <button
          aria-current={isDaily ? 'page' : undefined}
          onClick={() => show('daily')}
        >
          Daily route
        </button>
        <button
          aria-current={mode === 'levels' ? 'page' : undefined}
          disabled={!profile}
          onClick={() => {
            if (levelRide) show('levels');
            else openLevel(unlockedLevel(levelStars));
          }}
        >
          {levels.length} levels
        </button>
      </nav>

      {isDaily && !session && (
        <section className="message" role="status">
          <h2>{error ? 'Route unavailable' : 'Finding your route…'}</h2>
          <p>{error || 'One moment, please.'}</p>
          {error && (
            <button
              onClick={() => {
                setError('');
                setRequest({ ...request });
              }}
            >
              Try loading again
            </button>
          )}
        </section>
      )}

      {ride && p && state && (
        <>
          <section className="route-summary">
            <div>
              <p className="eyebrow">
                {mode === 'practice'
                  ? 'Practice'
                  : chapter
                    ? `${routeLabel(p)} of ${levels.length} · ${chapter.name}`
                    : `${index < 0 ? 'Preview · ' : ''}${routeLabel(p)} · ${theme.name}`}
              </p>
              <h2>{p.title}</h2>
              <p className="tags">
                <span className={`difficulty ${p.difficulty.toLowerCase()}`}>
                  {p.difficulty}
                </span>
                {exact && <span className="difficulty expert">Exact</span>}
                {riders > 0 && (
                  <span>
                    {riders.toLocaleString()} {riders === 1 ? 'rider' : 'riders'}{' '}
                    finished
                  </span>
                )}
              </p>
            </div>
            <div
              className={`moves ${left <= 1 && !finished ? 'low' : ''}`}
              style={{
                background: `conic-gradient(var(--accent) ${(left / p.budget) * 360}deg, var(--track) 0deg)`,
              }}
            >
              <strong>{left}</strong>
              <span>{left === 1 ? 'move' : 'moves'}</span>
              <span className="sr-only">left</span>
            </div>
          </section>

          <ul
            className={`errands ${p.errands.length > 4 ? 'two-rows' : ''}`}
            aria-label="Errands"
          >
            {p.errands.map((id) => {
              const isDone = state.route.includes(id);
              return (
                <li key={id} className={isDone ? 'done' : ''}>
                  <span aria-hidden="true">{isDone ? '✓' : '★'}</span>{' '}
                  {p.stops.find((s) => s.id === id)!.name}
                  <span className="sr-only">
                    {isDone ? ' completed' : ' remaining'}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="map-frame">
            <p className="rule">
              {mode === 'practice' ? (
                practice.note
              ) : chapter ? (
                chapter.rule
              ) : (
                <>
                  <span aria-hidden="true">{theme.icon}</span> {theme.rule}
                </>
              )}
            </p>
            <RouteMap
              key={`${mode}:${routeKey}`}
              p={p}
              state={state}
              hints={!exact}
              onRide={takeRide}
            />
            <div className="feedback" aria-live="polite" aria-atomic="true">
              {notice ||
                (used === 0
                  ? exact
                    ? 'Exact Route: no spare moves and no hints.'
                    : 'Tap a glowing stop. Each line costs 1 move.'
                  : `${completed(p, state).length} of ${p.errands.length} errands done.`)}
            </div>
          </div>

          <nav className="controls" aria-label="Puzzle controls">
            <button
              disabled={used === 0}
              onClick={() => update(undo(state), true)}
            >
              <span aria-hidden="true">↶</span> Undo
            </button>
            <button
              disabled={used === 0}
              onClick={() => update(initial(p), true)}
            >
              <span aria-hidden="true">↻</span> Retry
            </button>
          </nav>

          {finished && (
            <ResultCard
              key={`${mode}:${routeKey}:${state.route.join('')}`}
              p={p}
              state={state}
              takebacks={ride.takebacks}
              exact={exact}
              isPractice={mode === 'practice'}
              celebrate={celebrate}
              streak={isDaily && session?.date === session?.today ? streak : 0}
              guest={profile?.player === 'guest'}
              thread={profile?.thread}
              community={community}
              next={next}
              cardRef={resultRef}
            />
          )}

          {isDaily && session && (
            <div className={`exact-mode ${exact ? 'on' : ''}`}>
              <div>
                <strong>Exact Route mode</strong>
                <span>
                  {used > 0
                    ? 'Retry to change this setting.'
                    : 'Shortest possible budget, with hints hidden.'}
                </span>
              </div>
              <button
                aria-pressed={exact}
                aria-label="Exact Route mode"
                disabled={used > 0}
                onClick={() => {
                  setNotice('');
                  saveSession({ ...session, exact: !exact });
                }}
              >
                {exact ? 'On' : 'Off'}
              </button>
            </div>
          )}
        </>
      )}

      {saving && (
        <p className="status-note" role="status">
          {saving}
        </p>
      )}
      {isOldRoute && isDaily && (
        <div className="status-note">
          <span>You’re riding the route from {session.date}.</span>
          <button onClick={() => openDate('today')}>
            Open today’s puzzle
          </button>
        </div>
      )}

      {isDaily && (
        <SeasonCard
          today={today}
          open={session?.date ?? ''}
          days={days}
          onOpen={openDate}
        />
      )}
      {mode === 'levels' && (
        <LevelCard open={level} stars={levelStars} onOpen={openLevel} />
      )}

      <footer>
        <button
          className="text-button"
          onClick={() => {
            setPracticeRide(newRide(practice));
            show(mode === 'practice' ? 'daily' : 'practice');
          }}
        >
          {mode === 'practice'
            ? '← Back to the daily route'
            : 'First ride? Try practice'}
        </button>
        <span>New daily route at 00:00 UTC</span>
      </footer>
      {local && (
        <p className="status-note">
          Local preview · Reddit integration is not active
        </p>
      )}
    </main>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
