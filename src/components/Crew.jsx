import React, { useEffect, useMemo, useRef, useState } from 'react';

// The three Readimentary robots, drawn exactly as before. Amber leads, teal and pink take turns
// stepping forward. Their own small motions are part of the characters, so they stay.

const createParticles = (count, xRange) => Array.from({ length: count }).map((_, i) => ({
  id: i,
  x: xRange[0] + Math.random() * (xRange[1] - xRange[0]),
  delay: Math.random() * 3,
  duration: 2 + Math.random() * 2,
  drift: (Math.random() - 0.5) * 30,
  size: 1 + Math.random() * 2
}));

const styles = `
  @keyframes float-element { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-12px); } }
  @keyframes scan-eyes { 0%, 100% { width: 40px; transform: translateX(0); } 45% { width: 40px; transform: translateX(2px); } 50% { width: 0px; transform: translateX(2px); } 55% { width: 40px; transform: translateX(2px); } 90% { width: 40px; transform: translateX(-2px); } }
  @keyframes pulse-pink { 0%, 100% { opacity: 0.5; filter: drop-shadow(0 0 2px #f472b6); } 50% { opacity: 1; filter: drop-shadow(0 0 10px #f472b6); } }
  @keyframes pulse-teal { 0%, 100% { opacity: 0.5; filter: drop-shadow(0 0 2px #2dd4bf); } 50% { opacity: 1; filter: drop-shadow(0 0 10px #2dd4bf); } }
  @keyframes magic-rise { 0% { transform: translate(0, 0); opacity: 0; } 20% { opacity: 0.8; } 80% { opacity: 0.8; } 100% { transform: translate(var(--drift), -60px); opacity: 0; } }
  .crew-stage { --crew-scale: .52; }
  @media (min-width: 400px) { .crew-stage { --crew-scale: .6; } }
  @media (min-width: 640px) { .crew-stage { --crew-scale: .7; } }
  @media (min-width: 1024px) { .crew-stage { --crew-scale: .9; } }
  .crew-figure { transition: transform 700ms cubic-bezier(0.23, 1, 0.32, 1), opacity 700ms cubic-bezier(0.23, 1, 0.32, 1); }
`;

const poses = {
  0: { x: 0, y: -8, scale: 1.58, opacity: 1, z: 40 },
  1: { x: 156, y: 12, scale: 1.36, opacity: 0.72, z: 20 },
  2: { x: -156, y: 14, scale: 1.3, opacity: 0.64, z: 10 }
};

