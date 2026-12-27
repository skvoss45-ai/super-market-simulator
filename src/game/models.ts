import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { AnimalKind, BuildMaterialTier, BuildPieceType, EnemyKind, NpcKind, ZombieKind } from './types';

export interface MaterialLibrary {
  wood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  redLacquer: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  mossStone: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  shoji: THREE.MeshStandardMaterial;
  shojiGlow: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  sakura: THREE.MeshStandardMaterial;
  pine: THREE.MeshStandardMaterial;
  maple: THREE.MeshStandardMaterial;
  crystal: THREE.MeshPhysicalMaterial;
  cloth: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  bark: THREE.MeshStandardMaterial;
  glowAmber: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterials(tex: ProceduralTextureSet, isSoftwareGl: boolean): MaterialLibrary {
  const list: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    list.push(m);
    return m;
  };

  const wood = reg(new THREE.MeshStandardMaterial({ map: tex.wood, normalMap: tex.woodNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.82, metalness: 0.04 }));
  const darkWood = reg(new THREE.MeshStandardMaterial({ map: tex.wood, normalMap: tex.woodNormal, normalScale: new THREE.Vector2(0.75, 0.75), color: 0x6f4a2e, roughness: 0.86, metalness: 0.05 }));
  const redLacquer = reg(new THREE.MeshStandardMaterial({ color: 0xd1261f, roughness: 0.36, metalness: 0.08 }));
  const bamboo = reg(new THREE.MeshStandardMaterial({ map: tex.bamboo, roughness: 0.58, metalness: 0.02 }));
  const stone = reg(new THREE.MeshStandardMaterial({ map: tex.stone, normalMap: tex.stoneNormal, normalScale: new THREE.Vector2(1.05, 1.05), roughness: 0.88, metalness: 0.06 }));
  const mossStone = reg(new THREE.MeshStandardMaterial({ map: tex.stone, normalMap: tex.stoneNormal, normalScale: new THREE.Vector2(0.95, 0.95), color: 0x8ea08c, roughness: 0.92, metalness: 0.04 }));
  const roof = reg(new THREE.MeshStandardMaterial({ map: tex.roofTile, roughness: 0.55, metalness: 0.18 }));
  const roofRed = reg(new THREE.MeshStandardMaterial({ map: tex.roofTile, color: 0x8b3a3a, roughness: 0.52, metalness: 0.15 }));
  const shoji = reg(new THREE.MeshStandardMaterial({ map: tex.shojiWall, roughness: 0.78, metalness: 0.0 }));
  const shojiGlow = reg(new THREE.MeshStandardMaterial({ map: tex.shojiWall, color: 0xffe4a8, emissive: new THREE.Color(0xffb347), emissiveIntensity: 0.7, roughness: 0.6 }));
  const iron = reg(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.28, metalness: 0.88 }));
  const gold = reg(new THREE.MeshStandardMaterial({ color: 0xf0b429, roughness: 0.22, metalness: 0.92 }));
  const sakura = reg(new THREE.MeshStandardMaterial({ color: 0xf7b2cf, map: tex.foliage, roughness: 0.86, metalness: 0.01 }));
  const pine = reg(new THREE.MeshStandardMaterial({ color: 0x3b6e43, map: tex.foliage, roughness: 0.88, metalness: 0.01 }));
  const maple = reg(new THREE.MeshStandardMaterial({ color: 0xe26a3d, map: tex.foliage, roughness: 0.84, metalness: 0.01 }));
  const crystal = reg(new THREE.MeshPhysicalMaterial({
    color: 0x7c3aed,
    emissive: new THREE.Color(0x4f46e5),
    emissiveIntensity: 0.65,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.88,
  }));
  const cloth = reg(new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide }));
  const contactShadow = reg(new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, depthWrite: false, opacity: 0.45 }));
  const bark = reg(new THREE.MeshStandardMaterial({ map: tex.bark, normalMap: tex.barkNormal, normalScale: new THREE.Vector2(1.15, 1.15), roughness: 0.92, metalness: 0.02 }));
  const glowAmber = reg(new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: new THREE.Color(0xff9922), emissiveIntensity: 1.8, roughness: 0.3 }));

  return {
    wood, darkWood, redLacquer, bamboo, stone, mossStone, roof, roofRed, shoji, shojiGlow,
    iron, gold, sakura, pine, maple, crystal, cloth, contactShadow, bark, glowAmber,
    dispose: () => list.forEach((m) => m.dispose()),
  };
}

function addContactShadow(parent: THREE.Group, mat: MaterialLibrary, radius: number) {
  const g = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const m = new THREE.Mesh(g, mat.contactShadow);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.04;
  parent.add(m);
}

// Deep stone foundation skirt so buildings sit 100% grounded on any hillside slope
function addFoundationSkirt(parent: THREE.Group, w: number, d: number, mat: THREE.Material, depth = 3.4) {
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(w, depth, d), mat);
  skirt.position.y = -depth * 0.5 + 0.12;
  skirt.receiveShadow = true;
  skirt.castShadow = true;
  parent.add(skirt);
}

// Perched tiny animated bird sitting on tree branches
function createPerchedBird(color = 0x3b82f6): THREE.Group {
  const bird = new THREE.Group();
  bird.userData.isBird = true;
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), bodyMat);
  body.scale.set(0.9, 0.85, 1.35);
  bird.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), bellyMat);
  belly.position.set(0, -0.04, 0.04);
  bird.add(belly);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 6), bodyMat);
  head.position.set(0, 0.11, 0.13);
  bird.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 4), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.1, 0.23);
  bird.add(beak);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.18), bodyMat);
  tail.position.set(0, 0.04, -0.2);
  tail.rotation.x = 0.28;
  bird.add(tail);
  return bird;
}

// Physical fallen cut timber log prop with pale inner growth-ring cross-sections
export function createFallenLog(mat: MaterialLibrary, length = 2.6, radius = 0.28): THREE.Group {
  const g = new THREE.Group();
  const barkMesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius, length, 9), mat.bark);
  barkMesh.rotation.z = Math.PI / 2;
  barkMesh.position.y = radius;
  barkMesh.castShadow = true;
  barkMesh.receiveShadow = true;
  g.add(barkMesh);
  const cutMat = new THREE.MeshStandardMaterial({ color: 0xdfb888, roughness: 0.82 });
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(radius * (sx < 0 ? 0.9 : 0.98), 9), cutMat);
    cap.position.set(sx * (length * 0.5 + 0.01), radius, 0);
    cap.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(cap);
  }
  return g;
}

// Helper for curved Japanese roof
function buildCurvedRoof(w: number, d: number, h: number, mat: THREE.Material, trimMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h, 4), mat);
  main.rotation.y = Math.PI / 4;
  main.scale.set(w / Math.max(w, d) * 1.15, 1, d / Math.max(w, d) * 1.15);
  main.position.y = h * 0.5;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Ridge beam accent
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.25, 0.32), trimMat);
  ridge.position.y = h - 0.1;
  g.add(ridge);

  // Upturned eave tips
  for (const sx of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.28), trimMat);
    tip.position.set(sx * w * 0.42, h - 0.02, 0);
    tip.rotation.z = sx * 0.35;
    g.add(tip);
  }
  return g;
}

export interface PlayerRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  handGrip: THREE.Group;
  shieldMesh: THREE.Mesh;
  // Facial animation & finger rigs (Jungle Survival Upgrade)
  eyelidL?: THREE.Mesh;
  eyelidR?: THREE.Mesh;
  jawGroup?: THREE.Group;
  leftFingers?: THREE.Group;
  rightFingers?: THREE.Group;
  skeleton?: THREE.Skeleton;
  // Legacy compatibility aliases
  weaponMesh: THREE.Mesh;
  torchFlame: THREE.Mesh;
}

