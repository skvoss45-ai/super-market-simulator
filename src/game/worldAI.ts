import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { groundHeightAt, isWaterAt } from './mapData';
import { createSurvivorModel, createZombieModel, type MaterialLibrary } from './models';
import type { SurvivorRole, SurvivorState, ZombieKind, ZombieState } from './types';

export interface SurvivorAgent {
  id: string;
  name: string;
  role: SurvivorRole;
  personality: 'brave' | 'cautious' | 'hardworking' | 'medic';
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  hunger: number;
  thirst: number;
  energy: number;
  state: SurvivorState;
  stateTimer: number;
  targetX: number;
  targetZ: number;
  attackTimer: number;
  following: boolean;
  alive: boolean;
  walkPhase: number;
  group: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  badge: THREE.Sprite;
  inventory: Record<string, number>;
}

export interface ZombieAgent {
  id: string;
  kind: ZombieKind;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  state: ZombieState;
  stateTimer: number;
  staggerTimer: number;
  attackTimer: number;
  patrolX: number;
  patrolZ: number;
  alive: boolean;
  respawnDay: number;
  walkPhase: number;
  groanTimer: number;
  nightOnly: boolean;
  group: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  hpBarFill: THREE.Mesh;
}

const SURVIVOR_ROSTER: { name: string; role: SurvivorRole; personality: SurvivorAgent['personality']; x: number; z: number; variant: number }[] = [
  { name: 'Rafi', role: 'gatherer', personality: 'hardworking', x: 38, z: 86, variant: 0 },
  { name: 'Tanvir', role: 'builder', personality: 'brave', x: 46, z: 66, variant: 2 },
  { name: 'Mehedi', role: 'farmer', personality: 'hardworking', x: 76, z: 10, variant: 3 },
  { name: 'Sadia', role: 'medic', personality: 'medic', x: 52, z: 76, variant: 1 },
  { name: 'Nabil', role: 'defender', personality: 'brave', x: 26, z: 126, variant: 4 },
  { name: 'Karim', role: 'hunter', personality: 'brave', x: -58, z: 18, variant: 5 },
  { name: 'Tariq', role: 'gatherer', personality: 'cautious', x: -66, z: 8, variant: 0 },
  { name: 'Arif', role: 'defender', personality: 'brave', x: -88, z: -108, variant: 4 },
  { name: 'Lina', role: 'medic', personality: 'cautious', x: -102, z: -112, variant: 1 },
  { name: 'Hasan', role: 'builder', personality: 'hardworking', x: 108, z: 92, variant: 2 },
  { name: 'Farhan', role: 'farmer', personality: 'cautious', x: 86, z: -6, variant: 3 },
  { name: 'Mina', role: 'gatherer', personality: 'medic', x: 116, z: 102, variant: 5 },
  { name: 'Imran', role: 'hunter', personality: 'brave', x: -94, z: 48, variant: 0 },
  { name: 'Sumon', role: 'defender', personality: 'brave', x: 106, z: -50, variant: 4 },
  { name: 'Nadia', role: 'medic', personality: 'medic', x: 122, z: -102, variant: 1 },
  { name: 'Kamal', role: 'builder', personality: 'hardworking', x: 30, z: 140, variant: 2 },
];

const ROLE_ICON: Record<SurvivorRole, string> = {
  gatherer: 'Gather',
  builder: 'Build',
  farmer: 'Farm',
  hunter: 'Hunt',
  medic: 'Medic',
  defender: 'Guard',
};

export function createInitialSurvivors(scene: THREE.Scene, mats: MaterialLibrary): SurvivorAgent[] {
  return SURVIVOR_ROSTER.map((r, i) => {
    const label = `${r.name} · ${ROLE_ICON[r.role]}`;
    const m = createSurvivorModel(r.variant, label, mats);
    const y = Math.max(0.2, groundHeightAt(r.x, r.z));
    m.group.position.set(r.x, y, r.z);
    scene.add(m.group);
    return {
      id: `surv_${i}`,
      name: r.name,
      role: r.role,
      personality: r.personality,
      homeX: r.x,
      homeZ: r.z,
      x: r.x,
      y,
      z: r.z,
      yaw: (i * 1.1) % (Math.PI * 2),
      hp: 100,
      maxHp: 100,
      hunger: 85 + (i % 15),
      thirst: 80 + (i % 18),
      energy: 90,
      state: r.role === 'farmer' ? 'farm' : r.role === 'builder' ? 'build' : r.role === 'gatherer' ? 'gather' : 'idle',
      stateTimer: 2 + (i % 5),
      targetX: r.x,
      targetZ: r.z,
      attackTimer: 0,
      following: false,
      alive: true,
      walkPhase: i * 0.7,
      group: m.group,
      torsoGroup: m.torsoGroup,
      headGroup: m.headGroup,
      leftLeg: m.leftLeg,
      rightLeg: m.rightLeg,
      leftArm: m.leftArm,
      rightArm: m.rightArm,
      badge: m.badge,
      inventory: { wood: 4, berry: 3 },
    };
  });
}