export default function Crew({ className = '' }) {
  const mainRef = useRef(null);
  const backRef = useRef(null);
  const oracleRef = useRef(null);
  const [center, setCenter] = useState(0);
  const bookParticles = useMemo(() => createParticles(8, [140, 200]), []);
  const tabletParticles = useMemo(() => createParticles(6, [140, 200]), []);
  const scrollParticles = useMemo(() => createParticles(6, [140, 200]), []);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let phase = 0;
    let frame;
    const breathe = () => {
      phase += 0.015;
      if (mainRef.current) mainRef.current.style.transform = `scale(${1 + Math.sin(phase) * 0.006})`;
      if (backRef.current) backRef.current.style.transform = `scale(${1.05 + Math.sin(phase + 0.8) * 0.005})`;
      if (oracleRef.current) oracleRef.current.style.transform = `scale(${1.03 + Math.sin(phase + 0.4) * 0.005})`;
      frame = requestAnimationFrame(breathe);
    };
    breathe();
    const swap = setInterval(() => setCenter((value) => (value + 1) % 3), 2300);
    return () => { cancelAnimationFrame(frame); clearInterval(swap); };
  }, []);

  const pose = (index) => {
    const p = poses[(index - center + 3) % 3];
    return {
      transform: `translate(-50%, -50%) translate(calc(${p.x}px * var(--crew-scale, 1)), calc(${p.y}px * var(--crew-scale, 1))) scale(calc(${p.scale} * var(--crew-scale, 1)))`,
      opacity: p.opacity,
      zIndex: p.z
    };
  };

  return (
    <div className={`crew-stage pointer-events-none select-none relative flex items-center justify-center ${className}`} aria-hidden="true">
      <style>{styles}</style>
      <div className="crew-figure absolute top-1/2 left-1/2" style={pose(2)}>
        <svg width="340" height="420" viewBox="0 0 340 420"><g ref={oracleRef} style={{ transformOrigin: 'center 200px' }}><ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.4" /><g transform="translate(0, 10)"><path d="M110 160 L230 160 L250 380 L90 380 Z" fill="#1a1216" /><path d="M165 160 L175 160 L185 380 L155 380 Z" fill="#2d1a22" /><rect x="100" y="160" width="140" height="40" rx="10" fill="#2d1a22" /></g><rect x="110" y="80" width="120" height="90" rx="15" fill="#2d1a22" /><rect x="130" y="100" width="80" height="70" rx="8" fill="#050505" /><rect x="150" y="125" width="40" height="6" fill="#f472b6" style={{ animation: 'pulse-pink 3.2s infinite ease-in-out', filter: 'drop-shadow(0 0 4px #f472b6)' }} /><g style={{ animation: 'float-element 3.5s ease-in-out infinite' }}><rect x="130" y="210" width="80" height="55" rx="2" fill="#f472b615" stroke="#f472b6" strokeWidth="0.5" /><g fill="#f472b6">{tabletParticles.map(p => (<rect key={p.id} x={p.x} y="210" width="2" height="2" opacity="0" style={{ '--drift': `${p.drift}px`, animation: 'magic-rise 2.5s infinite linear', animationDelay: `${p.delay}s` }} />))}</g></g></g></svg>
      </div>
      <div className="crew-figure absolute top-1/2 left-1/2" style={pose(1)}>
        <svg width="340" height="420" viewBox="0 0 340 420"><g ref={backRef} style={{ transformOrigin: 'center 200px' }}><ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.4" /><g transform="translate(0, 10)"><path d="M110 160 L230 160 L250 380 L90 380 Z" fill="#121212" /><path d="M165 160 L175 160 L185 380 L155 380 Z" fill="#1a1a1a" /><rect x="100" y="160" width="140" height="40" rx="10" fill="#1a1a1a" /></g><rect x="110" y="80" width="120" height="90" rx="15" fill="#1a1a1a" /><rect x="130" y="100" width="80" height="70" rx="8" fill="#050505" /><rect x="150" y="125" width="40" height="6" fill="#2dd4bf" style={{ animation: 'pulse-teal 4s infinite ease-in-out' }} /><g style={{ animation: 'float-element 4s ease-in-out infinite' }}><rect x="125" y="205" width="90" height="8" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="0.5" /><rect x="125" y="275" width="90" height="8" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="0.5" /><rect x="135" y="213" width="70" height="62" fill="#2dd4bf" opacity="0.1" /><g fill="#2dd4bf">{scrollParticles.map(p => (<rect key={p.id} x={p.x} y="213" width="2" height="2" opacity="0" style={{ '--drift': `${p.drift}px`, animation: 'magic-rise 2.8s infinite linear', animationDelay: `${p.delay}s` }} />))}</g></g></g></svg>
      </div>
      <div className="crew-figure absolute top-1/2 left-1/2" style={pose(0)}>
        <svg width="340" height="420" viewBox="0 0 340 420"><g ref={mainRef} style={{ transformOrigin: 'center 400px' }}><ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.6" /><g transform="translate(0, 10)"><path d="M110 160 L230 160 L250 380 L90 380 Z" fill="#171717" /><path d="M165 160 L175 160 L185 380 L155 380 Z" fill="#222" /><rect x="100" y="160" width="140" height="40" rx="10" fill="#262626" /></g><rect x="110" y="80" width="120" height="90" rx="15" fill="#262626" /><rect x="130" y="100" width="80" height="70" rx="8" fill="#0a0a0a" /><rect x="150" y="125" width="40" height="6" fill="#fbbf24" style={{ animation: 'scan-eyes 5s infinite ease-in-out' }} /><g style={{ animation: 'float-element 3s ease-in-out infinite' }}><rect x="130" y="210" width="80" height="50" rx="2" fill="#78350f" /><rect x="135" y="215" width="70" height="40" rx="1" fill="#fef3c7" /><g fill="#fbbf24">{bookParticles.map((p) => (<rect key={p.id} x={p.x} y="210" width={p.size} height={p.size} opacity="0" style={{ '--drift': `${p.drift}px`, animation: `magic-rise ${p.duration}s infinite ease-out`, animationDelay: `${p.delay}s` }} />))}</g></g></g></svg>
      </div>
    </div>
  );
}
