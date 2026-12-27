import React from 'react';

export const PlayerAvatar: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-label="Player">
    <defs>
      <linearGradient id="avBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#1e3a8a" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="30" fill="url(#avBg)" stroke="#7dd3fc" strokeWidth="2.5" />
    {/* Shoulders / tunic */}
    <path d="M12 58c4-12 12-16 20-16s16 4 20 16" fill="#f1f5f9" />
    <path d="M26 43l6 10 6-10" fill="#dc2626" />
    {/* Neck & Head */}
    <rect x="27" y="34" width="10" height="9" rx="4" fill="#f4c7a1" />
    <circle cx="32" cy="28" r="13" fill="#f4c7a1" />
    {/* Anime hair */}
    <path d="M16 26c1-12 9-17 16-17 8 0 15 5 16 17-3-3-6-5-10-4l-3-4-4 4c-3-1-5 1-8 0l-2 4c-2-1-4-1-5 0z" fill="#0f172a" />
    {/* Headband */}
    <rect x="19" y="19" width="26" height="4.2" rx="1.5" fill="#dc2626" />
    {/* Eyes */}
    <ellipse cx="26.5" cy="29.5" rx="2.3" ry="2.8" fill="#0f172a" />
    <ellipse cx="37.5" cy="29.5" rx="2.3" ry="2.8" fill="#0f172a" />
    <circle cx="25.8" cy="28.6" r="0.9" fill="#ffffff" />
    <circle cx="36.8" cy="28.6" r="0.9" fill="#ffffff" />
    <path d="M28.5 35.5q3.5 2.4 7 0" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </svg>
);

