import { dateFor, puzzles, themeFor } from '../../shared/puzzles';

/** Four-week calendar: replay past routes and see which theme comes next. */
export const SeasonCard = ({
  today,
  open,
  days,
  onOpen,
}: {
  today: string;
  open: string;
  days: Record<string, number>;
  onOpen: (date: string) => void;
}) => {
  const total = Object.values(days).reduce((sum, stars) => sum + stars, 0);
  return (
    <section className="season" aria-labelledby="season-title">
      <div className="season-heading">
        <h2 id="season-title">Season ticket</h2>
        <span>
          {total}/{puzzles.length * 3} ★
        </span>
      </div>
      <p>A new route every day. Missed one? Ride it any time.</p>
      <ol>
        {puzzles.map((p, i) => {
          const date = dateFor(i);
          const theme = themeFor(i);
          const stars = days[date] ?? 0;
          const locked = date > today;
          return (
            <li key={p.id}>
              <button
                className={`day ${stars ? 'stamped' : ''} ${date === today ? 'today' : ''}`}
                disabled={locked}
                aria-current={date === open ? 'date' : undefined}
                aria-label={`Route ${p.id}, ${theme.name}, ${date}. ${
                  locked
                    ? 'Not open yet.'
                    : stars
                      ? `${stars} of 3 stars.`
                      : 'Not finished.'
                }`}
                onClick={() => onOpen(date)}
              >
                <span aria-hidden="true">{stars ? i + 1 : theme.icon}</span>
                <small aria-hidden="true">
                  {stars ? '★'.repeat(stars) : i + 1}
                </small>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
