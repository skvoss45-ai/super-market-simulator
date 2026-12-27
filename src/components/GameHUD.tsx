import React, { useRef, useState } from 'react';
import {
  Backpack,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Droplets,
  Flame,
  Hammer,
  Hand,
  Heart,
  Map as MapIcon,
  MessageCircle,
  Moon,
  Play,
  Settings,
  Shield,
  Sun,
  Sword,
  Thermometer,
  ArrowUp,
  Zap,
  Footprints,
  Wrench,
  MapPin,
  Navigation,
  Target,
  X,
} from 'lucide-react';
import { ITEMS, QUESTS } from '../game/data';
import type { GameSnapshot } from '../game/types';
import { ItemIcon, PlayerAvatar } from './ItemIcon';
import { MiniMap } from './MiniMap';

export type ActiveModal = null | 'bag' | 'craft' | 'map' | 'settings' | 'chat' | 'quests';

interface GameHUDProps {
  snap: GameSnapshot;
  onJoystick: (x: number, y: number) => void;
  onAttack: () => void;
  onInteract: () => void;
  onJump: () => void;
  onSprint: (v: boolean) => void;
  onShield: (v: boolean) => void;
  onSelectSlot: (idx: number) => void;
  onToggleBuild: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onRotateBuild: () => void;
  onDemolishBuild: () => void;
  onPlaceBuild: () => void;
}

const SEASON_BN: Record<string, string> = {
  spring: 'বসন্ত',
  summer: 'গ্রীষ্ম',
  autumn: 'শরৎ',
  winter: 'শীত',
};