export const ItemIcon: React.FC<{ id: string; className?: string }> = ({ id, className = 'w-7 h-7' }) => {
  switch (id) {
    case 'wood_axe':
    case 'stone_axe':
    case 'iron_axe': {
      const blade = id === 'iron_axe' ? '#cbd5e1' : id === 'stone_axe' ? '#94a3b8' : '#b45309';
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="14" y="6" width="4" height="22" rx="1.5" fill="#92400e" transform="rotate(-35 16 17)" />
          <path d="M10 6l9 3c2 3 1 7-2 9l-8-4z" fill={blade} stroke="#1e293b" strokeWidth="1.4" />
        </svg>
      );
    }
    case 'pickaxe':
    case 'iron_pickaxe': {
      const head = id === 'iron_pickaxe' ? '#e2e8f0' : '#94a3b8';
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="14.5" y="7" width="3.5" height="21" rx="1.5" fill="#92400e" transform="rotate(35 16 17)" />
          <path d="M6 12q10-9 20-1l-3 3q-7-5-14 1z" fill={head} stroke="#1e293b" strokeWidth="1.3" />
        </svg>
      );
    }
    case 'hoe':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="15" y="7" width="3.2" height="21" rx="1.2" fill="#a16207" transform="rotate(30 16 17)" />
          <path d="M9 8h10l-1 5-8-1z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        </svg>
      );
    case 'fishing_rod':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <path d="M6 26Q14 14 25 6" stroke="#b45309" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M25 6v14" stroke="#e2e8f0" strokeWidth="1.2" />
          <circle cx="25" cy="22" r="2.2" fill="#ef4444" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="14" y="10" width="4" height="17" rx="1.4" fill="#92400e" />
          <rect x="7" y="5" width="18" height="8" rx="2" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.4" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="13.5" y="13" width="5" height="15" rx="1.5" fill="#92400e" />
          <path d="M16 3c4 4 5 7 3 10-1 2-5 2-6 0-2-3-1-6 3-10z" fill="#f97316" />
          <path d="M16 7c2 2.5 2 4 1 6h-2c-1-2-1-3.5 1-6z" fill="#fef08a" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <path d="M10 4q15 12 0 24" stroke="#b45309" strokeWidth="3" fill="none" />
          <line x1="10" y1="4" x2="10" y2="28" stroke="#e2e8f0" strokeWidth="1.3" />
          <line x1="7" y1="16" x2="26" y2="16" stroke="#fde047" strokeWidth="2" />
        </svg>
      );
    case 'spear':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <line x1="6" y1="26" x2="22" y2="10" stroke="#65a30d" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M27 5l-2 7-5-5z" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.2" />
        </svg>
      );
    case 'katana':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <path d="M5 25l5-5" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="8.5" y="17.5" width="6" height="2" rx="1" fill="#facc15" transform="rotate(45 11.5 18.5)" />
          <path d="M11 19L27 4l1 1.5L13 21z" fill="#f1f5f9" stroke="#334155" strokeWidth="1" />
        </svg>
      );
    case 'shield':
    case 'samurai_armor':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <path d="M16 3l10 4v8c0 7-4 11-10 14C10 26 6 22 6 15V7z" fill={id === 'samurai_armor' ? '#991b1b' : '#b45309'} stroke="#facc15" strokeWidth="1.8" />
        </svg>
      );
    case 'wood':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="4" y="11" width="24" height="10" rx="4" fill="#92400e" stroke="#451a03" strokeWidth="1.4" />
          <ellipse cx="25" cy="16" rx="3" ry="5" fill="#d97706" />
        </svg>
      );
    case 'bamboo':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="8" y="4" width="6" height="24" rx="2" fill="#65a30d" />
          <rect x="18" y="6" width="6" height="22" rx="2" fill="#4d7c0f" />
          <line x1="8" y1="14" x2="14" y2="14" stroke="#bef264" strokeWidth="1.5" />
          <line x1="18" y1="18" x2="24" y2="18" stroke="#bef264" strokeWidth="1.5" />
        </svg>
      );
    case 'stone':
    case 'iron_ore':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <polygon points="7,24 5,14 14,6 25,11 27,22 17,27" fill={id === 'iron_ore' ? '#475569' : '#94a3b8'} stroke="#1e293b" strokeWidth="1.5" />
          {id === 'iron_ore' && <circle cx="15" cy="15" r="2.8" fill="#cbd5e1" />}
          {id === 'iron_ore' && <circle cx="21" cy="19" r="2.2" fill="#f59e0b" />}
        </svg>
      );
    case 'crystal':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <polygon points="16,3 24,13 19,29 13,29 8,13" fill="#a78bfa" stroke="#4c1d95" strokeWidth="1.5" />
          <polygon points="16,3 20,13 16,29" fill="#ddd6fe" opacity="0.65" />
        </svg>
      );
    case 'clue':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="7" y="7" width="18" height="18" rx="3" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
          <line x1="11" y1="12" x2="21" y2="12" stroke="#92400e" strokeWidth="2" />
          <line x1="11" y1="16" x2="21" y2="16" stroke="#92400e" strokeWidth="2" />
          <line x1="11" y1="20" x2="17" y2="20" stroke="#92400e" strokeWidth="2" />
        </svg>
      );
    case 'berry':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <circle cx="12" cy="19" r="5" fill="#ef4444" />
          <circle cx="20" cy="19" r="5" fill="#dc2626" />
          <circle cx="16" cy="13" r="5" fill="#f87171" />
          <path d="M16 8l4-4M16 8l-4-3" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'raw_fish':
    case 'cooked_fish':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <path d="M4 16c4-7 13-7 19 0-6 7-15 7-19 0z" fill={id === 'cooked_fish' ? '#ea580c' : '#38bdf8'} stroke="#0f172a" strokeWidth="1.3" />
          <polygon points="22,16 28,11 28,21" fill={id === 'cooked_fish' ? '#f59e0b' : '#0284c7'} />
          <circle cx="9" cy="15" r="1.4" fill="#0f172a" />
        </svg>
      );
    case 'raw_meat':
    case 'cooked_meat':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <ellipse cx="16" cy="17" rx="10" ry="7" fill={id === 'cooked_meat' ? '#9a3412' : '#ef4444'} stroke="#450a0a" strokeWidth="1.5" />
          <circle cx="14" cy="16" r="2.8" fill="#fef3c7" />
        </svg>
      );
    case 'water_flask':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="13" y="4" width="6" height="5" rx="1" fill="#d97706" />
          <path d="M11 9h10l3 10c1 5-2 9-8 9s-9-4-8-9z" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
        </svg>
      );
    case 'rice':
    case 'onigiri':
    case 'sushi':
    case 'ramen':
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <path d="M5 18a11 9 0 0 0 22 0z" fill={id === 'ramen' ? '#dc2626' : '#f8fafc'} stroke="#1e293b" strokeWidth="1.5" />
          <ellipse cx="16" cy="17" rx="10" ry="4" fill={id === 'sushi' ? '#f97316' : id === 'ramen' ? '#fbbf24' : '#ffffff'} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className={className}>
          <rect x="6" y="6" width="20" height="20" rx="5" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="4" fill="#fbbf24" />
        </svg>
      );
  }
};
