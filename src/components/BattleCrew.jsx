import React, { useEffect, useMemo, useState } from 'react';

// The three Readimentary robots in battle mode, drawn with the same shapes and colours as the
// landing page crew (amber with the book, teal with the scroll, pink with the tablet).
// Scenes:
//   arena    before a battle: words flash over the crew while teal and pink race
//   waiting  waiting for an opponent: amber scans, radar rings go out, teal and pink look around
//   win      you won: amber jumps, confetti
//   lose     they won: amber slumps, teal and pink jump
//   draw     a draw: all three bob together
//   solo     a solo test finished: everyone jumps, confetti

const WORDS = ['Read', 'faster', 'every', 'round', 'beat', 'your', 'friend'];
const orpOf = (word) => Math.max(0, Math.floor((word.length - 1) / 2));

const styles = `
  .bc-fig { transform-box: fill-box; transform-origin: 50% 100%; }
  @keyframes bc-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
  @keyframes bc-race-l { 0%, 100% { transform: translateX(0) rotate(0deg); } 50% { transform: translateX(10px) rotate(3deg); } }
  @keyframes bc-race-r { 0%, 100% { transform: translateX(0) rotate(0deg); } 50% { transform: translateX(-10px) rotate(-3deg); } }
  @keyframes bc-jump { 0%, 100% { transform: translateY(0) scale(1, 1); } 12% { transform: translateY(2px) scale(1.04, 0.94); } 32% { transform: translateY(-30px) scale(0.98, 1.04); } 52% { transform: translateY(0) scale(1.03, 0.97); } 64% { transform: translateY(-12px); } 78% { transform: translateY(0); } }
  @keyframes bc-slump { 0%, 100% { transform: translateY(3px) rotate(-3deg); } 50% { transform: translateY(5px) rotate(-5deg); } }
  @keyframes bc-peek-l { 0%, 60%, 100% { transform: translateX(0); } 70%, 90% { transform: translateX(14px); } }
  @keyframes bc-peek-r { 0%, 10%, 40%, 100% { transform: translateX(0); } 20%, 30% { transform: translateX(-14px); } }
  @keyframes bc-scan { 0%, 100% { transform: translateX(-6px); } 50% { transform: translateX(6px); } }
  @keyframes bc-ring { 0% { transform: scale(0.2); opacity: 0.7; } 100% { transform: scale(1.6); opacity: 0; } }
  @keyframes bc-blink { 0%, 92%, 100% { opacity: 1; } 95% { opacity: 0.2; } }
  @keyframes bc-dim { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.6; } }
  @keyframes bc-fall { 0% { transform: translate(0, -20px) rotate(0deg); opacity: 0; } 10% { opacity: 1; } 100% { transform: translate(var(--dx), 190px) rotate(var(--rot)); opacity: 0; } }
  @keyframes bc-spark { 0%, 100% { opacity: 0.3; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.15); } }
  @keyframes bc-word-in { 0% { opacity: 0; transform: translateY(4px); } 100% { opacity: 1; transform: translateY(0); } }
  .bc-ring { transform-box: fill-box; transform-origin: center; animation: bc-ring 2.4s ease-out infinite; }
  .bc-spark { transform-box: fill-box; transform-origin: center; animation: bc-spark 1.2s ease-in-out infinite; }
  .bc-word { animation: bc-word-in 180ms cubic-bezier(0.23, 1, 0.32, 1); }
  @media (prefers-reduced-motion: reduce) {
    .bc-stage *, .bc-stage { animation: none !important; transition: none !important; }
  }
`;

// Robot body, the same drawing as the landing crew. `body` and `trim` are the robot's two tones.
const Body = ({ body, trim, head, visor, eye, eyeStyle }) => (
  <>
    <ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.45" />
    <g transform="translate(0, 10)">
      <path d="M110 160 L230 160 L250 380 L90 380 Z" fill={body} />
      <path d="M165 160 L175 160 L185 380 L155 380 Z" fill={trim} />
      <rect x="100" y="160" width="140" height="40" rx="10" fill={head} />
    </g>
    <rect x="110" y="80" width="120" height="90" rx="15" fill={head} />
    <rect x="130" y="100" width="80" height="70" rx="8" fill={visor} />
    <rect x="150" y="125" width="40" height="6" fill={eye} style={eyeStyle} />
  </>
);

