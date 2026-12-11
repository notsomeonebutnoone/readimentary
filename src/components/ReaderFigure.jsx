import React from 'react';

/**
 * The Readimentary reader characters (amber book, teal scroll, pink tablet),
 * redrawn as one parametric SVG so all three share proportions, outlines and
 * motion. viewBox stays 340x420 so existing layouts keep their geometry.
 */
const TONES = {
  amber: { accent: '#fbbf24', robe: '#191714', robeDark: '#0f0e0c', head: '#26231f', visor: '#0b0a08' },
  teal: { accent: '#2dd4bf', robe: '#121716', robeDark: '#0b0f0e', head: '#1b2221', visor: '#050908' },
  pink: { accent: '#f472b6', robe: '#1a1217', robeDark: '#100b0e', head: '#2a1a23', visor: '#090507' }
};

function HeldBook({ accent }) {
  return (
    <g>
      <path d="M118 214l52 8 52-8v48l-52 8-52-8z" fill="#78350f" />
      <path d="M122 216l48 7v44l-48-7z" fill="#fef3c7" />
      <path d="M218 216l-48 7v44l48-7z" fill="#fde68a" />
      <path d="M170 223v44" stroke="#92400e" strokeWidth="1.2" />
      <g stroke="#92400e" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round">
        <path d="M131 228l30 4M131 237l30 4M131 246l24 3.4" />
        <path d="M179 232l30-4M179 241l30-4M179 250l22-3" />
      </g>
      <rect x="166.5" y="231" width="7" height="9" rx="1" fill={accent} opacity=".9" />
    </g>
  );
}

function HeldScroll({ accent }) {
  return (
    <g>
      <rect x="132" y="216" width="76" height="52" fill={accent} fillOpacity=".08" stroke={accent} strokeOpacity=".35" />
      <g stroke={accent} strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round">
        <path d="M142 230h56M142 240h44M142 250h52M142 260h30" />
      </g>
      <rect x="122" y="208" width="96" height="10" rx="5" fill="#0f1716" stroke={accent} strokeOpacity=".7" />
      <rect x="122" y="266" width="96" height="10" rx="5" fill="#0f1716" stroke={accent} strokeOpacity=".7" />
      <circle cx="122" cy="213" r="3" fill={accent} /><circle cx="218" cy="213" r="3" fill={accent} />
      <circle cx="122" cy="271" r="3" fill={accent} /><circle cx="218" cy="271" r="3" fill={accent} />
    </g>
  );
}

function HeldTablet({ accent }) {
  return (
    <g>
      <rect x="128" y="208" width="84" height="62" rx="7" fill="#0c0a0b" stroke={accent} strokeOpacity=".75" />
      <rect x="134" y="214" width="72" height="50" rx="3" fill={accent} fillOpacity=".1" />
      <path d="M170 220v38" stroke={accent} strokeOpacity=".5" strokeDasharray="2 3" />
      <rect x="152" y="235" width="36" height="7" rx="2" fill={accent} fillOpacity=".25" />
      <rect x="167" y="234" width="6" height="9" rx="1" fill={accent} />
      <circle cx="170" cy="266" r="1.6" fill={accent} fillOpacity=".7" />
    </g>
  );
}

const ITEMS = { book: HeldBook, scroll: HeldScroll, tablet: HeldTablet };