// Helper for crisp survival text canvas sign
function makeSignSprite(text: string, bg: string, fg: string, width = 256, height = 64): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlayerModel(mat: MaterialLibrary): PlayerRig {
  const group = new THREE.Group();
  group.name = 'SurvivorPlayerRoot';
  addContactShadow(group, mat, 0.85);

  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'bodyRoot';
  group.add(bodyRoot);

  // Survivalist palette inspired by the attached character reference turnarounds
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdfa985, roughness: 0.68, metalness: 0.02 });
  const stubbleMat = new THREE.MeshStandardMaterial({ color: 0x4a372a, roughness: 0.9 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x4b5a45, roughness: 0.82, metalness: 0.04 }); // olive parka
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.72, metalness: 0.08 });   // worn leather vest
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.88, metalness: 0.03 });  // cargo denim
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.62, metalness: 0.12 });   // leather boots
  const packMat = new THREE.MeshStandardMaterial({ color: 0x5d523d, roughness: 0.84 });                    // canvas backpack
  const matRollMat = new THREE.MeshStandardMaterial({ color: 0x4b5d44, roughness: 0.9 });                  // bedroll
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2d2018, roughness: 0.78 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x3e2a1c, roughness: 0.58, metalness: 0.18 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 });

  // Build standard Mixamo-compatible humanoid bone metadata (attached as userData.skeleton)
  const bRoot = new THREE.Bone(); bRoot.name = 'Hips'; bRoot.position.y = 0.92;
  const bSpine = new THREE.Bone(); bSpine.name = 'Spine'; bSpine.position.y = 0.28; bRoot.add(bSpine);
  const bChest = new THREE.Bone(); bChest.name = 'Chest'; bChest.position.y = 0.28; bSpine.add(bChest);
  const bNeck = new THREE.Bone(); bNeck.name = 'Neck'; bNeck.position.y = 0.24; bChest.add(bNeck);
  const bHead = new THREE.Bone(); bHead.name = 'Head'; bHead.position.y = 0.14; bNeck.add(bHead);
  const bLArm = new THREE.Bone(); bLArm.name = 'LeftArm'; bLArm.position.set(-0.3, 0.18, 0); bChest.add(bLArm);
  const bRArm = new THREE.Bone(); bRArm.name = 'RightArm'; bRArm.position.set(0.3, 0.18, 0); bChest.add(bRArm);
  const bLLeg = new THREE.Bone(); bLLeg.name = 'LeftUpLeg'; bLLeg.position.set(-0.14, -0.05, 0); bRoot.add(bLLeg);
  const bRLeg = new THREE.Bone(); bRLeg.name = 'RightUpLeg'; bRLeg.position.set(0.14, -0.05, 0); bRoot.add(bRLeg);
  const skeleton = new THREE.Skeleton([bRoot, bSpine, bChest, bNeck, bHead, bLArm, bRArm, bLLeg, bRLeg]);
  group.userData.skeleton = skeleton;
  group.add(bRoot);

  // Legs (sculpted rounded thigh + knee pad + tapered calf + rounded tactical boot; pivot at hip)
  const thighGeo = new THREE.CapsuleGeometry(0.125, 0.28, 6, 10);
  thighGeo.translate(0, -0.22, 0);

  const buildLeg = (name: string, sx: number): THREE.Mesh => {
    const leg = new THREE.Mesh(thighGeo, pantsMat);
    leg.name = name;
    leg.position.set(sx * 0.17, 0.88, 0);
    leg.castShadow = true;

    // Rounded cargo thigh pocket
    const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.1, 4, 6), vestMat);
    pocket.scale.set(0.75, 1.1, 1.2);
    pocket.position.set(sx * 0.11, -0.2, 0.02);
    leg.add(pocket);

    // Sculpted knee pad
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bootMat);
    kneePad.scale.set(1.05, 0.82, 0.65);
    kneePad.position.set(0, -0.44, 0.085);
    leg.add(kneePad);

    // Tapered lower calf
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 6, 10), pantsMat);
    calf.position.set(0, -0.62, 0);
    calf.castShadow = true;
    leg.add(calf);

    // Ankle wrap & rounded tactical boot
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.13, 10), beltMat);
    wrap.position.set(0, -0.74, 0);
    leg.add(wrap);
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.18, 6, 10), bootMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1.15, 1.0, 0.78);
    bootFoot.position.set(0, -0.825, 0.055);
    bootFoot.castShadow = true;
    leg.add(bootFoot);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.19, 4, 8), new THREE.MeshStandardMaterial({ color: 0x16120f, roughness: 0.95 }));
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.18, 1.0, 0.28);
    sole.position.set(0, -0.88, 0.055);
    leg.add(sole);

    return leg;
  };
  const leftLeg = buildLeg('leftLeg', -1);
  const rightLeg = buildLeg('rightLeg', 1);
  bodyRoot.add(leftLeg, rightLeg);

  // Upper body pivot (at waist)
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'torsoGroup';
  torsoGroup.position.y = 0.88;
  bodyRoot.add(torsoGroup);

  // Sculpted organic torso (rounded parka + curved leather vest)
  const jacket = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.42, 8, 12), jacketMat);
  jacket.scale.set(1.26, 1.0, 0.8);
  jacket.position.y = 0.38;
  jacket.castShadow = true;
  torsoGroup.add(jacket);

  const vest = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.24, 8, 12), vestMat);
  vest.scale.set(1.24, 1.0, 0.84);
  vest.position.y = 0.42;
  vest.castShadow = true;
  torsoGroup.add(vest);

  // Cross-chest survival strap + rounded collar
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), beltMat);
  strap.position.set(-0.04, 0.42, 0.18);
  strap.rotation.z = -0.58;
  torsoGroup.add(strap);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.078, 8, 16), jacketMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.74, -0.02);
  torsoGroup.add(collar);

  // Utility belt with metal buckle & rounded hip pouches
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.11, 14), beltMat);
  belt.scale.set(1.08, 1, 0.76);
  belt.position.y = 0.08;
  torsoGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat.iron);
  buckle.scale.set(1.2, 0.9, 0.5);
  buckle.position.set(0, 0.08, 0.25);
  torsoGroup.add(buckle);
  const pouchL = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.08, 6, 8), bootMat);
  pouchL.position.set(-0.34, 0.04, 0.06);
  torsoGroup.add(pouchL);
  const holsterR = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.16, 6, 8), beltMat);
  holsterR.position.set(0.34, -0.08, 0.04);
  torsoGroup.add(holsterR);

  // Rounded Canvas Expedition Backpack with rolled sleeping mat & canteen
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.42, -0.34);
  const packMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 8, 12), packMat);
  packMain.scale.set(1.18, 1.0, 0.68);
  packMain.castShadow = true;
  backpack.add(packMain);
  const packTop = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), beltMat);
  packTop.scale.set(1.15, 0.42, 0.68);
  packTop.position.y = 0.26;
  backpack.add(packTop);
  const packPocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 6, 8), vestMat);
  packPocket.rotation.z = Math.PI / 2;
  packPocket.scale.set(0.95, 1.0, 0.6);
  packPocket.position.set(0, -0.1, -0.16);
  backpack.add(packPocket);
  // Rolled sleeping mat strapped beneath backpack
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.58, 8), matRollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, -0.32, -0.02);
  backpack.add(bedroll);
  // Metal canteen clip on side
  const canteen = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8), mat.iron);
  canteen.position.set(-0.3, -0.08, 0.02);
  backpack.add(canteen);
  torsoGroup.add(backpack);

  // Back-strapped Katana / Machete sheath
  const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.32, 0.07), mat.darkWood);
  sheath.position.set(0.18, 0.48, -0.44);
  sheath.rotation.z = -0.52;
  torsoGroup.add(sheath);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 6), accentMat);
  hilt.position.set(0.54, 0.9, -0.44);
  hilt.rotation.z = -0.52;
  torsoGroup.add(hilt);

  // Neck + Sculpted Realistic Human Head (with blink eyelids & jaw pivot)
  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.y = 0.78;
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 8), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  // Cranium slightly tapered ellipsoid for natural human silhouette
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
  cranium.scale.set(0.92, 1.08, 1.02);
  cranium.position.y = 0.29;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.08), skinMat);
    ear.position.set(sx * 0.24, 0.28, -0.02);
    headGroup.add(ear);
  }
  // Nose bridge & brow ridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), skinMat);
  nose.rotation.x = Math.PI * 0.32;
  nose.position.set(0, 0.26, 0.26);
  headGroup.add(nose);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.08), hairMat);
  brow.position.set(0, 0.35, 0.22);
  headGroup.add(brow);

  // Eyes & blink eyelid pivots
  const eyelidGeo = new THREE.BoxGeometry(0.09, 0.06, 0.05);
  const mkEye = (sx: number) => {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.052, 0.03), eyeWhiteMat);
    sclera.position.set(sx * 0.095, 0.3, 0.235);
    headGroup.add(sclera);
    const iris = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.042, 0.035), pupilMat);
    iris.position.set(sx * 0.095, 0.3, 0.24);
    headGroup.add(iris);
    const lid = new THREE.Mesh(eyelidGeo, skinMat);
    lid.position.set(sx * 0.095, 0.33, 0.245);
    lid.scale.y = 0.05; // open by default
    headGroup.add(lid);
    return lid;
  };
  const eyelidL = mkEye(-1);
  const eyelidR = mkEye(1);

  // Jaw / Beard facial animation pivot
  const jawGroup = new THREE.Group();
  jawGroup.name = 'jawGroup';
  jawGroup.position.set(0, 0.17, 0.08);
  const chin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.24), stubbleMat);
  chin.position.set(0, -0.02, 0.04);
  jawGroup.add(chin);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), new THREE.MeshStandardMaterial({ color: 0x7c3e33, roughness: 0.7 }));
  mouth.position.set(0, 0.02, 0.155);
  jawGroup.add(mouth);
  headGroup.add(jawGroup);

  // Layered realistic hair + short swept tuft + ponytail accent
  const hairMain = new THREE.Mesh(new THREE.SphereGeometry(0.275, 10, 8), hairMat);
  hairMain.scale.set(0.95, 0.85, 1.05);
  hairMain.position.set(0, 0.36, -0.04);
  headGroup.add(hairMain);
  const hairFront = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.18), hairMat);
  hairFront.position.set(0, 0.48, 0.14);
  hairFront.rotation.x = -0.25;
  headGroup.add(hairFront);
  const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.24, 6), hairMat);
  ponytail.position.set(0, 0.29, -0.3);
  ponytail.rotation.x = 0.55;
  headGroup.add(ponytail);

  // Articulated Arms with shoulders, forearms, fingerless gloves & finger rigs
  const buildArm = (name: string, sx: number): { arm: THREE.Group; fingers: THREE.Group } => {
    const arm = new THREE.Group();
    arm.name = name;
    arm.position.set(sx * 0.44, 0.68, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 6), jacketMat);
    arm.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.34, 8), jacketMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    arm.add(upper);

    // Rolled sleeve forearm
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.32, 8), skinMat);
    forearm.position.y = -0.45;
    forearm.castShadow = true;
    arm.add(forearm);
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.14, 8), bootMat);
    bracer.position.y = -0.54;
    arm.add(bracer);

    // Palm + Finger Rig Pivot
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.1), skinMat);
    palm.position.y = -0.64;
    arm.add(palm);

    const fingers = new THREE.Group();
    fingers.name = `${name}Fingers`;
    fingers.position.set(0, -0.69, 0.02);
    for (let f = -1; f <= 1; f++) {
      const fMesh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.09, 0.03), skinMat);
      fMesh.position.set(f * 0.035, -0.04, 0);
      fingers.add(fMesh);
    }
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.07, 0.03), skinMat);
    thumb.position.set(-sx * 0.068, -0.01, 0.03);
    thumb.rotation.z = sx * 0.55;
    fingers.add(thumb);
    arm.add(fingers);

    return { arm, fingers };
  };

  const { arm: leftArm, fingers: leftFingers } = buildArm('leftArm', -1);
  const { arm: rightArm, fingers: rightFingers } = buildArm('rightArm', 1);

  const shieldMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.1, 8), mat.wood);
  shieldMesh.rotation.x = Math.PI / 2;
  shieldMesh.position.set(-0.18, -0.46, 0.24);
  shieldMesh.visible = false;
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 8), mat.iron);
  shieldMesh.add(shieldRim);
  leftArm.add(shieldMesh);
  torsoGroup.add(leftArm);

  const handGrip = new THREE.Group();
  handGrip.name = 'handGrip';
  handGrip.position.set(0, -0.66, 0.1);
  rightArm.add(handGrip);

  // Hidden placeholder compatibility refs
  const weaponMesh = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), mat.iron);
  weaponMesh.visible = false;
  const torchFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.01, 0), mat.glowAmber);
  torchFlame.visible = false;

  torsoGroup.add(rightArm);

  return {
    group, bodyRoot, torsoGroup, headGroup, leftLeg, rightLeg, leftArm, rightArm,
    handGrip, shieldMesh, eyelidL, eyelidR, jawGroup, leftFingers, rightFingers,
    skeleton, weaponMesh, torchFlame,
  };
}

export function createToriiGate(mat: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 4.2 * scale);

  // Stone bases
  for (const sx of [-1, 1]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.65, 0.9, 8), mat.stone);
    base.position.set(sx * 2.8, 0.45, 0);
    base.castShadow = true;
    g.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.2, 8), mat.redLacquer);
    pillar.position.set(sx * 2.8, 3.8, 0);
    pillar.castShadow = true;
    g.add(pillar);
  }

  // Lower crossbeam (nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.42, 0.38), mat.redLacquer);
  nuki.position.y = 5.5;
  nuki.castShadow = true;
  g.add(nuki);

  // Upper lintel (kasagi) + dark cap
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.56, 0.65), mat.redLacquer);
  kasagi.position.y = 6.9;
  kasagi.castShadow = true;
  g.add(kasagi);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 0.85), mat.roof);
  cap.position.y = 7.26;
  cap.castShadow = true;
  g.add(cap);

  // Center plaque
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.22), mat.darkWood);
  plaque.position.y = 6.22;
  g.add(plaque);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.86, 0.24), mat.gold);
  goldTrim.position.y = 6.22;
  g.add(goldTrim);

  g.scale.setScalar(scale);
  return g;
}

