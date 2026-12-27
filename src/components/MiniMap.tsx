import React, { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { OUTER_ISLANDS, RIVER_POINTS, ZONES, groundHeightAt } from '../game/mapData';
import type { MinimapEntity } from '../game/types';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  entities: MinimapEntity[];
  waypointX?: number | null;
  waypointZ?: number | null;
  missionX?: number | null;
  missionZ?: number | null;
  size?: number;
  onExpand?: () => void;
}

export const MiniMap: React.FC<MiniMapProps> = ({ playerX, playerZ, playerYaw, entities, waypointX = null, waypointZ = null, missionX = null, missionZ = null, size = 104, onExpand }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1.1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const r = size / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Sea background
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, size, size);

    const scale = (size / 260) * zoom;
    const toX = (wx: number) => r + (wx - playerX) * scale;
    const toY = (wz: number) => r + (wz - playerZ) * scale;

    // Terrain sample grid for crisp stylized island radar
    const step = 4;
    for (let py = 0; py < size; py += step) {
      for (let px = 0; px < size; px += step) {
        const wx = playerX + (px - r) / scale;
        const wz = playerZ + (py - r) / scale;
        const h = groundHeightAt(wx, wz);
        if (h < -0.1) continue;
        if (h < 1.8) ctx.fillStyle = '#e5c888';
        else if (h > 25) ctx.fillStyle = '#e2e8f0';
        else if (h > 16) ctx.fillStyle = '#64748b';
        else ctx.fillStyle = '#4d9b42';
        ctx.fillRect(px, py, step + 0.5, step + 0.5);
      }
    }

    // River polyline
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, 5 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    RIVER_POINTS.forEach(([rx, rz], i) => {
      if (i === 0) ctx.moveTo(toX(rx), toY(rz));
      else ctx.lineTo(toX(rx), toY(rz));
    });
    ctx.stroke();

    // Outer islands markers
    for (const isl of OUTER_ISLANDS) {
      const ix = toX(isl.x);
      const iy = toY(isl.z);
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.arc(ix, iy, Math.max(3, isl.radius * scale * 0.65), 0, Math.PI * 2);
      ctx.fill();
    }

    // Zone icons
    for (const z of ZONES) {
      const zx = toX(z.x);
      const zy = toY(z.z);
      if (zx < 0 || zx > size || zy < 0 || zy > size) continue;
      ctx.fillStyle = z.color;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(zx, zy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Entities
    for (const e of entities) {
      const ex = toX(e.x);
      const ey = toY(e.z);
      if (Math.hypot(ex - r, ey - r) > r - 4) continue;
      ctx.beginPath();
      if (e.kind === 'boss') {
        ctx.fillStyle = '#dc2626';
        ctx.arc(ex, ey, 4.4, 0, Math.PI * 2);
      } else if (e.kind === 'enemy') {
        ctx.fillStyle = '#ef4444';
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
      } else if (e.kind === 'clue') {
        ctx.fillStyle = '#facc15';
        ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
      } else if (e.kind === 'chest') {
        ctx.fillStyle = '#f59e0b';
        ctx.rect(ex - 2.4, ey - 2.4, 4.8, 4.8);
      } else if (e.kind === 'npc') {
        ctx.fillStyle = '#22c55e';
        ctx.arc(ex, ey, 3.0, 0, Math.PI * 2);
      } else if (e.kind === 'boat') {
        ctx.fillStyle = '#38bdf8';
        ctx.arc(ex, ey, 3.0, 0, Math.PI * 2);
      } else if (e.kind === 'lighthouse') {
        ctx.fillStyle = '#ffffff';
        ctx.arc(ex, ey, 3.4, 0, Math.PI * 2);
      } else if (e.kind === 'cave') {
        ctx.fillStyle = '#a855f7';
        ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
      } else if (e.kind === 'survivor') {
        ctx.fillStyle = '#2dd4bf';
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
      } else if (e.kind === 'zombie_boss') {
        ctx.fillStyle = '#991b1b';
        ctx.arc(ex, ey, 4.6, 0, Math.PI * 2);
      } else if (e.kind === 'zombie') {
        ctx.fillStyle = '#84cc16';
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
      } else if (e.kind === 'vehicle') {
        ctx.fillStyle = '#94a3b8';
        ctx.rect(ex - 2.2, ey - 1.6, 4.4, 3.2);
      } else {
        continue;
      }
      ctx.fill();
    }

    // Active AI Mission target marker (emerald, clamped to radar rim if far)
    if (missionX !== null && missionZ !== null && missionX !== undefined && missionZ !== undefined) {
      let mx = toX(missionX);
      let my = toY(missionZ);
      const dx = mx - r;
      const dy = my - r;
      const d = Math.hypot(dx, dy);
      if (d > r - 7) {
        mx = r + (dx / d) * (r - 7);
        my = r + (dy / d) * (r - 7);
      }
      ctx.save();
      ctx.setLineDash([2.5, 2.5]);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r, r);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(mx, my, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Custom Waypoint Pin (amber, clamped to radar edge if distant)
    if (waypointX !== null && waypointZ !== null) {
      let wx = toX(waypointX);
      let wy = toY(waypointZ);
      const dx = wx - r;
      const dy = wy - r;
      const d = Math.hypot(dx, dy);
      if (d > r - 7) {
        wx = r + (dx / d) * (r - 7);
        wy = r + (dy / d) * (r - 7);
      }
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r, r);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Center player arrow (rotated by playerYaw)
    ctx.translate(r, r);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5.5);
    ctx.lineTo(0, 2.8);
    ctx.lineTo(-4.8, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }, [playerX, playerZ, playerYaw, entities, waypointX, waypointZ, missionX, missionZ, size, zoom]);

  return (
    <div
      className="relative shrink-0 touch-none"
      style={{ width: size, height: size }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        onDoubleClick={onExpand}
        role="img"
        aria-label="Radar MiniMap (double-tap or press expand button for full map)"
        className="w-full h-full rounded-full overflow-hidden border-2 border-white/60 shadow-lg block select-none"
        style={{ background: '#0c4a6e' }}
      >
        <canvas ref={canvasRef} width={size} height={size} className="w-full h-full block pointer-events-none" />
      </div>
      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[10px] font-bold leading-none text-white bg-slate-900/90 px-1.5 py-0.5 rounded pointer-events-none">
        N
      </span>
      {onExpand && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onExpand}
          aria-label="Expand World Map"
          title="Open Full Map"
          className="absolute -left-1 bottom-1 w-6 h-6 rounded-full bg-slate-900/95 border border-amber-300/70 text-amber-300 flex items-center justify-center cursor-pointer hover:bg-slate-800 shadow-md"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      )}
      <div className="absolute -right-1 bottom-1 flex flex-col gap-1">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setZoom((z) => Math.min(2.6, z + 0.35))}
          aria-label="Zoom In"
          className="w-6 h-6 rounded-full bg-slate-900/90 border border-white/40 text-white text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-slate-800"
        >
          +
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setZoom((z) => Math.max(0.6, z - 0.35))}
          aria-label="Zoom Out"
          className="w-6 h-6 rounded-full bg-slate-900/90 border border-white/40 text-white text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-slate-800"
        >
          −
        </button>
      </div>
    </div>
  );
};
