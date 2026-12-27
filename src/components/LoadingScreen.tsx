import React, { useEffect, useRef, useState } from 'react';
import { Globe, Trees, Users, Play, Wifi } from 'lucide-react';
import { LoadingSceneController } from '../game/loadingScene';

interface LoadingScreenProps {
  progress: number;
  stageBn: string;
  stageEn: string;
  ready: boolean;
  hasSave: boolean;
  onEnterWorld: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  progress,
  stageBn,
  stageEn,
  ready,
  hasSave,
  onEnterWorld,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<LoadingSceneController | null>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;
    const ctrl = new LoadingSceneController(mountRef.current);
    sceneRef.current = ctrl;
    return () => {
      ctrl.dispose();
      sceneRef.current = null;
    };
  }, []);

  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  const handleEnter = () => {
    if (!ready || clamped < 100 || exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onEnterWorld();
    }, 360);
  };

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden bg-[#0c2438] select-none transition-opacity duration-350 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Isolated live 3D Three.js animated jungle canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle atmospheric edge vignette (keeps center crisp & bright) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 42%, rgba(6,18,12,0.52) 100%), linear-gradient(180deg, rgba(6,24,42,0.28) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 64%, rgba(4,16,10,0.82) 100%)',
        }}
      />

      {/* Full UI Overlay */}
      <div className="relative z-10 w-full h-full flex flex-col justify-between p-3 sm:p-5 md:p-7 pointer-events-none safe-top safe-bottom safe-left safe-right">
        {/* TOP ROW: Title Logo (Left) + Honest World Status Badge (Right) */}
        <div className="flex items-start justify-between gap-2">
          {/* Iconic Stacked Jungle Zombie Survival Logo matching reference */}
          <div className="relative max-w-[66vw] sm:max-w-[390px] md:max-w-[440px]">
            <svg
              viewBox="0 0 460 220"
              className="w-full h-auto drop-shadow-[0_10px_18px_rgba(0,0,0,0.72)]"
              role="img"
              aria-label="Jungle Zombie Survival Open World"
            >
              <defs>
                <linearGradient id="jGreen" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#a3e635" />
                  <stop offset="52%" stopColor="#4ade80" />
                  <stop offset="100%" stopColor="#15803d" />
                </linearGradient>
                <linearGradient id="zRed" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ff3b3b" />
                  <stop offset="55%" stopColor="#dc2626" />
                  <stop offset="100%" stopColor="#7f1d1d" />
                </linearGradient>
                <linearGradient id="sMetal" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="50%" stopColor="#cbd5e1" />
                  <stop offset="100%" stopColor="#64748b" />
                </linearGradient>
                <linearGradient id="wPlank" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#855228" />
                  <stop offset="50%" stopColor="#5c3518" />
                  <stop offset="100%" stopColor="#3b200e" />
                </linearGradient>
                <filter id="hardOutline" x="-10%" y="-10%" width="120%" height="120%">
                  <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="thick" />
                  <feFlood floodColor="#090d0b" result="dark" />
                  <feComposite in="dark" in2="thick" operator="in" result="stroke" />
                  <feMerge>
                    <feMergeNode in="stroke" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Silhouette jungle foliage behind emblem */}
              <g fill="#0b1f10" opacity="0.92">
                <ellipse cx="70" cy="40" rx="48" ry="26" />
                <ellipse cx="30" cy="95" rx="34" ry="42" />
                <ellipse cx="390" cy="60" rx="44" ry="30" />
                <ellipse cx="412" cy="128" rx="30" ry="36" />
                <path d="M18 168 Q90 198 220 192 Q350 185 430 162 L418 125 L24 130 Z" />
              </g>

              {/* Zombie silhouette hand reaching up right side */}
              <g transform="translate(362, 16) rotate(12)">
                <path
                  d="M16 58 L14 26 L6 12 L14 8 L22 22 L24 4 L32 4 L30 22 L38 6 L45 10 L36 28 L46 20 L50 27 L34 44 L34 62 Z"
                  fill="#7f1d1d"
                  stroke="#090d0b"
                  strokeWidth="3"
                />
              </g>

              {/* JUNGLE */}
              <g transform="rotate(-4 185 52)" filter="url(#hardOutline)">
                <text
                  x="24"
                  y="68"
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight="900"
                  fontSize="74"
                  letterSpacing="1"
                  fill="url(#jGreen)"
                  stroke="#052e16"
                  strokeWidth="3"
                >
                  JUNGLE
                </text>
              </g>

              {/* Z [Skull O] MBIE */}
              <g transform="rotate(-5 205 112)" filter="url(#hardOutline)">
                <text
                  x="26"
                  y="124"
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight="900"
                  fontSize="68"
                  fill="url(#zRed)"
                  stroke="#2a0404"
                  strokeWidth="2.5"
                >
                  Z
                </text>
                {/* Skull replacing O */}
                <g transform="translate(86, 70)">
                  <path
                    d="M28 2 C10 2 2 16 2 29 C2 41 10 49 14 52 L16 61 L40 61 L42 52 C46 49 54 41 54 29 C54 16 46 2 28 2 Z"
                    fill="#f8fafc"
                    stroke="#090d0b"
                    strokeWidth="4"
                  />
                  <ellipse cx="19" cy="30" rx="7" ry="9" fill="#0f172a" />
                  <ellipse cx="37" cy="30" rx="7" ry="9" fill="#0f172a" />
                  <path d="M28 36 L24 46 L32 46 Z" fill="#0f172a" />
                  <line x1="21" y1="53" x2="21" y2="60" stroke="#0f172a" strokeWidth="2.8" />
                  <line x1="28" y1="53" x2="28" y2="60" stroke="#0f172a" strokeWidth="2.8" />
                  <line x1="35" y1="53" x2="35" y2="60" stroke="#0f172a" strokeWidth="2.8" />
                </g>
                <text
                  x="148"
                  y="124"
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight="900"
                  fontSize="68"
                  fill="url(#zRed)"
                  stroke="#2a0404"
                  strokeWidth="2.5"
                >
                  MBIE
                </text>
              </g>

              {/* SURVIVAL */}
              <g transform="rotate(-4 220 162)" filter="url(#hardOutline)">
                <text
                  x="30"
                  y="170"
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight="900"
                  fontSize="62"
                  letterSpacing="1.5"
                  fill="url(#sMetal)"
                  stroke="#0f172a"
                  strokeWidth="2.5"
                >
                  SURVIVAL
                </text>
              </g>

              {/* OPEN WORLD wooden ribbon */}
              <g transform="rotate(-3 200 198)">
                <path
                  d="M42 178 L368 175 L358 210 L52 213 Z"
                  fill="url(#wPlank)"
                  stroke="#1c1108"
                  strokeWidth="4"
                />
                <circle cx="62" cy="195" r="3" fill="#1e293b" />
                <circle cx="348" cy="193" r="3" fill="#1e293b" />
                <text
                  x="205"
                  y="202"
                  textAnchor="middle"
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight="800"
                  fontSize="24"
                  letterSpacing="4"
                  fill="#fde047"
                  stroke="#1c1108"
                  strokeWidth="1"
                >
                  OPEN WORLD
                </text>
              </g>
            </svg>
          </div>

          {/* Top-Right Status Badge (Honest local world status & Solo player count) */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5 bg-[#07111a]/88 border border-white/25 rounded-xl px-3 py-2 shadow-xl">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white leading-none">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  ready && clamped >= 100 ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <Wifi className="w-3.5 h-3.5 text-emerald-300 hidden sm:inline" />
              <span>{ready && clamped >= 100 ? 'Local World Ready' : 'Loading World...'}</span>
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-amber-200/95 tabular-nums leading-none">
              Players: 1 (Solo)
            </div>
          </div>
        </div>

        {/* MIDDLE RIGHT: Weathered Wooden Signpost (desktop & tablet / landscape phones) */}
        <div className="hidden sm:flex justify-end items-center pr-1 md:pr-4 my-auto">
          <div
            className="relative px-6 py-4 rounded-sm border-4 border-[#2e1a0c] shadow-[0_14px_28px_rgba(0,0,0,0.62)]"
            style={{
              background: 'linear-gradient(165deg, #6d4525 0%, #4e2f17 58%, #36200e 100%)',
              transform: 'rotate(-6deg)',
            }}
          >
            {/* Nail accents */}
            <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-slate-800 border border-slate-500/60" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-slate-800 border border-slate-500/60" />
            <span className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-slate-800 border border-slate-500/60" />
            <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-slate-800 border border-slate-500/60" />
            <div className="flex flex-col items-center font-black italic tracking-widest text-white text-base md:text-xl leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
              <span>SURVIVE</span>
              <span>EXPLORE</span>
              <span>BUILD</span>
              <span>FIGHT</span>
            </div>
            {/* Signpost wooden stake */}
            <div className="absolute left-1/2 -bottom-16 -translate-x-1/2 w-4 h-16 bg-[#3b2310] border-x-2 border-[#231408] -z-10" />
          </div>
        </div>

        {/* BOTTOM ROW: Feature Emblems (Left) + Real Progress Bar / Launch Button (Center) + Tagline (Right) */}
        <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-3 md:gap-4 w-full">
          {/* Bottom-Left: 3 Circular Badges matching reference */}
          <div className="hidden sm:flex items-center gap-2.5 md:gap-3.5 shrink-0">
            {[
              { icon: Globe, label: 'Open World' },
              { icon: Trees, label: 'Real 3D Jungle' },
              { icon: Users, label: '16 AI Survivors' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-black/55 border-2 border-white/85 flex items-center justify-center shadow-lg">
                  <Icon className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <span className="text-[10px] md:text-[11px] font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] whitespace-nowrap">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom-Center: Real Loading Progress Bar OR Enter World Trigger */}
          <div className="w-full max-w-[520px] flex flex-col items-center gap-1.5 pointer-events-auto">
            {ready && clamped >= 100 ? (
              <button
                type="button"
                onClick={handleEnter}
                className="w-full max-w-xs py-3.5 px-8 rounded-2xl bg-gradient-to-b from-lime-400 to-green-600 hover:from-lime-300 hover:to-green-500 active:scale-[0.97] text-slate-950 font-black text-base sm:text-lg tracking-wide shadow-[0_8px_28px_rgba(34,197,94,0.5)] border-2 border-lime-200 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                <span>{hasSave ? 'খেলা চালিয়ে যাও · CONTINUE' : 'এখনই খেলো · ENTER WORLD'}</span>
              </button>
            ) : (
              <>
                <div className="text-sm sm:text-base md:text-lg font-extrabold text-white tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] text-center">
                  {stageEn}
                </div>
                <div className="w-full h-5 sm:h-6 rounded-full bg-[#090d0b]/92 border-2 border-slate-300/65 p-0.5 shadow-[0_6px_20px_rgba(0,0,0,0.65)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-250 ease-out"
                    style={{
                      width: `${clamped}%`,
                      background:
                        'linear-gradient(90deg, #16a34a 0%, #4ade80 55%, #bef264 100%)',
                      boxShadow: '0 0 14px rgba(132, 204, 22, 0.85)',
                    }}
                  />
                </div>
                <div className="text-lg sm:text-xl font-black text-amber-300 tabular-nums leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                  {clamped}%
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-sky-100/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] text-center">
                  {stageBn} · Please Wait... Preparing Your Adventure!
                </div>
              </>
            )}
          </div>

          {/* Bottom-Right: Tagline matching reference */}
          <div
            className="hidden md:block text-right font-black italic text-xl lg:text-2xl text-white tracking-tight drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)] shrink-0"
            style={{ transform: 'rotate(-6deg)' }}
          >
            <span>Be the </span>
            <span className="text-amber-300">Last</span>
            <span> Survivor...</span>
            <div className="h-1 w-full bg-red-600 rounded-full mt-0.5 shadow" />
          </div>
        </div>
      </div>
    </div>
  );
};
