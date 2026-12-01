import {
  closureFor,
  completed,
  current,
  edgeKey,
  endpoints,
  isClosed,
  isWrongWay,
  lost,
  moves,
  neighbors,
  options,
  riddenEdges,
  won,
} from '../../shared/game';
import type { Puzzle, State } from '../../shared/game';
import { PlayerAvatar } from './PlayerAvatar';

const percent = (value: number) => `${value / 3.6}%`;

/** Arrow or countdown drawn halfway along a line that has a special rule. */
export const LineBadge = ({
  p,
  a,
  b,
  used,
}: {
  p: Puzzle;
  a: string;
  b: string;
  used: number;
}) => {
  const [from, to] = endpoints(p, a, b);
  // Stop names sit below their stops, so badges on sloping or vertical lines
  // move down to stay clear of the upper stop's name.
  const [top, bottom] = from.y <= to.y ? [from, to] : [to, from];
  const along = top.y === bottom.y ? 0.5 : 0.62;
  const x = top.x + (bottom.x - top.x) * along;
  const y = top.y + (bottom.y - top.y) * along;
  const closure = closureFor(p, a, b);
  if (closure) {
    const left = closure.after - used;
    return (
      <g
        className={`closure ${left <= 0 ? 'shut' : left === 1 ? 'soon' : ''}`}
      >
        <circle cx={x} cy={y} r="12" />
        <text x={x} y={y + 5}>
          {left <= 0 ? '×' : left}
        </text>
      </g>
    );
  }
  const reversed = isWrongWay(p, a, b);
  if (!reversed && !isWrongWay(p, b, a)) return null;
  const [start, end] = reversed ? [to, from] : [from, to];
  const angle =
    (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
  return (
    <g
      className="one-way"
      transform={`translate(${x} ${y}) rotate(${angle})`}
    >
      <circle r="12" />
      <path d="M-6 0H5M0-5.5 5.5 0 0 5.5" />
    </g>
  );
};

export const RouteMap = ({
  p,
  state,
  hints,
  onRide,
}: {
  p: Puzzle;
  state: State;
  hints: boolean;
  onRide: (id: string) => void;
}) => {
  const used = moves(state);
  const at = current(state);
  const finished = won(p, state) || lost(p, state);
  const reachable = finished ? [] : options(p, state);
  const ridden = riddenEdges(state.route);
  const done = completed(p, state);
  const here = p.stops.find((s) => s.id === at)!;
  const nameOf = (id: string) => p.stops.find((s) => s.id === id)!.name;

  const describeLines = (id: string) => {
    const lines = neighbors(p, id, used).map((to) => {
      const closure = closureFor(p, id, to);
      if (!closure) return nameOf(to);
      const left = closure.after - used;
      return `${nameOf(to)} (closes after ${left} more ${left === 1 ? 'move' : 'moves'})`;
    });
    return lines.length > 0
      ? `Lines from here go to ${lines.join(', ')}.`
      : 'No open lines from here.';
  };

  return (
    <section
      className={`map ${p.stops.length > 9 ? 'dense' : ''}`}
      aria-label="Transit map. Lines only connect at named stops."
    >
      <svg viewBox="0 0 360 360" aria-hidden="true">
        {p.edges.map(([a, b]) => {
          const [from, to] = endpoints(p, a, b);
          const line = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
          const open =
            (a === at && reachable.includes(b)) ||
            (b === at && reachable.includes(a));
          const classes = [
            'line',
            ridden.includes(edgeKey(a, b)) && 'traveled',
            isClosed(p, a, b, used) && 'closed',
            open && hints && 'active',
          ];
          return (
            <g key={edgeKey(a, b)}>
              <line {...line} className="line-casing" />
              <line {...line} className={classes.filter(Boolean).join(' ')} />
            </g>
          );
        })}
        {p.edges.map(([a, b]) => (
          <LineBadge key={edgeKey(a, b)} p={p} a={a} b={b} used={used} />
        ))}
      </svg>
      <div
        className="player-token"
        style={{ left: percent(here.x), top: percent(here.y) }}
        aria-hidden="true"
      >
        <PlayerAvatar />
      </div>
      {p.stops.map((stop) => {
        const isHere = stop.id === at;
        const available = reachable.includes(stop.id);
        const errand = p.errands.includes(stop.id);
        const isDone = done.includes(stop.id);
        const status = isHere
          ? 'You are here.'
          : available
            ? 'Available, 1 move.'
            : 'Not available from your stop.';
        const classes = [
          'stop',
          isHere && 'here',
          available && hints && 'available',
          errand && 'errand',
          isDone && 'visited',
        ];
        return (
          <button
            key={stop.id}
            className={classes.filter(Boolean).join(' ')}
            style={{ left: percent(stop.x), top: percent(stop.y) }}
            aria-label={`${stop.name}. ${status}${errand ? (isDone ? ' Errand completed.' : ' Errand remaining.') : ''} ${describeLines(stop.id)}`}
            aria-current={isHere ? 'location' : undefined}
            onClick={() => onRide(stop.id)}
          >
            <span className="station-icon" aria-hidden="true">
              {isDone ? '✓' : errand ? '★' : ''}
            </span>
            <span className="stop-label">{stop.name}</span>
          </button>
        );
      })}
    </section>
  );
};