const Amber = ({ eyeStyle }) => (
  <>
    <Body body="#171717" trim="#222" head="#262626" visor="#0a0a0a" eye="#fbbf24" eyeStyle={eyeStyle} />
    <rect x="130" y="210" width="80" height="50" rx="2" fill="#78350f" />
    <rect x="135" y="215" width="70" height="40" rx="1" fill="#fef3c7" />
  </>
);

const Teal = ({ eyeStyle }) => (
  <>
    <Body body="#121212" trim="#1a1a1a" head="#1a1a1a" visor="#050505" eye="#2dd4bf" eyeStyle={eyeStyle} />
    {/* Teal's laptop: lit screen with lines of code, keyboard deck below. */}
    <rect x="128" y="200" width="84" height="56" rx="4" fill="#0b1220" stroke="#2dd4bf" strokeWidth="1" />
    <rect x="132" y="204" width="76" height="48" rx="2" fill="#2dd4bf" opacity="0.12" />
    <rect x="137" y="210" width="44" height="2.6" rx="1.3" fill="#2dd4bf" opacity="0.85" />
    <rect x="144" y="217" width="58" height="2.6" rx="1.3" fill="#2dd4bf" opacity="0.75" />
    <rect x="137" y="224" width="36" height="2.6" rx="1.3" fill="#2dd4bf" opacity="0.65" />
    <rect x="144" y="231" width="52" height="2.6" rx="1.3" fill="#2dd4bf" opacity="0.55" />
    <path d="M116 256 H224 L232 266 H108 Z" fill="#1f2937" stroke="#2dd4bf" strokeWidth="0.6" />
  </>
);

const Pink = ({ eyeStyle }) => (
  <>
    <Body body="#1a1216" trim="#2d1a22" head="#2d1a22" visor="#050505" eye="#f472b6" eyeStyle={eyeStyle} />
    <rect x="130" y="210" width="80" height="55" rx="2" fill="#f472b615" stroke="#f472b6" strokeWidth="0.5" />
  </>
);

// Places a 340x420 robot drawing into the stage at (x, y) with a scale.
const Place = ({ x, y, s, anim, delay = 0, children }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="bc-fig" style={anim ? { animation: anim, animationDelay: `${delay}s` } : undefined}>{children}</g>
  </g>
);

const CONFETTI_COLOURS = ['#fbbf24', '#2dd4bf', '#f472b6', '#fef3c7'];

