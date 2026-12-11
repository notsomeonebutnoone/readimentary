import React, { useEffect, useRef, useState, useMemo } from 'react';
import { savePendingUpgrade, clearPendingUpgrade } from './lib/pendingUpgrade';
import { BookOpen, ArrowRight, Check, Zap, Shield, Mail, X, Lock, Menu, Play, Pause, RotateCcw, Gauge } from 'lucide-react';
import { Link as ScrollLink } from 'react-scroll';
import { PLANS, isPro } from './lib/plans';
import { api } from './lib/apiClient';
import { BrandMark, BrandLockup } from './components/BrandMark';
import { ReadingMath, HowItWorks, FinalCta } from './components/LandingStory';
import BattleArena from './components/BattleArena';

const KineticDataOrb = () => {
  const marks = useMemo(() => Array.from({ length: 132 }, (_, index) => {
    const vertical = 1 - (2 * (index + 0.5)) / 132;
    const radius = Math.sqrt(1 - vertical * vertical);
    const angle = index * 2.399963;
    const x = Math.cos(angle) * radius;
    const depth = Math.sin(angle) * radius;
    return {
      x: 240 + x * 184,
      y: 240 + vertical * 184,
      depth,
      height: 3 + (index % 5) * 2.2,
      glyph: index % 11 === 0
    };
  }), []);

  return (
    <div className="kinetic-orb" aria-hidden="true">
      <svg viewBox="0 0 480 480" className="w-full h-full">
        <defs>
          <radialGradient id="orb-core"><stop offset="0" stopColor="#f59e0b" stopOpacity=".12"/><stop offset=".58" stopColor="#2dd4bf" stopOpacity=".035"/><stop offset="1" stopColor="#050505" stopOpacity="0"/></radialGradient>
          <clipPath id="orb-clip"><circle cx="240" cy="240" r="190"/></clipPath>
        </defs>
        <circle cx="240" cy="240" r="208" fill="url(#orb-core)"/>
        <g className="kinetic-orb-grid" fill="none" stroke="white">
          <ellipse cx="240" cy="240" rx="188" ry="64" strokeOpacity=".06"/>
          <ellipse cx="240" cy="240" rx="188" ry="122" strokeOpacity=".045"/>
          <ellipse cx="240" cy="240" rx="72" ry="188" strokeOpacity=".055"/>
          <ellipse cx="240" cy="240" rx="132" ry="188" strokeOpacity=".035"/>
        </g>
        <g clipPath="url(#orb-clip)" className="kinetic-orb-marks">
          {marks.map((mark, index) => mark.glyph ? (
            <text key={index} x={mark.x} y={mark.y} fill={mark.depth > 0 ? '#f59e0b' : '#ffffff'} fillOpacity={0.12 + ((mark.depth + 1) / 2) * 0.36} fontSize="7" fontFamily="monospace">{index % 22 === 0 ? 'T' : '⌁'}</text>
          ) : (
            <rect key={index} x={mark.x} y={mark.y} width={index % 4 === 0 ? 3 : 1.4} height={mark.height} rx=".7" fill={mark.depth > .15 ? '#2dd4bf' : '#ffffff'} fillOpacity={0.08 + ((mark.depth + 1) / 2) * 0.42}/>
          ))}
        </g>
        <circle cx="240" cy="240" r="190" fill="none" stroke="#f59e0b" strokeOpacity=".16" strokeDasharray="2 11"/>
        <path className="kinetic-orb-scan" d="M46 240h388" stroke="#2dd4bf" strokeOpacity=".35" strokeWidth="1"/>
        <g fill="#f59e0b"><circle cx="84" cy="126" r="2"/><circle cx="396" cy="318" r="2"/><circle cx="318" cy="68" r="1.6"/></g>
      </svg>
    </div>
  );
};

const CharacterRail = ({ mousePos, activeSectionId }) => {
  const eyeX = (mousePos.x - .5) * 8;
  const eyeY = (mousePos.y - .5) * 5;
  const colors = ['#fbbf24', '#2dd4bf', '#f472b6'];
  return <aside className={`character-rail ${activeSectionId === 'hero' ? '' : 'is-following'}`} aria-hidden="true">
    {colors.map((color, index) => <div key={color} className={`rail-character rail-character-${index}`} style={{'--rail-color':color,'--rail-delay':`${index * 120}ms`}}>
      <svg viewBox="0 0 92 116">
        <ellipse cx="46" cy="108" rx="27" ry="4" fill="#000" opacity=".55"/>
        <path d="M25 50h42l8 54H17z" fill="#171717" stroke={color} strokeOpacity=".28"/>
        <rect x="20" y="15" width="52" height="42" rx="8" fill="#242424" stroke={color} strokeOpacity=".5"/>
        <rect x="28" y="24" width="36" height="24" rx="5" fill="#050505"/>
        <g style={{transform:`translate(${eyeX}px,${eyeY}px)`,transformOrigin:'46px 36px',transition:'transform 90ms linear'}}>
          <circle cx="39" cy="36" r="3" fill={color}/><circle cx="53" cy="36" r="3" fill={color}/>
        </g>
        <path d="M34 70h24M31 80h30M36 90h20" stroke={color} strokeOpacity=".35"/>
      </svg>
    </div>)}
  </aside>;
};

// --- HELPER COMPONENTS ---
const NavLink = ({ children, targetId, delay, onNavigate }) => {
  const handleClick = () => {
    if (onNavigate) onNavigate();
  };

  return (
    <ScrollLink
      to={targetId}
      containerId="landing-scroll-container"
      smooth={true}
      duration={550}
      offset={-100}
      onClick={handleClick}
      style={{ animationDelay: delay }}
      className="cursor-pointer text-[11px] tracking-[0.2em] uppercase font-bold text-white/50 hover:text-amber-500 transition-colors duration-300 animate-nav-item-in opacity-0"
    >
      {children}
    </ScrollLink>
  );
};




const ReadimentaryButton = ({ children, onClick, onMouseEnter, onMouseLeave, color = "amber", fullWidth = false }) => {
  const colorStyles = {
    amber: "bg-amber-500/10 border-amber-500/30 text-amber-500",
    teal: "bg-teal-500/10 border-teal-500/30 text-teal-500",
    pink: "bg-pink-500/10 border-pink-500/30 text-pink-500"
  };
  return (
    <div className={`relative group ${fullWidth ? 'block w-full' : 'inline-block'}`}>
      <button
        type="button"
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className={`relative z-10 flex items-center gap-4 backdrop-blur-xl border ${colorStyles[color]} px-10 py-5 font-bold tracking-[0.2em] transition-all duration-300 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 text-xs uppercase ${fullWidth ? 'w-full justify-center' : ''}`}
      >
        {children}
      </button>
      <div className={`absolute inset-0 pointer-events-none border ${colorStyles[color].split(' ')[1].replace('/30', '/20')} translate-x-1.5 translate-y-1.5 z-0 transition-transform duration-300 group-hover:translate-x-2 group-hover:translate-y-2`} />
    </div>
  );
};