const ZOMBIE_SPAWNS: { kind: ZombieKind; x: number; z: number; nightOnly?: boolean }[] = [
  // Abandoned Hospital cluster
  { kind: 'normal', x: 112, z: -48 },
  { kind: 'normal', x: 125, z: -52 },
  { kind: 'fast', x: 120, z: -68 },
  { kind: 'strong', x: 114, z: -62 },
  // Parking Lot & Wrecks
  { kind: 'normal', x: 84, z: -38 },
  { kind: 'fast', x: 96, z: -46 },
  // Research Lab & Bunker
  { kind: 'strong', x: 128, z: -106 },
  { kind: 'normal', x: 138, z: -112 },
  { kind: 'boss', x: 134, z: -128 },
  // Military Camp edge
  { kind: 'normal', x: -84, z: -102 },
  { kind: 'strong', x: -106, z: -126 },
  // Dense Tropical Jungle & Abandoned Village
  { kind: 'normal', x: -118, z: 22 },
  { kind: 'fast', x: -130, z: 8 },
  { kind: 'normal', x: -72, z: 6 },
  { kind: 'fast', x: -64, z: 26 },
  // Misty Swamp
  { kind: 'strong', x: -60, z: 116 },
  { kind: 'normal', x: -70, z: 122 },
  // Night Zombies (prowl after sunset!)
  { kind: 'night', x: 22, z: 118, nightOnly: true },
  { kind: 'night', x: -24, z: 108, nightOnly: true },
  { kind: 'night', x: 64, z: 32, nightOnly: true },
  { kind: 'night', x: -32, z: -30, nightOnly: true },
  { kind: 'night', x: 8, z: -72, nightOnly: true },
];

export function createInitialZombies(scene: THREE.Scene, mats: MaterialLibrary): ZombieAgent[] {
  return ZOMBIE_SPAWNS.map((s, i) => {
    const m = createZombieModel(s.kind, mats);
    const y = Math.max(0.15, groundHeightAt(s.x, s.z));
    m.group.position.set(s.x, y, s.z);
    m.group.visible = !s.nightOnly;
    scene.add(m.group);

    const maxHp = s.kind === 'boss' ? 420 : s.kind === 'strong' ? 140 : s.kind === 'night' ? 95 : s.kind === 'fast' ? 58 : 78;
    const damage = s.kind === 'boss' ? 28 : s.kind === 'strong' ? 19 : s.kind === 'night' ? 16 : s.kind === 'fast' ? 11 : 12;
    const speed = s.kind === 'fast' ? 7.6 : s.kind === 'night' ? 6.4 : s.kind === 'boss' ? 4.8 : s.kind === 'strong' ? 3.8 : 4.2;

    return {
      id: `zombie_${i}`,
      kind: s.kind,
      x: s.x,
      y,
      z: s.z,
      homeX: s.x,
      homeZ: s.z,
      yaw: (i * 1.7) % (Math.PI * 2),
      hp: maxHp,
      maxHp,
      damage,
      speed,
      state: 'patrol',
      stateTimer: 2 + (i % 4),
      staggerTimer: 0,
      attackTimer: 0,
      patrolX: s.x,
      patrolZ: s.z,
      alive: true,
      respawnDay: 0,
      walkPhase: i * 0.9,
      groanTimer: 2 + Math.random() * 6,
      nightOnly: !!s.nightOnly,
      group: m.group,
      torsoGroup: m.torsoGroup,
      headGroup: m.headGroup,
      leftLeg: m.leftLeg,
      rightLeg: m.rightLeg,
      leftArm: m.leftArm,
      rightArm: m.rightArm,
      hpBarFill: m.hpBarFill,
    };
  });
}

