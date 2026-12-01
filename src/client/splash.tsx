import './index.css';
import { context, requestExpandedMode } from '@devvit/web/client';
import { createRoot } from 'react-dom/client';
import { edgeKey, endpoints, utcDate } from '../shared/game';
import { levels } from '../shared/levels';
import {
  dayIndex,
  pickDate,
  puzzles,
  scheduled,
  themeFor,
} from '../shared/puzzles';
import { MatatuMark } from './components/MatatuMark';
import { LineBadge } from './components/RouteMap';

const postDate = (): unknown => {
  try {
    return context.postData?.date;
  } catch {
    return undefined; // No Reddit context in the local preview.
  }
};

export const Splash = () => {
  const date = pickDate(postDate(), utcDate());
  const index = dayIndex(date);
  const isOver = index >= puzzles.length;
  const p = scheduled(date) ?? puzzles[0]!;
  const theme = themeFor(index);
  return (
    <main className="splash">
      <header className="masthead">
        <div className="brand-mark" aria-hidden="true">
          <MatatuMark />
        </div>
        <h1>
          One Stop Left<span>.</span>
        </h1>
      </header>
      <svg viewBox="30 30 300 300" aria-hidden="true">
        {p.edges.map(([a, b]) => {
          const [from, to] = endpoints(p, a, b);
          return (
            <line
              key={edgeKey(a, b)}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className="line"
            />
          );
        })}
        {p.edges.map(([a, b]) => (
          <LineBadge key={edgeKey(a, b)} p={p} a={a} b={b} used={0} />
        ))}
        {p.stops.map((stop) => {
          const errand = p.errands.includes(stop.id);
          return (
            <g
              key={stop.id}
              className={`splash-stop ${errand ? 'errand' : ''} ${stop.id === p.start ? 'start' : ''}`}
            >
              <circle cx={stop.x} cy={stop.y} r="16" />
              {errand && (
                <text x={stop.x} y={stop.y + 7}>
                  ★
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div>
        <p className="eyebrow">
          {isOver
            ? 'Season complete'
            : `${index < 0 ? 'Preview · ' : ''}#${p.id} · ${theme.name} · ${p.difficulty}`}
        </p>
        <p className="pitch">
          {isOver
            ? `Replay past routes or try ${levels.length} levels.`
            : `${p.errands.length} errands. ${p.budget} moves. Plus ${levels.length} levels.`}
        </p>
        <button
          className="primary"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          {isOver ? 'Keep riding →' : 'Ride this route →'}
        </button>
      </div>
    </main>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<Splash />);
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