export default function Landing({ onEnter = () => {}, onEmailAuth = async () => {}, onUpgrade = () => {}, authProviders = null, user = null, authError = '', loginRequestKey = 0 }) {
  const accountsLive = Boolean(authProviders);
  const containerRef = useRef(null);
  const mainFigureRef = useRef(null);
  const backFigureRef = useRef(null);
  const oracleFigureRef = useRef(null);
  const breatheFrameRef = useRef(null);

  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [showLogin, setShowLogin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [socialNotice, setSocialNotice] = useState('');
  const [featuresHighlighted, setFeaturesHighlighted] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState('hero');
  const [pastHero, setPastHero] = useState(false);
  const [loginReason, setLoginReason] = useState('');
  const [showEmail, setShowEmail] = useState(false);
  const [testKey, setTestKey] = useState(0);
  const [exitOffer, setExitOffer] = useState(false);
  const [loopCharacterIndex, setLoopCharacterIndex] = useState(0);

  // Sample reader state
  const [sampleIndex, setSampleIndex] = useState(0);
  const [samplePlaying, setSamplePlaying] = useState(false);
  const [sampleParseProgress, setSampleParseProgress] = useState(18);

  useEffect(() => {
    if (!showLogin) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setShowLogin(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showLogin]);

  useEffect(() => {
    if (loginRequestKey > 0) setShowLogin(true);
  }, [loginRequestKey]);

  useEffect(() => { if (!showLogin) { setLoginReason(''); setShowEmail(false); } }, [showLogin]);
  useEffect(() => { if (user) { setShowLogin(false); setExitOffer(false); } }, [user]);

  // Desktop only: when the pointer heads for the tab bar, offer the free speed test once per visit.
  useEffect(() => {
    if (user || typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return undefined;
    const armedAt = Date.now();
    const onOut = (event) => {
      if (event.relatedTarget || event.clientY > 8 || Date.now() - armedAt < 8000) return;
      try { if (sessionStorage.getItem('readimentary-exit-offer')) return; sessionStorage.setItem('readimentary-exit-offer', '1'); } catch { /* private mode */ }
      if (document.getElementById('battle-answer') || document.querySelector('[aria-label^="Round "]')) return;
      setExitOffer(true);
    };
    document.addEventListener('mouseout', onOut);
    return () => document.removeEventListener('mouseout', onOut);
  }, [user]);

  // --- Particle Data ---
  const createParticles = (count, xRange) => Array.from({ length: count }).map((_, i) => ({
    id: i,
    x: xRange[0] + Math.random() * (xRange[1] - xRange[0]),
    delay: Math.random() * 3,
    duration: 2 + Math.random() * 2,
    drift: (Math.random() - 0.5) * 30,
    size: 1 + Math.random() * 2
  }));

  const bookParticles = useMemo(() => createParticles(8, [140, 200]), []);
  const tabletParticles = useMemo(() => createParticles(6, [140, 200]), []);
  const scrollParticles = useMemo(() => createParticles(6, [140, 200]), []);
  const sectionCharacterMap = useMemo(() => ({
    hero: null,      // Loop animation in hero
    features: 1,     // Blue/teal character
    pricing: 2,      // Pink character
    faq: 0,          // Amber character
    docs: 1          // Blue/teal character
  }), []);
  const sectionOrder = useMemo(() => ['hero', 'features', 'pricing', 'faq', 'docs'], []);
  const controlledCharacterIndex = sectionCharacterMap[activeSectionId];
  const centerCharacterIndex = controlledCharacterIndex ?? loopCharacterIndex;
  const sectionDepth = Math.max(0, sectionOrder.indexOf(activeSectionId));

  const getCharacterTransformStyle = (characterIndex) => {
    const offsets = {
      0: { x: 0, y: -8, scale: 1.58, opacity: 1, z: 40 },
      1: { x: 156, y: 12, scale: 1.36, opacity: 0.72, z: 20 },
      2: { x: -156, y: 14, scale: 1.3, opacity: 0.64, z: 10 }
    };

    const delta = (characterIndex - centerCharacterIndex + 3) % 3;
    const pose = offsets[delta];
    const yScrollDrift = sectionDepth * 24;

    return {
      transform: `translate(-50%, -50%) translate(calc(${pose.x}px * var(--crew-scale, 1)), calc(${pose.y + yScrollDrift}px * var(--crew-scale, 1))) scale(calc(${pose.scale} * var(--crew-scale, 1)))`,
      opacity: pose.opacity,
      zIndex: pose.z
    };
  };

  const animations = `
    @keyframes float-element { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-12px); } }
    @keyframes scan-eyes { 0%, 100% { width: 40px; transform: translateX(0); } 45% { width: 40px; transform: translateX(2px); } 50% { width: 0px; transform: translateX(2px); } 55% { width: 40px; transform: translateX(2px); } 90% { width: 40px; transform: translateX(-2px); } }
    @keyframes pulse-pink { 0%, 100% { opacity: 0.5; filter: drop-shadow(0 0 2px #f472b6); } 50% { opacity: 1; filter: drop-shadow(0 0 10px #f472b6); } }
    @keyframes pulse-teal { 0%, 100% { opacity: 0.5; filter: drop-shadow(0 0 2px #2dd4bf); } 50% { opacity: 1; filter: drop-shadow(0 0 10px #2dd4bf); } }
    @keyframes magic-rise { 0% { transform: translate(0, 0); opacity: 0; } 20% { opacity: 0.8; } 80% { opacity: 0.8; } 100% { transform: translate(var(--drift), -60px); opacity: 0; } }
    @keyframes charBoot {
      0% { opacity: 0; transform: scale(0.5) translateY(40px); filter: brightness(3) blur(10px); }
      70% { opacity: 1; transform: scale(1.1) translateY(-5px); filter: brightness(1.5) blur(0px); }
      100% { opacity: 1; transform: scale(1) translateY(0); filter: brightness(1); }
    }
    @keyframes navSlideIn {
      0% { transform: translateY(-100%); opacity: 0; }
      100% { transform: translateY(0); opacity: 1; }
    }
    @keyframes navItemIn {
      0% { transform: translateY(-10px); opacity: 0; }
      100% { transform: translateY(0); opacity: 1; }
    }
    @keyframes samplePanelIn {
      0% { opacity: 0; transform: translateY(26px) scale(0.96); filter: blur(8px) brightness(1.4); }
      70% { opacity: 1; transform: translateY(-3px) scale(1.01); filter: blur(0px) brightness(1.08); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0px) brightness(1); }
    }
    @keyframes samplePanelGlow {
      0%, 100% { box-shadow: 0 0 0 rgba(245,158,11,0.0), 0 0 0 rgba(245,158,11,0.0); }
      50% { box-shadow: 0 0 18px rgba(245,158,11,0.14), 0 0 42px rgba(245,158,11,0.08); }
    }
    @keyframes sampleRailPulse {
      0%, 100% { opacity: 0.35; transform: scaleY(1); }
      50% { opacity: 0.9; transform: scaleY(1.06); }
    }
    @keyframes sampleWordPop {
      0% { opacity: 0.35; transform: translateY(6px) scale(0.98); filter: blur(1px); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }
    @keyframes sampleStatusPulse {
      0%, 100% { transform: scale(1); opacity: 0.5; }
      50% { transform: scale(1.35); opacity: 1; }
    }
    @keyframes sampleEq {
      0%, 100% { transform: scaleY(0.4); opacity: 0.4; }
      50% { transform: scaleY(1); opacity: 1; }
    }
    @keyframes featureCardIn {
      0% { opacity: 0; transform: translateY(24px) scale(0.96); filter: blur(8px); }
      70% { opacity: 1; transform: translateY(-2px) scale(1.01); filter: blur(0); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }
    @keyframes featureCardFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }
    @keyframes marquee {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    @keyframes revealElement { from { opacity: 0; transform: translateY(28px) scale(.975); filter: blur(7px); } to { opacity: 1; transform: none; filter: none; } }
    @keyframes drawFigure { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes fillBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes drawRing { from { stroke-dashoffset: 1; } to { stroke-dashoffset: var(--ring-end); } }
    @keyframes iconAlive { 0%,100% { transform: translateY(0) rotate(0); filter: drop-shadow(0 0 0 transparent); } 50% { transform: translateY(-3px) rotate(2deg); filter: drop-shadow(0 0 7px currentColor); } }
    .scroll-reveal { opacity: 0; transform: translateY(28px) scale(.975); filter: blur(7px); }
    .scroll-reveal.is-visible { animation: revealElement .8s cubic-bezier(.16,1,.3,1) both; animation-delay: var(--reveal-delay, 0ms); }
    .scroll-reveal svg path, .scroll-reveal svg circle { vector-effect: non-scaling-stroke; }
    .scroll-reveal.is-visible .chart-line { stroke-dasharray: 1; animation: drawFigure 1.25s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--reveal-delay, 0ms) + 180ms); }
    .scroll-reveal.is-visible .h-full[class*="bg-gradient"], .scroll-reveal.is-visible .data-bar { transform-origin: left; animation: fillBar 1.15s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--reveal-delay, 0ms) + 220ms); }
    .scroll-reveal.is-visible .metric-ring { animation: drawRing 1.5s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--reveal-delay, 0ms) + 240ms); }
    .scroll-reveal.is-visible svg:not(.kinetic-orb svg) { animation: iconAlive 4.8s ease-in-out 1.2s infinite; }
    .animate-boot-1 { animation: charBoot 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) 0.3s both; }
    .animate-boot-2 { animation: charBoot 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) 0.5s both; }
    .animate-boot-3 { animation: charBoot 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) 0.7s both; }
    .animate-nav-in { animation: navSlideIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-nav-item-in { animation: navItemIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-sample-in { animation: samplePanelIn 0.72s cubic-bezier(0.2, 0.8, 0.2, 1) 0.12s both; }
    .animate-sample-panel {
      animation:
        samplePanelIn 0.72s cubic-bezier(0.2, 0.8, 0.2, 1) 0.12s both,
        samplePanelGlow 4.2s ease-in-out 0.9s infinite;
    }
    .animate-sample-rail { animation: sampleRailPulse 2.2s ease-in-out infinite; }
    .animate-sample-word { animation: sampleWordPop 220ms cubic-bezier(0.2, 0.8, 0.2, 1); }
    .animate-sample-status { animation: sampleStatusPulse 1.3s ease-in-out infinite; }
    .animate-sample-eq { animation: sampleEq 0.9s ease-in-out infinite; transform-origin: bottom; }
    .animate-feature-card-in { animation: featureCardIn 0.85s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    .animate-feature-card-float { animation: featureCardFloat 4.6s ease-in-out infinite; }
    .marquee-track {
      display: flex;
      width: max-content;
      animation: marquee 24s linear infinite;
      will-change: transform;
    }
    @keyframes orbDrift { 0%, 100% { transform: translate3d(0,0,0) rotate(-3deg); } 50% { transform: translate3d(-18px,14px,0) rotate(3deg); } }
    @keyframes orbMarks { to { transform: rotate(360deg); } }
    @keyframes orbCounter { to { transform: rotate(-360deg); } }
    @keyframes orbScan { 0%,100% { transform: translateY(-128px); opacity: .12; } 50% { transform: translateY(128px); opacity: .7; } }
    .marquee-group {
      display: flex;
      flex-shrink: 0;
      min-width: 100vw;
      align-items: center;
      justify-content: space-around;
      gap: 3rem;
      padding-right: 3rem;
    }
    .kinetic-orb { position: absolute; width: min(68vw, 760px); aspect-ratio: 1; right: -7vw; top: 5%; opacity: .46; filter: drop-shadow(0 0 44px rgba(245,158,11,.05)); animation: orbDrift 11s ease-in-out infinite; will-change: transform; }
    .kinetic-orb-marks { transform-origin: 240px 240px; animation: orbMarks 44s linear infinite; }
    .kinetic-orb-grid { transform-origin: 240px 240px; animation: orbCounter 62s linear infinite; }
    .kinetic-orb-scan { animation: orbScan 6.5s ease-in-out infinite; }
    .character-rail { position: fixed; left: 14px; top: 50%; z-index: 45; display: flex; flex-direction: column; gap: 7px; transform: translate(-125%,-50%); opacity: 0; transition: transform .8s cubic-bezier(.16,1,.3,1), opacity .5s ease; pointer-events: none; }
    .character-rail.is-following { transform: translate(0,-50%); opacity: .9; }
    .rail-character { width: 58px; height: 70px; padding: 5px; border: 1px solid color-mix(in srgb, var(--rail-color) 25%, transparent); border-radius: 14px; background: rgba(8,8,8,.72); backdrop-filter: blur(12px); box-shadow: 0 0 25px color-mix(in srgb, var(--rail-color) 7%, transparent); animation: featureCardFloat 4s ease-in-out infinite; animation-delay: var(--rail-delay); transition: transform .3s ease, opacity .3s ease; }
    .rail-character:nth-child(2) { margin-left: 9px; }.rail-character:nth-child(3) { margin-left: 2px; }
    @media (max-width: 1023px) { .character-rail { display: none; } }
    @media (max-width: 768px) { .kinetic-orb { width: 560px; right: -300px; top: 2%; opacity: .16; } }
    .crew-stage { --crew-scale: .52; }
    @media (min-width: 400px) { .crew-stage { --crew-scale: .6; } }
    @media (min-width: 640px) { .crew-stage { --crew-scale: .78; } }
    @media (min-width: 768px) { .crew-stage { --crew-scale: 1; } }
    @media (prefers-reduced-motion: reduce) { .kinetic-orb, .kinetic-orb-marks, .kinetic-orb-grid, .kinetic-orb-scan, .scroll-reveal, .scroll-reveal * { animation: none !important; } .scroll-reveal { opacity: 1; transform: none; filter: none; } }
    section[id] { scroll-margin-top: 100px; }
  `;

  useEffect(() => {
    const scrollContainer = document.getElementById('landing-scroll-container');
    const getScrollTop = () => (scrollContainer ? scrollContainer.scrollTop : window.scrollY);
    const handleScroll = () => setScrolled(getScrollTop() > 20);
    const target = scrollContainer || window;
    target.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => target.removeEventListener('scroll', handleScroll);
  }, []);

  // Reveal every meaningful landing element as it enters the scroll viewport.
  useEffect(() => {
    const scrollContainer = document.getElementById('landing-scroll-container');
    const root = containerRef.current;
    if (!root) return;
    const elements = root.querySelectorAll('section:not(#hero) article, section:not(#hero) > div, footer > div');
    elements.forEach((element, index) => {
      element.classList.add('scroll-reveal');
      element.style.setProperty('--reveal-delay', `${(index % 4) * 75}ms`);
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { root: scrollContainer || null, threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const { left, width, top, height } = containerRef.current.getBoundingClientRect();
      setMousePos({ x: (e.clientX - left) / width, y: (e.clientY - top) / height });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    let phase = 0;
    const breathe = () => {
      phase += 0.015;
      if (mainFigureRef.current) mainFigureRef.current.style.transform = `scale(${1 + Math.sin(phase) * 0.006})`;
      if (backFigureRef.current) backFigureRef.current.style.transform = `scale(${1.05 + Math.sin(phase + 0.8) * 0.005})`;
      if (oracleFigureRef.current) oracleFigureRef.current.style.transform = `scale(${1.03 + Math.sin(phase + 0.4) * 0.005})`;
      breatheFrameRef.current = requestAnimationFrame(breathe);
    };
    breathe();
    return () => cancelAnimationFrame(breatheFrameRef.current);
  }, []);

  // Hero loop: center swaps amber -> blue -> pink continuously
  useEffect(() => {
    const interval = setInterval(() => {
      setLoopCharacterIndex((prev) => (prev + 1) % 3);
    }, 2300);
    return () => clearInterval(interval);
  }, []);

  // The mobile action bar appears once the hero's own button has scrolled away.
  useEffect(() => {
    const scrollContainer = document.getElementById('landing-scroll-container');
    const target = scrollContainer || window;
    const onScroll = () => {
      const top = scrollContainer ? scrollContainer.scrollTop : window.scrollY;
      setPastHero(top > window.innerHeight * 0.85);
    };
    onScroll();
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, []);

  const startSpeedTest = () => { setExitOffer(false); setMenuOpen(false); setTestKey((key) => key + 1); };
  const openSignup = (reason = '') => { setLoginReason(reason); if (reason === 'pro') savePendingUpgrade(); else clearPendingUpgrade(); setShowLogin(true); };

  // Section mapping: character focus follows scrolling context
  useEffect(() => {
    const sectionIds = ['hero', 'features', 'pricing', 'faq', 'docs'];
    const scrollContainer = document.getElementById('landing-scroll-container');
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        root: scrollContainer || null,
        threshold: [0.2, 0.35, 0.5, 0.7],
        rootMargin: '-18% 0px -45% 0px'
      }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Sample reader setup
  const sampleText = "Rapid Serial Visual Presentation (RSVP) is a digital reading technique that flashes words sequentially in a single, fixed location on a screen. By centering each word on its Optimal Recognition Point (ORP), RSVP eliminates the need for saccades—the jerky eye movements required to scan a traditional page. This approach effectively bypasses subvocalization (the habit of saying words in your head) and prevents regression, the subconscious tendency to re-read previous lines. While it significantly boosts speed and focus on small screens, users often find it better suited for straightforward informational text rather than dense technical material or literature that requires deep reflection.";
  const sampleWords = useMemo(
    () => sampleText.split(' ').map(word => ({ text: word, orp: Math.floor(word.length / 2) })),
    [sampleText]
  );

  useEffect(() => {
    if (!samplePlaying || sampleIndex >= sampleWords.length) return;
    const interval = setInterval(() => {
      setSampleIndex(prev => {
        const next = prev + 1;
        if (next >= sampleWords.length) {
          setSamplePlaying(false);
          return 0;
        }
        return next;
      });
    }, 60000 / 450);
    return () => clearInterval(interval);
  }, [samplePlaying, sampleIndex, sampleWords.length]);

  const renderSampleWord = () => {
    if (sampleWords.length === 0) return <span className="text-white/50">Loading...</span>;
    const word = sampleWords[sampleIndex];
    if (!word) return <span className="text-white/50">Click play to start sample</span>;
    return (
      <div className="flex justify-center items-center w-full">
        <span className="text-right flex-1 opacity-40 text-white">{word.text.slice(0, word.orp)}</span>
        <span className="text-amber-500 font-bold px-[1px]">{word.text[word.orp]}</span>
        <span className="text-left flex-1 opacity-40 text-white">{word.text.slice(word.orp + 1)}</span>
      </div>
    );
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setSampleParseProgress((progress) => progress >= 100 ? 18 : Math.min(100, progress + 3));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const sampleWpm = 450;

  const handleSamplePlayPause = () => {
    if (!samplePlaying && sampleIndex >= sampleWords.length - 1) {
      setSampleIndex(0);
    }
    setSamplePlaying(prev => !prev);
  };

  const resetSample = () => {
    setSamplePlaying(false);
    setSampleIndex(0);
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await onEmailAuth({ email, password, rememberMe });
    } catch {
      // The parent renders the uniform API error in this modal.
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSocialLogin = (provider) => {
    const key = provider.toLowerCase();
    if (authProviders?.[key]) {
      setSocialNotice('');
      window.location.assign(api.oauthUrl(key));
      return;
    }
    setSocialNotice(`${provider} sign-in is not available yet. Use email for now.`);
  };

  const highlightFeatures = () => {
    setFeaturesHighlighted(true);
    setTimeout(() => setFeaturesHighlighted(false), 1800);
  };

  return (
    <div ref={containerRef} className="relative min-h-screen bg-[#050505] overflow-x-hidden font-sans text-white scroll-smooth flex flex-col">
      <style>{animations}</style>
      <div
        className="absolute inset-0 z-0 opacity-[0.14] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at center, #ffffff 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}
      />
      <div className="absolute inset-0 z-0 pointer-events-none bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0%,rgba(5,5,5,0.2)_30%,rgba(5,5,5,0.9)_100%)]" />
      <CharacterRail mousePos={mousePos} activeSectionId={activeSectionId} />

      {/* --- FIXED VIEWPORT WRAPPER (CENTERING ANCHOR) --- */}
      <div className="fixed top-0 left-0 w-full flex justify-center z-[100] pointer-events-none">
        <div
          className={`relative pointer-events-auto transition-all duration-700 ease-out animate-nav-in
            ${scrolled ? 'mt-3 md:mt-4 w-[calc(100%-1.5rem)] md:w-[85%] max-w-6xl' : 'mt-3 md:mt-8 w-[calc(100%-1.5rem)] md:w-[90%] max-w-7xl'}`}
        >
          <nav className={`transition-all duration-500 bg-[#0b0b0b]/90 backdrop-blur-xl border rounded-2xl px-4 md:px-8 flex items-center justify-between gap-3 shadow-2xl shadow-black/50 ${scrolled ? 'h-14 border-white/20' : 'h-14 md:h-16 border-white/10'}`}>
            <button type="button" onClick={() => document.getElementById('landing-scroll-container')?.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center group flex-1 min-w-0 text-left" aria-label="Readimentary home">
              <BrandLockup size={22} textClassName="text-[11px]" className="transition-transform duration-500 group-hover:translate-x-0.5" />
            </button>

            <div className="hidden md:flex items-center justify-center gap-10 flex-[2]">
              <NavLink targetId="features" delay="0.4s" onNavigate={highlightFeatures}>Features</NavLink>
              <NavLink targetId="battle" delay="0.45s">Speed test</NavLink>
              <NavLink targetId="pricing" delay="0.5s">Pricing</NavLink>
              <NavLink targetId="about" delay="0.6s">About</NavLink>
            </div>

            <div className="flex items-center justify-end gap-2 md:flex-1">
              <div className="relative inline-block group">
                <button
                  onClick={() => { setMenuOpen(false); if (user) onEnter(); else setShowLogin(true); }}
                  className="relative z-10 flex items-center gap-2 backdrop-blur-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 px-3 sm:px-5 py-2 font-bold tracking-[0.16em] sm:tracking-[0.2em] whitespace-nowrap transition-all duration-300 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 text-[11px] uppercase"
                >
                  {user ? 'Open app' : 'Get started'} <ArrowRight size={12} />
                </button>
                <div className="absolute inset-0 border border-amber-500/10 translate-x-1 translate-y-1 z-0 transition-transform duration-300 group-hover:translate-x-1.5 group-hover:translate-y-1.5" />
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-white/10 text-white/70 hover:text-white"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={16} /> : <Menu size={16} />}
              </button>
            </div>
          </nav>
          {menuOpen && (
            <div className="md:hidden mt-2 rounded-2xl border border-white/10 bg-[#0b0b0b]/95 backdrop-blur-xl p-2 shadow-2xl shadow-black/60 animate-scale-in">
              {[['battle', 'Speed test'], ['features', 'Features'], ['pricing', 'Pricing'], ['about', 'About']].map(([id, label]) => (
                <ScrollLink key={id} to={id} containerId="landing-scroll-container" smooth duration={550} offset={-80} onClick={() => { setMenuOpen(false); if (id === 'features') highlightFeatures(); }} className="flex items-center justify-between rounded-xl px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/70 hover:bg-white/5 hover:text-amber-500 cursor-pointer">
                  {label} <ArrowRight size={13} className="text-white/25" />
                </ScrollLink>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hero Section */}
      <section id="hero" className="relative flex flex-col items-center justify-center pt-24 md:pt-28 pb-6 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[min(800px,140vw)] h-[600px] bg-gradient-to-r from-pink-600/5 via-amber-600/5 to-teal-600/5 rounded-full blur-[120px] opacity-30" />
          <KineticDataOrb />
        </div>

        <div className="w-full max-w-7xl px-5 md:px-6 mb-3 md:mb-4 flex flex-col items-center text-center z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[11px] uppercase tracking-widest mb-4">
            <Gauge size={12} /> Free speed test · 2 minutes
          </div>
          <h1 className="text-[2.6rem] sm:text-5xl md:text-7xl font-extrabold tracking-[-0.045em] leading-[1.05] pb-2 text-transparent bg-clip-text bg-gradient-to-br from-white via-white/90 to-white/40 mb-3">
            Read more in less time.
          </h1>
          <p className="max-w-2xl text-white/60 text-base md:text-lg leading-relaxed">
            Readimentary flashes your PDFs one word at a time at the pace you pick, up to 900 words a minute. See where you start with a free two-minute test.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
            {user ? (
              <ReadimentaryButton onClick={onEnter}><BookOpen size={18} /> Open your library <ArrowRight size={18} /></ReadimentaryButton>
            ) : (
              <ReadimentaryButton onClick={startSpeedTest}><Gauge size={18} /> Test my reading speed <ArrowRight size={18} /></ReadimentaryButton>
            )}
            <button type="button" onClick={() => (user ? startSpeedTest() : openSignup())} className="group inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.2em] text-white/55 hover:text-white transition-colors">
              {user ? <><Gauge size={15} /> Take the speed test</> : <><BookOpen size={15} /> Or start reading free</>} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          {!user && <p className="mt-3 text-[12px] text-white/40 text-center">No sign-up for the test · Free plan, no card · Your PDFs stay on your device</p>}
        </div>

        <div className="relative w-full max-w-7xl px-4 md:px-6 flex flex-col lg:flex-row items-center justify-center gap-2 md:gap-8">
          <div
            className="crew-stage relative w-full max-w-[700px] h-[210px] min-[400px]:h-[240px] sm:h-[300px] md:h-[360px] flex justify-center items-center"
            style={{ transform: `translate(${(mousePos.x - 0.5) * 12}px, ${(mousePos.y - 0.5) * 8}px)` }}
          >
            <div
              className="absolute top-1/2 left-1/2 transition-all duration-700 ease-out"
              style={getCharacterTransformStyle(2)}
            >
              <svg width="340" height="420" viewBox="0 0 340 420"><g ref={oracleFigureRef} style={{ transformOrigin: 'center 200px' }}><ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.4" /><g transform="translate(0, 10)"><path d="M110 160 L230 160 L250 380 L90 380 Z" fill="#1a1216" /><path d="M165 160 L175 160 L185 380 L155 380 Z" fill="#2d1a22" /><rect x="100" y="160" width="140" height="40" rx="10" fill="#2d1a22" /></g><rect x="110" y="80" width="120" height="90" rx="15" fill="#2d1a22" /><rect x="130" y="100" width="80" height="70" rx="8" fill="#050505" /><rect x="150" y="125" width="40" height="6" fill="#f472b6" style={{ animation: 'pulse-pink 3.2s infinite ease-in-out', filter: 'drop-shadow(0 0 4px #f472b6)' }} /><g style={{ animation: 'float-element 3.5s ease-in-out infinite' }}><rect x="130" y="210" width="80" height="55" rx="2" fill="#f472b615" stroke="#f472b6" strokeWidth="0.5" /><g fill="#f472b6">{tabletParticles.map(p => (<rect key={p.id} x={p.x} y="210" width="2" height="2" opacity="0" style={{ '--drift': `${p.drift}px`, animation: 'magic-rise 2.5s infinite linear', animationDelay: `${p.delay}s` }} />))}</g></g></g></svg>
            </div>
            <div
              className="absolute top-1/2 left-1/2 transition-all duration-700 ease-out"
              style={getCharacterTransformStyle(1)}
            >
              <svg width="340" height="420" viewBox="0 0 340 420"><g ref={backFigureRef} style={{ transformOrigin: 'center 200px' }}><ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.4" /><g transform="translate(0, 10)"><path d="M110 160 L230 160 L250 380 L90 380 Z" fill="#121212" /><path d="M165 160 L175 160 L185 380 L155 380 Z" fill="#1a1a1a" /><rect x="100" y="160" width="140" height="40" rx="10" fill="#1a1a1a" /></g><rect x="110" y="80" width="120" height="90" rx="15" fill="#1a1a1a" /><rect x="130" y="100" width="80" height="70" rx="8" fill="#050505" /><rect x="150" y="125" width="40" height="6" fill="#2dd4bf" style={{ animation: 'pulse-teal 4s infinite ease-in-out' }} /><g style={{ animation: 'float-element 4s ease-in-out infinite' }}><rect x="125" y="205" width="90" height="8" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="0.5" /><rect x="125" y="275" width="90" height="8" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="0.5" /><rect x="135" y="213" width="70" height="62" fill="#2dd4bf" opacity="0.1" /><g fill="#2dd4bf">{scrollParticles.map(p => (<rect key={p.id} x={p.x} y="213" width="2" height="2" opacity="0" style={{ '--drift': `${p.drift}px`, animation: 'magic-rise 2.8s infinite linear', animationDelay: `${p.delay}s` }} />))}</g></g></g></svg>
            </div>
            <div
              className="absolute top-1/2 left-1/2 transition-all duration-700 ease-out"
              style={getCharacterTransformStyle(0)}
            >
              <svg width="340" height="420" viewBox="0 0 340 420"><g ref={mainFigureRef} style={{ transformOrigin: 'center 400px' }}><ellipse cx="170" cy="380" rx="80" ry="10" fill="#000" opacity="0.6" /><g transform="translate(0, 10)"><path d="M110 160 L230 160 L250 380 L90 380 Z" fill="#171717" /><path d="M165 160 L175 160 L185 380 L155 380 Z" fill="#222" /><rect x="100" y="160" width="140" height="40" rx="10" fill="#262626" /></g><rect x="110" y="80" width="120" height="90" rx="15" fill="#262626" /><rect x="130" y="100" width="80" height="70" rx="8" fill="#0a0a0a" /><rect x="150" y="125" width="40" height="6" fill="#fbbf24" style={{ animation: 'scan-eyes 5s infinite ease-in-out' }} /><g style={{ animation: 'float-element 3s ease-in-out infinite' }}><rect x="130" y="210" width="80" height="50" rx="2" fill="#78350f" /><rect x="135" y="215" width="70" height="40" rx="1" fill="#fef3c7" /><g fill="#fbbf24">{bookParticles.map((p) => (<rect key={p.id} x={p.x} y="210" width={p.size} height={p.size} opacity="0" style={{ '--drift': `${p.drift}px`, animation: `magic-rise ${p.duration}s infinite ease-out`, animationDelay: `${p.delay}s` }} />))}</g></g></g></svg>
            </div>
          </div>

          <div className={`w-full max-w-xl bg-white/5 backdrop-blur-xl border rounded-2xl p-6 md:p-8 transition-colors duration-500 animate-sample-panel ${samplePlaying ? 'border-amber-500/30' : 'border-white/10'}`}>
            <div className="relative h-32 md:h-40 flex items-center justify-center mb-6">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-full h-[90px] border-y border-white/5 flex justify-center">
                  <div className={`w-[2px] h-full shadow-[0_0_16px_rgba(245,158,11,0.15)] animate-sample-rail ${samplePlaying ? 'bg-amber-500/70' : 'bg-amber-500/20'}`} />
                </div>
              </div>
              <div className={`relative z-10 w-full text-center text-3xl md:text-5xl leading-none tracking-tighter px-4 ${samplePlaying ? 'animate-sample-word' : ''}`}>
                {renderSampleWord()}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button
                onClick={resetSample}
                className="p-3 text-white/50 hover:text-white hover:bg-white/10 rounded-xl transition-all border border-transparent hover:border-white/10"
                title="Reset sample"
                aria-label="Reset sample"
              >
                <RotateCcw size={18} />
              </button>
              <button
                onClick={handleSamplePlayPause}
                aria-label={samplePlaying ? 'Pause sample' : 'Play sample'}
                className={`w-14 h-14 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all border-2 ${samplePlaying ? 'border-amber-500/40 shadow-[0_0_24px_rgba(245,158,11,0.3)]' : 'border-white/20'}`}
              >
                {samplePlaying ? <Pause size={24} fill="black" /> : <Play size={24} fill="black" className="ml-0.5" />}
              </button>
              <div className="text-[11px] font-bold tracking-[0.2em] uppercase text-white/40 min-w-[120px] text-left flex items-center gap-2">
                <span className={`inline-block w-1.5 h-1.5 rounded-full bg-amber-500 ${samplePlaying ? 'animate-sample-status' : 'opacity-40'}`} />
                <span className="tabular">WPM: {sampleWpm}</span>
                {samplePlaying && (
                  <span className="inline-flex items-end gap-[2px] ml-1">
                    <span className="w-[2px] h-[8px] bg-amber-500/80 animate-sample-eq" />
                    <span className="w-[2px] h-[10px] bg-amber-500/80 animate-sample-eq" style={{ animationDelay: '120ms' }} />
                    <span className="w-[2px] h-[7px] bg-amber-500/80 animate-sample-eq" style={{ animationDelay: '240ms' }} />
                  </span>
                )}
              </div>
            </div>
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-white/40 mb-2">
                <span>Background parsing</span>
                <span className="tabular">{sampleParseProgress}% · reader ready</span>
              </div>
              <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-teal-400 transition-[width] duration-500" style={{ width: `${sampleParseProgress}%` }} />
              </div>
            </div>
          </div>
        </div>

      </section>

      <div className="w-full border-y border-white/10 bg-white/[0.02] py-3 backdrop-blur-sm overflow-hidden">
        <div className="marquee-track text-[11px] font-mono text-white/40 uppercase tracking-widest">
          {[false, true].map((hidden) => (
            <div key={String(hidden)} className="marquee-group" aria-hidden={hidden || undefined}>
              <span className="whitespace-nowrap"><Check size={14} className="inline text-amber-500 mr-2" /> Local-First Architecture</span>
              <span className="whitespace-nowrap"><Zap size={14} className="inline text-teal-500 mr-2" /> 600+ WPM Achievable</span>
              <span className="whitespace-nowrap"><Shield size={14} className="inline text-pink-500 mr-2" /> Zero Data Tracking</span>
              <span className="whitespace-nowrap"><Check size={14} className="inline text-amber-500 mr-2" /> Browser Native Engine</span>
            </div>
          ))}
        </div>
      </div>

      {/* --- PRICING SECTION --- */}
      <section id="pricing" className="order-[30] w-full py-8 md:py-12 px-4 md:px-6 max-w-[1440px] mx-auto border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center mb-5">
          <p className="font-mono text-[12px] tracking-[0.18em] uppercase text-white/40">Pricing</p>
          <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.05] text-white">Start free. Pay once for Pro.</h2>
          <p className="mt-2 text-[15px] md:text-base text-white/50">No subscription. Try it on a real book first.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5 max-w-4xl mx-auto items-stretch">
          {[
            { ...PLANS.free, key: 'free', color: 'amber', cta: 'Start reading free' },
            { ...PLANS.pro, key: 'pro', color: 'teal', recommended: true, cta: isPro(user) ? 'Pro is active' : `Get Pro · ${PLANS.pro.price}` }
          ].map((plan) => (
            <article key={plan.key} className={`relative rounded-3xl border p-5 sm:p-6 md:p-7 flex flex-col bg-white/[0.025] ${plan.recommended ? 'border-teal-500/45 shadow-[0_0_60px_rgba(45,212,191,0.07)]' : 'border-white/10'}`}>
              <div className="flex items-center justify-between min-h-7 mb-5">
                <span className="text-[11px] font-mono tracking-[0.18em] text-white/45">{plan.name.toUpperCase()}</span>
                {plan.badge && <span className="rounded-full border border-teal-500/25 bg-teal-500/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-teal-400">{plan.badge}</span>}
              </div>
              <div className="flex items-baseline gap-2.5"><span className="text-5xl sm:text-6xl leading-none font-black tracking-[-0.05em] text-white tabular">{plan.price}</span><span className="text-[11px] uppercase tracking-[0.16em] text-white/45">{plan.cadence}</span></div>
              <p className="text-sm text-white/50 mt-4 mb-5">{plan.description}</p>
              <ul className="space-y-3 mb-6 flex-1">
                {plan.features.map((feature) => <li key={feature} className="flex items-start gap-3 text-sm leading-5 text-white/70"><Check size={15} className={`mt-0.5 shrink-0 ${plan.recommended ? 'text-teal-400' : 'text-amber-500'}`} />{feature}</li>)}
              </ul>
              <ReadimentaryButton
                color={plan.color}
                fullWidth
                onClick={() => {
                  if (!user) return openSignup(plan.key === 'pro' ? 'pro' : '');
                  if (plan.key === 'pro' && !isPro(user)) return onUpgrade();
                  return onEnter();
                }}
              >{plan.cta}</ReadimentaryButton>
              <p className="mt-3 text-center text-[12px] text-white/40">{plan.key === 'pro' ? 'One payment. Yours to keep.' : 'No card needed.'}</p>
            </article>
          ))}
        </div>
        <p className="mt-5 text-center text-[11px] uppercase tracking-[0.14em] leading-5 text-white/40">One-time payment · taxes calculated at checkout · PDFs never leave your device</p>
      </section>

      <HowItWorks highlighted={featuresHighlighted} />

      <FinalCta user={user} Button={ReadimentaryButton} onStart={() => (user ? onEnter() : setShowLogin(true))} />

      <ReadingMath />
      <BattleArena user={user} onStart={() => (user ? onEnter() : openSignup())} onSignup={openSignup} testRequestKey={testKey} />

      <section id="about" className="order-[58] w-full border-t border-white/[0.06] px-4 md:px-6 py-8 md:py-10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-[1.35fr_1fr] gap-8 lg:gap-14 items-start">
          <div>
            <div className="text-[11px] tracking-[0.24em] uppercase text-amber-500/80 font-bold mb-5">About Readimentary</div>
            <h2 className="text-3xl md:text-4xl font-black tracking-[-0.04em] leading-tight text-white max-w-2xl">A focused reader for people with more to read than time.</h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-white/50">Readimentary turns PDFs into adjustable RSVP reading sessions. It helps readers move through long documents, keep their place, and review material at a pace that fits the task.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <span className="text-[11px] uppercase tracking-[0.18em] text-teal-400">Contact</span>
              <h3 className="text-lg font-bold text-white mt-3">Questions or feedback?</h3>
              <p className="text-xs leading-6 text-white/45 mt-2 mb-5">Tell us what you are reading and where the experience can improve.</p>
              <a href="mailto:support@readimentary.app" className="text-xs font-bold text-amber-500 hover:text-amber-400 transition-colors">support@readimentary.app</a>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
              <span className="text-[11px] uppercase tracking-[0.18em] text-pink-400">Quick links</span>
              <div className="mt-4 flex flex-col gap-3 text-xs text-white/55">
                <ScrollLink to="features" containerId="landing-scroll-container" smooth duration={550} offset={-90} className="cursor-pointer hover:text-white">Features</ScrollLink>
                <ScrollLink to="pricing" containerId="landing-scroll-container" smooth duration={550} offset={-90} className="cursor-pointer hover:text-white">Pricing</ScrollLink>
                <button type="button" onClick={() => setShowLogin(true)} className="text-left hover:text-white">Get started</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="order-[60] w-full border-t border-white/[0.06] bg-black px-4 md:px-6 pt-8 pb-24 md:pb-8">
        <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8 py-3">
          <div><BrandLockup size={22} textClassName="text-[11px] text-white/60" /><p className="mt-4 text-xs leading-6 text-white/35 max-w-xs">A local-first RSVP reader for focused PDF reading and review.</p></div>
          <div><h3 className="text-[11px] uppercase tracking-[0.18em] text-white/30 mb-4">Product</h3><div className="flex flex-col gap-3 text-xs text-white/50"><ScrollLink to="features" containerId="landing-scroll-container" smooth duration={550} offset={-90} className="cursor-pointer hover:text-white">Features</ScrollLink><ScrollLink to="pricing" containerId="landing-scroll-container" smooth duration={550} offset={-90} className="cursor-pointer hover:text-white">Pricing</ScrollLink><button type="button" onClick={() => setShowLogin(true)} className="text-left hover:text-white">Get started</button></div></div>
          <div><h3 className="text-[11px] uppercase tracking-[0.18em] text-white/30 mb-4">Company</h3><div className="flex flex-col gap-3 text-xs text-white/50"><ScrollLink to="about" containerId="landing-scroll-container" smooth duration={550} offset={-90} className="cursor-pointer hover:text-white">About</ScrollLink><a href="mailto:support@readimentary.app" className="hover:text-white">Contact</a></div></div>
          <div><h3 className="text-[11px] uppercase tracking-[0.18em] text-white/30 mb-4">Support</h3><div className="flex flex-col gap-3 text-xs text-white/50"><a href="mailto:support@readimentary.app?subject=Readimentary%20Support" className="hover:text-white">Help</a><a href="mailto:support@readimentary.app?subject=Privacy%20Question" className="hover:text-white">Privacy questions</a><a href="mailto:support@readimentary.app?subject=Billing%20Question" className="hover:text-white">Billing questions</a></div></div>
        </div>
        <div className="max-w-7xl mx-auto mt-7 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3"><p className="text-[11px] text-white/25 tracking-[0.16em] uppercase">© 2026 Readimentary. All rights reserved.</p><p className="text-[11px] text-white/20 tracking-[0.16em] uppercase">RSVP reading engine</p></div>
      </footer>

      {/* Mobile action bar: keeps the next step in reach once the hero has scrolled away */}
      {!user && (
        <div className={`md:hidden fixed inset-x-0 bottom-0 z-[90] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 bg-gradient-to-t from-black via-black/90 to-transparent transition-all duration-300 ${pastHero && !showLogin && !menuOpen && !exitOffer ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'}`}>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => openSignup()} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-black px-4 py-3.5 text-[13px] font-bold tracking-[0.04em]">
              <BookOpen size={16} /> Start reading free
            </button>
            <button type="button" onClick={startSpeedTest} className="inline-flex items-center justify-center gap-2 rounded-xl border border-pink-400/40 bg-pink-400/10 text-pink-200 px-4 py-3.5 text-[13px] font-bold">
              <Gauge size={16} /> Speed test
            </button>
          </div>
        </div>
      )}

      {/* Exit offer: shown once per visit on desktop, only the free test, nothing invented */}
      {exitOffer && !showLogin && (
        <div className="fixed inset-0 z-[190] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setExitOffer(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="exit-title" className="animate-scale-in relative w-full max-w-md rounded-3xl border border-white/10 bg-[#0e0e0e] p-6 md:p-7 shadow-2xl">
            <button onClick={() => setExitOffer(false)} className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full text-white/40 hover:text-white hover:bg-white/5" aria-label="Close"><X size={18} /></button>
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/25 bg-pink-400/10 px-3 py-1 text-[11px] uppercase tracking-widest text-pink-300"><Gauge size={12} /> Before you go</div>
            <h2 id="exit-title" className="mt-3 text-2xl font-bold tracking-[-0.03em] text-white">How fast do you read?</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-white/60">Most adults read about 240 words a minute. Take the two-minute test and see where you land. No sign-up.</p>
            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button type="button" onClick={startSpeedTest} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-black px-5 py-3 text-[13px] font-bold hover:bg-amber-400"><Gauge size={15} /> Take the test</button>
              <button type="button" onClick={() => setExitOffer(false)} className="rounded-xl border border-white/15 px-5 py-3 text-[13px] font-bold text-white/70 hover:border-white/30">Not now</button>
            </div>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {showLogin && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setShowLogin(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="login-title" className="overlay-scroll animate-scale-in relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-[#0e0e0e] border border-white/10 p-6 md:p-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(245,158,11,0.06)] rounded-3xl">
            <button
              onClick={() => setShowLogin(false)}
              className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-colors"
              aria-label="Close sign-in"
            >
              <X size={20} />
            </button>

            <div className="mb-6 pr-8">
              <h2 id="login-title" className="text-xl font-bold tracking-[0.2em] text-amber-500 uppercase">{loginReason === 'score' ? 'Save your score' : loginReason === 'pro' ? 'Get Pro' : 'Start reading free'}</h2>
              <p className="text-[13px] text-white/55 mt-2 leading-relaxed">
                {loginReason === 'score'
                  ? 'Create your free account and your score goes on this week\'s board. No card needed.'
                  : loginReason === 'pro'
                    ? 'Sign in first, then checkout opens. New here? This creates your account.'
                    : 'Free account, one book at a time, no card needed. New or returning, it is the same button.'}
              </p>
            </div>

            {authProviders?.google && (
              <>
                <button type="button" onClick={() => handleSocialLogin('Google')} className="w-full flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-white text-black px-4 py-3.5 text-sm font-semibold hover:bg-white/90 transition-colors mb-6">
                  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 01-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1a5.8 5.8 0 01-5.4-4H3.3v2.6A10 10 0 0012 22z"/><path fill="#FBBC05" d="M6.6 14.1a6 6 0 010-4.2V7.3H3.3a10 10 0 000 9.4l3.3-2.6z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8A9.7 9.7 0 0012 2a10 10 0 00-8.7 5.3l3.3 2.6a5.8 5.8 0 015.4-4z"/></svg>
                  Continue with Google
                </button>
                {!showEmail && <button type="button" onClick={() => setShowEmail(true)} className="w-full text-center text-[12px] text-white/45 hover:text-white/75 underline-offset-4 hover:underline">Use email instead</button>}
                {showEmail && <div className="flex items-center gap-3 mb-6"><div className="h-px flex-1 bg-white/10"/><span className="text-[11px] uppercase tracking-[0.18em] text-white/25">or use email</span><div className="h-px flex-1 bg-white/10"/></div>}
              </>
            )}

            {(showEmail || !authProviders?.google) && <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-[11px] text-white/50 tracking-[0.2em] uppercase font-bold">
                  Email
                </label>
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 focus-within:border-amber-500/50 focus-within:bg-white/[0.06] transition-colors">
                  <Mail size={15} className="shrink-0 text-amber-500/70" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-[11px] text-white/50 tracking-[0.2em] uppercase font-bold">
                  Password
                </label>
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 focus-within:border-amber-500/50 focus-within:bg-white/[0.06] transition-colors">
                  <Lock size={15} className="shrink-0 text-amber-500/70" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] tracking-[0.15em] uppercase">
                <label className="inline-flex items-center gap-2 text-white/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-amber-500"
                  />
                  Remember me
                </label>
                <span className="text-white/25">{accountsLive ? 'Secure account' : 'Local preview mode'}</span>
              </div>

              <div className="relative block group w-full mt-2">
                <button
                  type="submit"
                  disabled={authBusy}
                  className="relative z-10 w-full flex items-center justify-center gap-3 backdrop-blur-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 px-6 py-4 font-bold tracking-[0.2em] transition-all duration-300 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 text-xs uppercase"
                >
                  {authBusy ? 'Opening…' : 'Continue'} <ArrowRight size={14} />
                </button>
                <div className="absolute inset-0 border border-amber-500/10 translate-x-1.5 translate-y-1.5 z-0 transition-transform duration-300 group-hover:translate-x-2 group-hover:translate-y-2" />
              </div>
            </form>}

            {authError && <p role="alert" className="mt-4 text-xs text-red-400 leading-relaxed">{authError}</p>}
            {socialNotice && <p role="status" className="mt-4 text-xs text-amber-400/80 leading-relaxed">{socialNotice}</p>}

            {(showEmail || !authProviders?.google) && <p className="mt-6 text-[11px] text-white/30 tracking-[0.12em] uppercase leading-relaxed">{accountsLive ? 'New here or returning? Use the same flow: a new email creates your free account.' : 'New here or returning? Use the same Get Started flow. Preview credentials are not verified or sent to a server.'}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
