import type { Community } from '../../shared/api';
import { edgeKey, endpoints, riddenEdges } from '../../shared/game';
import type { Puzzle, State } from '../../shared/game';

/** Shows how many riders used each line. Rendered only after a win. */
export const CommunityMap = ({
  p,
  state,
  community,
}: {
  p: Puzzle;
  state: State;
  community: Community;
}) => {
  const { riders, perfect } = community;
  if (riders < 2)
    return (
      <div className="community">
        <h3>Where everyone rode</h3>
        <p>
          {riders === 1
            ? 'One rider has finished this route so far. The map fills in as more arrive.'
            : 'No signed-in riders have finished this route yet.'}
        </p>
      </div>
    );

  const share = (edge: string) =>
    Math.min(100, Math.round(((community.edges[edge] ?? 0) / riders) * 100));
  const mine = riddenEdges(state.route);
  const rarest = mine.reduce((a, b) => (share(b) < share(a) ? b : a));
  const rarestName = rarest
    .split('-')
    .map((id) => p.stops.find((s) => s.id === id)!.name)
    .join('–');

  return (
    <div className="community">
      <h3>Where everyone rode</h3>
      <p>
        <strong>{riders.toLocaleString()}</strong> riders finished.{' '}
        <strong>{Math.round((perfect / riders) * 100)}%</strong> earned three
        stars.
      </p>
      <svg
        viewBox="0 0 360 360"
        role="img"
        aria-label={`Share of riders on each line. ${p.edges
          .map(([a, b]) => {
            const [from, to] = endpoints(p, a, b);
            return `${from.name} to ${to.name}, ${share(edgeKey(a, b))}%`;
          })
          .join('. ')}.`}
      >
        {p.edges.map(([a, b]) => {
          const [from, to] = endpoints(p, a, b);
          const edge = edgeKey(a, b);
          const value = share(edge);
          return (
            <line
              key={edge}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className={`heat ${mine.includes(edge) ? 'mine' : ''}`}
              strokeWidth={3 + value * 0.17}
              opacity={0.3 + value * 0.007}
            />
          );
        })}
        {p.edges.map(([a, b]) => {
          const [from, to] = endpoints(p, a, b);
          const x = (from.x + to.x) / 2;
          const y = (from.y + to.y) / 2;
          return (
            <g key={edgeKey(a, b)} className="heat-label">
              <rect x={x - 19} y={y - 10} width="38" height="20" rx="10" />
              <text x={x} y={y + 4.5}>
                {share(edgeKey(a, b))}%
              </text>
            </g>
          );
        })}
        {p.stops.map((stop) => (
          <g key={stop.id} className="heat-stop">
            <circle cx={stop.x} cy={stop.y} r="8" />
            <text x={stop.x} y={stop.y + 24}>
              {stop.name}
            </text>
          </g>
        ))}
      </svg>
      <p>
        <span className="swatch" aria-hidden="true" /> Your lines. Your rarest
        was <strong>{rarestName}</strong>, used by {share(rarest)}% of riders.
      </p>
    </div>
  );
};