export default function ReaderFigure({
  tone = 'amber',
  item = 'book',
  particles = [],
  visor = 'blink',
  figureRef,
  className = '',
  width = 340,
  height = 420,
  idSuffix = tone
}) {
  const t = TONES[tone] || TONES.amber;
  const Item = ITEMS[item] || HeldBook;
  const gradId = `robe-${idSuffix}`;
  const visorId = `visor-${idSuffix}`;
  return (
    <svg width={width} height={height} viewBox="0 0 340 420" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.robe} />
          <stop offset="1" stopColor={t.robeDark} />
        </linearGradient>
        <radialGradient id={visorId} cx=".5" cy=".45" r=".7">
          <stop offset="0" stopColor={t.accent} stopOpacity=".14" />
          <stop offset="1" stopColor={t.visor} stopOpacity="1" />
        </radialGradient>
      </defs>
      <g ref={figureRef} style={{ transformOrigin: '170px 380px' }}>
        <ellipse cx="170" cy="386" rx="86" ry="9" fill="#000" opacity=".55" />
        <ellipse cx="170" cy="386" rx="54" ry="4" fill={t.accent} opacity=".08" />

        {/* robe */}
        <path d="M114 168h112l26 206a10 10 0 01-10 11H98a10 10 0 01-10-11z" fill={`url(#${gradId})`} stroke={t.accent} strokeOpacity=".18" />
        <path d="M170 176v206" stroke={t.accent} strokeOpacity=".14" />
        <path d="M134 196l-14 182M206 196l14 182" stroke="#fff" strokeOpacity=".035" strokeWidth="6" strokeLinecap="round" />
        <rect x="100" y="160" width="140" height="38" rx="14" fill={t.head} stroke={t.accent} strokeOpacity=".2" />

        {/* head + hood */}
        <path d="M112 112c0-30 24-46 58-46s58 16 58 46v50a10 10 0 01-10 10H122a10 10 0 01-10-10z" fill={t.head} stroke={t.accent} strokeOpacity=".28" />
        <rect x="129" y="98" width="82" height="62" rx="12" fill={`url(#${visorId})`} stroke={t.accent} strokeOpacity=".22" />
        <circle cx="170" cy="62" r="3" fill={t.accent} opacity=".9" className="figure-beacon" />
        <path d="M170 65v4" stroke={t.accent} strokeOpacity=".5" />
        <rect
          x="148" y="124" width="44" height="7" rx="3.5" fill={t.accent}
          className={visor === 'blink' ? 'figure-visor-blink' : 'figure-visor-pulse'}
          style={{ filter: `drop-shadow(0 0 5px ${t.accent})` }}
        />

        {/* arms */}
        <path d="M112 186c-10 22-6 40 18 52" fill="none" stroke={t.head} strokeWidth="13" strokeLinecap="round" />
        <path d="M228 186c10 22 6 40-18 52" fill="none" stroke={t.head} strokeWidth="13" strokeLinecap="round" />

        {/* held item */}
        <g className="figure-item">
          <Item accent={t.accent} />
          <g fill={t.accent}>
            {particles.map((p) => (
              <rect key={p.id} x={p.x} y="212" width={p.size || 2} height={p.size || 2} rx=".5" opacity="0" style={{ '--drift': `${p.drift}px`, animation: `magic-rise ${p.duration || 2.6}s infinite ease-out`, animationDelay: `${p.delay}s` }} />
            ))}
          </g>
        </g>
        <circle cx="131" cy="238" r="7" fill={t.head} stroke={t.accent} strokeOpacity=".3" />
        <circle cx="209" cy="238" r="7" fill={t.head} stroke={t.accent} strokeOpacity=".3" />
      </g>
    </svg>
  );
}

export function MiniReader({ tone = 'amber', eyeOffset = { x: 0, y: 0 } }) {
  const t = TONES[tone] || TONES.amber;
  return (
    <svg viewBox="0 0 92 116" aria-hidden="true">
      <ellipse cx="46" cy="108" rx="27" ry="4" fill="#000" opacity=".55" />
      <path d="M27 54h38l9 48a4 4 0 01-4 4H22a4 4 0 01-4-4z" fill={t.robe} stroke={t.accent} strokeOpacity=".3" />
      <path d="M20 34c0-14 11-22 26-22s26 8 26 22v20a5 5 0 01-5 5H25a5 5 0 01-5-5z" fill={t.head} stroke={t.accent} strokeOpacity=".5" />
      <rect x="28" y="27" width="36" height="24" rx="5" fill={t.visor} />
      <g style={{ transform: `translate(${eyeOffset.x}px,${eyeOffset.y}px)`, transition: 'transform 90ms linear' }}>
        <rect x="35" y="36" width="22" height="4" rx="2" fill={t.accent} />
      </g>
      <circle cx="46" cy="9" r="2" fill={t.accent} />
      <path d="M34 72h24M31 82h30" stroke={t.accent} strokeOpacity=".35" strokeLinecap="round" />
    </svg>
  );
}
