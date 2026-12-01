import { useState } from 'react';
import type { Ref } from 'react';
import {
  navigateTo,
  showLoginPrompt,
  showShareSheet,
} from '@devvit/web/client';
import type { Community } from '../../shared/api';
import {
  completed,
  moves,
  options,
  routeLabel,
  shareText,
  starCount,
  won,
} from '../../shared/game';
import type { Puzzle, State } from '../../shared/game';
import { levels } from '../../shared/levels';
import { shortestLength } from '../../shared/solver';
import { CommunityMap } from './CommunityMap';

type Props = {
  p: Puzzle;
  state: State;
  takebacks: number;
  exact: boolean;
  isPractice: boolean;
  celebrate: boolean;
  streak: number;
  guest: boolean;
  thread?: string | undefined;
  community?: Community | undefined;
  next?: { label: string; onClick: () => void } | undefined;
  cardRef: Ref<HTMLElement>;
};

const Confetti = () => (
  <div className="confetti" aria-hidden="true">
    {Array.from({ length: 20 }, (_, i) => (
      <i
        key={i}
        style={{
          left: `${(i * 37) % 100}%`,
          animationDelay: `${(i % 5) * 70}ms`,
        }}
      />
    ))}
  </div>
);

export const ResultCard = ({
  p,
  state,
  takebacks,
  exact,
  isPractice,
  celebrate,
  streak,
  guest,
  thread,
  community,
  next,
  cardRef,
}: Props) => {
  const [status, setStatus] = useState('');
  const used = moves(state);

  if (!won(p, state)) {
    const stranded = used < p.budget && options(p, state).length === 0;
    return (
      <section
        className="result"
        aria-label="Ride ended"
        tabIndex={-1}
        ref={cardRef}
      >
        <h2>{stranded ? 'Nowhere left to ride.' : 'One detour too many.'}</h2>
        <p>
          {completed(p, state).length}/{p.errands.length} errands done. Undo or
          retry: there’s a route that fits.
        </p>
      </section>
    );
  }

  const minimum = shortestLength(p);
  const stars = starCount(used, minimum, takebacks);
  const text = shareText(p, state, stars, exact);
  const goals = [
    { label: 'All errands done', met: true },
    { label: 'Shortest route', met: used === minimum },
    { label: 'No undo or retry', met: takebacks === 0 },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied! Paste it into the thread when you’re ready.');
    } catch {
      setStatus('Select the result text above and copy it.');
    }
  };
  const share = async () => {
    try {
      await showShareSheet({ title: `One Stop Left ${routeLabel(p)}`, text });
    } catch {
      setStatus('Sharing isn’t available here. Copy your result instead.');
    }
  };

  return (
    <section
      className="result success"
      aria-label="Your completed ride"
      tabIndex={-1}
      ref={cardRef}
    >
      {celebrate && <Confetti />}
      <h2>
        {stars === 3 ? 'Perfect ride, conductor!' : 'Nice route, conductor.'}
      </h2>
      <p className="score">
        {used}/{p.budget} moves · Shortest possible: {minimum}
      </p>
      <ul className="goals" aria-label={`${stars} of 3 stars`}>
        {goals.map((goal) => (
          <li key={goal.label} className={goal.met ? 'met' : ''}>
            <span aria-hidden="true">{goal.met ? '★' : '☆'}</span>
            {goal.label}
            <span className="sr-only">
              {goal.met ? ', earned' : ', not earned'}
            </span>
          </li>
        ))}
      </ul>

      {next && (
        <button className="primary" onClick={next.onClick}>
          {next.label} →
        </button>
      )}
      {p.level === levels.length && (
        <p className="streak">🏁 You finished the Conductor’s Run!</p>
      )}
      {!isPractice && (
        <>
          {streak > 0 && (
            <p className="streak">
              🔥 {streak}-day streak. Come back tomorrow to keep it going.
            </p>
          )}
          <label htmlFor="share">Your result, with no stop names</label>
          <textarea
            id="share"
            readOnly
            rows={3}
            value={text}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="share-actions">
            {thread && (
              <button
                className={next ? 'wide' : 'primary wide'}
                onClick={() => void share()}
              >
                Share
              </button>
            )}
            <button onClick={() => void copy()}>Copy result</button>
            {thread && (
              <button onClick={() => navigateTo(thread)}>
                Open the comments
              </button>
            )}
          </div>
          <p className="copy-status" role="status">
            {status}
          </p>
          {community && (
            <CommunityMap p={p} state={state} community={community} />
          )}
          {guest && (
            <div className="guest">
              <p>Log in to save future stars and join the rider map.</p>
              <button onClick={() => showLoginPrompt()}>Log in</button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