// Distance-throttled AI Survivor State Machine update (mobile FPS friendly!)
export function updateSurvivorsAI(
  survivors: SurvivorAgent[],
  zombies: ZombieAgent[],
  dt: number,
  px: number,
  pz: number,
  isNight: boolean,
  onDefendHit: (z: ZombieAgent, dmg: number) => void,
  resolveSolid?: (x: number, z: number, radius: number) => { x: number; z: number },
) {
  for (const s of survivors) {
    if (!s.alive) continue;
    const distP = Math.hypot(s.x - px, s.z - pz);

    // Distance LOD: skip animation & detailed ticks when very far (unless following)
    if (!s.following && distP > 130) continue;

    // Gentle need updates
    s.hunger = Math.max(20, s.hunger - dt * 0.08);
    s.thirst = Math.max(20, s.thirst - dt * 0.1);
    s.energy = s.state === 'sleep' || s.state === 'rest' ? Math.min(100, s.energy + dt * 6) : Math.max(15, s.energy - dt * 0.06);
    if (s.attackTimer > 0) s.attackTimer -= dt;

    // Find nearest visible active zombie
    let nearestZ: ZombieAgent | null = null;
    let nearestZD = 999;
    for (const z of zombies) {
      if (!z.alive || !z.group.visible) continue;
      const d = Math.hypot(z.x - s.x, z.z - s.z);
      if (d < nearestZD) { nearestZD = d; nearestZ = z; }
    }

    // Decide State
    if (s.following) {
      s.state = nearestZ && nearestZD < 12 ? 'defend_base' : 'follow_player';
    } else if (nearestZ && nearestZD < 15) {
      s.state = s.personality === 'brave' || s.role === 'defender' || s.role === 'hunter' ? 'defend_base' : 'flee_zombie';
    } else if (isNight && s.personality !== 'brave') {
      s.state = 'rest';
    } else {
      s.stateTimer -= dt;
      if (s.stateTimer <= 0) {
        s.stateTimer = 4 + Math.random() * 6;
        const pool: SurvivorState[] = s.role === 'farmer' ? ['farm', 'rest', 'explore']
          : s.role === 'builder' ? ['build', 'chop', 'rest']
            : s.role === 'gatherer' ? ['gather', 'chop', 'fish']
              : s.role === 'medic' ? ['cook', 'rest', 'gather']
                : ['explore', 'idle', 'defend_base'];
        s.state = pool[Math.floor(Math.random() * pool.length)];
        const ang = Math.random() * Math.PI * 2;
        const r = 4 + Math.random() * 10;
        s.targetX = s.homeX + Math.cos(ang) * r;
        s.targetZ = s.homeZ + Math.sin(ang) * r;
      }
    }

    let moving = false;
    let moveSpeed = 3.2;

    if (s.state === 'follow_player') {
      if (distP > 4.2) {
        const dx = px - s.x;
        const dz = pz - s.z;
        s.yaw = Math.atan2(dx, dz);
        moveSpeed = distP > 10 ? 7.2 : 4.8;
        const nx = s.x + Math.sin(s.yaw) * moveSpeed * dt;
        const nz = s.z + Math.cos(s.yaw) * moveSpeed * dt;
        if (!isWaterAt(nx, nz)) { s.x = nx; s.z = nz; moving = true; }
      }
    } else if (s.state === 'flee_zombie' && nearestZ) {
      s.yaw = Math.atan2(s.x - nearestZ.x, s.z - nearestZ.z);
      moveSpeed = 5.4;
      const nx = s.x + Math.sin(s.yaw) * moveSpeed * dt;
      const nz = s.z + Math.cos(s.yaw) * moveSpeed * dt;
      if (!isWaterAt(nx, nz)) { s.x = nx; s.z = nz; moving = true; }
    } else if (s.state === 'defend_base' && nearestZ) {
      s.yaw = Math.atan2(nearestZ.x - s.x, nearestZ.z - s.z);
      if (nearestZD > 2.4) {
        moveSpeed = 5.0;
        const nx = s.x + Math.sin(s.yaw) * moveSpeed * dt;
        const nz = s.z + Math.cos(s.yaw) * moveSpeed * dt;
        if (!isWaterAt(nx, nz)) { s.x = nx; s.z = nz; moving = true; }
      } else if (s.attackTimer <= 0) {
        s.attackTimer = 1.15;
        onDefendHit(nearestZ, 18);
        s.rightArm.rotation.x = -1.6;
      }
    } else if (s.state === 'explore' || s.state === 'gather' || s.state === 'chop' || s.state === 'farm' || s.state === 'build') {
      const td = Math.hypot(s.targetX - s.x, s.targetZ - s.z);
      if (td > 1.4) {
        s.yaw = Math.atan2(s.targetX - s.x, s.targetZ - s.z);
        const nx = s.x + Math.sin(s.yaw) * 2.4 * dt;
        const nz = s.z + Math.cos(s.yaw) * 2.4 * dt;
        if (!isWaterAt(nx, nz)) { s.x = nx; s.z = nz; moving = true; }
      }
    }

    // Obstacle collision slide so survivors never walk inside buildings, trees, or rocks
    if (moving && resolveSolid) {
      const col = resolveSolid(s.x, s.z, 0.55);
      s.x = col.x;
      s.z = col.z;
    }

    // Full-body natural human animation (torso breath/lean/twist, head look, arms & legs)
    const now = performance.now() * 0.001 + s.walkPhase * 0.13;
    const breath = Math.sin(now * 2.2) * 0.025;
    if (moving) {
      s.walkPhase += dt * (moveSpeed * 2.05);
      const isRun = moveSpeed > 4.6;
      const amp = isRun ? 0.68 : 0.48;
      const sw = Math.sin(s.walkPhase) * amp;
      const bounce = Math.abs(Math.cos(s.walkPhase)) * (isRun ? 0.065 : 0.032);
      s.leftLeg.rotation.x = sw;
      s.rightLeg.rotation.x = -sw;
      s.leftArm.rotation.x = THREE.MathUtils.damp(s.leftArm.rotation.x, -sw * 0.82, 10, dt);
      s.rightArm.rotation.x = THREE.MathUtils.damp(s.rightArm.rotation.x, sw * 0.82, 10, dt);
      s.leftArm.rotation.z = THREE.MathUtils.damp(s.leftArm.rotation.z, -0.08 - Math.abs(sw) * 0.08, 8, dt);
      s.rightArm.rotation.z = THREE.MathUtils.damp(s.rightArm.rotation.z, 0.08 + Math.abs(sw) * 0.08, 8, dt);
      s.torsoGroup.position.y = 0.88 + bounce;
      s.torsoGroup.rotation.x = THREE.MathUtils.damp(s.torsoGroup.rotation.x, isRun ? 0.19 : 0.07, 8, dt);
      s.torsoGroup.rotation.y = THREE.MathUtils.damp(s.torsoGroup.rotation.y, -sw * 0.2, 8, dt);
      s.headGroup.rotation.y = THREE.MathUtils.damp(s.headGroup.rotation.y, sw * 0.12, 8, dt);
      s.headGroup.rotation.x = THREE.MathUtils.damp(s.headGroup.rotation.x, isRun ? -0.14 : -0.04, 8, dt);
    } else {
      s.leftLeg.rotation.x = THREE.MathUtils.damp(s.leftLeg.rotation.x, 0, 8, dt);
      s.rightLeg.rotation.x = THREE.MathUtils.damp(s.rightLeg.rotation.x, 0, 8, dt);
      const isWork = s.state === 'chop' || s.state === 'build' || s.state === 'farm';
      const workSwing = isWork ? Math.sin(now * 5.2) * 0.78 - 0.58 : s.state === 'cook' ? Math.sin(now * 3.1) * 0.35 - 0.45 : breath * 1.4;
      s.rightArm.rotation.x = THREE.MathUtils.damp(s.rightArm.rotation.x, workSwing, 8, dt);
      s.leftArm.rotation.x = THREE.MathUtils.damp(s.leftArm.rotation.x, isWork ? -0.35 : -breath * 1.1, 8, dt);
      s.leftArm.rotation.z = THREE.MathUtils.damp(s.leftArm.rotation.z, -0.06, 6, dt);
      s.rightArm.rotation.z = THREE.MathUtils.damp(s.rightArm.rotation.z, 0.06, 6, dt);
      s.torsoGroup.position.y = 0.88 + breath * 0.55;
      s.torsoGroup.rotation.x = THREE.MathUtils.damp(s.torsoGroup.rotation.x, isWork ? 0.18 + Math.sin(now * 5.2) * 0.08 : breath * 0.6, 6, dt);
      s.torsoGroup.rotation.y = THREE.MathUtils.damp(s.torsoGroup.rotation.y, isWork ? Math.sin(now * 5.2) * 0.16 : 0, 6, dt);
      // Natural head look-toward player when nearby, else gentle scanning
      let lookYaw = Math.sin(now * 0.9) * 0.24;
      if (distP < 12) {
        const toPlayer = Math.atan2(px - s.x, pz - s.z) - s.yaw;
        lookYaw = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(toPlayer), Math.cos(toPlayer))));
      }
      s.headGroup.rotation.y = THREE.MathUtils.damp(s.headGroup.rotation.y, lookYaw, 5, dt);
      s.headGroup.rotation.x = THREE.MathUtils.damp(s.headGroup.rotation.x, isWork ? 0.18 : Math.sin(now * 1.1) * 0.05, 5, dt);
    }

    s.y = Math.max(0.15, groundHeightAt(s.x, s.z));
    s.group.position.set(s.x, s.y, s.z);
    s.group.rotation.y = s.yaw;
    s.badge.visible = distP < 38 || s.following;
  }
}

