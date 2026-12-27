import * as THREE from 'three';
import type { MaterialLibrary, PlayerRig } from './models';

export type AnimAction =
  | 'none'
  | 'equip'
  | 'unequip'
  | 'chop'
  | 'mine'
  | 'grass'
  | 'collect'
  | 'attack'
  | 'eat'
  | 'drink'
  | 'build'
  | 'hurt'
  | 'land'
  | 'fish_cast'
  | 'fish_pull'
  | 'roll'
  | 'dance';

export type LocomotionState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'swim'
  | 'sneak'
  | 'sit'
  | 'sleep'
  | 'boat'
  | 'fish_wait'
  | 'climb';

export interface HeldItemDef {
  mesh: THREE.Group;
  pos: [number, number, number];
  rot: [number, number, number];
  tipLocal?: THREE.Vector3;
}

export function createHeldItemMesh(itemId: string, mat: MaterialLibrary): HeldItemDef {
  const g = new THREE.Group();
  let pos: [number, number, number] = [0, 0, 0.08];
  let rot: [number, number, number] = [Math.PI * 0.42, 0, 0];
  let tipLocal: THREE.Vector3 | undefined;

  if (itemId.includes('axe') && !itemId.includes('pick')) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1.05, 6), mat.wood);
    handle.position.y = 0.38;
    g.add(handle);
    const bladeMat = itemId === 'iron_axe' ? mat.iron : itemId === 'stone_axe' ? mat.stone : mat.darkWood;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.16), mat.darkWood);
    collar.position.set(0, 0.82, 0);
    g.add(collar);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.38), bladeMat);
    blade.position.set(0, 0.82, 0.18);
    g.add(blade);
    tipLocal = new THREE.Vector3(0, 0.85, 0.32);
    rot = [Math.PI * 0.32, 0, 0];
  } else if (itemId.includes('pickaxe')) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.08, 6), mat.wood);
    handle.position.y = 0.38;
    g.add(handle);
    const headMat = itemId === 'iron_pickaxe' ? mat.iron : mat.stone;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.72), headMat);
    head.position.set(0, 0.88, 0);
    g.add(head);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), headMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.86, 0.44);
    g.add(tip);
    tipLocal = new THREE.Vector3(0, 0.86, 0.48);
    rot = [Math.PI * 0.34, 0, 0];
  } else if (itemId === 'hoe') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.05, 6), mat.wood);
    handle.position.y = 0.38;
    g.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.24), mat.iron);
    blade.position.set(0, 0.86, 0.14);
    blade.rotation.x = 0.45;
    g.add(blade);
    rot = [Math.PI * 0.36, 0, 0];
  } else if (itemId === 'hammer') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.78, 6), mat.wood);
    handle.position.y = 0.26;
    g.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.44), mat.stone);
    head.position.set(0, 0.65, 0);
    g.add(head);
    rot = [Math.PI * 0.32, 0, 0];
  } else if (itemId === 'fishing_rod') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.042, 2.55, 6), mat.bamboo);
    pole.position.y = 1.15;
    pole.rotation.x = 0.18;
    g.add(pole);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.09, 8), mat.iron);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0.06, 0.25, 0.06);
    g.add(reel);
    tipLocal = new THREE.Vector3(0, 2.38, 0.46);
    rot = [Math.PI * 0.24, 0, 0];
  } else if (itemId === 'bow') {
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 6, 12, Math.PI), mat.wood);
    limb.rotation.z = -Math.PI / 2;
    limb.rotation.y = Math.PI / 2;
    g.add(limb);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.08, 4), mat.cloth);
    str.position.set(0, 0, -0.02);
    g.add(str);
    rot = [0.2, 0, 0];
    pos = [0.02, 0.08, 0.22];
  } else if (itemId === 'spear') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.95, 6), mat.bamboo);
    shaft.position.y = 0.55;
    g.add(shaft);
    const point = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), mat.iron);
    point.position.y = 1.65;
    g.add(point);
    rot = [Math.PI * 0.44, 0, 0];
  } else if (itemId === 'katana') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.34, 6), mat.redLacquer);
    hilt.position.y = 0.05;
    g.add(hilt);
    const tsuba = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.22), mat.gold);
    tsuba.position.y = 0.24;
    g.add(tsuba);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.25, 0.09), mat.iron);
    blade.position.y = 0.88;
    g.add(blade);
    tipLocal = new THREE.Vector3(0, 1.5, 0);
    rot = [Math.PI * 0.34, 0, 0];
  } else if (itemId === 'torch') {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 6), mat.bark);
    stick.position.y = 0.28;
    g.add(stick);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.18, 6), mat.darkWood);
    wrap.position.y = 0.65;
    g.add(wrap);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mat.glowAmber);
    flame.position.y = 0.84;
    flame.name = 'heldFlame';
    g.add(flame);
    tipLocal = new THREE.Vector3(0, 0.86, 0);
    rot = [0.22, 0, 0];
  } else if (itemId === 'water_flask') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25 }));
    body.position.y = 0.12;
    g.add(body);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), mat.wood);
    cork.position.y = 0.31;
    g.add(cork);
    rot = [0, 0, 0];
  } else if (itemId === 'berry' || itemId.includes('fish') || itemId.includes('meat') || itemId === 'onigiri' || itemId === 'sushi' || itemId === 'ramen' || itemId === 'rice' || itemId === 'veg' || itemId === 'egg' || itemId === 'milk') {
    const col = itemId === 'berry' ? 0xef4444
      : itemId.includes('fish') ? (itemId.includes('cooked') ? 0xd97706 : 0x38bdf8)
        : itemId.includes('meat') ? (itemId.includes('cooked') ? 0x9a3412 : 0xef4444)
          : itemId === 'milk' ? 0xf8fafc
            : itemId === 'ramen' ? 0xdc2626 : 0xfacc15;
    const food = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }));
    food.position.y = 0.1;
    g.add(food);
    rot = [0, 0, 0];
  } else {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), itemId === 'stone' ? mat.stone : itemId === 'bamboo' ? mat.bamboo : mat.wood);
    block.position.y = 0.08;
    g.add(block);
    rot = [0.2, 0.2, 0];
  }

  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return { mesh: g, pos, rot, tipLocal };
}

