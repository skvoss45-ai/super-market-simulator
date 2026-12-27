import React, { useEffect, useRef, useState } from 'react';
import { X, Compass, Send, Sparkles, Ship, Volume2, VolumeX, RotateCcw, Save, CheckCircle2, MapPin, Navigation, Trash2 } from 'lucide-react';
import { BUILD_PIECES, ITEMS, QUESTS, RECIPES } from '../game/data';
import { HALF_WORLD_X, HALF_WORLD_Z, RIVER_POINTS, SECTORS_40, WORLD_DEPTH, WORLD_ROADS, WORLD_WIDTH, ZONES, getSectorAt } from '../game/mapData';
import type { BuildMaterialTier, BuildPieceType, GameSnapshot, GraphicsQuality, Language, SeasonType, WeatherType } from '../game/types';
import { ItemIcon } from './ItemIcon';
import type { ActiveModal } from './GameHUD';

interface ModalsProps {
  snap: GameSnapshot;
  modal: ActiveModal;
  onClose: () => void;
  onUseItem: (loc: 'bag' | 'hotbar', idx: number) => void;
  onRepairItem: (loc: 'bag' | 'hotbar', idx: number) => void;
  onToChest: (bagIdx: number) => void;
  onFromChest: (chestIdx: number) => void;
  onCraft: (recipeId: string) => void;
  onSelectBuild: (type: BuildPieceType, tier?: BuildMaterialTier) => void;
  onBuildTier: (tier: BuildMaterialTier) => void;
  onTeleport?: (x: number, z: number) => void;
  onSetWaypoint?: (x: number, z: number) => void;
  onClearWaypoint?: () => void;
  onCommand: (text: string) => string;
  onGraphics: (g: GraphicsQuality) => void;
  onSound: (v: boolean) => void;
  onMusic: (v: boolean) => void;
  onTimeSpeed?: (v: number) => void;
  onLanguage: (l: Language) => void;
  onWeather?: (w: WeatherType) => void;
  onSeason?: (s: SeasonType) => void;
  onSave: () => void;
  onReset: () => void;
  onCloseNpc: () => void;
  onStart: () => void;
  onContinueAfterVictory: () => void;
  onExportGlb?: () => void;
  onImportGlb?: (file: File) => void;
  onImportPropGlb?: (file: File) => void;
  onSkipMission?: () => void;
  onCameraInvertY?: (v: boolean) => void;
}