// 8-state Zombie AI FSM with archetype animations, night spawns, and positional audio trigger
export function updateZombiesAI(
  zombies: ZombieAgent[],
  dt: number,
  px: number,
  py: number,
  pz: number,
  isNight: boolean,
  isCrouching: boolean,
  camPos: THREE.Vector3,
  onHitPlayer: (dmg: number, kind: ZombieKind) => void,
  onGroan: (kind: ZombieKind, dist: number) => void,
  resolveSolid?: (x: number, z: number, radius: number) => { x: number; z: number },
) {
  for (const z of zombies) {
    if (!z.alive) continue;

    // Show night-only zombies after sunset; hide them in daylight
    if (z.nightOnly) {
      z.group.visible = isNight;
      if (!isNight) continue;
    }

    const dist = Math.hypot(z.x - px, z.z - pz);
    if (dist > 145) continue;

    if (z.attackTimer > 0) z.attackTimer -= dt;
    if (z.staggerTimer > 0) {
      z.staggerTimer -= dt;
      z.state = 'stagger';
      z.group.rotation.z = Math.sin(z.staggerTimer * 30) * 0.16;
      continue;
    } else {
      z.group.rotation.z = THREE.MathUtils.damp(z.group.rotation.z, 0, 10, dt);
    }

    // Positional groan cue
    z.groanTimer -= dt;
    if (z.groanTimer <= 0 && dist < 34) {
      z.groanTimer = 5 + Math.random() * 6;
      onGroan(z.kind, dist);
    }

    const detectRange = z.kind === 'boss' ? 32 : z.kind === 'night' ? 26 : isCrouching ? 11 : 22;

    if (z.state !== 'chase' && z.state !== 'attack') {
      if (dist < detectRange) z.state = dist < detectRange * 0.72 ? 'chase' : 'alert';
    } else if (dist > detectRange * 2.1) {
      z.state = 'return';
    }

    let moving = false;
    let curSpeed = z.speed;

    if (z.state === 'alert') {
      z.yaw = Math.atan2(px - z.x, pz - z.z);
      z.stateTimer -= dt;
      if (dist < detectRange * 0.85 || z.stateTimer <= 0) z.state = 'chase';
    } else if (z.state === 'chase') {
      z.yaw = Math.atan2(px - z.x, pz - z.z);
      const stopDist = z.kind === 'boss' ? 3.2 : 2.15;
      if (dist > stopDist) {
        const nx = z.x + Math.sin(z.yaw) * curSpeed * dt;
        const nz = z.z + Math.cos(z.yaw) * curSpeed * dt;
        if (!isWaterAt(nx, nz)) { z.x = nx; z.z = nz; moving = true; }
      } else if (z.attackTimer <= 0 && Math.abs(py - z.y) < 3.5) {
        z.state = 'attack';
        z.attackTimer = z.kind === 'fast' ? 0.95 : z.kind === 'boss' ? 1.4 : 1.35;
        onHitPlayer(z.damage, z.kind);
        z.leftArm.rotation.x = -2.2;
        z.rightArm.rotation.x = -2.2;
      }
    } else if (z.state === 'attack') {
      if (z.attackTimer < 0.7) z.state = 'chase';
    } else if (z.state === 'return') {
      const hd = Math.hypot(z.homeX - z.x, z.homeZ - z.z);
      if (hd > 2.5) {
        z.yaw = Math.atan2(z.homeX - z.x, z.homeZ - z.z);
        curSpeed = z.speed * 0.65;
        z.x += Math.sin(z.yaw) * curSpeed * dt;
        z.z += Math.cos(z.yaw) * curSpeed * dt;
        moving = true;
      } else z.state = 'patrol';
    } else {
      // Idle / Patrol / Investigate
      z.stateTimer -= dt;
      if (z.stateTimer <= 0) {
        z.stateTimer = 3.5 + Math.random() * 5;
        const ang = Math.random() * Math.PI * 2;
        z.patrolX = z.homeX + Math.cos(ang) * 9;
        z.patrolZ = z.homeZ + Math.sin(ang) * 9;
        z.state = Math.random() < 0.35 ? 'idle' : 'patrol';
      }
      if (z.state === 'patrol') {
        const pd = Math.hypot(z.patrolX - z.x, z.patrolZ - z.z);
        if (pd > 1.5) {
          z.yaw = Math.atan2(z.patrolX - z.x, z.patrolZ - z.z);
          curSpeed = z.speed * 0.38;
          const nx = z.x + Math.sin(z.yaw) * curSpeed * dt;
          const nz = z.z + Math.cos(z.yaw) * curSpeed * dt;
          if (!isWaterAt(nx, nz)) { z.x = nx; z.z = nz; moving = true; }
        }
      }
    }

    if (moving && resolveSolid) {
      const col = resolveSolid(z.x, z.z, z.kind === 'boss' ? 1.15 : 0.6);
      z.x = col.x;
      z.z = col.z;
    }

    // Distinct Zombie Full-Body Limb, Torso Lurch & Head Twitch Animation
    const baseSlump = z.kind === 'fast' ? 0.36 : 0.18;
    if (moving) {
      z.walkPhase += dt * (z.kind === 'fast' ? 11.5 : 5.8);
      const sw = Math.sin(z.walkPhase) * (z.kind === 'fast' ? 0.85 : 0.48);
      z.leftLeg.rotation.x = sw;
      z.rightLeg.rotation.x = -sw;
      z.leftArm.rotation.x = THREE.MathUtils.damp(z.leftArm.rotation.x, -1.25 + sw * 0.35, 8, dt);
      z.rightArm.rotation.x = THREE.MathUtils.damp(z.rightArm.rotation.x, -1.25 - sw * 0.35, 8, dt);
      z.torsoGroup.rotation.z = Math.sin(z.walkPhase) * (z.kind === 'fast' ? 0.08 : 0.14);
      z.torsoGroup.rotation.x = THREE.MathUtils.damp(z.torsoGroup.rotation.x, baseSlump + Math.abs(sw) * 0.08, 6, dt);
      z.headGroup.rotation.z = -z.torsoGroup.rotation.z * 0.85;
      z.headGroup.rotation.y = Math.sin(z.walkPhase * 0.5) * 0.16;
    } else {
      z.leftLeg.rotation.x = THREE.MathUtils.damp(z.leftLeg.rotation.x, 0, 6, dt);
      z.rightLeg.rotation.x = THREE.MathUtils.damp(z.rightLeg.rotation.x, 0, 6, dt);
      z.leftArm.rotation.x = THREE.MathUtils.damp(z.leftArm.rotation.x, -1.15, 5, dt);
      z.rightArm.rotation.x = THREE.MathUtils.damp(z.rightArm.rotation.x, -1.15, 5, dt);
      z.torsoGroup.rotation.z = THREE.MathUtils.damp(z.torsoGroup.rotation.z, 0, 5, dt);
      z.torsoGroup.rotation.x = THREE.MathUtils.damp(z.torsoGroup.rotation.x, baseSlump, 5, dt);
      z.headGroup.rotation.y = Math.sin(performance.now() * 0.002 + z.walkPhase) * 0.28;
    }

    z.y = Math.max(0.15, groundHeightAt(z.x, z.z));
    z.group.position.set(z.x, z.y, z.z);
    z.group.rotation.y = z.yaw;
    z.hpBarFill.scale.x = Math.max(0.01, z.hp / z.maxHp);
    z.hpBarFill.lookAt(camPos);
  }
}

// Export the procedural survival humanoid rig as a real .glb file (GLTFExporter)
export function exportObjectToGlb(obj: THREE.Object3D, filename = 'survival_character.glb') {
  const exporter = new GLTFExporter();
  exporter.parse(
    obj,
    (result) => {
      if (result instanceof ArrayBuffer) {
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    },
    () => {
      /* ignore export errors */
    },
    { binary: true },
  );
}

// Load a user-provided local .glb character file with optional AnimationClips
export function loadGlbCharacterFile(file: File): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const loader = new GLTFLoader();
      loader.parse(
        reader.result as ArrayBuffer,
        '',
        (gltf) => resolve({ scene: gltf.scene, animations: gltf.animations || [] }),
        (err) => reject(err),
      );
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}