export default function BattleCrew({ scene = 'arena', className = '' }) {
  const [wordIndex, setWordIndex] = useState(0);
  const confetti = useMemo(() => Array.from({ length: 22 }).map((_, i) => ({
    id: i,
    x: 60 + Math.random() * 480,
    dx: `${(Math.random() - 0.5) * 60}px`,
    rot: `${(Math.random() - 0.5) * 720}deg`,
    delay: Math.random() * 2.4,
    duration: 2.2 + Math.random() * 1.6,
    colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
    w: 4 + Math.random() * 4
  })), []);

  useEffect(() => {
    if (scene !== 'arena') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setWordIndex((i) => (i + 1) % WORDS.length), 420);
    return () => clearInterval(timer);
  }, [scene]);

  const word = WORDS[wordIndex];
  const orp = orpOf(word);
  const celebrate = scene === 'win' || scene === 'solo';

  // Robot motion per scene: [amber, teal, pink]
  const motion = {
    arena: ['bc-bob 1.6s ease-in-out infinite', 'bc-race-l 0.9s ease-in-out infinite', 'bc-race-r 0.9s ease-in-out infinite'],
    waiting: ['bc-bob 2.4s ease-in-out infinite', 'bc-peek-l 3.2s ease-in-out infinite', 'bc-peek-r 3.2s ease-in-out infinite'],
    win: ['bc-jump 1.4s ease-in-out infinite', 'bc-bob 1.4s ease-in-out infinite', 'bc-bob 1.4s ease-in-out infinite'],
    lose: ['bc-slump 2.6s ease-in-out infinite', 'bc-jump 1.4s ease-in-out infinite', 'bc-jump 1.4s ease-in-out infinite'],
    draw: ['bc-bob 1.2s ease-in-out infinite', 'bc-bob 1.2s ease-in-out infinite', 'bc-bob 1.2s ease-in-out infinite'],
    solo: ['bc-jump 1.4s ease-in-out infinite', 'bc-jump 1.4s ease-in-out infinite', 'bc-jump 1.4s ease-in-out infinite']
  }[scene] || [];

  const amberEye = scene === 'waiting' ? { animation: 'bc-scan 1.6s ease-in-out infinite', transformBox: 'fill-box' }
    : scene === 'lose' ? { animation: 'bc-dim 2.6s ease-in-out infinite' }
    : { animation: 'bc-blink 4s infinite' };

  return (
    <div className={`bc-stage pointer-events-none select-none ${className}`} aria-hidden="true">
      <style>{styles}</style>
      <svg viewBox="0 0 600 200" className="block w-full h-full" preserveAspectRatio="xMidYMax meet">
        {scene === 'waiting' && (
          <g transform="translate(300 118)">
            {[0, 0.8, 1.6].map((delay) => (
              <circle key={delay} className="bc-ring" cx="0" cy="0" r="90" fill="none" stroke="#fbbf24" strokeOpacity="0.5" strokeWidth="1.5" style={{ animationDelay: `${delay}s` }} />
            ))}
          </g>
        )}

        {scene === 'arena' && (
          <g>
            <rect x="225" y="8" width="150" height="40" rx="8" fill="#0a0a0a" stroke="#262626" />
            <line x1="300" y1="12" x2="300" y2="16" stroke="#fbbf24" strokeOpacity="0.6" />
            <line x1="300" y1="40" x2="300" y2="44" stroke="#fbbf24" strokeOpacity="0.6" />
            <text key={wordIndex} className="bc-word" x="300" y="36" textAnchor="middle" fontSize="20" fontWeight="600" fontFamily="ui-sans-serif, system-ui, sans-serif">
              <tspan fill="#e5e5e5">{word.slice(0, orp)}</tspan>
              <tspan fill="#fbbf24">{word[orp]}</tspan>
              <tspan fill="#e5e5e5">{word.slice(orp + 1)}</tspan>
            </text>
            <g transform="translate(300 150)"><path className="bc-spark" d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z" fill="#fbbf24" opacity="0.8" /></g>
          </g>
        )}

        {/* Back row: teal on the left, pink on the right. */}
        <Place x={129} y={40} s={0.36} anim={motion[1]} delay={scene === 'arena' ? 0 : 0.15}><Teal eyeStyle={{ animation: 'bc-blink 5s infinite' }} /></Place>
        <Place x={349} y={40} s={0.36} anim={motion[2]} delay={scene === 'arena' ? 0.45 : 0.3}><Pink eyeStyle={{ animation: 'bc-blink 4.5s infinite' }} /></Place>
        {/* Amber leads in the middle, a little larger. */}
        <Place x={232} y={28} s={0.4} anim={motion[0]}><Amber eyeStyle={amberEye} /></Place>

        {celebrate && confetti.map((c) => (
          <rect key={c.id} x={c.x} y="0" width={c.w} height={c.w * 0.6} rx="1" fill={c.colour}
            style={{ '--dx': c.dx, '--rot': c.rot, transformBox: 'fill-box', transformOrigin: 'center', animation: `bc-fall ${c.duration}s linear infinite`, animationDelay: `${c.delay}s`, opacity: 0 }} />
        ))}
      </svg>
    </div>
  );
}
