import React, { useMemo } from 'react';

// The three Readimentary robots, drawn with the original shapes and colours, and alive the way the
// first landing crew was: the thing each robot holds floats, sparks of light rise out of it, the
// visor eyes glow and scan, and the body breathes.
//   amber holds the book, teal holds a laptop, pink holds the glass tablet.

export const ROBOT_KINDS = ['amber', 'teal', 'pink'];
export const ROBOT_COLOURS = { amber: '#fbbf24', teal: '#2dd4bf', pink: '#f472b6' };

const Tones = {
  amber: { body: '#171717', trim: '#222', head: '#262626', visor: '#0a0a0a', eye: '#fbbf24' },
  teal: { body: '#121212', trim: '#1a1a1a', head: '#1a1a1a', visor: '#050505', eye: '#2dd4bf' },
  pink: { body: '#1a1216', trim: '#2d1a22', head: '#2d1a22', visor: '#050505', eye: '#f472b6' }
};

const styles = `
  @keyframes rb-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
  @keyframes rb-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.012); } }
  @keyframes rb-scan { 0%, 100% { width: 40px; transform: translateX(0); } 45% { width: 40px; transform: translateX(2px); } 50% { width: 0px; transform: translateX(22px); } 55% { width: 40px; transform: translateX(2px); } 90% { width: 40px; transform: translateX(-2px); } }
  @keyframes rb-pulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
  @keyframes rb-rise { 0% { transform: translate(0, 0); opacity: 0; } 20% { opacity: 0.9; } 80% { opacity: 0.8; } 100% { transform: translate(var(--drift), -70px); opacity: 0; } }
  @keyframes rb-type { 0% { transform: scaleX(0); } 40%, 85% { transform: scaleX(1); } 100% { transform: scaleX(0); } }
  @keyframes rb-cursor { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
  .rb-float { animation: rb-float 3.2s ease-in-out infinite; }
  .rb-breathe { transform-box: fill-box; transform-origin: 50% 100%; animation: rb-breathe 4.2s ease-in-out infinite; }
  .rb-scan { animation: rb-scan 5s ease-in-out infinite; }
  .rb-pulse { animation: rb-pulse 3.2s ease-in-out infinite; }
  .rb-spark { opacity: 0; animation: rb-rise 2.6s linear infinite; }
  .rb-type { transform-box: fill-box; transform-origin: left center; animation: rb-type 3.4s steps(8, end) infinite; }
  .rb-cursor { animation: rb-cursor 1s steps(1) infinite; }
  @media (prefers-reduced-motion: reduce) {
    .rb-float, .rb-breathe, .rb-scan, .rb-pulse, .rb-spark, .rb-type, .rb-cursor { animation: none !important; }
    .rb-spark { opacity: 0; }
  }
`;

const makeSparks = (count, from, to, seed) => Array.from({ length: count }).map((_, i) => {
  const r = (n) => { const x = Math.sin(seed * 97 + i * 13.37 + n) * 10000; return x - Math.floor(x); };
  return { id: i, x: from + r(1) * (to - from), delay: r(2) * 3, duration: 2 + r(3) * 1.8, drift: (r(4) - 0.5) * 34, size: 1.5 + r(5) * 2 };
});

function Sparks({ list, y, colour, glow = true }) {
  return (
    <g fill={colour} style={glow ? { filter: `drop-shadow(0 0 3px ${colour})` } : undefined}>
      {list.map((p) => (
        <rect key={p.id} className="rb-spark" x={p.x} y={y} width={p.size} height={p.size} style={{ '--drift': `${p.drift}px`, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }} />
      ))}
    </g>
  );
}