const WorldMapCanvas: React.FC<{
  snap: GameSnapshot;
  isBn: boolean;
  onPickLocation: (x: number, z: number) => void;
}> = ({ snap, isBn, onPickLocation }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const W = 800;
  const H = 500;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const toX = (wx: number) => ((wx + HALF_WORLD_X) / WORLD_WIDTH) * W;
    const toY = (wz: number) => ((wz + HALF_WORLD_Z) / WORLD_DEPTH) * H;

    // Ocean frame
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, W, H);

    // Draw all 40 distinct named regions (8×5 grid)
    const cw = W / 8;
    const ch = H / 5;
    for (const sec of SECTORS_40) {
      const sx = sec.col * cw;
      const sy = sec.row * ch;
      ctx.fillStyle = sec.color;
      ctx.globalAlpha = sec.id === 'sec_20' ? 0.96 : 0.8;
      ctx.fillRect(sx + 1, sy + 1, cw - 2, ch - 2);

      // Subtle sector border
      ctx.globalAlpha = 1;
      ctx.strokeStyle = sec.id === 'sec_20' ? '#fde047' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = sec.id === 'sec_20' ? 2.2 : 1;
      ctx.strokeRect(sx + 1, sy + 1, cw - 2, ch - 2);

      // Region label
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.fillRect(sx + 4, sy + ch - 18, cw - 8, 14);
      ctx.fillStyle = sec.id === 'sec_20' ? '#fde047' : '#f8fafc';
      const label = isBn ? sec.nameBn : sec.nameEn;
      ctx.fillText(label.length > 16 ? `${label.slice(0, 15)}…` : label, sx + cw / 2, sy + ch - 11);

      // Tiny sector number top-left
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(`${sec.row * 8 + sec.col + 1}`, sx + 5, sy + 9);
    }

    // Core Island roads & river
    ctx.strokeStyle = '#d6b98b';
    ctx.lineWidth = 1.6;
    for (const road of WORLD_ROADS) {
      ctx.beginPath();
      road.points.forEach(([rx, rz], i) => {
        if (i === 0) ctx.moveTo(toX(rx), toY(rz));
        else ctx.lineTo(toX(rx), toY(rz));
      });
      ctx.stroke();
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    RIVER_POINTS.forEach(([rx, rz], i) => {
      if (i === 0) ctx.moveTo(toX(rx), toY(rz));
      else ctx.lineTo(toX(rx), toY(rz));
    });
    ctx.stroke();

    // Entities inside the 40x world
    for (const e of snap.minimapEntities) {
      const ex = toX(e.x);
      const ey = toY(e.z);
      ctx.beginPath();
      if (e.kind === 'boss' || e.kind === 'zombie_boss') {
        ctx.fillStyle = '#ef4444';
        ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
      } else if (e.kind === 'clue') {
        ctx.fillStyle = '#facc15';
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
      } else if (e.kind === 'survivor' || e.kind === 'npc') {
        ctx.fillStyle = '#2dd4bf';
        ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
      } else if (e.kind === 'boat') {
        ctx.fillStyle = '#38bdf8';
        ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
      } else {
        continue;
      }
      ctx.fill();
    }

    const px = toX(snap.playerX);
    const py = toY(snap.playerZ);

    // Active AI Mission Target (emerald pulsing beacon + guiding line + distance badge)
    if (snap.missionTargetX !== undefined && snap.missionTargetZ !== undefined) {
      const mx = toX(snap.missionTargetX);
      const my = toY(snap.missionTargetZ);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(16,185,129,0.28)';
      ctx.beginPath();
      ctx.arc(mx, my, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#052e16';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M', mx, my + 0.5);

      const mTag = `${snap.missionDist ?? 0}m`;
      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = 'rgba(5,46,22,0.9)';
      ctx.fillRect(mx - 22, my - 23, 44, 13);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText(mTag, mx, my - 16.5);
    }

    // Active Waypoint Pin + dashed route from Player + distance label
    if (snap.waypointX !== null && snap.waypointX !== undefined && snap.waypointZ !== null && snap.waypointZ !== undefined) {
      const wx = toX(snap.waypointX);
      const wy = toY(snap.waypointZ);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, wy, 2.5, 0, Math.PI * 2);
      ctx.fill();

      const wTag = `${snap.waypointDist ?? 0}m`;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(15,23,42,0.9)';
      ctx.fillRect(wx - 22, wy + 10, 44, 13);
      ctx.fillStyle = '#fde047';
      ctx.fillText(wTag, wx, wy + 16.5);
    }

    // Live Player Marker ("আমি এখানে")
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(56,189,248,0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-snap.playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [snap, isBn]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const nz = (e.clientY - rect.top) / rect.height;
    const wx = Math.round(nx * WORLD_WIDTH - HALF_WORLD_X);
    const wz = Math.round(nz * WORLD_DEPTH - HALF_WORLD_Z);
    onPickLocation(wx, wz);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border-2 border-white/20 bg-[#0c4a6e] shadow-xl">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onClick={handleClick}
        className="w-full h-auto block cursor-crosshair select-none"
      />
      <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-slate-950/80 text-[11px] font-semibold text-amber-200 pointer-events-none">
        {isBn ? 'যেকোনো জায়গায় ক্লিক করে পিন দাও' : 'Click anywhere to drop a pin'}
      </div>
    </div>
  );
};

export const TitleOverlay: React.FC<{ onStart: () => void; hasSave: boolean }> = ({ onStart, hasSave }) => (
  <div className="fixed inset-0 z-40 flex flex-col items-center justify-between py-12 px-6 pointer-events-auto" style={{ background: 'linear-gradient(180deg, rgba(11,18,32,0.55) 0%, rgba(11,18,32,0.18) 45%, rgba(11,18,32,0.78) 100%)' }}>
    <div className="text-center max-w-xl">
      <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-600/90 text-white mb-3">
        3D Open World · Jungle Zombie Survival
      </div>
      <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight drop-shadow-lg" style={{ textWrap: 'balance' }}>
        জাপানি দ্বীপ ও জঙ্গল জম্বি সারভাইভাল
      </h1>
      <p className="mt-3 text-sm sm:text-base text-amber-100/95 max-w-md mx-auto">
        জাপানি দ্বীপের সব ফিচারের সাথে ঘন জঙ্গল, পরিত্যক্ত হাসপাতাল, গবেষণাগার, সামরিক ক্যাম্প, ১৬ জন AI সঙ্গী ও ৫ ধরনের জম্বি।
      </p>
    </div>

    <div className="flex flex-col items-center gap-3 w-full max-w-xs">
      <button
        type="button"
        onClick={onStart}
        className="w-full py-3.5 px-8 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-lg shadow-2xl cursor-pointer transition-colors"
      >
        {hasSave ? 'খেলা চালিয়ে যাও' : 'এখনই খেলো'}
      </button>
      <div className="flex items-center gap-3 text-xs text-slate-200/90">
        <span>WASD / Joystick</span>
        <span aria-hidden="true">·</span>
        <span>Drag to Rotate</span>
        <span aria-hidden="true">·</span>
        <span>Type Weather Ideas</span>
      </div>
    </div>
  </div>
);

export const GameModals: React.FC<ModalsProps> = ({
  snap,
  modal,
  onClose,
  onUseItem,
  onRepairItem,
  onToChest,
  onFromChest,
  onCraft,
  onSelectBuild,
  onBuildTier,
  onSetWaypoint,
  onClearWaypoint,
  onCommand,
  onGraphics,
  onSound,
  onMusic,
  onLanguage,
  onSave,
  onReset,
  onCloseNpc,
  onContinueAfterVictory,
  onExportGlb,
  onImportGlb,
  onImportPropGlb,
  onSkipMission,
  onCameraInvertY,
}) => {
  const isBn = snap.language === 'bn';
  const [craftTab, setCraftTab] = useState<'all' | 'tool' | 'weapon' | 'food' | 'ship'>('all');
  const [cmdInput, setCmdInput] = useState('');
  const [cmdLog, setCmdLog] = useState<string[]>([
    isBn
      ? 'টাইপ করো: "sakura", "lighthouse", "boat", "rain", "snow", "storm", "fog", "night" অথবা "বৃষ্টি", "বাতিঘর", "নৌকা", "সাকুরা"'
      : 'Type ideas like: "sakura", "lighthouse", "boat", "rain", "snow", "storm", "fog", "night", or "autumn"',
  ]);

  const countOwned = (itemId: string) => {
    let total = 0;
    for (const s of snap.hotbar) if (s?.itemId === itemId) total += s.count;
    for (const s of snap.bag) if (s?.itemId === itemId) total += s.count;
    return total;
  };

  // Victory Modal
  if (snap.victory) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 pointer-events-auto">
        <div className="hud-surface-strong rounded-3xl p-6 max-w-md w-full text-center text-white">
          <Ship className="w-12 h-12 text-amber-400 mx-auto mb-2" />
          <h2 className="text-2xl font-extrabold">{isBn ? 'অভিনন্দন! তুমি বিজয়ী!' : 'Victory! Ship Complete!'}</h2>
          <p className="text-sm text-slate-300 mt-2">
            {isBn
              ? 'বড় নৌকা তৈরি হয়ে গেছে! তুমি চাইলে এখন দ্বীপেই আরও খেলা চালিয়ে যেতে পারো।'
              : 'Your escape ship is complete! You may continue exploring and building on the island.'}
          </p>
          <button type="button" onClick={onContinueAfterVictory} className="mt-5 px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold cursor-pointer">
            {isBn ? 'দ্বীপে খেলা চালু রাখো' : 'Continue Playing'}
          </button>
        </div>
      </div>
    );
  }

  // NPC Dialog Overlay
  if (snap.activeNpc) {
    return (
      <div className="fixed inset-x-4 bottom-28 z-40 flex justify-center pointer-events-auto">
        <div className="hud-surface-strong rounded-2xl p-4 max-w-lg w-full text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-amber-300">{isBn ? snap.activeNpc.nameBn : snap.activeNpc.nameEn}</span>
            <button type="button" onClick={onCloseNpc} className="p-1 text-slate-300 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="space-y-1.5 text-sm text-slate-200">
            {(isBn ? snap.activeNpc.linesBn : snap.activeNpc.linesEn).map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Build Picker Strip (compact docked palette when in Build Mode and no other modal open)
  if (!modal && snap.buildMode) {
    return (
      <div className="fixed top-28 left-1/2 -translate-x-1/2 z-30 pointer-events-auto max-w-[94vw]">
        <div className="hud-surface-strong rounded-2xl p-2 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            {(['bamboo', 'wood', 'stone'] as BuildMaterialTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onBuildTier(t)}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${snap.selectedBuildTier === t ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}
              >
                {t === 'bamboo' ? (isBn ? 'বাঁশ' : 'Bamboo') : t === 'wood' ? (isBn ? 'কাঠ' : 'Wood') : (isBn ? 'পাথর' : 'Stone')}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto game-scroll pb-1">
            {BUILD_PIECES.map((bp) => (
              <button
                key={bp.type}
                type="button"
                onClick={() => onSelectBuild(bp.type, bp.defaultTier)}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer border ${
                  snap.selectedBuildType === bp.type
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-800/80 border-white/15 text-slate-200'
                }`}
              >
                {isBn ? bp.nameBn : bp.nameEn}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!modal) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/55 pointer-events-auto">
      <div className={`hud-surface-strong rounded-3xl w-full ${modal === 'map' ? 'max-w-5xl' : 'max-w-2xl'} max-h-[88vh] flex flex-col overflow-hidden text-white`}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="text-lg font-bold">
            {modal === 'bag' && (isBn ? 'ব্যাগ ও জিনিসের বাক্স (২০ ঘর)' : 'Inventory & Storage Chest')}
            {modal === 'craft' && (isBn ? 'তৈরি, কামার, রান্না ও জাহাজ' : 'Craft, Forge, Kitchen & Ship')}
            {modal === 'map' && (isBn ? '৪০ অঞ্চলের বিশাল বিশ্ব মানচিত্র' : '40-Region Open World Map')}
            {modal === 'settings' && (isBn ? 'সেটিংস ও গ্রাফিক্স' : 'Settings & Graphics')}
            {modal === 'chat' && (isBn ? 'আবহাওয়া ও দৃশ্য কমান্ড' : 'Live Weather & Landscape Console')}
            {modal === 'quests' && (isBn ? 'গল্প ও মিশন তালিকা' : 'Story Quests & Progress')}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto game-scroll flex-1">
          {/* BAG */}
          {modal === 'bag' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-amber-300 mb-2">{isBn ? 'ব্যাগ (ক্লিক করে খাও বা হাতে নাও)' : 'Bag (click to eat or equip)'}</div>
                <div className="grid grid-cols-5 gap-2">
                  {snap.bag.map((slot, i) => {
                    const def = slot ? ITEMS[slot.itemId] : null;
                    return (
                      <div key={i} className="relative bg-slate-800/80 border border-white/15 rounded-xl p-2 flex flex-col items-center justify-center min-h-[70px]">
                        {slot && def ? (
                          <>
                            <button type="button" onClick={() => onUseItem('bag', i)} className="flex flex-col items-center cursor-pointer w-full">
                              <ItemIcon id={slot.itemId} className="w-7 h-7" />
                              <span className="text-[10px] text-center truncate w-full mt-1">{isBn ? def.nameBn : def.nameEn}</span>
                            </button>
                            <span className="absolute top-1 right-1.5 text-[10px] font-bold text-amber-200 tabular-nums">{slot.count}</span>
                            <div className="flex gap-1 mt-1">
                              {def.maxDurability && (slot.durability ?? def.maxDurability) < def.maxDurability && (
                                <button type="button" onClick={() => onRepairItem('bag', i)} className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-700 cursor-pointer">
                                  {isBn ? 'মেরামত' : 'Fix'}
                                </button>
                              )}
                              <button type="button" onClick={() => onToChest(i)} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-700 cursor-pointer">
                                {isBn ? 'বাক্স' : 'Box'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-600">·</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-sky-300 mb-2">{isBn ? 'বাক্সে জমা জিনিস (ক্লিক করে ব্যাগে আনো)' : 'Storage Chest'}</div>
                <div className="grid grid-cols-5 gap-2">
                  {snap.chest.slice(0, 10).map((slot, i) => {
                    const def = slot ? ITEMS[slot.itemId] : null;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => slot && onFromChest(i)}
                        className="relative bg-slate-900/80 border border-white/10 rounded-xl p-2 flex flex-col items-center justify-center min-h-[58px] cursor-pointer"
                      >
                        {slot && def ? (
                          <>
                            <ItemIcon id={slot.itemId} className="w-6 h-6" />
                            <span className="text-[9px] truncate w-full">{isBn ? def.nameBn : def.nameEn}</span>
                            <span className="absolute top-0.5 right-1 text-[9px] font-bold tabular-nums">{slot.count}</span>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-700">·</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* CRAFTING / BLACKSMITH / KITCHEN / SHIP */}
          {modal === 'craft' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'tool', 'weapon', 'food', 'ship'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCraftTab(t)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${craftTab === t ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}
                  >
                    {t === 'all' ? (isBn ? 'সব' : 'All') : t === 'tool' ? (isBn ? 'যন্ত্র' : 'Tools') : t === 'weapon' ? (isBn ? 'অস্ত্র' : 'Weapons') : t === 'food' ? (isBn ? 'রান্না' : 'Cook') : (isBn ? 'বড় নৌকা' : 'Ship')}
                  </button>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {RECIPES.filter((r) => craftTab === 'all' || r.category === craftTab).map((r) => {
                  const out = ITEMS[r.outputId];
                  const canCraft = r.ingredients.every((ing) => countOwned(ing.itemId) >= ing.count);
                  return (
                    <div key={r.id} className="bg-slate-800/80 border border-white/15 rounded-xl p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon id={r.outputId} className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{isBn ? (r.labelBn || out?.nameBn) : (r.labelEn || out?.nameEn)}</div>
                          <div className="text-[10px] text-slate-300 flex flex-wrap gap-x-2">
                            {r.ingredients.map((ing) => (
                              <span key={ing.itemId} className={countOwned(ing.itemId) >= ing.count ? 'text-emerald-300' : 'text-red-300'}>
                                {isBn ? ITEMS[ing.itemId]?.nameBn : ITEMS[ing.itemId]?.nameEn} {countOwned(ing.itemId)}/{ing.count}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onCraft(r.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${canCraft ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-700 text-slate-400 cursor-not-allowed'}`}
                      >
                        {isBn ? 'তৈরি' : 'Craft'}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="text-xs text-amber-200 pt-1">
                {isBn ? `বড় নৌকার অগ্রগতি: ${Math.round(snap.shipProgress)}% · প্রাচীন সূত্র: ${snap.cluesFound}/৩` : `Escape Ship: ${Math.round(snap.shipProgress)}% · Clues: ${snap.cluesFound}/3`}
              </div>
            </div>
          )}

          {/* FULL 40-REGION INTERACTIVE WORLD MAP */}
          {modal === 'map' && (() => {
            const curSec = getSectorAt(snap.playerX, snap.playerZ);
            const hasPin = snap.waypointX !== null && snap.waypointX !== undefined && snap.waypointZ !== null && snap.waypointZ !== undefined;
            const pinSec = hasPin ? getSectorAt(snap.waypointX!, snap.waypointZ!) : null;
            return (
              <div className="space-y-3">
                {/* Status Bar: No instant fast-travel — walk/sail by following live meters & beacons! */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/75 border border-white/15 rounded-2xl px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-sky-400 shrink-0" />
                    <div>
                      <span className="text-slate-400">{isBn ? 'তুমি আছো: ' : 'You are in: '}</span>
                      <span className="font-bold text-white">{isBn ? curSec.nameBn : curSec.nameEn}</span>
                      <span className="text-slate-400 ml-1.5 tabular-nums">({Math.round(snap.playerX)}, {Math.round(snap.playerZ)})</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {snap.missionTargetX !== undefined && (
                      <span className="flex items-center gap-1 text-emerald-300 font-semibold bg-emerald-950/70 px-2 py-0.5 rounded-lg border border-emerald-500/30">
                        M · {isBn ? snap.missionTargetNameBn : snap.missionTargetNameEn} · {snap.missionDist ?? 0}m
                      </span>
                    )}
                    {hasPin && (
                      <>
                        <span className="flex items-center gap-1 text-amber-300 font-semibold bg-amber-950/70 px-2 py-0.5 rounded-lg border border-amber-500/30">
                          <MapPin className="w-3.5 h-3.5" />
                          {isBn ? pinSec?.nameBn : pinSec?.nameEn} · {snap.waypointDist ?? 0}m
                        </span>
                        {onClearWaypoint && (
                          <button
                            type="button"
                            onClick={onClearWaypoint}
                            className="px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            {isBn ? 'পিন মুছো' : 'Clear'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Interactive 40-Sector Canvas Map */}
                <WorldMapCanvas
                  snap={snap}
                  isBn={isBn}
                  onPickLocation={(wx, wz) => onSetWaypoint?.(wx, wz)}
                />

                <div className="text-[11px] text-amber-200/90 flex flex-wrap items-center gap-3 px-1">
                  <span>{isBn ? 'সবুজ (M) = AI মিশনের লক্ষ্য' : 'Green (M) = AI Mission Target'}</span>
                  <span>{isBn ? 'হলুদ পিন = তোমার দেওয়া লোকেশন' : 'Amber Pin = Your Waypoint'}</span>
                  <span className="text-slate-300">{isBn ? 'টেলিপোর্ট বন্ধ — পিন দেখে হেঁটে বা নৌকায় যেতে হবে।' : 'Fast-travel disabled — navigate on foot or by boat.'}</span>
                </div>

                {/* Core Landmarks — Pin only (no instant teleport!) */}
                <div>
                  <div className="text-xs font-semibold text-amber-300 mb-1.5">
                    {isBn ? 'কেন্দ্রীয় জাপানি দ্বীপ ও জঙ্গল স্পট (ক্লিক করে পিন দাও)' : 'Core Island Landmarks (click to set pin)'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ZONES.map((z) => {
                      const d = Math.round(Math.hypot(z.x - snap.playerX, z.z - snap.playerZ));
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => onSetWaypoint?.(z.x, z.z)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full" style={{ background: z.color }} />
                          <span>{isBn ? z.nameBn : z.nameEn}</span>
                          <span className="text-[10px] text-amber-300 tabular-nums">{d}m</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 40-Region Directory Grid — Pin only (no teleport!) */}
                <div>
                  <div className="text-xs font-semibold text-sky-300 mb-1.5">
                    {isBn ? '৪০টি অঞ্চলের তালিকা (দূরত্বসহ পিন দাও)' : 'All 40 Regions (click to pin & track distance)'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-52 overflow-y-auto game-scroll pr-1">
                    {SECTORS_40.map((sec, idx) => {
                      const d = Math.round(Math.hypot(sec.x - snap.playerX, sec.z - snap.playerZ));
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => onSetWaypoint?.(sec.x, sec.z)}
                          className="bg-slate-800/80 hover:bg-slate-700 border border-white/10 rounded-xl p-2 flex flex-col gap-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: sec.color }} />
                            <span className="text-[11px] font-bold truncate">{idx + 1}. {isBn ? sec.nameBn : sec.nameEn}</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-amber-300 font-semibold flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {isBn ? 'পিন দাও' : 'Set Pin'}
                            </span>
                            <span className="text-slate-300 tabular-nums">{d}m</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* LIVE WEATHER & LANDSCAPE COMMAND CONSOLE */}
          {modal === 'chat' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300">
                {isBn
                  ? 'আবহাওয়া, ঋতু বা নতুন গাছ/বাতিঘর/নৌকা তৈরি করতে নিচে টাইপ করো বা দ্রুত বাটনে চাপ দাও!'
                  : 'Type weather, seasons, or landscape ideas to transform the 3D island in real time.'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: isBn ? 'সাকুরা গাছ' : 'Sakura Trees', cmd: 'sakura' },
                  { label: isBn ? 'বাতিঘর' : 'Lighthouse', cmd: 'lighthouse' },
                  { label: isBn ? 'নতুন নৌকা' : 'Boat', cmd: 'boat' },
                  { label: isBn ? 'বৃষ্টি' : 'Rain', cmd: 'rain' },
                  { label: isBn ? 'ঝড়' : 'Storm', cmd: 'storm' },
                  { label: isBn ? 'তুষারপাত' : 'Snow', cmd: 'snow' },
                  { label: isBn ? 'কুয়াশা' : 'Fog', cmd: 'fog' },
                  { label: isBn ? 'শরৎকাল' : 'Autumn', cmd: 'autumn' },
                  { label: isBn ? 'রাত' : 'Night', cmd: 'night' },
                  { label: isBn ? 'রোদেলা সকাল' : 'Sunrise', cmd: 'sunrise sunny' },
                ].map((q) => (
                  <button
                    key={q.cmd}
                    type="button"
                    onClick={() => {
                      const res = onCommand(q.cmd);
                      setCmdLog((prev) => [...prev.slice(-5), `> ${q.label}`, res]);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-amber-200 cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    {q.label}
                  </button>
                ))}
              </div>

              <div className="bg-slate-950/70 border border-white/10 rounded-xl p-3 space-y-1 text-xs max-h-36 overflow-y-auto game-scroll">
                {cmdLog.map((line, i) => (
                  <div key={i} className={line.startsWith('>') ? 'text-amber-300 font-semibold' : 'text-slate-300'}>{line}</div>
                ))}
              </div>

              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!cmdInput.trim()) return;
                  const res = onCommand(cmdInput);
                  setCmdLog((prev) => [...prev.slice(-5), `> ${cmdInput}`, res]);
                  setCmdInput('');
                }}
              >
                <input
                  type="text"
                  value={cmdInput}
                  onChange={(e) => setCmdInput(e.target.value)}
                  placeholder={isBn ? 'উদাহরণ: snow lighthouse boat...' : 'e.g., stormy night with lighthouse and sakura...'}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-white/20 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-1.5 cursor-pointer">
                  <Send className="w-4 h-4" />
                  <span>{isBn ? 'দাও' : 'Run'}</span>
                </button>
              </form>
            </div>
          )}

          {/* QUESTS & UNLIMITED AI MISSIONS */}
          {modal === 'quests' && (
            <div className="space-y-3">
              {snap.missionTitleBn && (
                <div className="p-3.5 rounded-2xl bg-emerald-950/65 border-2 border-emerald-400/70 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-emerald-300">
                      {isBn ? snap.missionTitleBn : snap.missionTitleEn}
                    </span>
                    <span className="text-xs font-bold bg-emerald-700 text-white px-2 py-0.5 rounded-full tabular-nums">
                      {Math.min(snap.missionProgress ?? 0, snap.missionTargetCount ?? 1)}/{snap.missionTargetCount ?? 1}
                    </span>
                  </div>
                  <p className="text-xs text-slate-100">{isBn ? snap.missionDescBn : snap.missionDescEn}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-amber-300 font-semibold flex items-center gap-1">
                      <Navigation className="w-3.5 h-3.5" style={{ transform: `rotate(${snap.missionBearingDeg ?? 0}deg)` }} />
                      {isBn ? snap.missionTargetNameBn : snap.missionTargetNameEn} · {snap.missionDist ?? 0}m
                    </span>
                    <span className="text-emerald-200">
                      {isBn ? `সম্পন্ন: ${snap.missionsCompletedCount ?? 0} টি · +${snap.missionRewardXp ?? 0} XP` : `Done: ${snap.missionsCompletedCount ?? 0} · +${snap.missionRewardXp ?? 0} XP`}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    {snap.missionTargetX !== undefined && snap.missionTargetZ !== undefined && onSetWaypoint && (
                      <button
                        type="button"
                        onClick={() => { onSetWaypoint(snap.missionTargetX!, snap.missionTargetZ!); onClose(); }}
                        className="flex-1 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        {isBn ? 'মিশনের জায়গায় পিন দাও' : 'Pin Mission Spot'}
                      </button>
                    )}
                    {onSkipMission && (
                      <button
                        type="button"
                        onClick={onSkipMission}
                        className="flex-1 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs cursor-pointer"
                      >
                        {isBn ? 'নতুন AI মিশন দাও' : 'Next AI Mission'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="text-xs font-semibold text-amber-300 pt-1">
                {isBn ? 'মূল দ্বীপের গল্পের ধাপসমূহ' : 'Main Island Story'}
              </div>
              <div className="space-y-2">
                {QUESTS.map((q, idx) => {
                  const done = idx < snap.activeQuestIndex || (q.id === 'q7_boss' && snap.bossDefeated);
                  const active = idx === snap.activeQuestIndex;
                  return (
                    <div key={q.id} className={`p-3 rounded-xl border ${active ? 'bg-amber-500/15 border-amber-400' : done ? 'bg-emerald-950/50 border-emerald-500/40' : 'bg-slate-800/60 border-white/10'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm flex items-center gap-1.5">
                          {done && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          {idx + 1}. {isBn ? q.titleBn : q.titleEn}
                        </span>
                        <span className="text-xs text-amber-300 tabular-nums">+{q.rewardXp} XP</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{isBn ? q.descBn : q.descEn}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {modal === 'settings' && (
            <div className="space-y-4 text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">{isBn ? 'গ্রাফিক্স কোয়ালিটি (মোবাইল FPS)' : 'Graphics Quality'}</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((g) => (
                    <button key={g} type="button" onClick={() => onGraphics(g)} className={`py-2 rounded-xl font-bold cursor-pointer ${snap.graphics === g ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>
                      {g === 'low' ? (isBn ? 'লো' : 'Low') : g === 'medium' ? (isBn ? 'মিডিয়াম' : 'Medium') : (isBn ? 'হাই' : 'High')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => onSound(!snap.soundEnabled)} className="py-2 px-3 rounded-xl bg-slate-800 flex items-center justify-center gap-2 cursor-pointer">
                  {snap.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-red-400" />}
                  <span>{isBn ? 'সাউন্ড' : 'SFX'}: {snap.soundEnabled ? 'ON' : 'OFF'}</span>
                </button>
                <button type="button" onClick={() => onMusic(!snap.musicEnabled)} className="py-2 px-3 rounded-xl bg-slate-800 flex items-center justify-center gap-2 cursor-pointer">
                  <span>{isBn ? 'জাপানি সুর' : 'Music'}: {snap.musicEnabled ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {onCameraInvertY && (
                <button
                  type="button"
                  onClick={() => onCameraInvertY(!snap.cameraInvertY)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 flex items-center justify-between text-xs font-semibold cursor-pointer"
                >
                  <span>{isBn ? 'ক্যামেরা উপরে-নিচে দিক' : 'Camera Vertical Look'}</span>
                  <span className="text-amber-300">
                    {snap.cameraInvertY
                      ? (isBn ? 'নিচে টানলে আকাশ (Inverted)' : 'Inverted')
                      : (isBn ? 'উপরে টানলে আকাশ (Normal)' : 'Normal')}
                  </span>
                </button>
              )}

              <div className="py-2.5 px-3 rounded-xl bg-emerald-950/60 border border-emerald-500/35 flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-col">
                  <span className="font-bold text-emerald-300">{isBn ? 'বাংলাদেশের আসল সময় (Asia/Dhaka)' : 'Real Bangladesh Time (Asia/Dhaka)'}</span>
                  <span className="text-[11px] text-slate-300">{isBn ? 'দিন-রাত বাস্তব সময়ের সাথে স্বয়ংক্রিয়ভাবে চলে' : 'Day & night follow real local time'}</span>
                </div>
                <span className="text-sm font-extrabold tabular-nums text-white bg-slate-900/90 px-2.5 py-1 rounded-lg border border-emerald-400/40 shrink-0">
                  {String(Math.floor(((snap.timeOfDay * 24 * 60) % 1440) / 60)).padStart(2, '0')}:
                  {String(Math.floor(snap.timeOfDay * 24 * 60) % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">{isBn ? 'ভাষা' : 'Language'}</span>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => onLanguage('bn')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${snap.language === 'bn' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800'}`}>বাংলা</button>
                  <button type="button" onClick={() => onLanguage('en')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${snap.language === 'en' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800'}`}>English</button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs text-slate-300">
                <span>{isBn ? `জীবিত AI সঙ্গী: ${snap.survivorsAlive ?? 0}` : `Survivors: ${snap.survivorsAlive ?? 0}`}</span>
                <span>{isBn ? `সক্রিয় জম্বি: ${snap.zombiesAlive ?? 0}` : `Zombies: ${snap.zombiesAlive ?? 0}`}</span>
                <span>{isBn ? `পরাজিত জম্বি: ${snap.zombiesDefeated ?? 0}` : `Defeated: ${snap.zombiesDefeated ?? 0}`}</span>
              </div>

              {(onExportGlb || onImportGlb || onImportPropGlb) && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                  {onExportGlb && (
                    <button type="button" onClick={onExportGlb} className="py-2 px-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-xs font-bold cursor-pointer">
                      {isBn ? 'ক্যারেক্টার .GLB সেভ' : 'Export Rig .GLB'}
                    </button>
                  )}
                  {onImportGlb && (
                    <label className="py-2 px-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-xs font-bold text-center cursor-pointer">
                      {isBn ? 'নিজের .GLB লোড' : 'Import .GLB Model'}
                      <input
                        type="file"
                        accept=".glb,.gltf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onImportGlb(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                  {onImportPropGlb && (
                    <label className="col-span-2 py-2 px-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-center cursor-pointer">
                      {isBn ? '3D প্রপ .GLB যোগ করো' : 'Place World Prop .GLB'}
                      <input
                        type="file"
                        accept=".glb,.gltf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onImportPropGlb(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t border-white/10">
                <button type="button" onClick={onSave} className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Save className="w-4 h-4" />
                  <span>{isBn ? 'সেভ করো' : 'Save Game'}</span>
                </button>
                <button type="button" onClick={onReset} className="flex-1 py-2 rounded-xl bg-red-700 hover:bg-red-600 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <RotateCcw className="w-4 h-4" />
                  <span>{isBn ? 'নতুন খেলা' : 'Reset'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