export function createPagoda(mat: MaterialLibrary, tiers = 3): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 7.5);

  // Raised stone foundation + deep hillside plinth
  addFoundationSkirt(g, 11.2, 11.2, mat.stone, 4.2);
  const base = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.8, 10.5), mat.stone);
  base.position.y = 0.9;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Steps
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 0.9), mat.stone);
    step.position.set(0, 0.22 + i * 0.45, 5.6 + (2 - i) * 0.7);
    g.add(step);
  }

  let curY = 1.8;
  for (let t = 0; t < tiers; t++) {
    const s = 1 - t * 0.19;
    const w = 7.6 * s;
    const h = 3.2 * (1 - t * 0.08);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), t % 2 === 0 ? mat.shojiGlow : mat.redLacquer);
    body.position.y = curY + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Corner red pillars
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.24 * s, h + 0.2, 6), mat.redLacquer);
        col.position.set(sx * (w * 0.5), curY + h * 0.5, sz * (w * 0.5));
        g.add(col);
      }
    }

    // Balcony railing
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.22, w + 1.1), mat.darkWood);
    rail.position.y = curY + 0.2;
    g.add(rail);

    const roof = buildCurvedRoof(w + 4.4, w + 4.4, 2.35 * (1 - t * 0.1), mat.roof, mat.gold);
    roof.position.y = curY + h - 0.15;
    g.add(roof);

    curY += h + 1.35 * (1 - t * 0.1);
  }

  // Golden spire (sorin)
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 4.6, 8), mat.gold);
  spire.position.y = curY + 2.1;
  g.add(spire);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45 - i * 0.06, 0.07, 6, 12), mat.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = curY + 1.1 + i * 0.6;
    g.add(ring);
  }
  return g;
}

export function createJapaneseCottage(mat: MaterialLibrary, variant: 'cottage' | 'two_story' | 'blacksmith' | 'market' | 'shed' = 'cottage'): THREE.Group {
  const g = new THREE.Group();
  const isTwo = variant === 'two_story';
  const isBlacksmith = variant === 'blacksmith';
  const isMarket = variant === 'market';
  const isShed = variant === 'shed';

  const w = isTwo ? 7.6 : isMarket ? 6.2 : isShed ? 4.8 : 6.4;
  const d = isTwo ? 6.8 : isMarket ? 3.8 : isShed ? 4.4 : 5.6;
  addContactShadow(g, mat, Math.max(w, d) * 0.72);

  // Foundation + deep stone plinth so no cottage corner ever floats on slopes!
  addFoundationSkirt(g, w + 1.0, d + 1.0, mat.stone, 3.6);
  const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.7, d + 0.8), mat.stone);
  found.position.y = 0.35;
  found.castShadow = true;
  found.receiveShadow = true;
  g.add(found);

  if (isMarket) {
    // Market stall with pillars and striped awning
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, 1.4), mat.wood);
    counter.position.set(0, 1.15, 0.8);
    counter.castShadow = true;
    g.add(counter);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.28), mat.darkWood);
        post.position.set(sx * (w * 0.45), 2.1, sz * (d * 0.4));
        g.add(post);
      }
    }
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.22, d + 1.2), mat.redLacquer);
    awning.position.set(0, 3.75, 0.2);
    awning.rotation.x = 0.16;
    awning.castShadow = true;
    g.add(awning);

    // Goods crates
    for (let i = -1; i <= 1; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.75), i === 0 ? mat.bamboo : mat.wood);
      box.position.set(i * 1.6, 1.98, 0.8);
      g.add(box);
    }
    return g;
  }

  // Ground floor
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d), isShed ? mat.wood : mat.shoji);
  body.position.y = 2.3;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner timber posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.35, 0.32), mat.darkWood);
      post.position.set(sx * (w * 0.5), 2.3, sz * (d * 0.5));
      g.add(post);
    }
  }

  // Warm glowing door/window
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.18), isShed ? mat.darkWood : mat.shojiGlow);
  door.position.set(0, 1.8, d * 0.5 + 0.05);
  g.add(door);

  if (isTwo) {
    // Mid eave trim
    const midRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 2.1, 0.38, d + 2.1), mat.roof);
    midRoof.position.y = 4.0;
    midRoof.castShadow = true;
    g.add(midRoof);

    // Second story
    const up = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 2.8, d * 0.82), mat.shojiGlow);
    up.position.y = 5.45;
    up.castShadow = true;
    g.add(up);

    // Balcony railing
    const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.55, 0.16), mat.darkWood);
    bal.position.set(0, 4.45, d * 0.45);
    g.add(bal);

    const roof = buildCurvedRoof(w + 2.0, d + 2.0, 2.8, mat.roof, mat.darkWood);
    roof.position.y = 6.75;
    g.add(roof);
  } else {
    const roof = buildCurvedRoof(w + 2.4, d + 2.4, isShed ? 1.8 : 2.5, isBlacksmith ? mat.roofRed : mat.roof, mat.darkWood);
    roof.position.y = 3.85;
    g.add(roof);
  }

  // Front lantern
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.58, 8), mat.glowAmber);
  lantern.position.set(1.5, 2.65, d * 0.5 + 0.48);
  g.add(lantern);

  if (isBlacksmith) {
    // Forge chimney + glowing furnace + anvil
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.8, 1.1), mat.stone);
    chim.position.set(w * 0.45, 3.6, -d * 0.25);
    chim.castShadow = true;
    g.add(chim);
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.6), mat.iron);
    anvil.position.set(-1.8, 0.7, d * 0.5 + 1.8);
    g.add(anvil);
    const forgeGlow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.1), mat.glowAmber);
    forgeGlow.position.set(1.6, 0.9, d * 0.5 + 1.6);
    g.add(forgeGlow);
  }

  return g;
}

export function createLighthouse(mat: MaterialLibrary): { group: THREE.Group; beamGroup: THREE.Group } {
  const group = new THREE.Group();
  addContactShadow(group, mat, 4.6);

  // Stone rocky plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 2.2, 8), mat.stone);
  plinth.position.y = 1.1;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Striped tapered tower (white + red bands)
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const heights = [3.6, 3.2, 3.2, 2.8];
  let curY = 2.2;
  let rBot = 2.6;
  heights.forEach((h, i) => {
    const rTop = rBot - 0.34;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 10), i % 2 === 0 ? whiteMat : mat.redLacquer);
    band.position.y = curY + h * 0.5;
    band.castShadow = true;
    group.add(band);
    curY += h;
    rBot = rTop;
  });

  // Balcony deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 0.45, 10), mat.iron);
  deck.position.y = curY + 0.2;
  group.add(deck);

  // Glass lantern room
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.1, 10), mat.glowAmber);
  glass.position.y = curY + 1.45;
  group.add(glass);

  // Dome cap
  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.75, 10), mat.redLacquer);
  dome.position.y = curY + 3.25;
  dome.castShadow = true;
  group.add(dome);

  // Rotating beacon beam
  const beamGroup = new THREE.Group();
  beamGroup.position.y = curY + 1.45;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe49a,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.8, 22, 8, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 11;
    beamGroup.add(cone);
  }
  group.add(beamGroup);

  return { group, beamGroup };
}

export function createBridge(
  mat: MaterialLibrary,
  style: 'red' | 'wood' = 'red',
  span = 28,
  archHeight = 2.35,
): THREE.Group {
  const g = new THREE.Group();
  const railMat = style === 'red' ? mat.redLacquer : mat.darkWood;
  const half = span * 0.5;
  const segments = Math.max(14, Math.round(span * 0.6));
  const deckWidth = 5.6;

  // Solid stone bank abutments reaching well below riverbed so bridge never floats
  for (const sx of [-1, 1]) {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.2, deckWidth + 1.4), mat.stone);
    abutment.position.set(sx * (half + 0.6), -3.05, 0);
    abutment.castShadow = true;
    abutment.receiveShadow = true;
    g.add(abutment);

    // Gently sloped earth/stone approach ramp blending into terrain
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, deckWidth + 0.8), mat.mossStone);
    ramp.position.set(sx * (half + 2.4), -0.35, 0);
    ramp.rotation.z = sx * -0.14;
    ramp.receiveShadow = true;
    g.add(ramp);
  }

  // Deep riverbed support piers beneath the arch
  for (const f of [-0.52, -0.18, 0.18, 0.52]) {
    const px = f * span;
    const archY = Math.cos(Math.min(1, Math.abs(px) / half) * (Math.PI / 2)) * archHeight;
    const pierHeight = archY + 4.8;
    for (const sz of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, pierHeight, 8), mat.stone);
      pier.position.set(px, archY - pierHeight * 0.5 - 0.15, sz * (deckWidth * 0.4));
      pier.castShadow = true;
      pier.receiveShadow = true;
      g.add(pier);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, deckWidth + 0.3), mat.darkWood);
    crossBeam.position.set(px, archY - 0.34, 0);
    crossBeam.castShadow = true;
    g.add(crossBeam);
  }

  // Continuous arched deck planks & longitudinal stringers matching bridgeHeightAt() exactly
  const segLen = span / segments;
  for (let i = 0; i <= segments; i++) {
    const lx = -half + i * segLen;
    const norm = Math.min(1, Math.abs(lx) / half);
    const ly = Math.cos(norm * (Math.PI / 2)) * archHeight;
    const nextLx = Math.min(half, lx + segLen);
    const nextNorm = Math.min(1, Math.abs(nextLx) / half);
    const nextLy = Math.cos(nextNorm * (Math.PI / 2)) * archHeight;
    const slope = i < segments ? Math.atan2(nextLy - ly, nextLx - lx) : 0;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.24, 0.32, deckWidth), mat.wood);
    plank.position.set(lx, ly - 0.14, 0);
    plank.rotation.z = slope * 0.85;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);

    // Underside timber stringers along both edges
    if (i < segments) {
      const mx = (lx + nextLx) * 0.5;
      const my = (ly + nextLy) * 0.5;
      for (const sz of [-1, 1]) {
        const stringer = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.3, 0.46, 0.42), mat.darkWood);
        stringer.position.set(mx, my - 0.35, sz * (deckWidth * 0.45));
        stringer.rotation.z = slope;
        g.add(stringer);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.22, 0.18, 0.18), railMat);
        rail.position.set(mx, my + 1.18, sz * (deckWidth * 0.47));
        rail.rotation.z = slope;
        g.add(rail);

        const midRail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.22, 0.12, 0.14), railMat);
        midRail.position.set(mx, my + 0.62, sz * (deckWidth * 0.47));
        midRail.rotation.z = slope;
        g.add(midRail);
      }
    }

    // Vertical posts with brass finials (end posts slightly taller with glowing lanterns)
    if (i % 2 === 0 || i === segments) {
      const isEnd = i === 0 || i === segments;
      for (const sz of [-1, 1]) {
        const postH = isEnd ? 2.15 : 1.38;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(isEnd ? 0.2 : 0.15, isEnd ? 0.24 : 0.17, postH, 6), railMat);
        post.position.set(lx, ly + postH * 0.5 - 0.05, sz * (deckWidth * 0.47));
        post.castShadow = true;
        g.add(post);

        const knob = new THREE.Mesh(new THREE.SphereGeometry(isEnd ? 0.25 : 0.19, 8, 6), isEnd ? mat.glowAmber : mat.gold);
        knob.position.set(lx, ly + postH + 0.05, sz * (deckWidth * 0.47));
        g.add(knob);
      }
    }
  }
  return g;
}