function Held({ kind, sparks, animated }) {
  if (kind === 'amber') {
    return (
      <g className={animated ? 'rb-float' : undefined} style={{ animationDuration: '3s' }}>
        <rect x="130" y="210" width="80" height="50" rx="2" fill="#78350f" />
        <rect x="135" y="215" width="70" height="40" rx="1" fill="#fef3c7" />
        <line x1="170" y1="215" x2="170" y2="255" stroke="#d6b98a" strokeWidth="1" />
        {[222, 229, 236, 243].map((y) => <g key={y}><rect x="140" y={y} width="24" height="1.6" fill="#b8a27c" /><rect x="176" y={y} width="24" height="1.6" fill="#b8a27c" /></g>)}
        {animated && <Sparks list={sparks} y={210} colour="#fbbf24" />}
      </g>
    );
  }
  if (kind === 'teal') {
    // A small open laptop: lit screen with code typing in, keyboard deck below.
    return (
      <g className={animated ? 'rb-float' : undefined} style={{ animationDuration: '3.6s', animationDelay: '0.4s' }}>
        <rect x="128" y="200" width="84" height="56" rx="4" fill="#0b1220" stroke="#2dd4bf" strokeWidth="1" />
        <rect x="132" y="204" width="76" height="48" rx="2" fill="#2dd4bf" opacity="0.12" />
        {[[210, 44], [217, 58], [224, 36], [231, 52], [238, 28]].map(([y, w], i) => (
          <rect key={y} className={animated ? 'rb-type' : undefined} x={i % 2 ? 144 : 137} y={y} width={w} height="2.6" rx="1.3" fill="#2dd4bf" opacity={0.85 - i * 0.1} style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
        <rect className={animated ? 'rb-cursor' : undefined} x="170" y="244" width="5" height="3" fill="#99f6e4" />
        <path d="M116 256 H224 L232 266 H108 Z" fill="#1f2937" stroke="#2dd4bf" strokeWidth="0.6" />
        <rect x="160" y="259" width="20" height="2.5" rx="1.2" fill="#2dd4bf" opacity="0.45" />
        {animated && <Sparks list={sparks} y={200} colour="#2dd4bf" />}
      </g>
    );
  }
  return (
    <g className={animated ? 'rb-float' : undefined} style={{ animationDuration: '3.5s', animationDelay: '0.8s' }}>
      <rect x="130" y="210" width="80" height="55" rx="3" fill="#f472b61f" stroke="#f472b6" strokeWidth="0.9" />
      <rect x="138" y="218" width="40" height="3" rx="1.5" fill="#f472b6" opacity="0.7" />
      <rect x="138" y="226" width="58" height="2" rx="1" fill="#f472b6" opacity="0.4" />
      <rect x="138" y="232" width="50" height="2" rx="1" fill="#f472b6" opacity="0.4" />
      <circle cx="194" cy="252" r="5" fill="none" stroke="#f472b6" strokeOpacity="0.6" />
      {animated && <Sparks list={sparks} y={210} colour="#f472b6" />}
    </g>
  );
}

/** A full standing robot. `animated` turns on the float, sparks, eyes and breathing. */
export function Robot({ kind = 'amber', className = '', style, shadow = true, animated = true, title }) {
  const tone = Tones[kind] || Tones.amber;
  const sparks = useMemo(() => makeSparks(kind === 'amber' ? 9 : 7, 140, 200, kind.length + kind.charCodeAt(0)), [kind]);
  const eyeClass = !animated ? undefined : kind === 'amber' ? 'rb-scan' : 'rb-pulse';
  return (
    <svg viewBox="70 60 200 340" className={`overflow-visible ${className}`} style={style} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <style>{styles}</style>
      {shadow && <ellipse cx="170" cy="390" rx="80" ry="9" fill="#000" opacity="0.16" />}
      <g className={animated ? 'rb-breathe' : undefined}>
        <g transform="translate(0, 10)">
          <path d="M110 160 L230 160 L250 380 L90 380 Z" fill={tone.body} />
          <path d="M165 160 L175 160 L185 380 L155 380 Z" fill={tone.trim} />
          <rect x="100" y="160" width="140" height="40" rx="10" fill={tone.head} />
        </g>
        <rect x="110" y="80" width="120" height="90" rx="15" fill={tone.head} />
        <rect x="130" y="100" width="80" height="70" rx="8" fill={tone.visor} />
        <rect x="150" y="125" width="40" height="6" rx="1" fill={tone.eye} className={eyeClass} style={{ filter: `drop-shadow(0 0 5px ${tone.eye})` }} />
      </g>
      <Held kind={kind} sparks={sparks} animated={animated} />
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
      <rect x="150" y="125" width="40" height="6" rx="1" fill={tone.eye} style={{ filter: `drop-shadow(0 0 3px ${tone.eye})` }} />
    </svg>
  );
}

export default Robot;
