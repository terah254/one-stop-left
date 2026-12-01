export const PlayerAvatar = () => (
  <svg
    className="player-avatar"
    viewBox="0 0 48 48"
    aria-hidden="true"
    focusable="false"
  >
    <circle className="avatar-backdrop" cx="24" cy="24" r="22" />
    <path className="avatar-shirt" d="M11 41c1-6 6-9 13-9s12 3 13 9a22 22 0 0 1-26 0Z" />
    <circle className="avatar-face" cx="24" cy="23" r="10" />
    <path className="avatar-cap" d="M13 17c1-8 5-11 11-11s10 3 11 11H13Z" />
    <path className="avatar-brim" d="M12 17.5h26" />
    <circle className="avatar-eye" cx="20" cy="23.5" r="1.5" />
    <circle className="avatar-eye" cx="28" cy="23.5" r="1.5" />
    <path className="avatar-smile" d="M20 27.5c2.5 2.5 5.5 2.5 8 0" />
  </svg>
);