export function createSwampBoardwalk(mat: MaterialLibrary, length = 18): THREE.Group {
  const g = new THREE.Group();
  const count = Math.floor(length / 1.1);
  for (let i = 0; i < count; i++) {
    const z = -length * 0.5 + i * 1.1;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6 + (i % 2) * 0.25, 0.18, 0.85), i % 3 === 0 ? mat.darkWood : mat.wood);
    plank.position.set((i % 2 - 0.5) * 0.14, 0.42, z);
    plank.rotation.y = (i % 3 - 1) * 0.04;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
    if (i % 4 === 0) {
      for (const sx of [-1.05, 1.05]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.6, 6), mat.darkWood);
        post.position.set(sx, 0.0, z);
        g.add(post);
      }
    }
  }
  return g;
}

export function createBoat(mat: MaterialLibrary, isEscapeShip = false): THREE.Group {
  const g = new THREE.Group();
  const s = isEscapeShip ? 2.2 : 1;

  // Hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2 * s, 0.72 * s, 5.2 * s), mat.wood);
  hull.position.y = 0.25 * s;
  hull.castShadow = true;
  g.add(hull);

  // Bow point
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.55 * s, 2.1 * s, 4), mat.darkWood);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.32 * s, 3.25 * s);
  bow.castShadow = true;
  g.add(bow);

  // Side rails
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.42 * s, 5.0 * s), mat.darkWood);
    rail.position.set(sx * 1.02 * s, 0.72 * s, 0);
    g.add(rail);
  }

  // Mast & Sail
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.14 * s, (isEscapeShip ? 5.2 : 3.2) * s, 6), mat.darkWood);
  mast.position.set(0, (isEscapeShip ? 3.1 : 2.1) * s, 0.3 * s);
  g.add(mast);

  const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * s, (isEscapeShip ? 3.4 : 2.0) * s), mat.cloth);
  sail.position.set(0, (isEscapeShip ? 3.6 : 2.35) * s, 0.45 * s);
  sail.castShadow = true;
  g.add(sail);

  // Lantern on bow
  const lant = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 6, 6), mat.glowAmber);
  lant.position.set(0, 0.9 * s, 2.4 * s);
  g.add(lant);

  if (isEscapeShip) {
    // Red Japanese accent banner & cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 3.6), mat.shoji);
    cabin.position.set(0, 2.0, -2.5);
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 4.2), mat.redLacquer);
    roof.position.set(0, 3.15, -2.5);
    g.add(roof);
  }

  return g;
}

export function createWatchtower(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 3.8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.6, 6), mat.darkWood);
      leg.position.set(sx * 1.9, 3.8, sz * 1.9);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.45, 5.0), mat.wood);
  deck.position.y = 7.4;
  deck.castShadow = true;
  g.add(deck);
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 5.0), mat.wood);
    rail.position.set(sx * 2.4, 8.1, 0);
    g.add(rail);
  }
  const roof = buildCurvedRoof(6.4, 6.4, 2.1, mat.roofRed, mat.darkWood);
  roof.position.y = 9.4;
  g.add(roof);
  const lant = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), mat.glowAmber);
  lant.position.set(0, 8.8, 0);
  g.add(lant);
  return g;
}

export function createCaveEntrance(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // Arch rocks framing dark cave opening
  for (let i = 0; i < 9; i++) {
    const ang = (i / 8) * Math.PI;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + (i % 2) * 0.7, 0), mat.stone);
    rock.position.set(Math.cos(ang) * 5.6, Math.sin(ang) * 5.2 + 0.5, (i % 2 - 0.5) * 1.4);
    rock.scale.set(1.3, 1.15, 1.4);
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);
  }
  const darkVoid = new THREE.Mesh(new THREE.CircleGeometry(4.3, 12), new THREE.MeshBasicMaterial({ color: 0x050814 }));
  darkVoid.position.set(0, 2.3, -0.6);
  g.add(darkVoid);

  // Glowing crystals flanking cave mouth
  for (const sx of [-1, 1]) {
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), mat.crystal);
    cr.position.set(sx * 4.2, 1.5, 2.2);
    cr.scale.set(0.7, 1.8, 0.7);
    cr.rotation.z = sx * -0.28;
    g.add(cr);
  }
  return g;
}

export function createAnimalModel(kind: AnimalKind, mat: MaterialLibrary): {
  group: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Group;
} {
  const group = new THREE.Group();
  const palette: Record<AnimalKind, { body: number; accent: number; belly: number; sx: number; sy: number; sz: number; legH: number; shadow: number }> = {
    deer: { body: 0xb97a45, accent: 0x5c3419, belly: 0xebd7bc, sx: 0.72, sy: 0.76, sz: 1.54, legH: 0.94, shadow: 1.15 },
    boar: { body: 0x5c4230, accent: 0x3b291d, belly: 0x73543e, sx: 0.8, sy: 0.74, sz: 1.38, legH: 0.46, shadow: 1.0 },
    bear: { body: 0x4e3220, accent: 0x2e1c11, belly: 0x754e34, sx: 1.18, sy: 1.06, sz: 1.94, legH: 0.74, shadow: 1.48 },
    rabbit: { body: 0xf1f5f9, accent: 0xfda4af, belly: 0xffffff, sx: 0.36, sy: 0.34, sz: 0.58, legH: 0.2, shadow: 0.48 },
    wolf: { body: 0x64748b, accent: 0x334155, belly: 0xe2e8f0, sx: 0.62, sy: 0.64, sz: 1.42, legH: 0.74, shadow: 1.0 },
    horse: { body: 0x784421, accent: 0x241309, belly: 0x9c5e34, sx: 0.86, sy: 0.92, sz: 2.08, legH: 1.18, shadow: 1.5 },
    cow: { body: 0xf8fafc, accent: 0x1e293b, belly: 0xe2e8f0, sx: 0.96, sy: 0.96, sz: 1.88, legH: 0.84, shadow: 1.38 },
    chicken: { body: 0xfef3c7, accent: 0xdc2626, belly: 0xfffbeb, sx: 0.36, sy: 0.38, sz: 0.5, legH: 0.24, shadow: 0.36 },
    goat: { body: 0xe5e7eb, accent: 0x78716c, belly: 0xf8fafc, sx: 0.58, sy: 0.62, sz: 1.12, legH: 0.58, shadow: 0.78 },
  };
  const cfg = palette[kind];
  addContactShadow(group, mat, cfg.shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.body, roughness: 0.82, flatShading: true });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.74, flatShading: true });
  const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.belly, roughness: 0.88, flatShading: true });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.45 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55 });
  const noseMat = new THREE.MeshStandardMaterial({ color: kind === 'rabbit' || kind === 'cow' ? 0xfda4af : 0x1e293b, roughness: 0.45 });

  // Sculpted organic capsule torso (replaces flat box)
  const torsoRadius = Math.min(cfg.sx, cfg.sy) * 0.52;
  const torsoLen = Math.max(0.18, cfg.sz - torsoRadius * 1.45);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(torsoRadius, torsoLen, 6, 10), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(cfg.sx / (torsoRadius * 2), 1, cfg.sy / (torsoRadius * 2));
  body.position.y = cfg.legH + cfg.sy * 0.45;
  body.castShadow = true;
  group.add(body);

  // Subtle lighter underbelly strip for natural animal shading
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(torsoRadius * 0.72, torsoLen * 0.82, 4, 8), bellyMat);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, body.position.y - cfg.sy * 0.22, 0);
  group.add(belly);

  // Cow spotted patches
  if (kind === 'cow') {
    const spot1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), accentMat);
    spot1.scale.set(1.36, 0.72, 1.05);
    spot1.position.set(0.06, body.position.y + 0.16, -0.22);
    const spot2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), accentMat);
    spot2.scale.set(1.2, 0.65, 0.85);
    spot2.position.set(-0.22, body.position.y + 0.12, 0.36);
    group.add(spot1, spot2);
  }

  // Natural muscular shoulder/neck transition for larger animals
  if (kind === 'deer' || kind === 'horse' || kind === 'goat' || kind === 'wolf' || kind === 'cow') {
    const neckH = kind === 'horse' ? 0.68 : kind === 'deer' ? 0.54 : 0.34;
    const neckR = kind === 'horse' ? 0.22 : kind === 'deer' ? 0.17 : 0.2;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(neckR * 0.78, neckR * 1.15, neckH, 7), bodyMat);
    neck.position.set(0, cfg.legH + cfg.sy * 0.72, cfg.sz * 0.36);
    neck.rotation.x = kind === 'horse' || kind === 'deer' ? 0.45 : 0.72;
    neck.castShadow = true;
    group.add(neck);
    if (kind === 'horse') {
      const neckMane = new THREE.Mesh(new THREE.BoxGeometry(0.11, neckH * 1.1, 0.26), accentMat);
      neckMane.position.set(0, cfg.legH + cfg.sy * 0.78, cfg.sz * 0.24);
      neckMane.rotation.x = 0.45;
      group.add(neckMane);
    }
  }

  // Expressive species-accurate Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, cfg.legH + cfg.sy * 0.55, -cfg.sz * 0.46);
  if (kind === 'rabbit') {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 1), bellyMat);
    puff.position.set(0, 0.04, -0.06);
    tailPivot.add(puff);
  } else if (kind === 'wolf') {
    const wt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 6), accentMat);
    wt.rotation.x = -Math.PI * 0.68;
    wt.position.set(0, -0.1, -0.26);
    tailPivot.add(wt);
  } else if (kind === 'horse') {
    const ht = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.92, 6), accentMat);
    ht.rotation.x = Math.PI * 0.9;
    ht.position.set(0, -0.34, -0.18);
    tailPivot.add(ht);
  } else if (kind === 'deer' || kind === 'goat') {
    const dt = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), bellyMat);
    dt.rotation.x = -Math.PI * 0.4;
    dt.position.set(0, 0.06, -0.1);
    tailPivot.add(dt);
  } else if (kind === 'chicken') {
    const ct = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 5), accentMat);
    ct.rotation.x = -Math.PI * 0.2;
    ct.position.set(0, 0.14, -0.06);
    tailPivot.add(ct);
  } else if (kind === 'cow') {
    const ct = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.62, 5), bodyMat);
    ct.position.set(0, -0.28, -0.08);
    ct.rotation.x = 0.22;
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), accentMat);
    tuft.position.set(0, -0.56, -0.14);
    tailPivot.add(ct, tuft);
  } else if (kind === 'boar') {
    const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.26, 5), accentMat);
    bt.position.set(0, -0.08, -0.08);
    bt.rotation.x = 0.85;
    tailPivot.add(bt);
  }
  group.add(tailPivot);

  // Chicken wings tucked cleanly on sides
  if (kind === 'chicken') {
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 6), bellyMat);
      wing.scale.set(0.42, 0.72, 1.15);
      wing.position.set(sx * 0.18, body.position.y + 0.02, -0.02);
      group.add(wing);
    }
  }

  // Tapered Legs with contrasting Hooves / Paws
  const legs: THREE.Mesh[] = [];
  const legR = cfg.sx * 0.11;
  const legGeo = new THREE.CylinderGeometry(legR * 1.15, legR * 0.82, cfg.legH, 6);
  const legMat = kind === 'chicken' ? new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }) : bodyMat;
  const legCoords = kind === 'chicken'
    ? [[-0.095, cfg.legH * 0.5, 0], [0.095, cfg.legH * 0.5, 0]]
    : [
      [-cfg.sx * 0.3, cfg.legH * 0.5, cfg.sz * 0.32],
      [cfg.sx * 0.3, cfg.legH * 0.5, cfg.sz * 0.32],
      [-cfg.sx * 0.3, cfg.legH * 0.5, -cfg.sz * 0.32],
      [cfg.sx * 0.3, cfg.legH * 0.5, -cfg.sz * 0.32],
    ];
  for (const [lx, ly, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    if (kind !== 'chicken') {
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(legR * 0.9, legR * 1.0, Math.min(0.14, cfg.legH * 0.22), 6), hoofMat);
      hoof.position.y = -cfg.legH * 0.44;
      leg.add(hoof);
    }
    legs.push(leg);
    group.add(leg);
  }

  // Expressive Head group with snout, glossy eyes, nose & species features
  const head = new THREE.Group();
  const headLift = kind === 'horse' ? 1.12 : kind === 'deer' ? 1.08 : 0.86;
  head.position.set(0, cfg.legH + cfg.sy * headLift, cfg.sz * (kind === 'horse' || kind === 'deer' ? 0.52 : 0.48));
  const headSize = kind === 'chicken' ? 0.25 : kind === 'rabbit' ? 0.28 : cfg.sx * 0.62;
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(headSize * 0.62, 1), bodyMat);
  skull.scale.set(0.95, 0.9, 1.12);
  skull.position.z = headSize * 0.22;
  skull.castShadow = true;
  head.add(skull);

  // Snout / Muzzle & Nose (except chicken which has beak)
  if (kind !== 'chicken') {
    const snoutLen = kind === 'horse' ? headSize * 0.95 : kind === 'wolf' || kind === 'boar' ? headSize * 0.72 : headSize * 0.45;
    const snout = new THREE.Mesh(
      new THREE.CylinderGeometry(headSize * 0.24, headSize * 0.34, snoutLen, 6),
      kind === 'bear' || kind === 'cow' ? bellyMat : bodyMat,
    );
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -headSize * 0.08, headSize * 0.52 + snoutLen * 0.22);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(headSize * 0.14, 6, 6), noseMat);
    nose.position.set(0, -headSize * 0.04, snout.position.z + snoutLen * 0.46);
    head.add(nose);
  }

  // Glossy dark eyes
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(headSize * 0.11, 6, 6), eyeMat);
    eye.position.set(sx * headSize * 0.42, headSize * 0.14, headSize * 0.45);
    head.add(eye);
  }

  // Ears & species silhouettes
  if (kind === 'deer') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), bodyMat);
      ear.position.set(sx * 0.26, 0.18, 0.02);
      ear.rotation.z = sx * -0.9;
      head.add(ear);
      // Branched realistic antlers
      const antMain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.045, 0.72, 5), accentMat);
      antMain.position.set(sx * 0.2, 0.5, 0.06);
      antMain.rotation.z = sx * -0.42;
      const prong1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 0.34, 4), accentMat);
      prong1.position.set(sx * 0.32, 0.56, 0.16);
      prong1.rotation.set(0.55, 0, sx * -0.65);
      const prong2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.26, 4), accentMat);
      prong2.position.set(sx * 0.18, 0.72, 0.0);
      prong2.rotation.z = sx * 0.2;
      head.add(antMain, prong1, prong2);
    }
  } else if (kind === 'horse') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 5), bodyMat);
      ear.position.set(sx * 0.18, 0.34, 0.02);
      ear.rotation.z = sx * -0.25;
      head.add(ear);
    }
    const forelock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.3), accentMat);
    forelock.position.set(0, 0.24, 0.06);
    head.add(forelock);
  } else if (kind === 'wolf') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 4), accentMat);
      ear.position.set(sx * 0.19, 0.26, 0.02);
      ear.rotation.z = sx * -0.22;
      head.add(ear);
    }
  } else if (kind === 'bear') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), accentMat);
      ear.position.set(sx * 0.34, 0.34, 0.04);
      head.add(ear);
    }
  } else if (kind === 'cow') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.09), bodyMat);
      ear.position.set(sx * 0.42, 0.12, 0.04);
      ear.rotation.z = sx * -0.25;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 5), new THREE.MeshStandardMaterial({ color: 0xded4be, roughness: 0.6 }));
      horn.position.set(sx * 0.24, 0.36, 0.08);
      horn.rotation.z = sx * -0.65;
      head.add(ear, horn);
    }
  } else if (kind === 'rabbit') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.32, 4, 6), bodyMat);
      ear.position.set(sx * 0.1, 0.3, 0.02);
      ear.rotation.z = sx * -0.15;
      ear.rotation.x = -0.18;
      head.add(ear);
    }
  } else if (kind === 'chicken') {
    const comb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), accentMat);
    comb.scale.set(0.65, 1.0, 1.3);
    comb.position.set(0, 0.18, 0.08);
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), accentMat);
    wattle.position.set(0, -0.09, 0.2);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0, 0.26);
    head.add(comb, wattle, beak);
  } else if (kind === 'goat') {
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.34, 5), accentMat);
      horn.position.set(sx * 0.14, 0.3, 0.02);
      horn.rotation.x = -0.45;
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), bodyMat);
      ear.position.set(sx * 0.26, 0.12, 0.02);
      ear.rotation.z = sx * -0.35;
      head.add(horn, ear);
    }
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), bellyMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.22, 0.28);
    head.add(beard);
  } else if (kind === 'boar') {
    for (const sx of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 5), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      tusk.rotation.x = Math.PI * 0.28;
      tusk.rotation.z = sx * -0.35;
      tusk.position.set(sx * 0.18, -0.06, 0.48);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 4), accentMat);
      ear.position.set(sx * 0.24, 0.26, 0.0);
      head.add(tusk, ear);
    }
  }

  group.add(head);
  return { group, legs, head };
}