function formatClock(timeOfDay: number): string {
  const totalMin = Math.floor(timeOfDay * 24 * 60) % (24 * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  snap,
  onJoystick,
  onAttack,
  onInteract,
  onJump,
  onSprint,
  onShield,
  onSelectSlot,
  onToggleBuild,
  onOpenModal,
  onRotateBuild,
  onDemolishBuild,
  onPlaceBuild,
}) => {
  const isBn = snap.language === 'bn';
  const activeQuest = QUESTS[snap.activeQuestIndex];

  // Touch / Pointer Virtual Joystick
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const joyPointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateKnob = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const resetJoy = () => {
    joyPointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const WeatherIcon = () => {
    if (snap.weather === 'rain') return <CloudRain className="w-4 h-4 text-sky-300 shrink-0" />;
    if (snap.weather === 'storm') return <CloudLightning className="w-4 h-4 text-amber-300 shrink-0" />;
    if (snap.weather === 'fog') return <CloudFog className="w-4 h-4 text-slate-300 shrink-0" />;
    if (snap.weather === 'snow') return <CloudSnow className="w-4 h-4 text-white shrink-0" />;
    const isNight = snap.timeOfDay < 0.23 || snap.timeOfDay > 0.78;
    return isNight ? <Moon className="w-4 h-4 text-indigo-200 shrink-0" /> : <Sun className="w-4 h-4 text-amber-300 shrink-0" />;
  };

  const statRows = [
    { icon: Heart, val: snap.stats.hp, max: snap.stats.maxHp, color: '#ef4444', bg: '#7f1d1d', label: isBn ? 'লাইফ' : 'HP' },
    { icon: Flame, val: snap.stats.hunger, max: 100, color: '#f97316', bg: '#7c2d12', label: isBn ? 'ক্ষুধা' : 'Food' },
    { icon: Droplets, val: snap.stats.water, max: 100, color: '#38bdf8', bg: '#0c4a6e', label: isBn ? 'পানি' : 'Water' },
    { icon: Zap, val: snap.stats.energy, max: 100, color: '#22c55e', bg: '#14532d', label: isBn ? 'শক্তি' : 'Stamina' },
    { icon: Moon, val: snap.stats.sleep, max: 100, color: '#a855f7', bg: '#4c1d95', label: isBn ? 'ঘুম' : 'Sleep' },
    { icon: Thermometer, val: snap.stats.temperature, max: 100, color: '#fb923c', bg: '#78350f', label: isBn ? 'তাপ' : 'Temp' },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between safe-top safe-bottom safe-left safe-right">
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2 px-1.5 sm:px-3 pt-1">
        {/* 1. TOP LEFT — Player Status & Quest */}
        <div className="pointer-events-auto flex flex-col gap-1 max-w-[142px] sm:max-w-[230px]">
          <div className="hud-surface rounded-2xl p-1 sm:p-2 flex items-start gap-1.5 sm:gap-2">
            {/* Avatar + Level */}
            <div className="relative shrink-0">
              <PlayerAvatar className="w-8 h-8 sm:w-12 sm:h-12" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[9px] sm:text-xs flex items-center justify-center border border-slate-950 tabular-nums">
                {snap.stats.level}
              </div>
            </div>
            {/* 6 Compact Status Bars */}
            <div className="flex-1 min-w-0 flex flex-col gap-[2px] sm:gap-[3px]">
              {statRows.map((row) => {
                const Icon = row.icon;
                const pct = Math.max(0, Math.min(100, (row.val / row.max) * 100));
                return (
                  <div key={row.label} className="flex items-center gap-0.5 sm:gap-1">
                    <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" style={{ color: row.color }} />
                    <div className="relative flex-1 h-2 sm:h-3 rounded-full overflow-hidden" style={{ background: row.bg }}>
                      <div
                        className="h-full rounded-full transition-[width] duration-150"
                        style={{ width: `${pct}%`, background: row.color }}
                      />
                      <span className="hidden sm:flex absolute inset-0 items-center justify-center text-[9px] font-bold text-white leading-none tabular-nums drop-shadow">
                        {Math.round(row.val)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Unlimited AI Mission Tracker — visible on BOTH mobile and desktop until complete! */}
          {snap.missionTitleBn ? (
            <button
              type="button"
              onClick={() => onOpenModal('quests')}
              className="hud-surface rounded-xl px-2 py-1.5 text-left cursor-pointer hover:bg-slate-800/90 transition-colors border border-emerald-400/40 w-full"
            >
              <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-bold text-emerald-300">
                <span className="truncate flex items-center gap-1">
                  <Target className="w-3 h-3 shrink-0" />
                  {isBn ? snap.missionTitleBn : snap.missionTitleEn}
                </span>
                <span className="tabular-nums shrink-0 text-white bg-emerald-700/80 px-1.5 rounded">
                  {Math.min(snap.missionProgress ?? 0, snap.missionTargetCount ?? 1)}/{snap.missionTargetCount ?? 1}
                </span>
              </div>
              <div className="text-[9px] sm:text-[10px] text-slate-200 line-clamp-2 leading-tight mt-0.5">
                {isBn ? snap.missionDescBn : snap.missionDescEn}
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-[9.5px] sm:text-[10.5px] font-extrabold text-emerald-200 bg-emerald-950/75 rounded-md px-1.5 py-0.5">
                <span className="truncate">{isBn ? snap.missionTargetNameBn : snap.missionTargetNameEn}</span>
                <span className="flex items-center gap-1 shrink-0 tabular-nums text-amber-300">
                  <Navigation
                    className="w-3 h-3 inline-block transition-transform duration-100"
                    style={{ transform: `rotate(${snap.missionBearingDeg ?? 0}deg)` }}
                  />
                  {snap.missionDist ?? 0}m
                </span>
              </div>
            </button>
          ) : activeQuest && (
            <button
              type="button"
              onClick={() => onOpenModal('quests')}
              className="hud-surface rounded-xl px-2 py-1.5 text-left cursor-pointer hover:bg-slate-800/90 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-amber-300">
                <span className="truncate">{isBn ? activeQuest.titleBn : activeQuest.titleEn}</span>
                <span className="tabular-nums shrink-0">{Math.min(snap.questProgress, activeQuest.targetCount)}/{activeQuest.targetCount}</span>
              </div>
              <div className="text-[9px] sm:text-[10px] text-slate-300 truncate">{isBn ? activeQuest.descBn : activeQuest.descEn}</div>
            </button>
          )}
        </div>

        {/* 2. TOP CENTER — Time, Day, Season & Weather */}
        <div className="pointer-events-auto flex flex-col items-center gap-1 min-w-0">
          <div className="hud-surface rounded-full px-2 sm:px-4 py-1 sm:py-1.5 flex items-center gap-1.5 sm:gap-2.5 text-white">
            <WeatherIcon />
            <span className="text-[10px] sm:text-xs font-bold whitespace-nowrap">
              {isBn ? `দিন ${snap.day}` : `Day ${snap.day}`}
            </span>
            <span className="text-slate-400 text-[10px]" aria-hidden="true">·</span>
            <span className="text-[10px] sm:text-xs font-semibold tabular-nums whitespace-nowrap">
              {formatClock(snap.timeOfDay)} <span className="text-[8px] sm:text-[9px] text-emerald-300 font-bold">BD</span>
            </span>
            <span className="hidden sm:inline text-slate-400 text-[10px]" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-[11px] text-amber-200 whitespace-nowrap">
              {isBn ? SEASON_BN[snap.season] : snap.season}
            </span>
          </div>
          <div className="text-[9px] sm:text-[11px] font-medium text-white/90 px-2 py-0.5 rounded-md bg-black/45 whitespace-nowrap max-w-[130px] sm:max-w-none truncate">
            {isBn ? snap.zoneNameBn : snap.zoneNameEn}
          </div>

          {/* LIVE CUSTOM WAYPOINT PIN METER & DIRECTION INDICATOR */}
          {snap.waypointX !== null && snap.waypointX !== undefined && snap.waypointZ !== null && snap.waypointZ !== undefined && (
            <button
              type="button"
              onClick={() => onOpenModal('map')}
              className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 rounded-full bg-amber-500/95 text-slate-950 font-extrabold text-[10px] sm:text-xs shadow-lg border border-amber-200 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[95px] sm:max-w-[160px]">
                {isBn ? (snap.waypointLabelBn || 'পিন') : (snap.waypointLabelEn || 'Pin')}
              </span>
              <Navigation
                className="w-3.5 h-3.5 shrink-0 transition-transform duration-100"
                style={{ transform: `rotate(${snap.waypointBearingDeg ?? 0}deg)` }}
              />
              <span className="tabular-nums bg-slate-950 text-amber-300 px-1.5 py-0.2 rounded-full">
                {snap.waypointDist ?? 0}m
              </span>
            </button>
          )}

          {/* Boss HP Bar when near Warlord */}
          {snap.bossActive && (
            <div className="mt-1 w-48 sm:w-64 hud-surface rounded-xl px-3 py-1.5">
              <div className="flex justify-between text-[10px] font-bold text-red-300 mb-0.5">
                <span>{isBn ? 'ডাকাত সর্দার (বস)' : 'Warlord Boss'}</span>
                <span className="tabular-nums">{Math.round(snap.bossHp)}/{snap.bossMaxHp}</span>
              </div>
              <div className="h-2.5 rounded-full bg-red-950 overflow-hidden">
                <div className="h-full bg-red-500 transition-[width] duration-150" style={{ width: `${(snap.bossHp / snap.bossMaxHp) * 100}%` }} />
              </div>
            </div>
          )}

          {/* Subtle Toasts */}
          <div className="flex flex-col items-center gap-1 mt-1 pointer-events-none">
            {snap.toasts.slice(-2).map((t) => (
              <div
                key={t.id}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold shadow-md whitespace-nowrap ${
                  t.tone === 'good'
                    ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-500/40'
                    : t.tone === 'warn'
                      ? 'bg-amber-950/90 text-amber-200 border border-amber-500/40'
                      : 'bg-slate-900/90 text-slate-100 border border-white/20'
                }`}
              >
                {t.text}
              </div>
            ))}
          </div>
        </div>

        {/* 3. TOP RIGHT — Circular Mini Map + 4 Equal Icon Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-start gap-2">
            {/* Desktop/Landscape side row */}
            <div className="hidden md:flex items-center gap-1.5 pt-1">
              {[
                { label: isBn ? 'ব্যাগ' : 'Bag', icon: Backpack, onClick: () => onOpenModal('bag') },
                { label: isBn ? 'তৈরি' : 'Build', icon: Hammer, active: snap.buildMode, onClick: onToggleBuild },
                { label: isBn ? 'ম্যাপ' : 'Map', icon: MapIcon, onClick: () => onOpenModal('map') },
                { label: isBn ? 'সেটিংস' : 'Settings', icon: Settings, onClick: () => onOpenModal('settings') },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={btn.onClick}
                    className={`hud-btn-active w-11 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer border transition-colors ${
                      btn.active
                        ? 'bg-amber-500 text-slate-950 border-amber-200'
                        : 'hud-surface text-white hover:bg-slate-800/90'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[9px] font-semibold leading-none">{btn.label}</span>
                  </button>
                );
              })}
            </div>
            <MiniMap
              playerX={snap.playerX}
              playerZ={snap.playerZ}
              playerYaw={snap.playerYaw}
              entities={snap.minimapEntities}
              waypointX={snap.waypointX}
              waypointZ={snap.waypointZ}
              missionX={snap.missionTargetX}
              missionZ={snap.missionTargetZ}
              size={84}
              onExpand={() => onOpenModal('map')}
            />
          </div>

          {/* Mobile compact equal-size button row right under MiniMap */}
          <div className="flex md:hidden items-center gap-1.5">
            {[
              { label: isBn ? 'ব্যাগ' : 'Bag', icon: Backpack, onClick: () => onOpenModal('bag') },
              { label: isBn ? 'তৈরি' : 'Build', icon: Hammer, active: snap.buildMode, onClick: onToggleBuild },
              { label: isBn ? 'ম্যাপ' : 'Map', icon: MapIcon, onClick: () => onOpenModal('map') },
              { label: isBn ? 'সেটিংস' : 'Settings', icon: Settings, onClick: () => onOpenModal('settings') },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.onClick}
                  aria-label={btn.label}
                  className={`hud-btn-active w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer border ${
                    btn.active ? 'bg-amber-500 text-slate-950 border-amber-200' : 'hud-surface text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Build Mode quick action strip */}
      {snap.buildMode && (
        <div
          className="pointer-events-auto self-center mb-1 hud-surface-strong rounded-xl px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 sm:gap-2 text-xs border border-amber-400/50 shadow-xl"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="text-amber-300 font-bold whitespace-nowrap">{isBn ? 'বিল্ডিং মোড' : 'Build Mode'}</span>
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onRotateBuild(); }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            {isBn ? 'ঘোরাও (R)' : 'Rotate'}
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onDemolishBuild(); }}
            className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap ${snap.buildDemolish ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-200'}`}
          >
            {isBn ? 'ভাঙো' : 'Remove'}
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onPlaceBuild(); }}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer whitespace-nowrap"
          >
            {isBn ? 'বসাও' : 'Place'}
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onToggleBuild(); }}
            onClick={(e) => e.stopPropagation()}
            aria-label={isBn ? 'বিল্ডিং মোড বন্ধ করো' : 'Exit Build Mode'}
            className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap border border-red-300/60"
          >
            <X className="w-3.5 h-3.5" />
            <span>{isBn ? 'বের হও' : 'Exit'}</span>
          </button>
        </div>
      )}

      {/* Fishing Bite Bar */}
      {snap.fishing.active && (
        <div className="pointer-events-auto self-center mb-2 hud-surface-strong rounded-xl px-4 py-2 flex flex-col items-center gap-1">
          <div className="text-xs font-bold text-sky-300">
            {snap.fishing.phase === 'bite' ? (isBn ? 'মাছ টোকা দিয়েছে! দ্রুত ক্লিক করো!' : 'Bite! Pull now!') : (isBn ? 'মাছের অপেক্ষায়...' : 'Waiting for fish...')}
          </div>
          {snap.fishing.phase === 'bite' && (
            <button type="button" onClick={onInteract} className="px-4 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer">
              {isBn ? 'টানো!' : 'Pull!'}
            </button>
          )}
        </div>
      )}

      {/* BOTTOM ROW */}
      <div className="flex items-end justify-between gap-1.5 sm:gap-2 px-1.5 sm:px-3 pb-1.5">
        {/* 4. BOTTOM LEFT — Virtual Joystick + Chat/Command button */}
        <div className="pointer-events-auto flex flex-col items-start gap-1 sm:gap-1.5 shrink-0">
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => {
              joyPointerId.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateKnob(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyPointerId.current === e.pointerId) updateKnob(e.clientX, e.clientY);
            }}
            onPointerUp={resetJoy}
            onPointerCancel={resetJoy}
            className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-full border-2 border-white/40 touch-none flex items-center justify-center"
            style={{ background: 'rgba(15, 23, 42, 0.42)' }}
          >
            <div className="absolute top-1.5 w-2 h-2 border-t-2 border-l-2 border-white/60 rotate-45" />
            <div className="absolute bottom-1.5 w-2 h-2 border-b-2 border-r-2 border-white/60 rotate-45" />
            <div className="absolute left-1.5 w-2 h-2 border-b-2 border-l-2 border-white/60 rotate-45" />
            <div className="absolute right-1.5 w-2 h-2 border-t-2 border-r-2 border-white/60 rotate-45" />
            <div
              className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/80 border-2 border-white shadow-md pointer-events-none"
              style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            />
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 pl-0.5">
            <button
              type="button"
              onClick={() => onOpenModal('chat')}
              aria-label="World Command Console"
              className="hud-btn-active w-8 h-8 sm:w-10 sm:h-10 rounded-full hud-surface flex items-center justify-center text-white hover:bg-slate-800 cursor-pointer"
              title={isBn ? 'আবহাওয়া ও দৃশ্য কমান্ড' : 'Weather & Landscape Commands'}
            >
              <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('craft')}
              aria-label="Craft Menu"
              className="hud-btn-active w-8 h-8 sm:w-10 sm:h-10 rounded-full hud-surface flex items-center justify-center text-white hover:bg-slate-800 cursor-pointer"
              title={isBn ? 'বানানো ও রান্না' : 'Craft & Cook'}
            >
              <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300" />
            </button>
          </div>
        </div>

        {/* 5. BOTTOM CENTER — Max 5 Quick Item Slots + Separate Bag Button */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 mb-0.5 overflow-x-auto max-w-[52vw] sm:max-w-none">
          <div className="flex items-center gap-1 sm:gap-1.5">
            {snap.hotbar.slice(0, 5).map((slot, idx) => {
              const selected = snap.selectedSlot === idx;
              const def = slot ? ITEMS[slot.itemId] : null;
              const durPct = slot?.durability !== undefined && def?.maxDurability ? (slot.durability / def.maxDurability) * 100 : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot(idx)}
                  className={`hud-btn-active relative w-9 h-9 sm:w-13 sm:h-13 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    selected
                      ? 'bg-amber-500/25 border-2 border-amber-400 shadow-lg'
                      : 'hud-surface border border-white/25 hover:border-white/50'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[8px] sm:text-[9px] font-bold text-slate-300 tabular-nums">{idx + 1}</span>
                  {slot && <ItemIcon id={slot.itemId} className="w-6 h-6 sm:w-8 sm:h-8" />}
                  {slot && slot.count > 1 && (
                    <span className="absolute bottom-0.5 right-0.5 sm:right-1 text-[9px] sm:text-[10px] font-extrabold text-white tabular-nums drop-shadow">
                      {slot.count}
                    </span>
                  )}
                  {durPct !== null && (
                    <div className="absolute bottom-0.5 left-1 right-1 h-1 rounded-full bg-black/70 overflow-hidden">
                      <div className="h-full" style={{ width: `${durPct}%`, background: durPct > 35 ? '#22c55e' : '#ef4444' }} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onOpenModal('bag')}
            aria-label="Open Bag"
            className="hidden sm:flex hud-btn-active w-13 h-13 rounded-xl hud-surface border border-amber-300/40 flex-col items-center justify-center shrink-0 text-amber-300 cursor-pointer hover:bg-slate-800"
          >
            <Backpack className="w-5 h-5" />
            <span className="text-[8px] font-bold leading-none mt-0.5">{isBn ? 'ব্যাগ' : 'Bag'}</span>
          </button>
        </div>

        {/* 6. BOTTOM RIGHT — Action Buttons (Attack largest, Shield medium, Jump & Sprint, contextual Interact) */}
        <div className="pointer-events-auto relative flex flex-col items-end gap-1.5 sm:gap-2 shrink-0 touch-none">
          {/* Contextual Interact Button */}
          {snap.interactPrompt && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onInteract();
              }}
              className="hud-btn-active mb-0.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] sm:text-xs flex items-center gap-1 shadow-lg border-2 border-amber-200 cursor-pointer whitespace-nowrap max-w-[140px] sm:max-w-none truncate touch-none"
            >
              <Hand className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="truncate">{isBn ? snap.interactPrompt.labelBn : snap.interactPrompt.labelEn}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 items-end justify-items-end touch-none">
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onSprint(true); }}
              onPointerUp={(e) => { e.stopPropagation(); onSprint(false); }}
              onPointerCancel={() => onSprint(false)}
              onPointerLeave={() => onSprint(false)}
              aria-label="Sprint"
              className={`hud-btn-active w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer border-2 transition-colors touch-none select-none ${
                snap.isSprinting ? 'bg-emerald-500 text-slate-950 border-emerald-200' : 'hud-surface text-white border-white/40'
              }`}
            >
              <Footprints className="w-4 h-4 sm:w-5 sm:h-5 pointer-events-none" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onShield(true); }}
              onPointerUp={(e) => { e.stopPropagation(); onShield(false); }}
              onPointerCancel={() => onShield(false)}
              onPointerLeave={() => onShield(false)}
              aria-label="Shield"
              className={`hud-btn-active w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center cursor-pointer border-2 transition-colors touch-none select-none ${
                snap.isShielding ? 'bg-sky-500 text-slate-950 border-sky-200' : 'hud-surface text-white border-white/45'
              }`}
            >
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 pointer-events-none" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAttack();
              }}
              aria-label="Attack"
              className="hud-btn-active w-14 h-14 sm:w-18 sm:h-18 rounded-full flex items-center justify-center cursor-pointer border-2 border-white/80 shadow-xl touch-none select-none"
              style={{ background: 'rgba(220, 38, 38, 0.85)' }}
            >
              <Sword className="w-7 h-7 sm:w-8 sm:h-8 text-white pointer-events-none" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onJump();
              }}
              aria-label="Jump"
              className="hud-btn-active w-11 h-11 sm:w-14 sm:h-14 rounded-full hud-surface border-2 border-white/45 text-white flex items-center justify-center cursor-pointer touch-none select-none"
            >
              <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6 pointer-events-none" />
            </button>
          </div>
        </div>
      </div>

      {/* Tiny pause resume hint if paused */}
      {snap.paused && (
        <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/50">
          <div className="hud-surface-strong rounded-2xl p-6 text-center">
            <div className="text-lg font-bold mb-3">{isBn ? 'খেলা বিরতিতে আছে' : 'Paused'}</div>
            <button type="button" onClick={() => onOpenModal(null)} className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center gap-2 mx-auto cursor-pointer">
              <Play className="w-4 h-4" />
              <span>{isBn ? 'চালিয়ে যাও' : 'Resume'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