// Helper to create QuaternionKeyframeTrack from Euler XYZ keyframes
const _eul = new THREE.Euler();
const _q = new THREE.Quaternion();

function qTrack(nodeName: string, times: number[], eulers: [number, number, number][]): THREE.QuaternionKeyframeTrack {
  const vals: number[] = [];
  for (const [rx, ry, rz] of eulers) {
    _eul.set(rx, ry, rz, 'XYZ');
    _q.setFromEuler(_eul);
    vals.push(_q.x, _q.y, _q.z, _q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, vals);
}

function pTrack(nodeName: string, times: number[], positions: [number, number, number][]): THREE.VectorKeyframeTrack {
  const vals: number[] = [];
  for (const [x, y, z] of positions) vals.push(x, y, z);
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, vals);
}

function sTrack(nodeName: string, times: number[], scales: number[]): THREE.VectorKeyframeTrack {
  const vals: number[] = [];
  for (const s of scales) vals.push(s, s, s);
  return new THREE.VectorKeyframeTrack(`${nodeName}.scale`, times, vals);
}

// Build a complete library of real THREE.AnimationClip instances attached to rig.group.animations
export function buildPlayerAnimationClips(): THREE.AnimationClip[] {
  const clips: THREE.AnimationClip[] = [];

  // --- LOOPING LOCOMOTION CLIPS ---
  clips.push(new THREE.AnimationClip('idle', 2.4, [
    pTrack('bodyRoot', [0, 1.2, 2.4], [[0, 0, 0], [0, 0.03, 0], [0, 0, 0]]),
    qTrack('torsoGroup', [0, 1.2, 2.4], [[0, 0, 0], [0.025, 0, 0], [0, 0, 0]]),
    qTrack('headGroup', [0, 0.8, 1.6, 2.4], [[0, 0, 0], [0.02, 0.08, 0], [-0.01, -0.08, 0], [0, 0, 0]]),
    qTrack('leftLeg', [0, 2.4], [[0, 0, 0], [0, 0, 0]]),
    qTrack('rightLeg', [0, 2.4], [[0, 0, 0], [0, 0, 0]]),
    qTrack('leftArm', [0, 1.2, 2.4], [[0, 0, -0.08], [0, 0, -0.13], [0, 0, -0.08]]),
    qTrack('rightArm', [0, 1.2, 2.4], [[-0.2, 0, 0.08], [-0.24, 0, 0.13], [-0.2, 0, 0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('walk', 0.8, [
    pTrack('bodyRoot', [0, 0.2, 0.4, 0.6, 0.8], [[0, 0, 0], [0, 0.06, 0], [0, 0, 0], [0, 0.06, 0], [0, 0, 0]]),
    qTrack('torsoGroup', [0, 0.2, 0.4, 0.6, 0.8], [[0.03, 0, 0], [0.05, 0.07, 0], [0.03, 0, 0], [0.05, -0.07, 0], [0.03, 0, 0]]),
    qTrack('leftLeg', [0, 0.2, 0.4, 0.6, 0.8], [[0, 0, 0], [0.46, 0, 0], [0, 0, 0], [-0.46, 0, 0], [0, 0, 0]]),
    qTrack('rightLeg', [0, 0.2, 0.4, 0.6, 0.8], [[0, 0, 0], [-0.46, 0, 0], [0, 0, 0], [0.46, 0, 0], [0, 0, 0]]),
    qTrack('leftArm', [0, 0.2, 0.4, 0.6, 0.8], [[0, 0, -0.06], [-0.38, 0, -0.06], [0, 0, -0.06], [0.38, 0, -0.06], [0, 0, -0.06]]),
    qTrack('rightArm', [0, 0.2, 0.4, 0.6, 0.8], [[-0.25, 0, 0.06], [0.1, 0, 0.06], [-0.25, 0, 0.06], [-0.52, 0, 0.06], [-0.25, 0, 0.06]]),
  ]));

  clips.push(new THREE.AnimationClip('run', 0.6, [
    pTrack('bodyRoot', [0, 0.15, 0.3, 0.45, 0.6], [[0, 0, 0], [0, 0.1, 0], [0, 0, 0], [0, 0.1, 0], [0, 0, 0]]),
    qTrack('torsoGroup', [0, 0.15, 0.3, 0.45, 0.6], [[0.12, 0, 0], [0.15, 0.1, 0], [0.12, 0, 0], [0.15, -0.1, 0], [0.12, 0, 0]]),
    qTrack('leftLeg', [0, 0.15, 0.3, 0.45, 0.6], [[0, 0, 0], [0.74, 0, 0], [0, 0, 0], [-0.74, 0, 0], [0, 0, 0]]),
    qTrack('rightLeg', [0, 0.15, 0.3, 0.45, 0.6], [[0, 0, 0], [-0.74, 0, 0], [0, 0, 0], [0.74, 0, 0], [0, 0, 0]]),
    qTrack('leftArm', [0, 0.15, 0.3, 0.45, 0.6], [[0, 0, -0.08], [-0.66, 0, -0.08], [0, 0, -0.08], [0.66, 0, -0.08], [0, 0, -0.08]]),
    qTrack('rightArm', [0, 0.15, 0.3, 0.45, 0.6], [[-0.3, 0, 0.08], [0.35, 0, 0.08], [-0.3, 0, 0.08], [-0.82, 0, 0.08], [-0.3, 0, 0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('sprint', 0.44, [
    pTrack('bodyRoot', [0, 0.11, 0.22, 0.33, 0.44], [[0, 0, 0], [0, 0.15, 0], [0, 0, 0], [0, 0.15, 0], [0, 0, 0]]),
    qTrack('torsoGroup', [0, 0.11, 0.22, 0.33, 0.44], [[0.24, 0, 0], [0.28, 0.14, 0], [0.24, 0, 0], [0.28, -0.14, 0], [0.24, 0, 0]]),
    qTrack('leftLeg', [0, 0.11, 0.22, 0.33, 0.44], [[0, 0, 0], [0.96, 0, 0], [0, 0, 0], [-0.96, 0, 0], [0, 0, 0]]),
    qTrack('rightLeg', [0, 0.11, 0.22, 0.33, 0.44], [[0, 0, 0], [-0.96, 0, 0], [0, 0, 0], [0.96, 0, 0], [0, 0, 0]]),
    qTrack('leftArm', [0, 0.11, 0.22, 0.33, 0.44], [[0, 0, -0.1], [-0.92, 0, -0.1], [0, 0, -0.1], [0.92, 0, -0.1], [0, 0, -0.1]]),
    qTrack('rightArm', [0, 0.11, 0.22, 0.33, 0.44], [[-0.2, 0, 0.1], [0.55, 0, 0.1], [-0.2, 0, 0.1], [-0.95, 0, 0.1], [-0.2, 0, 0.1]]),
  ]));

  clips.push(new THREE.AnimationClip('sneak', 1.0, [
    pTrack('bodyRoot', [0, 0.5, 1.0], [[0, -0.22, 0], [0, -0.2, 0], [0, -0.22, 0]]),
    qTrack('torsoGroup', [0, 1.0], [[0.36, 0, 0], [0.36, 0, 0]]),
    qTrack('headGroup', [0, 1.0], [[-0.26, 0, 0], [-0.26, 0, 0]]),
    qTrack('leftLeg', [0, 0.25, 0.5, 0.75, 1.0], [[-0.2, 0, 0], [0.18, 0, 0], [-0.2, 0, 0], [-0.52, 0, 0], [-0.2, 0, 0]]),
    qTrack('rightLeg', [0, 0.25, 0.5, 0.75, 1.0], [[-0.2, 0, 0], [-0.52, 0, 0], [-0.2, 0, 0], [0.18, 0, 0], [-0.2, 0, 0]]),
    qTrack('leftArm', [0, 1.0], [[-0.36, 0, -0.08], [-0.36, 0, -0.08]]),
    qTrack('rightArm', [0, 1.0], [[-0.44, 0, 0.08], [-0.44, 0, 0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('jump', 0.6, [
    pTrack('bodyRoot', [0, 0.3, 0.6], [[0, 0.05, 0], [0, 0.1, 0], [0, 0.05, 0]]),
    qTrack('torsoGroup', [0, 0.6], [[-0.1, 0, 0], [-0.1, 0, 0]]),
    qTrack('leftLeg', [0, 0.6], [[0.48, 0, 0], [0.48, 0, 0]]),
    qTrack('rightLeg', [0, 0.6], [[-0.35, 0, 0], [-0.35, 0, 0]]),
    qTrack('leftArm', [0, 0.6], [[-0.72, 0, -0.2], [-0.72, 0, -0.2]]),
    qTrack('rightArm', [0, 0.6], [[-0.64, 0, 0.2], [-0.64, 0, 0.2]]),
  ]));

  clips.push(new THREE.AnimationClip('swim', 0.9, [
    pTrack('bodyRoot', [0, 0.45, 0.9], [[0, -0.34, 0], [0, -0.28, 0], [0, -0.34, 0]]),
    qTrack('bodyRoot', [0, 0.9], [[1.22, 0, 0], [1.22, 0, 0]]),
    qTrack('headGroup', [0, 0.9], [[-0.92, 0, 0], [-0.92, 0, 0]]),
    qTrack('leftArm', [0, 0.45, 0.9], [[-1.5, 0, -0.2], [-2.9, 0, -0.35], [-1.5, 0, -0.2]]),
    qTrack('rightArm', [0, 0.45, 0.9], [[-2.9, 0, 0.35], [-1.5, 0, 0.2], [-2.9, 0, 0.35]]),
    qTrack('leftLeg', [0, 0.45, 0.9], [[0.45, 0, 0], [-0.45, 0, 0], [0.45, 0, 0]]),
    qTrack('rightLeg', [0, 0.45, 0.9], [[-0.45, 0, 0], [0.45, 0, 0], [-0.45, 0, 0]]),
  ]));

  clips.push(new THREE.AnimationClip('sit', 2.0, [
    pTrack('bodyRoot', [0, 1.0, 2.0], [[0, -0.46, 0], [0, -0.44, 0], [0, -0.46, 0]]),
    qTrack('torsoGroup', [0, 2.0], [[0.08, 0, 0], [0.08, 0, 0]]),
    qTrack('leftLeg', [0, 2.0], [[-1.45, 0, 0], [-1.45, 0, 0]]),
    qTrack('rightLeg', [0, 2.0], [[-1.45, 0, 0], [-1.45, 0, 0]]),
    qTrack('leftArm', [0, 2.0], [[-0.36, 0, -0.1], [-0.36, 0, -0.1]]),
    qTrack('rightArm', [0, 2.0], [[-0.36, 0, 0.1], [-0.36, 0, 0.1]]),
  ]));

  clips.push(new THREE.AnimationClip('sleep', 2.0, [
    pTrack('bodyRoot', [0, 2.0], [[0, -0.62, 0], [0, -0.62, 0]]),
    qTrack('bodyRoot', [0, 2.0], [[-Math.PI * 0.48, 0, 0], [-Math.PI * 0.48, 0, 0]]),
    qTrack('leftArm', [0, 2.0], [[0, 0, -0.22], [0, 0, -0.22]]),
    qTrack('rightArm', [0, 2.0], [[0, 0, 0.22], [0, 0, 0.22]]),
  ]));

  clips.push(new THREE.AnimationClip('boat', 2.0, [
    pTrack('bodyRoot', [0, 1.0, 2.0], [[0, -0.18, 0], [0, -0.16, 0], [0, -0.18, 0]]),
    qTrack('leftLeg', [0, 2.0], [[-0.9, 0, 0], [-0.9, 0, 0]]),
    qTrack('rightLeg', [0, 2.0], [[-0.9, 0, 0], [-0.9, 0, 0]]),
    qTrack('leftArm', [0, 2.0], [[-0.5, 0, -0.08], [-0.5, 0, -0.08]]),
    qTrack('rightArm', [0, 2.0], [[-0.55, 0, 0.08], [-0.55, 0, 0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('fish_wait', 1.8, [
    qTrack('torsoGroup', [0, 0.9, 1.8], [[0.08, 0, 0], [0.11, 0, 0], [0.08, 0, 0]]),
    qTrack('rightArm', [0, 0.9, 1.8], [[-0.92, 0, 0.06], [-0.86, 0, 0.06], [-0.92, 0, 0.06]]),
    qTrack('leftArm', [0, 0.9, 1.8], [[-0.68, 0, -0.08], [-0.64, 0, -0.08], [-0.68, 0, -0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('climb', 0.8, [
    qTrack('leftArm', [0, 0.4, 0.8], [[-2.4, 0, -0.18], [-1.3, 0, -0.18], [-2.4, 0, -0.18]]),
    qTrack('rightArm', [0, 0.4, 0.8], [[-1.3, 0, 0.18], [-2.4, 0, 0.18], [-1.3, 0, 0.18]]),
    qTrack('leftLeg', [0, 0.4, 0.8], [[-0.2, 0, 0], [-0.85, 0, 0], [-0.2, 0, 0]]),
    qTrack('rightLeg', [0, 0.4, 0.8], [[-0.85, 0, 0], [-0.2, 0, 0], [-0.85, 0, 0]]),
  ]));

  // --- ONE-SHOT ACTION CLIPS ---
  clips.push(new THREE.AnimationClip('equip', 0.32, [
    qTrack('rightArm', [0, 0.16, 0.32], [[0.85, 0, 0.4], [-0.15, 0, 0.16], [-0.32, 0, 0.08]]),
    sTrack('handGrip', [0, 0.12, 0.32], [0.2, 0.72, 1.0]),
  ]));

  clips.push(new THREE.AnimationClip('unequip', 0.22, [
    qTrack('rightArm', [0, 0.22], [[-0.28, 0, 0.08], [0.85, 0, 0.45]]),
    sTrack('handGrip', [0, 0.22], [1.0, 0.15]),
  ]));

  clips.push(new THREE.AnimationClip('chop', 0.52, [
    qTrack('torsoGroup', [0, 0.21, 0.32, 0.52], [[0, 0, 0], [-0.12, -0.48, 0], [0.34, 0.52, 0], [0, 0, 0]]),
    qTrack('rightArm', [0, 0.21, 0.32, 0.52], [[-0.2, 0, 0.1], [-2.25, 0, -0.35], [0.38, 0, 0.25], [-0.2, 0, 0.1]]),
    qTrack('leftArm', [0, 0.21, 0.32, 0.52], [[0, 0, -0.1], [-1.25, 0, -0.1], [0.2, 0, -0.1], [0, 0, -0.1]]),
  ]));

  clips.push(new THREE.AnimationClip('mine', 0.58, [
    qTrack('torsoGroup', [0, 0.26, 0.39, 0.58], [[0, 0, 0], [-0.22, 0, 0], [0.5, 0, 0], [0, 0, 0]]),
    qTrack('rightArm', [0, 0.26, 0.39, 0.58], [[-0.2, 0, 0.08], [-2.55, 0, 0.08], [0.55, 0, 0.08], [-0.2, 0, 0.08]]),
    qTrack('leftArm', [0, 0.26, 0.39, 0.58], [[0, 0, -0.08], [-2.15, 0, -0.08], [0.42, 0, -0.08], [0, 0, -0.08]]),
  ]));

  const bendClipTracks = (dur: number) => [
    pTrack('bodyRoot', [0, dur * 0.5, dur], [[0, 0, 0], [0, -0.28, 0], [0, 0, 0]]),
    qTrack('torsoGroup', [0, dur * 0.5, dur], [[0, 0, 0], [0.88, 0, 0], [0, 0, 0]]),
    qTrack('headGroup', [0, dur * 0.5, dur], [[0, 0, 0], [-0.36, 0, 0], [0, 0, 0]]),
    qTrack('leftLeg', [0, dur * 0.5, dur], [[0, 0, 0], [-0.42, 0, 0], [0, 0, 0]]),
    qTrack('rightLeg', [0, dur * 0.5, dur], [[0, 0, 0], [-0.35, 0, 0], [0, 0, 0]]),
    qTrack('rightArm', [0, dur * 0.25, dur * 0.5, dur * 0.75, dur], [[0, 0, 0.1], [-1.05, 0, 0.35], [-1.35, 0, -0.2], [-1.0, 0, 0.2], [0, 0, 0.1]]),
    qTrack('leftArm', [0, dur * 0.5, dur], [[0, 0, -0.1], [-0.65, 0, -0.1], [0, 0, -0.1]]),
  ];
  clips.push(new THREE.AnimationClip('grass', 0.45, bendClipTracks(0.45)));
  clips.push(new THREE.AnimationClip('collect', 0.44, bendClipTracks(0.44)));

  clips.push(new THREE.AnimationClip('attack', 0.34, [
    qTrack('torsoGroup', [0, 0.12, 0.24, 0.34], [[0, 0, 0], [0.08, -0.62, 0], [0.16, 0.68, 0], [0, 0, 0]]),
    qTrack('rightArm', [0, 0.12, 0.24, 0.34], [[-0.2, 0, 0.1], [-1.85, 0, 0.45], [-0.25, 0, -0.45], [-0.2, 0, 0.1]]),
    qTrack('leftArm', [0, 0.17, 0.34], [[0, 0, -0.1], [-0.45, 0, -0.22], [0, 0, -0.1]]),
  ]));

  clips.push(new THREE.AnimationClip('eat', 0.85, [
    qTrack('rightArm', [0, 0.25, 0.45, 0.65, 0.85], [[-0.2, 0, 0.08], [-1.95, 0, -0.35], [-1.85, 0, -0.3], [-1.95, 0, -0.35], [-0.2, 0, 0.08]]),
    qTrack('headGroup', [0, 0.25, 0.42, 0.6, 0.85], [[0, 0, 0], [0.12, 0, 0], [0.22, 0, 0], [0.12, 0, 0], [0, 0, 0]]),
  ]));

  clips.push(new THREE.AnimationClip('drink', 0.85, [
    qTrack('rightArm', [0, 0.3, 0.6, 0.85], [[-0.2, 0, 0.08], [-2.05, 0, -0.32], [-2.05, 0, -0.32], [-0.2, 0, 0.08]]),
    qTrack('headGroup', [0, 0.3, 0.6, 0.85], [[0, 0, 0], [-0.42, 0, 0], [-0.42, 0, 0], [0, 0, 0]]),
  ]));

  clips.push(new THREE.AnimationClip('build', 0.5, [
    qTrack('torsoGroup', [0, 0.25, 0.5], [[0, 0, 0], [0.24, 0, 0], [0, 0, 0]]),
    qTrack('rightArm', [0, 0.12, 0.25, 0.37, 0.5], [[-0.6, 0, 0.1], [-1.65, 0, 0.1], [-0.7, 0, 0.1], [-1.6, 0, 0.1], [-0.4, 0, 0.1]]),
  ]));

  clips.push(new THREE.AnimationClip('hurt', 0.36, [
    qTrack('bodyRoot', [0, 0.16, 0.36], [[0, 0, 0], [0, 0, 0.16], [0, 0, 0]]),
    qTrack('torsoGroup', [0, 0.16, 0.36], [[0, 0, 0], [-0.44, 0, 0], [0, 0, 0]]),
    qTrack('headGroup', [0, 0.16, 0.36], [[0, 0, 0], [-0.3, 0, 0], [0, 0, 0]]),
    qTrack('leftArm', [0, 0.16, 0.36], [[0, 0, -0.1], [-0.52, 0, -0.25], [0, 0, -0.1]]),
    qTrack('rightArm', [0, 0.16, 0.36], [[0, 0, 0.1], [-0.52, 0, 0.25], [0, 0, 0.1]]),
  ]));

  clips.push(new THREE.AnimationClip('land', 0.22, [
    pTrack('bodyRoot', [0, 0.1, 0.22], [[0, 0, 0], [0, -0.2, 0], [0, 0, 0]]),
    qTrack('torsoGroup', [0, 0.1, 0.22], [[0, 0, 0], [0.22, 0, 0], [0, 0, 0]]),
    qTrack('leftLeg', [0, 0.1, 0.22], [[0, 0, 0], [-0.24, 0, 0], [0, 0, 0]]),
    qTrack('rightLeg', [0, 0.1, 0.22], [[0, 0, 0], [-0.24, 0, 0], [0, 0, 0]]),
  ]));

  clips.push(new THREE.AnimationClip('fish_cast', 0.58, [
    qTrack('torsoGroup', [0, 0.28, 0.42, 0.58], [[0, 0, 0], [-0.26, 0, 0], [0.22, 0, 0], [0.08, 0, 0]]),
    qTrack('rightArm', [0, 0.28, 0.42, 0.58], [[-0.25, 0, 0.08], [-2.38, 0, 0.08], [-0.55, 0, 0.08], [-0.92, 0, 0.08]]),
    qTrack('leftArm', [0, 0.28, 0.42, 0.58], [[0, 0, -0.08], [-1.25, 0, -0.08], [-0.45, 0, -0.08], [-0.68, 0, -0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('fish_pull', 0.62, [
    qTrack('torsoGroup', [0, 0.16, 0.36, 0.62], [[0.08, 0, 0], [-0.32, 0, 0], [-0.14, 0, 0], [0, 0, 0]]),
    qTrack('rightArm', [0, 0.16, 0.36, 0.62], [[-0.92, 0, 0.08], [-1.95, 0, 0.08], [-1.2, 0, 0.08], [-0.25, 0, 0.08]]),
    qTrack('leftArm', [0, 0.16, 0.36, 0.62], [[-0.68, 0, -0.08], [-1.55, 0, -0.08], [-0.9, 0, -0.08], [0, 0, -0.08]]),
  ]));

  clips.push(new THREE.AnimationClip('roll', 0.34, [
    pTrack('bodyRoot', [0, 0.17, 0.34], [[0, 0, 0], [0, 0.42, 0], [0, 0, 0]]),
    qTrack('bodyRoot', [0, 0.09, 0.17, 0.25, 0.34], [[0, 0, 0], [Math.PI * 0.5, 0, 0], [Math.PI, 0, 0], [Math.PI * 1.5, 0, 0], [Math.PI * 2, 0, 0]]),
  ]));

  // Bonus joyous victory/emote clip matching THREE.AnimationClip.findByName(clips, 'dance')!
  clips.push(new THREE.AnimationClip('dance', 1.6, [
    pTrack('bodyRoot', [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6], [
      [0, 0, 0], [0, 0.18, 0], [0, 0, 0], [0, 0.18, 0], [0, 0, 0],
      [0, 0.22, 0], [0, 0, 0], [0, 0.18, 0], [0, 0, 0],
    ]),
    qTrack('torsoGroup', [0, 0.4, 0.8, 1.2, 1.6], [
      [0, 0, 0], [0.06, 0.36, 0.12], [0, 0, 0], [0.06, -0.36, -0.12], [0, 0, 0],
    ]),
    qTrack('headGroup', [0, 0.4, 0.8, 1.2, 1.6], [
      [0, 0, 0], [-0.1, -0.25, -0.15], [0, 0, 0], [-0.1, 0.25, 0.15], [0, 0, 0],
    ]),
    qTrack('leftArm', [0, 0.4, 0.8, 1.2, 1.6], [
      [-0.4, 0, -0.4], [-2.55, 0, -0.55], [-0.4, 0, -0.4], [-1.35, 0, -1.2], [-0.4, 0, -0.4],
    ]),
    qTrack('rightArm', [0, 0.4, 0.8, 1.2, 1.6], [
      [-0.4, 0, 0.4], [-1.35, 0, 1.2], [-0.4, 0, 0.4], [-2.55, 0, 0.55], [-0.4, 0, 0.4],
    ]),
    qTrack('leftLeg', [0, 0.4, 0.8, 1.2, 1.6], [
      [0, 0, 0], [-0.55, 0, 0], [0, 0, 0], [0.42, 0, 0], [0, 0, 0],
    ]),
    qTrack('rightLeg', [0, 0.4, 0.8, 1.2, 1.6], [
      [0, 0, 0], [0.42, 0, 0], [0, 0, 0], [-0.55, 0, 0], [0, 0, 0],
    ]),
  ]));

  return clips;
}

const IMPACT_AT: Partial<Record<Exclude<AnimAction, 'none'>, number>> = {
  equip: 0.55,
  unequip: 0.9,
  chop: 0.58,
  mine: 0.62,
  grass: 0.55,
  collect: 0.55,
  attack: 0.48,
  eat: 0.5,
  drink: 0.5,
  build: 0.55,
  fish_cast: 0.72,
  fish_pull: 0.5,
};

export class PlayerAnimator {
  private rig: PlayerRig;
  private mats: MaterialLibrary;

  // Real Three.js AnimationMixer + AnimationClip architecture
  public readonly mixer: THREE.AnimationMixer;
  public readonly clips: THREE.AnimationClip[];
  private actions = new Map<string, THREE.AnimationAction>();

  private currentLoco: LocomotionState = 'idle';
  private activeLocoAction: THREE.AnimationAction | null = null;
  private activeAction: AnimAction = 'none';
  private activeOneShot: THREE.AnimationAction | null = null;
  private actionTimer = 0;
  private actionDuration = 0.4;
  private impactFired = false;
  private onImpact: (() => void) | null = null;
  private onActionDone: (() => void) | null = null;

  private currentItemId: string | null = null;
  private pendingItemId: string | null | undefined = undefined;
  private heldDef: HeldItemDef | null = null;

  private elapsed = 0;
  private prevGrounded = true;

  public onEquipSound?: (equipping: boolean) => void;

  constructor(rig: PlayerRig, mats: MaterialLibrary) {
    this.rig = rig;
    this.mats = mats;

    // Build and attach AnimationClips directly to the root model
    this.clips = buildPlayerAnimationClips();
    this.rig.group.animations = this.clips;

    // Create real THREE.AnimationMixer on the player rig
    this.mixer = new THREE.AnimationMixer(this.rig.group);
    this.clips.forEach((clip) => {
      const action = this.mixer.clipAction(clip);
      this.actions.set(clip.name, action);
    });

    // Start in idle clip
    const idleClip = THREE.AnimationClip.findByName(this.clips, 'idle');
    if (idleClip) {
      this.activeLocoAction = this.mixer.clipAction(idleClip);
      this.activeLocoAction.play();
    }
  }

  public getClipNames(): string[] {
    return this.clips.map((c) => c.name);
  }

  public playClipByName(name: string, loopOnce = true) {
    const clip = THREE.AnimationClip.findByName(this.clips, name);
    if (!clip) return false;
    if (loopOnce) {
      this.play(name as Exclude<AnimAction, 'none'>);
    } else {
      const action = this.mixer.clipAction(clip);
      if (this.activeLocoAction && this.activeLocoAction !== action) {
        this.activeLocoAction.fadeOut(0.18);
      }
      action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.18).play();
      this.activeLocoAction = action;
    }
    return true;
  }

  public getAction(): AnimAction {
    return this.activeAction;
  }

  public getHeldTipWorld(target: THREE.Vector3): boolean {
    if (!this.heldDef || !this.heldDef.tipLocal) return false;
    target.copy(this.heldDef.tipLocal);
    this.heldDef.mesh.localToWorld(target);
    return true;
  }

  public getCurrentItemId(): string | null {
    return this.currentItemId;
  }

  public setHeldItem(itemId: string | null, immediate = false) {
    if (itemId === this.currentItemId && this.pendingItemId === undefined) return;
    if (immediate) {
      this.swapHandMesh(itemId);
      return;
    }
    this.pendingItemId = itemId;
    if (this.currentItemId) {
      this.onEquipSound?.(false);
      this.play('unequip', undefined, () => {
        const next = this.pendingItemId ?? null;
        this.pendingItemId = undefined;
        this.swapHandMesh(next);
        if (next) {
          this.onEquipSound?.(true);
          this.play('equip');
        }
      });
    } else if (itemId) {
      this.pendingItemId = undefined;
      this.swapHandMesh(itemId);
      this.onEquipSound?.(true);
      this.play('equip');
    }
  }

  private swapHandMesh(itemId: string | null) {
    if (this.heldDef) {
      this.rig.handGrip.remove(this.heldDef.mesh);
      this.heldDef = null;
    }
    this.currentItemId = itemId;
    if (itemId) {
      this.heldDef = createHeldItemMesh(itemId, this.mats);
      this.rig.handGrip.add(this.heldDef.mesh);
    }
    this.rig.handGrip.scale.setScalar(1);
  }

  public play(action: Exclude<AnimAction, 'none'>, onImpact?: () => void, onDone?: () => void) {
    const clip = THREE.AnimationClip.findByName(this.clips, action);
    if (!clip) return;

    // Crossfade cleanly from any previous one-shot or active locomotion clip
    if (this.activeOneShot) {
      this.activeOneShot.fadeOut(0.08);
    } else if (this.activeLocoAction) {
      this.activeLocoAction.fadeOut(0.1);
    }

    const act = this.mixer.clipAction(clip);
    act.reset();
    act.setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    act.fadeIn(0.08).play();

    this.activeOneShot = act;
    this.activeAction = action;
    this.actionTimer = 0;
    this.actionDuration = clip.duration;
    this.impactFired = false;
    this.onImpact = onImpact || null;
    this.onActionDone = onDone || null;
  }

  public update(dt: number, loco: LocomotionState, moveSpeed: number, grounded: boolean, shielding: boolean) {
    this.elapsed += dt;

    // Auto-trigger landing squash when touching down
    if (grounded && !this.prevGrounded && this.activeAction === 'none') {
      this.play('land');
    }
    this.prevGrounded = grounded;

    // Switch locomotion clip smoothly when state changes
    if (loco !== this.currentLoco) {
      this.currentLoco = loco;
      const clip = THREE.AnimationClip.findByName(this.clips, loco);
      if (clip) {
        const nextAct = this.mixer.clipAction(clip);
        if (this.activeAction === 'none') {
          if (this.activeLocoAction && this.activeLocoAction !== nextAct) {
            this.activeLocoAction.fadeOut(0.18);
          }
          nextAct.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.18).play();
        }
        this.activeLocoAction = nextAct;
      }
    }

    // Dynamic playback speed scaling for walk/run/sprint
    if (this.activeLocoAction && (loco === 'walk' || loco === 'run' || loco === 'sprint')) {
      const rate = loco === 'sprint' ? Math.max(0.85, moveSpeed / 12.5) : loco === 'run' ? Math.max(0.8, moveSpeed / 8.2) : Math.max(0.7, moveSpeed / 4.8);
      this.activeLocoAction.setEffectiveTimeScale(rate);
    }

    // Advance active one-shot action impact timing & completion handoff
    if (this.activeAction !== 'none') {
      this.actionTimer += dt;
      const p = Math.min(1, this.actionTimer / this.actionDuration);
      const imp = IMPACT_AT[this.activeAction];
      if (imp !== undefined && !this.impactFired && p >= imp) {
        this.impactFired = true;
        this.onImpact?.();
      }
      if (p >= 1) {
        const done = this.onActionDone;
        this.activeOneShot?.fadeOut(0.12);
        this.activeOneShot = null;
        this.activeAction = 'none';
        this.onImpact = null;
        this.onActionDone = null;

        // Crossfade smoothly back to active locomotion clip
        if (this.activeLocoAction) {
          this.activeLocoAction.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.16).play();
        }
        done?.();
      }
    }

    // Update the Three.js AnimationMixer every frame!
    this.mixer.update(dt);

    // Subtle shield raise overlay on leftArm when blocking
    if (shielding) {
      this.rig.leftArm.rotation.x = THREE.MathUtils.damp(this.rig.leftArm.rotation.x, -1.18, 16, dt);
      this.rig.leftArm.rotation.z = THREE.MathUtils.damp(this.rig.leftArm.rotation.z, 0.28, 16, dt);
    }

    // Animated torch flame flicker in hand
    if (this.heldDef) {
      const fl = this.heldDef.mesh.getObjectByName('heldFlame');
      if (fl) {
        const s = 0.85 + Math.sin(this.elapsed * 22) * 0.18;
        fl.scale.set(s, 0.9 + Math.cos(this.elapsed * 19) * 0.24, s);
      }
    }

    // Subtle facial animation: natural blinking eyelids & jaw movement on eat/drink/dance
    const blinkCycle = this.elapsed % 4.2;
    const lidScale = blinkCycle > 4.02 ? 1.0 : 0.05;
    if (this.rig.eyelidL) this.rig.eyelidL.scale.y = THREE.MathUtils.damp(this.rig.eyelidL.scale.y, lidScale, 28, dt);
    if (this.rig.eyelidR) this.rig.eyelidR.scale.y = THREE.MathUtils.damp(this.rig.eyelidR.scale.y, lidScale, 28, dt);
    if (this.rig.jawGroup) {
      const jawTarget = (this.activeAction === 'eat' || this.activeAction === 'drink' || this.activeAction === 'dance')
        ? 0.08 + Math.abs(Math.sin(this.elapsed * 12)) * 0.22
        : 0;
      this.rig.jawGroup.rotation.x = THREE.MathUtils.damp(this.rig.jawGroup.rotation.x, jawTarget, 18, dt);
    }

    // Finger curl grip when holding an item or shielding
    if (this.rig.rightFingers) {
      const grip = this.currentItemId ? 0.95 : 0.12;
      this.rig.rightFingers.rotation.x = THREE.MathUtils.damp(this.rig.rightFingers.rotation.x, grip, 14, dt);
    }
    if (this.rig.leftFingers) {
      const lgrip = shielding ? 0.95 : 0.12;
      this.rig.leftFingers.rotation.x = THREE.MathUtils.damp(this.rig.leftFingers.rotation.x, lgrip, 14, dt);
    }
  }
}
