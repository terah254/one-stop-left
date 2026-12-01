import {
  chapters,
  levels,
  levelsIn,
  unlockedLevel,
} from '../../shared/levels';

/** Level picker. Finishing a level unlocks the next one. */
export const LevelCard = ({
  open,
  stars,
  onOpen,
}: {
  open: number;
  stars: Record<string, number>;
  onOpen: (level: number) => void;
}) => {
  const unlocked = unlockedLevel(stars);
  const total = levels.reduce((sum, p) => sum + (stars[p.id] ?? 0), 0);
  return (
    <section className="season" aria-labelledby="levels-title">
      <div className="season-heading">
        <h2 id="levels-title">Conductor’s Run</h2>
        <span>
          {total}/{levels.length * 3} ★
        </span>
      </div>
      <p>Finish a level to unlock a harder one.</p>
      {chapters.map((chapter, i) => (
        <div key={chapter.name} className="chapter">
          <h3>{chapter.name}</h3>
          <ol>
            {levelsIn(i).map((p) => {
              const level = p.level ?? 0;
              const earned = stars[p.id] ?? 0;
              const locked = level > unlocked;
              return (
                <li key={p.id}>
                  <button
                    className={`day ${earned ? 'stamped' : ''} ${level === unlocked ? 'today' : ''}`}
                    disabled={locked}
                    aria-current={level === open ? 'step' : undefined}
                    aria-label={`Level ${level}, ${p.difficulty}. ${
                      locked
                        ? 'Locked.'
                        : earned
                          ? `${earned} of 3 stars.`
                          : 'Not finished.'
                    }`}
                    onClick={() => onOpen(level)}
                  >
                    <span aria-hidden="true">{locked ? '🔒' : level}</span>
                    <small aria-hidden="true">
                      {locked ? level : '★'.repeat(earned)}
                    </small>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </section>
  );
};