export function createEnemyModel(kind: EnemyKind, mat: MaterialLibrary): {
  group: THREE.Group;
  weaponArm: THREE.Group;
  hpBarFill: THREE.Mesh;
} {
  const group = new THREE.Group();
  const s = kind === 'boss' ? 1.55 : kind === 'heavy' ? 1.24 : 1.0;
  addContactShadow(group, mat, 0.9 * s);

  const armorColor = kind === 'boss' ? 0x7f1d1d : kind === 'heavy' ? 0x1f2937 : kind === 'archer' ? 0x334155 : 0x451a1a;
  const armorMat = new THREE.MeshStandardMaterial({ color: armorColor, roughness: 0.42, metalness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.0, 0.5), armorMat);
  body.position.y = 1.22;
  body.castShadow = true;
  group.add(body);

  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.75, 0.32), armorMat);
    leg.position.set(sx * 0.2, 0.38, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.52), skinMat);
  head.position.y = 2.02;
  head.castShadow = true;
  group.add(head);

  // Samurai helmet / sedge hat
  if (kind === 'boss' || kind === 'heavy') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.34, 6), armorMat);
    helm.position.y = 2.34;
    group.add(helm);
    if (kind === 'boss') {
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.68, 4), mat.gold);
        horn.position.set(sx * 0.34, 2.66, 0.22);
        horn.rotation.z = sx * -0.58;
        group.add(horn);
      }
    }
  } else {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.34, 8), kind === 'archer' ? mat.bamboo : mat.redLacquer);
    hat.position.y = 2.34;
    group.add(hat);
  }

  // Weapon arm
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.54, 1.56, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.26), armorMat);
  arm.position.y = -0.3;
  weaponArm.add(arm);
  const weapon = new THREE.Mesh(
    kind === 'archer' ? new THREE.TorusGeometry(0.45, 0.05, 5, 10, Math.PI) : new THREE.BoxGeometry(0.09, kind === 'boss' ? 1.85 : 1.35, 0.14),
    kind === 'boss' ? mat.glowAmber : mat.iron,
  );
  weapon.position.set(0, -0.55, 0.55);
  weapon.rotation.x = Math.PI * 0.36;
  weaponArm.add(weapon);
  group.add(weaponArm);

  // Floating HP bar
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.14), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
  bg.position.y = 2.95;
  group.add(bg);
  const hpBarFill = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.09), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
  hpBarFill.position.set(0, 2.95, 0.01);
  group.add(hpBarFill);

  group.scale.setScalar(s);
  return { group, weaponArm, hpBarFill };
}

export function createNpcModel(kind: NpcKind, mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mat, 0.9);
  const robeColors: Record<NpcKind, number> = {
    fisherman: 0x2563eb,
    merchant: 0xd97706,
    blacksmith: 0x57534e,
    monk: 0xb91c1c,
  };
  const robe = new THREE.MeshStandardMaterial({ color: robeColors[kind], roughness: 0.78 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.72 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 1.5, 8), robe);
  body.position.y = 0.85;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), skin);
  head.position.y = 1.9;
  head.castShadow = true;
  g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.34, 8), mat.bamboo);
  hat.position.y = 2.22;
  g.add(hat);

  // Procedural speech bubble sprite ("...") inspired by NPC & Village Life reference
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 10, 100, 58, 22);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(52, 66);
    ctx.lineTo(64, 86);
    ctx.lineTo(76, 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(42 + i * 22, 39, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const bubbleTex = new THREE.CanvasTexture(canvas);
  bubbleTex.colorSpace = THREE.SRGBColorSpace;
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true }));
  bubble.scale.set(1.25, 0.94, 1);
  bubble.position.y = 3.25;
  bubble.name = 'speechBubble';
  g.add(bubble);

  // Subtle golden quest marker diamond above NPC
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mat.gold);
  marker.position.y = 4.05;
  marker.name = 'questMarker';
  g.add(marker);
  return g;
}

