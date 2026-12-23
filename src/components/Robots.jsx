import React from 'react';

// The three Readimentary robots as single, still drawings (same shapes and colours as the landing
// crew and the battle crew): amber with the book, teal with the scroll, pink with the tablet.
// Used wherever a robot stands on its own: the hero row, word tiles and feature cards.

export const ROBOT_KINDS = ['amber', 'teal', 'pink'];

const Body = ({ body, trim, head, visor, eye, shadow = true, eyeClass }) => (
  <>
    {shadow && <ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.18" />}
    <g transform="translate(0, 10)">
      <path d="M110 160 L230 160 L250 380 L90 380 Z" fill={body} />
      <path d="M165 160 L175 160 L185 380 L155 380 Z" fill={trim} />
      <rect x="100" y="160" width="140" height="40" rx="10" fill={head} />
    </g>
    <rect x="110" y="80" width="120" height="90" rx="15" fill={head} />
    <rect x="130" y="100" width="80" height="70" rx="8" fill={visor} />
    <rect x="150" y="125" width="40" height="6" fill={eye} className={eyeClass} />
  </>
);

const Props = {
  amber: (
    <>
      <rect x="130" y="210" width="80" height="50" rx="2" fill="#78350f" />
      <rect x="135" y="215" width="70" height="40" rx="1" fill="#fef3c7" />
    </>
  ),
  teal: (
    <>
      <rect x="125" y="205" width="90" height="8" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="0.5" />
      <rect x="125" y="275" width="90" height="8" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="0.5" />
      <rect x="135" y="213" width="70" height="62" fill="#2dd4bf" opacity="0.18" />
    </>
  ),
  pink: <rect x="130" y="210" width="80" height="55" rx="2" fill="#f472b626" stroke="#f472b6" strokeWidth="0.8" />
};

const Tones = {
  amber: { body: '#171717', trim: '#222', head: '#262626', visor: '#0a0a0a', eye: '#fbbf24' },
  teal: { body: '#121212', trim: '#1a1a1a', head: '#1a1a1a', visor: '#050505', eye: '#2dd4bf' },
  pink: { body: '#1a1216', trim: '#2d1a22', head: '#2d1a22', visor: '#050505', eye: '#f472b6' }
};

export const ROBOT_COLOURS = { amber: '#fbbf24', teal: '#2dd4bf', pink: '#f472b6' };

const styles = `
  @keyframes robot-blink { 0%, 90%, 100% { transform: scaleX(1); } 94% { transform: scaleX(0.1); } }
  .robot-eye { transform-box: fill-box; transform-origin: center; animation: robot-blink 4.6s ease-in-out infinite; }
  .robot-eye-2 { animation-delay: 1.3s; }
  .robot-eye-3 { animation-delay: 2.7s; }
  @media (prefers-reduced-motion: reduce) { .robot-eye { animation: none; } }
`;

/** A full standing robot, 340x420 drawing scaled to the given width. */
export function Robot({ kind = 'amber', className = '', style, shadow = true, title }) {
  const tone = Tones[kind] || Tones.amber;
  const eyeClass = `robot-eye ${kind === 'teal' ? 'robot-eye-2' : kind === 'pink' ? 'robot-eye-3' : ''}`;
  return (
    <svg viewBox="70 70 200 330" className={className} style={style} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <style>{styles}</style>
      <Body {...tone} shadow={shadow} eyeClass={eyeClass} />
      {Props[kind]}
    </svg>
  );
}

/** Just the head, for small tiles inside text and chips. */
export function RobotHead({ kind = 'amber', className = '', style }) {
  const tone = Tones[kind] || Tones.amber;
  return (
    <svg viewBox="104 74 132 102" className={className} style={style} aria-hidden="true">
      <rect x="110" y="80" width="120" height="90" rx="15" fill={tone.head} />
      <rect x="130" y="100" width="80" height="70" rx="8" fill={tone.visor} />
      <rect x="150" y="125" width="40" height="6" fill={tone.eye} />
    </svg>
  );
}

export default Robot;