export function createBuildMesh(type: BuildPieceType, tier: BuildMaterialTier, mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const baseMat = tier === 'stone' ? mat.stone : tier === 'bamboo' ? mat.bamboo : mat.wood;

  switch (type) {
    case 'foundation': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 4), baseMat);
      m.position.y = 0.3;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      break;
    }
    case 'wall': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(4, 3.2, 0.35), tier === 'wood' ? mat.shoji : baseMat);
      m.position.y = 1.6;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.25, 0.45), mat.darkWood);
      frame.position.y = 3.2;
      g.add(frame);
      break;
    }
    case 'door': {
      for (const sx of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.2, 0.35), baseMat);
        side.position.set(sx * 1.42, 1.6, 0);
        side.castShadow = true;
        g.add(side);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.85, 0.4), mat.darkWood);
      top.position.y = 2.78;
      g.add(top);
      // Hinged door leaf pivot
      const doorPivot = new THREE.Group();
      doorPivot.name = 'doorPivot';
      doorPivot.position.set(-0.85, 0, 0);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.32, 0.16), mat.shojiGlow);
      leaf.position.set(0.85, 1.16, 0);
      leaf.castShadow = true;
      doorPivot.add(leaf);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), mat.gold);
      knob.position.set(1.48, 1.12, 0.12);
      doorPivot.add(knob);
      g.add(doorPivot);
      break;
    }
    case 'window': {
      const bot = new THREE.Mesh(new THREE.BoxGeometry(4, 1.15, 0.35), baseMat);
      bot.position.y = 0.58;
      g.add(bot);
      const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.85, 0.35), baseMat);
      top.position.y = 2.78;
      g.add(top);
      for (const sx of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.35), baseMat);
        side.position.set(sx * 1.52, 1.8, 0);
        g.add(side);
      }
      const screen = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 0.1), mat.shojiGlow);
      screen.position.y = 1.75;
      g.add(screen);
      break;
    }
    case 'floor': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 4), baseMat);
      m.position.y = 0.15;
      m.receiveShadow = true;
      g.add(m);
      break;
    }
    case 'roof': {
      const r = buildCurvedRoof(5.0, 5.0, 2.2, tier === 'stone' ? mat.roof : mat.roofRed, mat.darkWood);
      g.add(r);
      break;
    }
    case 'stairs': {
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 0.72), baseMat);
        step.position.set(0, 0.22 + i * 0.5, -1.6 + i * 0.64);
        step.castShadow = true;
        step.receiveShadow = true;
        g.add(step);
      }
      break;
    }
    case 'fence': {
      for (let i = -1; i <= 1; i++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.4, 6), baseMat);
        post.position.set(i * 1.6, 0.7, 0);
        post.castShadow = true;
        g.add(post);
      }
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.16), mat.darkWood);
      bar1.position.y = 0.55;
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.16), mat.darkWood);
      bar2.position.y = 1.1;
      g.add(bar1, bar2);
      break;
    }
    case 'campfire': {
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mat.stone);
        rk.position.set(Math.cos(ang) * 0.75, 0.16, Math.sin(ang) * 0.75);
        g.add(rk);
      }
      for (let i = 0; i < 3; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 5), mat.bark);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (i / 3) * Math.PI;
        log.position.y = 0.18;
        g.add(log);
      }
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat.glowAmber);
      flame.position.y = 0.55;
      flame.name = 'flame';
      g.add(flame);
      break;
    }
    case 'stove': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.5), mat.stone);
      box.position.y = 0.55;
      box.castShadow = true;
      g.add(box);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.52, 10), mat.iron);
      pot.position.set(-0.35, 1.32, 0);
      g.add(pot);
      const fire = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.25), mat.glowAmber);
      fire.position.set(-0.35, 0.35, 0.7);
      fire.name = 'flame';
      g.add(fire);
      break;
    }
    case 'bed': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 2.7), mat.wood);
      frame.position.y = 0.2;
      g.add(frame);
      const futon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 2.45), mat.cloth);
      futon.position.y = 0.48;
      g.add(futon);
      const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.22, 1.45), mat.redLacquer);
      quilt.position.set(0, 0.55, -0.4);
      g.add(quilt);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.45), mat.shoji);
      pillow.position.set(0, 0.62, 0.9);
      g.add(pillow);
      break;
    }
    case 'chest': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.0), mat.darkWood);
      body.position.y = 0.325;
      body.castShadow = true;
      g.add(body);
      const interior = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.82), mat.gold);
      interior.position.y = 0.64;
      g.add(interior);
      const lidPivot = new THREE.Group();
      lidPivot.name = 'lidPivot';
      lidPivot.position.set(0, 0.65, -0.5);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.3, 1.04), mat.wood);
      lid.position.set(0, 0.15, 0.5);
      lid.castShadow = true;
      lidPivot.add(lid);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.1), mat.gold);
      clasp.position.set(0, 0.05, 1.02);
      lidPivot.add(clasp);
      g.add(lidPivot);
      break;
    }
    case 'workbench': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 1.2), mat.wood);
      top.position.y = 0.95;
      top.castShadow = true;
      g.add(top);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 0.2), mat.darkWood);
          leg.position.set(sx * 0.9, 0.48, sz * 0.45);
          g.add(leg);
        }
      }
      const tool = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.18), mat.iron);
      tool.position.set(0.3, 1.1, 0);
      g.add(tool);
      break;
    }
    case 'lantern': {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), mat.stone);
      ped.position.y = 0.22;
      g.add(ped);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.2, 6), mat.stone);
      shaft.position.y = 0.95;
      g.add(shaft);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), mat.glowAmber);
      box.position.y = 1.75;
      g.add(box);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.48, 4), mat.stone);
      cap.rotation.y = Math.PI / 4;
      cap.position.y = 2.25;
      g.add(cap);
      break;
    }
    case 'table': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.2), mat.wood);
      top.position.y = 0.55;
      g.add(top);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), mat.darkWood);
          leg.position.set(sx * 0.72, 0.26, sz * 0.42);
          g.add(leg);
        }
      }
      break;
    }
    case 'chair': {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.85), mat.redLacquer);
      cushion.position.y = 0.11;
      g.add(cushion);
      break;
    }
    case 'scarecrow': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 6), mat.bamboo);
      pole.position.y = 1.05;
      g.add(pole);
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5), mat.bamboo);
      cross.rotation.z = Math.PI / 2;
      cross.position.y = 1.45;
      g.add(cross);
      const coat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 6), mat.redLacquer);
      coat.position.y = 1.15;
      g.add(coat);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.35, 8), mat.bamboo);
      hat.position.y = 2.08;
      g.add(hat);
      break;
    }
    case 'two_story_house': {
      g.add(createJapaneseCottage(mat, 'two_story'));
      break;
    }
    case 'storage_shed': {
      g.add(createJapaneseCottage(mat, 'shed'));
      break;
    }
  }
  return g;
}

export function createTreeModel(kind: 'sakura' | 'pine' | 'maple' | 'bamboo', mat: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'bamboo') {
    for (let i = 0; i < 6; i++) {
      const h = 7.4 + (i % 3) * 1.9;
      const ox = (i - 2.5) * 0.44;
      const oz = ((i % 2) - 0.5) * 0.6;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, h, 10), mat.bamboo);
      stalk.position.set(ox, h * 0.5, oz);
      stalk.rotation.z = (i - 2.5) * 0.028;
      stalk.castShadow = true;
      g.add(stalk);
      for (let j = 0; j < 4; j++) {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65 - j * 0.09, 2), mat.pine);
        leaf.scale.set(1.55, 0.36, 0.85);
        leaf.position.set(ox + (j % 2 === 0 ? 0.42 : -0.38), h - 2.0 + j * 0.68, oz);
        g.add(leaf);
      }
    }
  } else if (kind === 'pine') {
    addContactShadow(g, mat, 3.4);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.64, 5.4, 12), mat.bark);
    trunk.position.y = 2.5;
    trunk.castShadow = true;
    g.add(trunk);
    // Smooth curved organic root flares gripping the soil
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2 + 0.18;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.25, 1.05, Math.sin(a) * 0.25),
        new THREE.Vector3(Math.cos(a) * 0.92, 0.42, Math.sin(a) * 0.92),
        new THREE.Vector3(Math.cos(a) * 1.65, -0.18, Math.sin(a) * 1.65),
      ]);
      const root = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 7, 0.14, 7, false), mat.bark);
      root.castShadow = true;
      g.add(root);
    }
    for (let i = 0; i < 6; i++) {
      const layer = new THREE.Mesh(new THREE.ConeGeometry(3.6 - i * 0.52, 2.9 - i * 0.2, 14), mat.pine);
      layer.position.y = 3.8 + i * 1.55;
      layer.rotation.y = i * 0.65;
      layer.castShadow = true;
      g.add(layer);
    }
    const bird = createPerchedBird(0x38bdf8);
    bird.position.set(1.35, 5.05, 0.75);
    g.add(bird);
  } else {
    addContactShadow(g, mat, 3.8);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.2, 0),
      new THREE.Vector3(0.18, 2.2, 0.08),
      new THREE.Vector3(-0.08, 4.9, -0.05),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.42, 10, false), mat.bark);
    trunk.castShadow = true;
    g.add(trunk);
    // Smooth organic root flares gripping the soil (curved TubeGeometry)
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.26, 1.15, Math.sin(a) * 0.26),
        new THREE.Vector3(Math.cos(a) * 0.98, 0.44, Math.sin(a) * 0.98),
        new THREE.Vector3(Math.cos(a) * 1.85, -0.22, Math.sin(a) * 1.85),
      ]);
      const root = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 7, 0.15, 7, false), mat.bark);
      root.castShadow = true;
      g.add(root);
    }
    // Curved natural branches reaching into rounded canopy
    const branchTips: [number, number, number][] = [
      [-1.85, 5.25, 0.75],
      [1.85, 5.4, -0.65],
      [0.45, 6.45, 1.1],
      [-0.65, 6.0, -1.25],
    ];
    for (const [bx, by, bz] of branchTips) {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 3.6, 0),
        new THREE.Vector3(bx * 0.55, by * 0.86, bz * 0.55),
        new THREE.Vector3(bx, by, bz),
      ]);
      const br = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.13, 7, false), mat.bark);
      br.castShadow = true;
      g.add(br);
    }
    const foliageMat = kind === 'sakura' ? mat.sakura : mat.maple;
    const offsets: [number, number, number, number][] = [
      [0, 6.3, 0, 2.65],
      [-1.95, 5.25, 0.8, 1.98],
      [1.9, 5.4, -0.7, 2.05],
      [0.45, 7.15, 0.9, 1.8],
      [-0.65, 6.45, -1.3, 1.75],
      [1.2, 5.85, 1.25, 1.62],
      [-1.05, 6.85, 0.15, 1.55],
    ];
    for (const [ox, oy, oz, r] of offsets) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), foliageMat);
      puff.position.set(ox, oy, oz);
      puff.scale.set(1.22, 0.68, 1.14);
      puff.castShadow = true;
      g.add(puff);
    }
    // Perched animated songbird sitting on a lower branch
    const bird = createPerchedBird(kind === 'sakura' ? 0xf59e0b : 0xef4444);
    bird.position.set(1.45, 4.55, 0.35);
    bird.rotation.y = -0.6;
    g.add(bird);
  }
  g.scale.setScalar(scale * 1.18);
  return g;
}

// Sakura Cliff Waterfall Gorge with rope bridge & animated water texture (reference photo inspired)
export function createWaterfallGorge(mat: MaterialLibrary, waterTex: THREE.Texture): {
  group: THREE.Group;
  fallSheets: THREE.Mesh[];
  foamRings: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const fallSheets: THREE.Mesh[] = [];
  const foamRings: THREE.Mesh[] = [];

  // Layered cliff boulders flanking the waterfall
  const boulderCoords: [number, number, number, number, number, number][] = [
    [-11, 5, -2, 6, 8, 5],
    [11, 5.5, -2, 6.2, 8.5, 5],
    [-14, 11, -5, 6.5, 7, 5.5],
    [14, 11.5, -5, 6.5, 7.2, 5.5],
    [0, 14, -7.5, 16, 6.5, 5],
    [-7, 1.5, 2.5, 3.6, 2.8, 3.2],
    [7.5, 1.8, 2.2, 3.8, 3.0, 3.4],
  ];
  for (const [bx, by, bz, sx, sy, sz] of boulderCoords) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat.stone);
    rock.position.set(bx, by, bz);
    rock.scale.set(sx, sy, sz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  // Translucent cascading waterfall sheets
  const fallTex = waterTex.clone();
  fallTex.needsUpdate = true;
  fallTex.wrapS = THREE.RepeatWrapping;
  fallTex.wrapT = THREE.RepeatWrapping;
  fallTex.repeat.set(1.5, 3);
  const fallMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    map: fallTex,
    roughness: 0.12,
    metalness: 0.08,
    transparent: true,
    opacity: 0.78,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });

  const streams: [number, number, number, number, number][] = [
    [0, 8.5, -2.5, 6.8, 17],
    [-4.2, 6.8, -1.6, 3.0, 13.5],
    [4.4, 7.2, -1.8, 2.8, 14.5],
  ];
  for (const [sx, sy, sz, w, h] of streams) {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fallMat);
    sheet.position.set(sx, sy, sz);
    sheet.userData.fallTex = fallTex;
    group.add(sheet);
    fallSheets.push(sheet);
  }

  // Churning white foam mist rings at the plunge pool
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const foam = new THREE.Mesh(new THREE.SphereGeometry(1.8 + (i % 2) * 0.7, 7, 6), foamMat);
    foam.scale.set(1.4, 0.42, 1.1);
    foam.position.set((i - 1.5) * 2.4, 0.45, -0.8 + (i % 2) * 1.1);
    group.add(foam);
    foamRings.push(foam);
  }

  // Suspended wooden rope bridge spanning across the waterfall gorge
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 6.4, 5.2);
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const bx = (t - 0.5) * 19;
    const sag = Math.sin(t * Math.PI) * -1.3;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 2.8), mat.wood);
    plank.position.set(bx, sag, 0);
    plank.castShadow = true;
    bridgeGroup.add(plank);
    if (i % 2 === 0) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 5), mat.darkWood);
        post.position.set(bx, sag + 0.65, sz * 1.3);
        bridgeGroup.add(post);
      }
    }
  }
  group.add(bridgeGroup);

  // Flanking sakura trees
  for (const [tx, ty, tz, sc] of [[-12, 8.2, 2.5, 1.1], [12.5, 8.5, 2.0, 1.05]] as [number, number, number, number][]) {
    const tr = createTreeModel('sakura', mat, sc);
    tr.position.set(tx, ty, tz);
    group.add(tr);
  }

  return { group, fallSheets, foamRings };
}

// =========================================================================
// JUNGLE ZOMBIE SURVIVAL – NEW PROCEDURAL 3D MODELS
// =========================================================================

// 6 Survivor outfit palettes directly inspired by the user's attached turnaround screenshots
const SURVIVOR_OUTFITS = [
  { shirt: 0x4b5a45, vest: 0x6b4a2f, pants: 0x3b4248, pack: 0x5d523d, hair: 0x2d2018, skin: 0xdfa985 }, // Olive parka + leather vest
  { shirt: 0x9a3412, vest: 0x475569, pants: 0x27272a, pack: 0x0f766e, hair: 0x523724, skin: 0xe6b89c }, // Maroon open shirt + teal backpack
  { shirt: 0xa1a1aa, vest: 0x9a5b32, pants: 0x3f4f42, pack: 0x857458, hair: 0x1e1b18, skin: 0xdca581 }, // Grey hoodie + quilted puffer vest
  { shirt: 0x8b7355, vest: 0x5c4632, pants: 0x44403c, pack: 0x6b705c, hair: 0x362417, skin: 0xc99371 }, // Tan explorer vest + cargo
  { shirt: 0xe2e8f0, vest: 0x1e293b, pants: 0x2563eb, pack: 0x713f12, hair: 0x18181b, skin: 0xe0ac88 }, // Denim biker vest + cap style
  { shirt: 0x856a4d, vest: 0x3f6212, pants: 0x57534e, pack: 0xb45309, hair: 0x291d16, skin: 0xd49c79 }, // Khaki survivalist + orange pouch
];

export function createSurvivorModel(variant: number, label: string, mat: MaterialLibrary): {
  group: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  badge: THREE.Sprite;
} {
  const o = SURVIVOR_OUTFITS[Math.abs(variant) % SURVIVOR_OUTFITS.length];
  const group = new THREE.Group();
  addContactShadow(group, mat, 0.78);

  const skinMat = new THREE.MeshStandardMaterial({ color: o.skin, roughness: 0.68, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: o.shirt, roughness: 0.82 });
  const vestMat = new THREE.MeshStandardMaterial({ color: o.vest, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: o.pants, roughness: 0.88 });
  const packMat = new THREE.MeshStandardMaterial({ color: o.pack, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: o.hair, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x261d16, roughness: 0.64, metalness: 0.12 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.62, metalness: 0.16 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 });

  // Articulated legs with thigh, knee pad, calf & laced boot (pivot at hip)
  const legGeo = new THREE.CylinderGeometry(0.122, 0.098, 0.78, 9);
  legGeo.translate(0, -0.38, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.15, 0.82, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.15, 0.82, 0);
  rightLeg.castShadow = true;
  for (const l of [leftLeg, rightLeg]) {
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.08), vestMat);
    knee.position.set(0, -0.38, 0.095);
    l.add(knee);
    const bootUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.092, 0.2, 8), bootMat);
    bootUpper.position.set(0, -0.66, 0);
    l.add(bootUpper);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.31), bootMat);
    bootFoot.position.set(0, -0.76, 0.06);
    bootFoot.castShadow = true;
    l.add(bootFoot);
  }
  group.add(leftLeg, rightLeg);

  // Pelvis / Belt base
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.34), beltMat);
  belt.position.y = 0.85;
  group.add(belt);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), vestMat);
  pouch.position.set(-0.28, 0.83, 0.05);
  group.add(pouch);

  // Upper body pivot group for natural breathing, leaning & combat twists
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.88, 0);
  group.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.68, 10), shirtMat);
  torso.scale.set(1.12, 1, 0.72);
  torso.position.y = 0.36;
  torso.castShadow = true;
  torsoGroup.add(torso);

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.285, 0.54, 10), vestMat);
  vest.scale.set(1.13, 1, 0.76);
  vest.position.y = 0.39;
  vest.castShadow = true;
  torsoGroup.add(vest);

  // Cross-chest strap & collar
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.44), beltMat);
  strap.position.set(0.02, 0.38, 0.02);
  strap.rotation.z = -0.45;
  torsoGroup.add(strap);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 8), shirtMat);
  collar.position.set(0, 0.71, 0);
  torsoGroup.add(collar);

  // Detailed expedition backpack + bedroll + canteen
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.25), packMat);
  pack.position.set(0, 0.39, -0.3);
  pack.castShadow = true;
  torsoGroup.add(pack);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.52, 8), mat.mossStone);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.68, -0.29);
  torsoGroup.add(bedroll);

  // Articulated Head Group with neck, sculpted nose, ears, eyes, brows & layered hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.105, 0.14, 8), skinMat);
  neck.position.y = 0.05;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 12, 10), skinMat);
  head.scale.set(0.92, 1.07, 1.0);
  head.position.y = 0.25;
  head.castShadow = true;
  headGroup.add(head);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 5), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.23, 0.23);
  headGroup.add(nose);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), skinMat);
    ear.position.set(sx * 0.21, 0.24, -0.01);
    headGroup.add(ear);
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), eyeWhiteMat);
    eyeW.position.set(sx * 0.075, 0.28, 0.195);
    headGroup.add(eyeW);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), pupilMat);
    pupil.position.set(sx * 0.075, 0.28, 0.222);
    headGroup.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.03), hairMat);
    brow.position.set(sx * 0.075, 0.33, 0.2);
    brow.rotation.z = sx * -0.08;
    headGroup.add(brow);
  }

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.238, 10, 8), hairMat);
  hair.scale.set(0.96, 0.72, 1.04);
  hair.position.set(0, 0.35, -0.035);
  headGroup.add(hair);

  // Articulated Arms attached to torsoGroup (upper sleeve, elbow, rolled forearm, hand)
  const makeArm = (sx: number) => {
    const a = new THREE.Group();
    a.position.set(sx * 0.39, 0.62, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), shirtMat);
    a.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.3, 8), shirtMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    a.add(upper);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.28, 8), skinMat);
    forearm.position.set(0, -0.4, 0.02);
    forearm.rotation.x = -0.14;
    forearm.castShadow = true;
    a.add(forearm);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.06, 7), beltMat);
    wrist.position.set(0, -0.5, 0.035);
    a.add(wrist);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 7, 6), skinMat);
    hand.position.set(0, -0.57, 0.045);
    a.add(hand);
    torsoGroup.add(a);
    return a;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Floating Name & Role Sprite Badge
  const badgeTex = makeSignSprite(label, 'rgba(15,23,42,0.78)', '#86efac', 256, 52);
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex, transparent: true }));
  badge.scale.set(2.3, 0.48, 1);
  badge.position.y = 2.48;
  group.add(badge);

  return { group, torsoGroup, headGroup, leftLeg, rightLeg, leftArm, rightArm, badge };
}

export function createZombieModel(kind: ZombieKind, mat: MaterialLibrary): {
  group: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  hpBarFill: THREE.Mesh;
} {
  const group = new THREE.Group();
  const s = kind === 'boss' ? 1.65 : kind === 'strong' ? 1.32 : kind === 'fast' ? 0.96 : 1.05;
  addContactShadow(group, mat, 0.85 * s);

  const skinCol = kind === 'boss' ? 0x454f3e : kind === 'night' ? 0x2f3e46 : kind === 'fast' ? 0x6b7c59 : kind === 'strong' ? 0x4a5d3b : 0x5c7250;
  const clothCol = kind === 'boss' ? 0x3f1d1d : kind === 'night' ? 0x1e293b : kind === 'strong' ? 0x3b2f2f : 0x44403c;
  const eyeCol = kind === 'boss' ? 0xef4444 : kind === 'night' ? 0x38bdf8 : kind === 'fast' ? 0xfacc15 : 0xa3e635;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.86 });
  const clothMat = new THREE.MeshStandardMaterial({ color: clothCol, roughness: 0.92 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: eyeCol, emissive: new THREE.Color(eyeCol), emissiveIntensity: 2.0 });

  const legGeo = new THREE.CapsuleGeometry(0.105, 0.56, 6, 10);
  legGeo.translate(0, -0.38, 0);
  const leftLeg = new THREE.Mesh(legGeo, clothMat);
  leftLeg.position.set(-0.17, 0.8, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, clothMat);
  rightLeg.position.set(0.17, 0.8, 0);
  rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.84, 0);
  torsoGroup.rotation.x = kind === 'fast' ? 0.34 : 0.16;
  group.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(kind === 'strong' || kind === 'boss' ? 0.34 : 0.25, 0.38, 8, 12), clothMat);
  torso.scale.set(1.22, 1, 0.82);
  torso.position.set(0, 0.4, 0.04);
  torso.castShadow = true;
  torsoGroup.add(torso);

  // Mutation spikes on Strong & Boss Zombies
  if (kind === 'boss' || kind === 'strong') {
    for (const sx of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.56, 8), kind === 'boss' ? eyeMat : mat.stone);
      spike.position.set(sx * 0.46, 0.78, 0.02);
      spike.rotation.z = sx * -0.6;
      torsoGroup.add(spike);
    }
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.1);
  torsoGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 12), skinMat);
  head.scale.set(0.95, 1.06, 1.04);
  head.position.set(0, 0.2, 0);
  head.castShadow = true;
  headGroup.add(head);

  // Sculpted rounded jaw & glowing round eyes
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skinMat);
  jaw.scale.set(0.95, 0.65, 0.9);
  jaw.position.set(0, 0.05, 0.11);
  headGroup.add(jaw);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
    eye.position.set(sx * 0.09, 0.24, 0.21);
    headGroup.add(eye);
  }

  const makeArm = (sx: number) => {
    const arm = new THREE.Group();
    arm.position.set(sx * (kind === 'strong' || kind === 'boss' ? 0.52 : 0.39), 0.64, 0.06);
    arm.rotation.x = -1.25;
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.48, 6, 10), skinMat);
    mesh.position.y = -0.32;
    mesh.castShadow = true;
    arm.add(mesh);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 8), skinMat);
    claw.scale.set(0.95, 1.15, 0.72);
    claw.position.y = -0.66;
    arm.add(claw);
    torsoGroup.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Floating HP bar
  const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.14), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
  hpBg.position.y = 2.48;
  group.add(hpBg);
  const hpBarFill = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.1), new THREE.MeshBasicMaterial({ color: kind === 'boss' ? 0xdc2626 : 0x84cc16, side: THREE.DoubleSide }));
  hpBarFill.position.set(0, 2.48, 0.01);
  group.add(hpBarFill);

  group.scale.setScalar(s);
  return { group, torsoGroup, headGroup, leftLeg, rightLeg, leftArm, rightArm, hpBarFill };
}

export function createJungleTree(mat: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x1d4d25, map: mat.pine.map, roughness: 0.88 });
  const leafBright = new THREE.MeshStandardMaterial({ color: 0x3b7a38, map: mat.pine.map, roughness: 0.84 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.22, 12.2, 10), mat.bark);
  trunk.position.y = 5.8;
  trunk.castShadow = true;
  g.add(trunk);
  // Deep exposed buttress roots (বড় গাছের শিকড়)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const root = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.8, 2.4), mat.bark);
    root.position.set(Math.cos(a) * 1.35, 0.85, Math.sin(a) * 1.35);
    root.rotation.y = -a + Math.PI / 2;
    root.rotation.x = 0.62;
    root.castShadow = true;
    g.add(root);
  }
  // Major upper branches
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 4.4, 7), mat.bark);
    branch.position.set(Math.cos(a) * 1.85, 9.6, Math.sin(a) * 1.85);
    branch.rotation.z = -Math.cos(a) * 0.65;
    branch.rotation.x = Math.sin(a) * 0.65;
    g.add(branch);
  }
  // Rich multi-tiered jungle umbrella canopy
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2 + (i % 2) * 0.85, 1), i % 2 === 0 ? leafDark : leafBright);
    puff.scale.set(1.28, 0.56, 1.24);
    puff.position.set(Math.cos(a) * 2.8, 11.4 + (i % 2) * 1.2, Math.sin(a) * 2.8);
    puff.castShadow = true;
    g.add(puff);
  }
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(3.9, 1), leafBright);
  crown.scale.set(1.32, 0.62, 1.32);
  crown.position.y = 13.0;
  g.add(crown);
  // Hanging jungle vines
  for (let i = 0; i < 4; i++) {
    const a = i * 1.65;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.2, 4), mat.bamboo);
    vine.position.set(Math.cos(a) * 3.2, 7.6, Math.sin(a) * 3.2);
    g.add(vine);
  }
  // Perched jungle birds sitting on the lower limbs
  const bird1 = createPerchedBird(0xfacc15);
  bird1.position.set(2.4, 9.4, 0.6);
  g.add(bird1);
  const bird2 = createPerchedBird(0x38bdf8);
  bird2.position.set(-2.1, 10.1, -0.8);
  bird2.rotation.y = 2.1;
  g.add(bird2);

  g.scale.setScalar(scale * 1.15);
  return g;
}

export function createAbandonedHospital(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9 });
  const weathered = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 });
  const winGlass = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.6 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: new THREE.Color(0x991b1b), emissiveIntensity: 0.45 });

  // Main 2-story concrete block + deep underground foundation
  addFoundationSkirt(g, 20.6, 12.6, weathered, 4.0);
  addFoundationSkirt(g, 8.6, 9.6, weathered, 4.0);
  const base = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 12), concrete);
  base.position.y = 5;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(20.6, 1.1, 12.6), weathered);
  parapet.position.y = 10.3;
  g.add(parapet);

  // Side emergency wing + ambulance canopy
  const wing = new THREE.Mesh(new THREE.BoxGeometry(8, 6.5, 9), weathered);
  wing.position.set(13, 3.25, 0);
  wing.castShadow = true;
  g.add(wing);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(7, 0.45, 5), concrete);
  canopy.position.set(0, 4.2, 8.2);
  g.add(canopy);
  for (const sx of [-2.8, 2.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.2, 6), mat.iron);
    col.position.set(sx, 2.1, 10.2);
    g.add(col);
  }

  // Red Cross emblem on roof & entrance
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.2, 0.4), redMat);
  crossV.position.set(0, 8.2, 6.1);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 0.4), redMat);
  crossH.position.set(0, 8.2, 6.1);
  g.add(crossV, crossH);

  // Broken dark window grid
  for (let row = 0; row < 2; row++) {
    for (let col = -3; col <= 3; col++) {
      if (row === 0 && Math.abs(col) <= 0.5) continue;
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 0.18), winGlass);
      w.position.set(col * 2.6, 3.2 + row * 3.8, 6.02);
      g.add(w);
    }
  }

  const signTex = makeSignSprite('HOSPITAL · হাসপাতাল', '#7f1d1d', '#fef2f2', 320, 64);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.4), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 5.1, 10.75);
  g.add(sign);

  return g;
}

export function createResearchLab(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const whitePanel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.52, metalness: 0.25 });
  const bioGlow = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: new THREE.Color(0x0891b2), emissiveIntensity: 1.5, transparent: true, opacity: 0.72 });

  addFoundationSkirt(g, 16.6, 13.6, hull, 4.0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 13), whitePanel);
  body.position.y = 3.5;
  body.castShadow = true;
  g.add(body);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.8, 13.6), hull);
  roofTrim.position.y = 7.2;
  g.add(roofTrim);

  // Glowing Bio-Dome containment roof
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), bioGlow);
  dome.position.y = 7.4;
  g.add(dome);

  // Communications Satellite Dish
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.5, 6), mat.iron);
  mast.position.set(6, 9.4, -3.5);
  g.add(mast);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.7, 10), whitePanel);
  dish.rotation.x = Math.PI * 0.72;
  dish.position.set(6, 11.4, -3.2);
  g.add(dish);

  // Front airlock door frame
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 0.8), hull);
  doorFrame.position.set(0, 1.8, 6.7);
  g.add(doorFrame);
  const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.8, 0.2), bioGlow);
  doorGlow.position.set(0, 1.6, 7.15);
  g.add(doorGlow);

  const signTex = makeSignSprite('BIO LAB 04 · গবেষণাগার', '#0f172a', '#67e8f9', 320, 64);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.3), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 5.2, 6.6);
  g.add(sign);

  return g;
}

export function createMilitaryCamp(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x4d5d3b, roughness: 0.92, side: THREE.DoubleSide });
  const sandbagMat = new THREE.MeshStandardMaterial({ color: 0xb7a07a, roughness: 0.96 });
  const helipadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 });

  // 2 Olive Military Canvas Tents + deep compacted foundation
  addFoundationSkirt(g, 28, 28, mat.stone, 3.2);
  for (const [tx, tz, rot] of [[-7, -4, 0.2], [7, -5, -0.35]] as [number, number, number][]) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4.2, 4), canvasMat);
    tent.rotation.y = Math.PI / 4 + rot;
    tent.scale.set(1.25, 1, 1.6);
    tent.position.set(tx, 2.1, tz);
    tent.castShadow = true;
    g.add(tent);
  }

  // Helipad circle
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.25, 16), helipadMat);
  pad.position.set(0, 0.12, 8);
  g.add(pad);
  const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 4.2), mat.gold);
  hBar1.position.set(-1.3, 0.26, 8);
  const hBar2 = hBar1.clone(); hBar2.position.x = 1.3;
  const hCross = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.6), mat.gold);
  hCross.position.set(0, 0.26, 8);
  g.add(hBar1, hBar2, hCross);

  // Sandbag barricades & Watchtower
  for (let i = -3; i <= 3; i++) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 0.9), sandbagMat);
    bag.position.set(i * 1.9, 0.45, 14.5);
    g.add(bag);
  }
  const tower = createWatchtower(mat);
  tower.position.set(-11, 0, 8);
  g.add(tower);

  // Supply crates
  for (const [cx, cz] of [[10, 6], [11.5, 7], [9.5, 7.6]] as [number, number][]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), mat.darkWood);
    crate.position.set(cx, 0.55, cz);
    crate.castShadow = true;
    g.add(crate);
  }

  return g;
}

export function createAbandonedVehicle(kind: 'suv' | 'truck' | 'van' | 'sedan', mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const colors = { suv: 0x3b4d3f, truck: 0x7c3e2e, van: 0xcbd5e1, sedan: 0x475569 };
  const bodyMat = new THREE.MeshStandardMaterial({ color: colors[kind], roughness: 0.72, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.8 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.95 });

  const len = kind === 'van' ? 4.8 : kind === 'truck' ? 5.2 : 4.2;
  const hgt = kind === 'van' ? 2.1 : kind === 'suv' ? 1.85 : 1.45;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, len), bodyMat);
  chassis.position.y = 0.85;
  chassis.castShadow = true;
  g.add(chassis);

  const cabLen = kind === 'truck' ? 2.0 : len * 0.65;
  const cabZ = kind === 'truck' ? 0.6 : -0.1;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, hgt - 0.7, cabLen), bodyMat);
  cab.position.set(0, 1.25 + (hgt - 1.25) * 0.5, cabZ);
  cab.castShadow = true;
  g.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, cabLen + 0.06), glassMat);
  windshield.position.set(0, 1.56, cabZ);
  g.add(windshield);

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.32, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1.05, 1.05]) {
    for (const sz of [-len * 0.32, len * 0.32]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(sx, 0.45, sz);
      g.add(w);
    }
  }

  // Headlights & roof rack
  for (const sx of [-0.65, 0.65]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), mat.glowAmber);
    hl.position.set(sx, 0.9, len * 0.5 + 0.02);
    g.add(hl);
  }
  return g;
}

export function createUndergroundHatch(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 4.4), mat.stone);
  frame.position.y = 0.25;
  g.add(frame);
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 3.4), mat.iron);
  hatch.position.set(0, 0.62, -0.35);
  hatch.rotation.x = -0.35; // ajar glowing bunker entrance
  g.add(hatch);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.54;
  g.add(glow);
  const signTex = makeSignSprite('BUNKER · বাঙ্কার', '#451a03', '#fde68a', 256, 56);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.78), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 2.2, -1.8);
  g.add(sign);
  return g;
}

export function createSwampReeds(mat: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.9 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.95 });
  for (let i = 0; i < 6; i++) {
    const ox = (Math.random() - 0.5) * 1.4;
    const oz = (Math.random() - 0.5) * 1.4;
    const h = 1.6 + Math.random() * 1.4;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, h, 4), reedMat);
    stalk.position.set(ox, h * 0.5, oz);
    stalk.rotation.z = (Math.random() - 0.5) * 0.22;
    g.add(stalk);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 5), tipMat);
    tip.position.set(ox, h - 0.2, oz);
    g.add(tip);
  }
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 8), mat.bamboo);
  pad.position.y = 0.05;
  g.add(pad);
  return g;
}


