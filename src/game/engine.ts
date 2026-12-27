import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { generateNextAiMission, type AiMission } from './aiMissions';
import { PlayerAnimator, type LocomotionState } from './animator';
import { SoundEngine, type FootstepSurface } from './audio';
import { BUILD_PIECES, ITEMS, NPC_DATA, QUESTS, RECIPES, parseWorldCommand } from './data';
import {
  ABANDONED_VEHICLES,
  BRIDGE_SPOTS,
  CAVE_ENTRANCE,
  HALF_WORLD_X,
  HALF_WORLD_Z,
  INITIAL_CLUE_SPOTS,
  JUNGLE_LANDMARKS,
  OUTER_ISLANDS,
  SEA_LEVEL,
  SECTORS_40,
  TREASURE_CHESTS,
  WORLD_DEPTH,
  WORLD_WIDTH,
  distToRiver,
  distToRoad,
  getSectorAt,
  getZoneAt,
  groundHeightAt,
  isOnBridge,
  isSwampAt,
  isWaterAt,
  walkableHeightAt,
} from './mapData';
import {
  createAbandonedHospital,
  createAbandonedVehicle,
  createAnimalModel,
  createBoat,
  createBridge,
  createBuildMesh,
  createCaveEntrance,
  createEnemyModel,
  createFallenLog,
  createJapaneseCottage,
  createJungleTree,
  createLighthouse,
  createMaterials,
  createMilitaryCamp,
  createNpcModel,
  createPagoda,
  createPlayerModel,
  createResearchLab,
  createSwampBoardwalk,
  createSwampReeds,
  createToriiGate,
  createTreeModel,
  createUndergroundHatch,
  createWatchtower,
  createWaterfallGorge,
  type MaterialLibrary,
} from './models';
import {
  createInitialSurvivors,
  createInitialZombies,
  exportObjectToGlb,
  loadGlbCharacterFile,
  updateSurvivorsAI,
  updateZombiesAI,
  type SurvivorAgent,
  type ZombieAgent,
} from './worldAI';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type {
  AnimalKind,
  BuildMaterialTier,
  BuildPieceType,
  CropPlotState,
  CustomSpawn,
  EnemyKind,
  FishingState,
  GameSnapshot,
  GraphicsQuality,
  InteractPrompt,
  InventorySlot,
  Language,
  MinimapEntity,
  NpcKind,
  PlacedBuild,
  PlayerStats,
  SaveData,
  SeasonType,
  SpawnablePropType,
  WeatherType,
} from './types';

const SAVE_KEY = 'japanese_island_survival_v2';

// Scratch objects to avoid per-frame allocations
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface ResourceNode {
  id: string;
  kind: 'tree_pine' | 'tree_sakura' | 'tree_maple' | 'bamboo' | 'stone' | 'iron' | 'crystal' | 'berry';
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  regrowDay: number;
  mesh?: THREE.Object3D;
  instIdx?: number;
  instGroup?: 'pine' | 'sakura' | 'maple' | 'bamboo' | 'rock' | 'crystal';
}

interface AnimalEntity {
  id: string;
  kind: AnimalKind;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'wander' | 'flee' | 'chase' | 'graze';
  timer: number;
  productCooldown: number;
  group: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Group;
  alive: boolean;
  respawnDay: number;
}

interface EnemyEntity {
  id: string;
  kind: EnemyKind;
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
  state: 'patrol' | 'chase' | 'attack' | 'return';
  attackTimer: number;
  group: THREE.Group;
  weaponArm: THREE.Group;
  hpBarFill: THREE.Mesh;
  alive: boolean;
}

interface NpcEntity {
  kind: NpcKind;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
}

interface BoatEntity {
  id: string;
  x: number;
  z: number;
  yaw: number;
  group: THREE.Group;
  isEscapeShip?: boolean;
}

interface Projectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromPlayer: boolean;
  damage: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  rotSpeed: number;
}

interface FallingTree {
  group: THREE.Group;
  angle: number;
  angVel: number;
  fallDir: number;
  x: number;
  y: number;
  z: number;
  kind: 'tree_pine' | 'tree_sakura' | 'tree_maple' | 'bamboo';
  settled: boolean;
  ttl: number;
}

interface DroppedPickup {
  mesh: THREE.Mesh;
  itemId: string;
  count: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}

interface WaterRipple {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface GrassNode {
  idx: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  phase: number;
  cut: boolean;
  regrowDay: number;
  currentScale: number;
}

interface TreeBaseTransform {
  x: number;
  y: number;
  z: number;
  s: number;
  sy: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

export class GameEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: GameSnapshot) => void;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private mats!: MaterialLibrary;
  private sound = new SoundEngine();

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private snapTimer = 0;
  private saveTimer = 0;

  // Lighting & Sky
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private waterMesh!: THREE.Mesh;
  private waterGeo!: THREE.PlaneGeometry;
  private waterShaderMat?: THREE.ShaderMaterial;
  private footprintInst?: THREE.InstancedMesh;
  private footprints: { x: number; y: number; z: number; yaw: number; age: number; maxAge: number; active: boolean }[] = [];
  private footprintCursor = 0;
  private footprintLeft = true;
  private lastFootX = 0;
  private lastFootZ = 148;
  private smokePool: { sprite: THREE.Sprite; vx: number; vy: number; vz: number; age: number; maxAge: number; baseScale: number }[] = [];
  private smokeAccum = 0;
  private propGlbMixers: THREE.AnimationMixer[] = [];
  private skyFlock: { grp: THREE.Group; lw: THREE.Mesh; rw: THREE.Mesh; cx: number; cz: number; radius: number; alt: number; speed: number; angle: number; phase: number }[] = [];
  private fireflyPoints?: THREE.Points;
  private fireflyBase: { x: number; y: number; z: number; phase: number; amp: number }[] = [];
  private sunRayMeshes: { mesh: THREE.Mesh; baseOpacity: number; phase: number; ox: number; oz: number }[] = [];
  private lighthouseBeams: THREE.Group[] = [];
  private lanternLights: THREE.PointLight[] = [];

  // Particles
  private weatherPoints!: THREE.Points;
  private weatherGeo!: THREE.BufferGeometry;
  private weatherMat!: THREE.PointsMaterial;
  private weatherCount = 1200;
  private petalPoints!: THREE.Points;
  private petalGeo!: THREE.BufferGeometry;
  private petalMat!: THREE.PointsMaterial;
  private lightningFlash = 0;
  private rainRippleAccum = 0;
  private waterfallFallTex?: THREE.Texture;
  private waterfallFoam: THREE.Mesh[] = [];
  private slashArcs: { mesh: THREE.Mesh; age: number; maxAge: number; dir: number }[] = [];
  private slashGeo = new THREE.TorusGeometry(1.85, 0.14, 5, 16, Math.PI * 0.85);
  private buildGrid: THREE.GridHelper | null = null;
  private jumpingFish: { mesh: THREE.Group; t: number; start: THREE.Vector3; end: THREE.Vector3 }[] = [];
  private lightningBolt: THREE.Line | null = null;
  private lightningBoltTtl = 0;

  // Player & Animator
  private playerModel!: ReturnType<typeof createPlayerModel>;
  private animator!: PlayerAnimator;
  private px = 0;
  private py = 2;
  private pz = 148;
  private pyaw = Math.PI;
  private pvy = 0;
  private onGround = true;
  private rollTimer = 0;
  private walkPhase = 0;
  private invulnTimer = 0;
  private stepAccum = 0;
  private sleepPoseTimer = 0;
  private lastWaterRippleTime = 0;

  // Multi-touch Camera
  private camYaw = 0;
  private camPitch = 0.42;
  private camDist = 14.5;
  private camPos = new THREE.Vector3(0, 12, 165);
  private camLook = new THREE.Vector3(0, 4, 148);
  private activePointers = new Map<number, { x: number; y: number }>();
  private prevPinchDist = 0;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private sprintHeld = false;
  private shieldHeld = false;
  private crouchHeld = false;
  private sitHeld = false;

  // World collections
  private resources: ResourceNode[] = [];
  private treeBaseMats = new Map<string, TreeBaseTransform>();
  private shakeTimers = new Map<string, number>();
  private pineInst?: THREE.InstancedMesh;
  private pineTrunkInst?: THREE.InstancedMesh;
  private sakuraInst?: THREE.InstancedMesh;
  private sakuraTrunkInst?: THREE.InstancedMesh;
  private mapleInst?: THREE.InstancedMesh;
  private mapleTrunkInst?: THREE.InstancedMesh;
  private bambooInst?: THREE.InstancedMesh;
  private rockInst?: THREE.InstancedMesh;
  private grassInst?: THREE.InstancedMesh;
  private grassNodes: GrassNode[] = [];
  private crystalNodes: THREE.Mesh[] = [];
  private animals: AnimalEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private npcs: NpcEntity[] = [];
  private boats: BoatEntity[] = [];
  private escapeShipPartsGroup: THREE.Group[] = [];
  private clueMeshes = new Map<string, THREE.Group>();
  private chestMeshes = new Map<string, THREE.Group>();
  private buildMeshes = new Map<string, THREE.Group>();
  private customSpawnGroup = new THREE.Group();
  private buildGhost: THREE.Group | null = null;
  private projectiles: Projectile[] = [];
  private cropMeshes = new Map<string, THREE.Group>();

  // Turn 2 VFX Pools
  private particles: BurstParticle[] = [];
  private particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  private fallingTrees: FallingTree[] = [];
  private droppedPickups: DroppedPickup[] = [];
  private pickupGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  private ripples: WaterRipple[] = [];
  private rippleGeo = new THREE.RingGeometry(0.32, 0.5, 16);

  // Fishing bobber & line visuals
  private bobberGroup?: THREE.Group;
  private fishingLine?: THREE.Line;
  private fishingLineGeo?: THREE.BufferGeometry;
  private bobberPos = new THREE.Vector3();
  private bobberTarget = new THREE.Vector3();
  private fishingRippleAccum = 0;

  // Gameplay State
  private started = false;
  private paused = false;
  private victory = false;
  private gameOver = false;
  private stats: PlayerStats = {
    hp: 100, maxHp: 100, hunger: 90, water: 85, energy: 95, sleep: 92, temperature: 72,
    level: 1, xp: 0, nextXp: 100, defense: 0, coins: 20,
  };
  private day = 1;
  private timeOfDay = 0.36; // Synced to real Bangladesh time (Asia/Dhaka)
  private season: SeasonType = 'spring';
  private weather: WeatherType = 'sunny';
  private graphics: GraphicsQuality = 'medium';
  private soundEnabled = true;
  private musicEnabled = true;
  private timeSpeed = 1;
  private language: Language = 'bn';
  private inBoat = false;
  private activeBoatId: string | null = null;
  private isSwimming = false;
  private isSprinting = false;

  // Inventory & Progression (Hardcore minimal starter kit: no freebies!)
  private hotbar: (InventorySlot | null)[] = [
    { itemId: 'wood_axe', count: 1, durability: 50 },
    { itemId: 'water_flask', count: 1 },
    null,
    null,
    null,
  ];
  private selectedSlot = 0;
  private bag: (InventorySlot | null)[] = Array.from({ length: 20 }, () => null);
  private chest: (InventorySlot | null)[] = Array.from({ length: 20 }, () => null);
  private builds: PlacedBuild[] = [];
  private customSpawns: CustomSpawn[] = [];
  private crops: CropPlotState[] = [];
  private collectedClueIds: string[] = [];
  private openedChestIds: string[] = [];
  private bossDefeated = false;
  private activeQuestIndex = 0;
  private questProgress = 0;
  private discoveredZones: string[] = ['beach'];
  private shipPartsDone = 0;
  private lastRaidDay = 0;

  // Building Mode
  private buildMode = false;
  private selectedBuildType: BuildPieceType = 'wall';
  private selectedBuildTier: BuildMaterialTier = 'wood';
  private buildRotation = 0;
  private buildDemolish = false;

  // Fishing & Dialog & Toasts
  private fishing: FishingState = { active: false, phase: 'casting', progress: 0 };
  private fishingTimer = 0;
  private activeNpc: GameSnapshot['activeNpc'] = null;
  private interactPrompt: InteractPrompt | null = null;
  private toasts: { id: number; text: string; tone?: 'info' | 'good' | 'warn'; ttl: number }[] = [];
  private toastSeq = 1;

  // Jungle Zombie Survival Expansion State
  private survivors: SurvivorAgent[] = [];
  private zombies: ZombieAgent[] = [];
  private zombiesDefeated = 0;
  private lootedVehicleIds: string[] = [];
  private companionId: string | null = null;
  private customGlbGroup: THREE.Group | null = null;
  private customGlbMixer: THREE.AnimationMixer | null = null;
  private customGlbLoaded = false;
  private jungleCanopies: THREE.Group[] = [];
  private fernInst?: THREE.InstancedMesh;
  private outerTreeInst?: THREE.InstancedMesh;
  private outerTrunkInst?: THREE.InstancedMesh;
  private perchedBirds: { obj: THREE.Object3D; baseY: number; baseRotY: number; phase: number }[] = [];
  private fallingLogs: THREE.Group[] = [];
  private leafInst?: THREE.InstancedMesh;
  private leafData: { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; phase: number; s: number }[] = [];
  private insectPoints?: THREE.Points;
  private insectBasePos: { x: number; y: number; z: number; phase: number; amp: number }[] = [];
  private waypoint: { x: number; z: number } | null = null;
  private waypointBeacon: THREE.Group | null = null;
  private missionBeacon: THREE.Group | null = null;
  private aiMission!: AiMission;
  private missionsCompletedCount = 0;
  private suppressMissionGather = false;
  private cameraInvertY = false;
  private cloudMeshes: { grp: THREE.Group; speed: number }[] = [];
  private starPoints?: THREE.Points;
  private dustAccum = 0;
  private circleColliders: { x: number; z: number; r: number; maxY: number }[] = [];
  private boxColliders: { x: number; z: number; hw: number; hd: number; rot: number; maxY: number }[] = [];
  private addCircleCollider(x: number, z: number, r: number, maxY = 120) {
    this.circleColliders.push({ x, z, r, maxY });
  }
  private addBoxCollider(x: number, z: number, w: number, d: number, rot = 0, maxY = 120) {
    this.boxColliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, rot, maxY });
  }

  private loopStarted = false;
  private isReady = false;

  constructor(container: HTMLElement, onSnapshot: (snap: GameSnapshot) => void, deferInit = false) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.detectSoftwareGl();
    this.initSeedInventory();
    this.rippleGeo.rotateX(-Math.PI / 2);
    if (!deferInit) {
      this.initSync();
    }
  }

  private initSync() {
    this.initScene();
    this.initTerrain();
    this.initOuterContinent();
    this.initWater();
    this.initWorldLandmarks();
    this.initJungleWorld();
    this.initInstancedNature();
    this.initGrassField();
    this.initFarmPlots();
    this.initAnimals();
    this.initEnemies();
    this.initNpcs();
    this.initBoats();
    this.initWeatherParticles();
    this.aiMission = generateNextAiMission(1, this.px, this.pz, this.stats.level);
    this.initAmbientLife();
    this.initSkyRealism();
    this.initFootprints();
    this.initSmokePool();
    this.initWorldRealismExtras();
    this.initFishingVisuals();
    this.initPlayer();
    this.loadGame(true);
    this.timeOfDay = this.getBangladeshTimeOfDay();
    this.updateMissionBeaconPos();
    this.animator.setHeldItem(this.hotbar[this.selectedSlot]?.itemId || null, true);
    this.updateSeasonVisuals();
    this.attachEvents();
    this.isReady = true;
    this.pushSnapshot();
    this.lastTime = performance.now();
    this.startLoop();
  }

  public async initAsync(onProgress: (pct: number, labelBn: string, labelEn: string) => void) {
    const tick = () => new Promise<void>((r) => window.setTimeout(r, 24));

    onProgress(8, '3D ইঞ্জিন ও PBR টেক্সচার তৈরি হচ্ছে...', 'Initializing 3D Engine & PBR Textures...');
    await tick();
    if (this.disposed) return;
    this.initScene();

    onProgress(22, '৪০-অঞ্চলের বিশাল ম্যাপ ও পাহাড় তৈরি হচ্ছে...', 'Generating 40-Region Open World Terrain...');
    await tick();
    if (this.disposed) return;
    this.initTerrain();
    this.initOuterContinent();

    onProgress(36, 'GLSL সাগরের পানি ও ঢেউ তৈরি হচ্ছে...', 'Building Custom GLSL Ocean Water Shader...');
    await tick();
    if (this.disposed) return;
    this.initWater();

    onProgress(49, 'জাপানি গ্রাম, মন্দির ও বাঙ্কার তৈরি হচ্ছে...', 'Constructing Village, Temple & Landmarks...');
    await tick();
    if (this.disposed) return;
    this.initWorldLandmarks();
    this.initJungleWorld();

    onProgress(63, 'ঘন জঙ্গল, গাছপালা ও ঘাস সাজানো হচ্ছে...', 'Populating Dense Jungle, Trees & Grass...');
    await tick();
    if (this.disposed) return;
    this.initInstancedNature();
    this.initGrassField();
    this.initFarmPlots();

    onProgress(76, 'পশুপাখি, ১৬ জন সঙ্গী ও জম্বি আসছে...', 'Spawning Wildlife, Survivors & Zombies...');
    await tick();
    if (this.disposed) return;
    this.initAnimals();
    this.initEnemies();
    this.initNpcs();
    this.initBoats();

    onProgress(86, 'আবহাওয়া, মেঘ, ধোঁয়া ও পায়ের ছাপ যুক্ত হচ্ছে...', 'Initializing Weather, Smoke & Footprints...');
    await tick();
    if (this.disposed) return;
    this.initWeatherParticles();
    this.aiMission = generateNextAiMission(1, this.px, this.pz, this.stats.level);
    this.initAmbientLife();
    this.initSkyRealism();
    this.initFootprints();
    this.initSmokePool();
    this.initWorldRealismExtras();
    this.initFishingVisuals();

    onProgress(95, 'প্লেয়ার মডেল ও সেভ ডেটা লোড হচ্ছে...', 'Loading Player Rig & Save Data...');
    await tick();
    if (this.disposed) return;
    this.initPlayer();
    this.loadGame(true);
    this.timeOfDay = this.getBangladeshTimeOfDay();
    this.updateMissionBeaconPos();
    this.animator.setHeldItem(this.hotbar[this.selectedSlot]?.itemId || null, true);
    this.updateSeasonVisuals();
    this.attachEvents();
    this.isReady = true;
    this.pushSnapshot();

    onProgress(100, 'প্রস্তুত! প্রবেশ করতে বোতামে ট্যাপ করো', 'Ready! Tap Enter World to begin');
  }

  private detectSoftwareGl() {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) {
        this.isSoftwareGl = true;
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.isSoftwareGl = true;
    }
  }

  private initSeedInventory() {
    // Hardcore survival start: bag starts completely empty!
    // Player begins with only a basic Wood Axe and 1 Water Flask in hotbar.
    // All wood, stone, seeds, food, tools & weapons must be gathered, crafted, or earned via AI missions.
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88c8f2);
    this.fog = new THREE.FogExp2(0x88c8f2, 0.0038);
    this.scene.fog = this.fog;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.35, 1400);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Mandatory studio environment map via PMREMGenerator + RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createMaterials(this.textures, this.isSoftwareGl);

    // Warm/cool directional key + hemisphere fill rig
    this.hemiLight = new THREE.HemisphereLight(0xbbe1ff, 0x56703c, 0.82);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.65);
    this.sunLight.position.set(80, 120, 60);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 105;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Sun & Moon sky discs
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(14, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffeba0 }),
    );
    this.moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(10, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }),
    );
    this.scene.add(this.sunDisc, this.moonDisc);
    this.scene.add(this.customSpawnGroup);
  }

  private initTerrain() {
    const size = 640;
    const segs = this.isSoftwareGl ? 136 : 164;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = groundHeightAt(x, z);
      pos.setY(i, h);

      // Rich 8-region Open World biome vertex coloring + connected dirt/stone roads
      const rd = distToRiver(x, z);
      const roadInfo = distToRoad(x, z);
      const onRoad = h > SEA_LEVEL + 0.55 && roadInfo.dist < roadInfo.width * 0.58 && !isOnBridge(x, z);
      const nearHosp = Math.hypot(x - 118, z - -58) < 22 || Math.hypot(x - 88, z - -42) < 19;
      const nearLab = Math.hypot(x - 132, z - -116) < 18 || Math.hypot(x - 108, z - -92) < 9;
      const nearMil = Math.hypot(x - -96, z - -118) < 22;
      const nearSwamp = Math.hypot(x - -62, z - 118) < 25;
      const nearJungle = x < -65 && z > -105 && z < 85 && h > 1.8;

      const hE = groundHeightAt(x + 2.6, z);
      const hW = groundHeightAt(x - 2.6, z);
      const hS = groundHeightAt(x, z + 2.6);
      const hN = groundHeightAt(x, z - 2.6);
      const slope = Math.hypot(hE - hW, hS - hN);

      if (h < SEA_LEVEL + 0.25) {
        _color.setHex(nearSwamp ? 0x4b5530 : 0xc8ad72); // swamp mud or wet sand
      } else if (nearHosp) {
        _color.setHex(0x6c7580); // weathered concrete urban apron
      } else if (nearLab) {
        _color.setHex(0x64748b); // research lab tarmac
      } else if (onRoad) {
        const edge = Math.min(1, roadInfo.dist / (roadInfo.width * 0.58));
        _color.setHex(edge < 0.72 ? 0x9c8259 : 0x868a5c); // worn dirt/gravel road
      } else if (h < 1.85) {
        _color.setHex(nearSwamp ? 0x526132 : 0xe5cf92); // swamp bank or beach sand
      } else if (rd < 12.5 && z > -130 && z < 185 && x > -25 && x < 85) {
        _color.setHex(0x9e885b); // riverbank earth
      } else if (h > 27) {
        // Steep snow-peak cliffs show exposed dark slate rock
        _color.setHex(slope > 3.2 ? 0x6b7685 : 0xf4f8fc);
      } else if (h > 17.5 || slope > 2.85) {
        // Real slope-aware cliff rock splatting on steep mountainsides & gorges
        _color.setHex(slope > 4.2 ? 0x59626e : 0x76808a);
      } else if (nearSwamp) {
        _color.setHex(0x4a5e2d); // dark misty swamp grass
      } else if (nearMil) {
        _color.setHex(0x6b7054); // compacted military dirt
      } else if (Math.hypot(x - 80, z - 0) < 34) {
        _color.setHex(0xb4d963); // rice field chartreuse
      } else if (Math.hypot(x - -40, z - -120) < 28) {
        _color.setHex(0x9a8268); // fortress earth
      } else if (Math.hypot(x - 48, z - 72) < 26) {
        _color.setHex(0xbda478); // town plaza dirt
      } else if (nearJungle) {
        _color.setHex(0x3f7f38); // deep tropical jungle canopy floor
      } else {
        _color.setHex(0x6bc047); // lush meadow grass
      }

      // Subtle organic ground mottling so wide slopes never look uniform/flat
      const mottle = Math.sin(x * 0.08) * Math.cos(z * 0.075) * 0.045;
      _color.offsetHSL(0, 0, mottle);

      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.grass,
      normalMap: this.textures.grassNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.92,
      metalness: 0.02,
      flatShading: false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private initOuterContinent() {
    // Seamless 40-region continent surrounding the high-detail core Japanese Island
    const w = WORLD_WIDTH + 400;
    const d = WORLD_DEPTH + 400;
    const segX = this.isSoftwareGl ? 96 : 128;
    const segZ = this.isSoftwareGl ? 60 : 80;
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let h = groundHeightAt(x, z);

      // Depress slightly underneath the high-detail 640×640 inner terrain to prevent any Z-fighting
      const coreDist = Math.max(Math.abs(x), Math.abs(z));
      if (coreDist < 312) {
        const t = THREE.MathUtils.clamp((312 - coreDist) / 48, 0, 1);
        h -= t * 0.65;
      }
      pos.setY(i, h);

      const sec = getSectorAt(x, z);
      if (h < SEA_LEVEL + 0.35) {
        _color.setHex(sec.biome === 'swamp' ? 0x4b5530 : 0xd6ba82);
      } else if (h < 2.2) {
        _color.setHex(sec.biome === 'snow' || sec.biome === 'tundra' ? 0x94a3b8 : 0xe3ca8d);
      } else if (h > 26) {
        _color.setHex(0xeaf2fa);
      } else if (h > 19) {
        _color.setHex(sec.biome === 'volcanic' ? 0x3b3532 : 0x737d87);
      } else {
        _color.setHex(sec.groundHex);
        // Subtle natural ground mottling per vertex
        const n = Math.sin(x * 0.045) * Math.cos(z * 0.041) * 0.05;
        _color.offsetHSL(0, 0, n);
      }
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.grass,
      normalMap: this.textures.grassNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.94,
      metalness: 0.01,
      flatShading: false,
    });
    const outerMesh = new THREE.Mesh(geo, mat);
    outerMesh.receiveShadow = true;
    this.scene.add(outerMesh);

    // Populate the 39 outer sectors with majestic tall instanced regional trees (2 draw calls total!)
    const spots: { x: number; y: number; z: number; s: number; tint: number }[] = [];
    let seed = 40401;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const perSector = this.isSoftwareGl ? 9 : 14;
    for (const sec of SECTORS_40) {
      if (sec.id === 'sec_20') continue; // Core island already has full hand-crafted trees
      let added = 0;
      for (let attempt = 0; attempt < 48 && added < perSector; attempt++) {
        const tx = sec.x + (rand() - 0.5) * 355;
        const tz = sec.z + (rand() - 0.5) * 355;
        if (Math.abs(tx) < 305 && Math.abs(tz) < 305) continue;
        const th = groundHeightAt(tx, tz);
        if (th < 1.85 || th > 25) continue;
        const scale = sec.biome === 'desert' ? 0.85 + rand() * 0.45 : 1.15 + rand() * 1.15;
        spots.push({ x: tx, y: th - 0.25, z: tz, s: scale, tint: sec.treeTint });
        added++;
      }
    }

    if (spots.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.45, 0.82, 9.5, 10);
      trunkGeo.translate(0, 4.75, 0);
      const canopyGeo = new THREE.IcosahedronGeometry(4.6, 2);
      canopyGeo.scale(1.15, 0.88, 1.15);
      canopyGeo.translate(0, 10.6, 0);

      const trunkMat = new THREE.MeshStandardMaterial({ map: this.textures.bark, roughness: 0.92 });
      const canopyMat = new THREE.MeshStandardMaterial({
        map: this.textures.foliage,
        roughness: 0.84,
        flatShading: false,
      });

      this.outerTrunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
      this.outerTreeInst = new THREE.InstancedMesh(canopyGeo, canopyMat, spots.length);
      this.outerTreeInst.receiveShadow = true;

      spots.forEach((p, idx) => {
        _vec3.set(p.x, p.y, p.z);
        _scale.setScalar(p.s);
        _quat.setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0));
        _mat4.compose(_vec3, _quat, _scale);
        this.outerTrunkInst!.setMatrixAt(idx, _mat4);
        this.outerTreeInst!.setMatrixAt(idx, _mat4);
        _color.setHex(p.tint);
        _color.offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.08);
        this.outerTreeInst!.setColorAt(idx, _color);
      });
      this.outerTrunkInst.computeBoundingSphere();
      this.outerTreeInst.computeBoundingSphere();
      this.scene.add(this.outerTrunkInst);
      this.scene.add(this.outerTreeInst);
    }
  }

  private initWater() {
    this.textures.water.repeat.set(42, 32);
    const segX = this.isSoftwareGl ? 72 : 96;
    const segZ = this.isSoftwareGl ? 56 : 72;
    this.waterGeo = new THREE.PlaneGeometry(5200, 3800, segX, segZ);
    this.waterGeo.rotateX(-Math.PI / 2);

    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uSkyColor: { value: new THREE.Color(0x7cc4fa) },
        uSunColor: { value: new THREE.Color(0xfff3d8) },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.45).normalize() },
        uFogColor: { value: new THREE.Color(0x7cc4fa) },
        uFogDensity: { value: 0.0022 },
        uWaterMap: { value: this.textures.water },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        varying vec2 vUv;
        varying float vWaveH;

        void main() {
          vec3 p = position;
          float t = uTime;
          // Three directional swells for rolling ocean feel
          float w1 = sin(p.x * 0.042 + p.z * 0.018 + t * 1.15) * 0.28;
          float w2 = cos(p.x * -0.025 + p.z * 0.055 + t * 0.92) * 0.22;
          float w3 = sin((p.x + p.z) * 0.095 - t * 1.65) * 0.09;
          float h = w1 + w2 + w3;
          p.y += h;
          vWaveH = h;

          // Analytical partial derivatives for smooth wave normals
          float dx = cos(p.x * 0.042 + p.z * 0.018 + t * 1.15) * 0.28 * 0.042
                   - sin(p.x * -0.025 + p.z * 0.055 + t * 0.92) * 0.22 * -0.025
                   + cos((p.x + p.z) * 0.095 - t * 1.65) * 0.09 * 0.095;
          float dz = cos(p.x * 0.042 + p.z * 0.018 + t * 1.15) * 0.28 * 0.018
                   - sin(p.x * -0.025 + p.z * 0.055 + t * 0.92) * 0.22 * 0.055
                   + cos((p.x + p.z) * 0.095 - t * 1.65) * 0.09 * 0.095;
          vec3 nObj = normalize(vec3(-dx, 1.0, -dz));

          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * nObj);
          vUv = uv * vec2(44.0, 32.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSkyColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform sampler2D uWaterMap;

        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        varying vec2 vUv;
        varying float vWaveH;

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          // Blend two opposing scrolling caustic samples
          vec2 uv1 = vUv + vec2(uTime * 0.026, uTime * 0.018);
          vec2 uv2 = vUv * 1.45 - vec2(uTime * 0.02, -uTime * 0.024);
          vec3 t1 = texture2D(uWaterMap, uv1).rgb;
          vec3 t2 = texture2D(uWaterMap, uv2).rgb;
          float ripple = (t1.b + t2.g) * 0.5;

          vec3 N = normalize(vNormalW + vec3((ripple - 0.5) * 0.16, 0.0, (t2.r - 0.5) * 0.16));
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

          vec3 deepCol = vec3(0.03, 0.23, 0.39);
          vec3 shallowCol = vec3(0.09, 0.54, 0.69);
          float crestMix = smoothstep(-0.35, 0.45, vWaveH);
          vec3 waterCol = mix(deepCol, shallowCol, crestMix * 0.72 + ripple * 0.22);

          // Sky reflection via Fresnel
          waterCol = mix(waterCol, uSkyColor * 0.92, clamp(fresnel * 0.85, 0.0, 0.82));

          // Crisp sun / moon specular glint
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N, H), 0.0), 92.0);
          waterCol += uSunColor * spec * 1.35;

          // Subtle animated white crest foam
          float foamMask = smoothstep(0.26, 0.52, vWaveH + (ripple - 0.5) * 0.24);
          waterCol = mix(waterCol, vec3(0.92, 0.96, 1.0), foamMask * 0.52);

          // Match scene FogExp2 seamlessly
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
          waterCol = mix(waterCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

          float alpha = mix(0.84, 0.97, clamp(fresnel + foamMask * 0.4 + fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(waterCol, alpha);
        }
      `,
    });

    this.waterShaderMat = waterMat;
    this.waterMesh = new THREE.Mesh(this.waterGeo, waterMat);
    this.waterMesh.position.y = SEA_LEVEL;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);
  }

  private addPointGlow(x: number, y: number, z: number, color = 0xffb347, dist = 16, intensity = 1.6) {
    if (this.lanternLights.length >= 10) return;
    const pl = new THREE.PointLight(color, intensity, dist, 1.5);
    pl.position.set(x, y, z);
    this.scene.add(pl);
    this.lanternLights.push(pl);
  }

  private initWorldLandmarks() {
    // 1. Starting Beach Torii + Shipwreck
    const startTorii = createToriiGate(this.mats, 1.08);
    startTorii.position.set(0, groundHeightAt(0, 140), 140);
    this.scene.add(startTorii);

    const wreck = createBoat(this.mats, true);
    wreck.scale.setScalar(0.88);
    wreck.rotation.set(0.18, 0.72, -0.26);
    wreck.position.set(-22, SEA_LEVEL + 0.15, 166);
    this.scene.add(wreck);

    // 2. Arched Bridges seated accurately bank-to-bank with stone piers
    for (const b of BRIDGE_SPOTS) {
      const br = createBridge(this.mats, b.style, b.span, b.archHeight);
      br.position.set(b.x, b.baseY, b.z);
      br.rotation.y = b.rotation;
      this.scene.add(br);
    }

    // 3. Old Temple Pagoda & Shrine Gate
    const tY = groundHeightAt(60, -90);
    const pagoda = createPagoda(this.mats, 3);
    pagoda.position.set(60, tY, -90);
    this.scene.add(pagoda);
    this.addBoxCollider(60, -90, 9.2, 9.2, 0, tY + 18);
    const templeGate = createToriiGate(this.mats, 1.05);
    templeGate.position.set(60, groundHeightAt(60, -68), -68);
    this.scene.add(templeGate);
    this.addCircleCollider(56.6, -68, 0.75);
    this.addCircleCollider(63.4, -68, 0.75);
    this.addPointGlow(60, tY + 6, -84, 0xffaa44, 24, 1.8);

    // 4. Japanese Village, Market & Blacksmith Forge (+ exact box colliders)
    const villageLayout: { x: number; z: number; rot: number; v: 'cottage' | 'two_story' | 'blacksmith' | 'market' | 'shed'; w: number; d: number }[] = [
      { x: 48, z: 72, rot: -0.35, v: 'two_story', w: 7.4, d: 6.4 },
      { x: 35, z: 80, rot: 0.2, v: 'market', w: 5.2, d: 3.6 },
      { x: 61, z: 68, rot: -0.5, v: 'market', w: 5.2, d: 3.6 },
      { x: 54, z: 88, rot: 3.1, v: 'blacksmith', w: 6.6, d: 5.2 },
      { x: 108, z: 96, rot: -1.1, v: 'cottage', w: 6.4, d: 5.4 },
      { x: 118, z: 106, rot: -2.2, v: 'cottage', w: 6.4, d: 5.4 },
      { x: 98, z: 108, rot: -0.6, v: 'shed', w: 4.8, d: 4.2 },
    ];
    for (const h of villageLayout) {
      const hy = groundHeightAt(h.x, h.z);
      const mesh = createJapaneseCottage(this.mats, h.v);
      mesh.position.set(h.x, hy, h.z);
      mesh.rotation.y = h.rot;
      this.scene.add(mesh);
      this.addBoxCollider(h.x, h.z, h.w, h.d, h.rot, hy + 8.5);
      if (h.v === 'two_story' || h.v === 'blacksmith') {
        this.addPointGlow(h.x, hy + 3.8, h.z + 2, 0xffb347, 20, 1.5);
      }
    }

    // Wooden Dock / Pier at Fishing Village
    const pier = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 2.2), this.mats.wood);
      plank.position.set(122 + i * 2.2, SEA_LEVEL + 1.0, 114 + i * 1.4);
      plank.rotation.y = -0.58;
      plank.castShadow = true;
      pier.add(plank);
    }
    this.scene.add(pier);

    // 5. Bandit Fortress Watchtowers & Palisade
    const towers: [number, number][] = [[-52, -110], [-28, -110], [-52, -132], [-28, -132]];
    for (const [tx, tz] of towers) {
      const ty = groundHeightAt(tx, tz);
      const wt = createWatchtower(this.mats);
      wt.position.set(tx, ty, tz);
      this.scene.add(wt);
      this.addBoxCollider(tx, tz, 3.6, 3.6, 0, ty + 11);
    }

    // 6. Snow Mountain Cave Entrance & Crystals
    const cave = createCaveEntrance(this.mats);
    cave.position.set(CAVE_ENTRANCE.x, groundHeightAt(CAVE_ENTRANCE.x, CAVE_ENTRANCE.z) - 0.5, CAVE_ENTRANCE.z);
    cave.rotation.y = 0.25;
    this.scene.add(cave);

    // 6b. Sakura Cliff Waterfall Gorge & Rope Bridge
    const gorgeY = Math.max(SEA_LEVEL - 0.1, groundHeightAt(2, -118));
    const gorge = createWaterfallGorge(this.mats, this.textures.water);
    gorge.group.position.set(2, gorgeY, -118);
    gorge.group.rotation.y = 0.08;
    this.scene.add(gorge.group);
    if (gorge.fallSheets[0]?.userData?.fallTex) {
      this.waterfallFallTex = gorge.fallSheets[0].userData.fallTex as THREE.Texture;
    }
    this.waterfallFoam = gorge.foamRings;

    // 6c. Jungle Lake Waterfall cascade feeding from northwest ridge into jungle_lake (-136, -86)
    const jFallY = Math.max(SEA_LEVEL, groundHeightAt(-146, -98));
    const jFallSheet = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 13.5),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      }),
    );
    jFallSheet.position.set(-145, jFallY + 3.2, -96);
    jFallSheet.rotation.y = 0.65;
    this.scene.add(jFallSheet);
    const jMist = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 4.6, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    jMist.rotation.x = -Math.PI / 2;
    jMist.position.set(-141.5, SEA_LEVEL + 0.18, -92.5);
    this.scene.add(jMist);
    this.waterfallFoam.push(jMist);

    // 7. Lighthouses (Main Cape + Outer Beacon Island)
    const lh1 = createLighthouse(this.mats);
    const lh1Y = groundHeightAt(-115, 128);
    lh1.group.position.set(-115, lh1Y, 128);
    this.scene.add(lh1.group);
    this.addCircleCollider(-115, 128, 3.8, lh1Y + 24);
    this.lighthouseBeams.push(lh1.beamGroup);

    const lh2 = createLighthouse(this.mats);
    const lh2Y = groundHeightAt(-235, 45);
    lh2.group.position.set(-235, lh2Y, 45);
    this.scene.add(lh2.group);
    this.addCircleCollider(-235, 45, 3.8, lh2Y + 24);
    this.lighthouseBeams.push(lh2.beamGroup);

    // 8. Clue Scrolls (glowing golden pedestals)
    for (const clue of INITIAL_CLUE_SPOTS) {
      const cg = new THREE.Group();
      const y = groundHeightAt(clue.x, clue.z);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.0, 6), this.mats.stone);
      ped.position.y = 0.5;
      cg.add(ped);
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 8), this.mats.gold);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.y = 1.45;
      scroll.name = 'bob';
      cg.add(scroll);
      cg.position.set(clue.x, y, clue.z);
      this.scene.add(cg);
      this.clueMeshes.set(clue.id, cg);
    }

    // 9. Treasure Chests
    for (const ch of TREASURE_CHESTS) {
      const g = createBuildMesh('chest', 'wood', this.mats);
      g.scale.setScalar(1.3);
      g.position.set(ch.x, groundHeightAt(ch.x, ch.z), ch.z);
      this.scene.add(g);
      this.chestMeshes.set(ch.id, g);
    }

    // 10. Rice Field Scarecrow
    const sc = createBuildMesh('scarecrow', 'bamboo', this.mats);
    sc.position.set(80, groundHeightAt(80, 0), 0);
    this.scene.add(sc);

    // 11. Village Street Lanterns
    const lanterns: [number, number][] = [
      [18, 128], [28, 108], [40, 92], [58, 82], [60, -76], [85, 86], [0, 134],
    ];
    for (const [lx, lz] of lanterns) {
      const lm = createBuildMesh('lantern', 'stone', this.mats);
      lm.position.set(lx, groundHeightAt(lx, lz), lz);
      this.scene.add(lm);
    }

    // 12. Crystal Island glowing pillars
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const cx = OUTER_ISLANDS[0].x + Math.cos(ang) * 14;
      const cz = OUTER_ISLANDS[0].z + Math.sin(ang) * 14;
      const cy = groundHeightAt(cx, cz);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 0), this.mats.crystal);
      crystal.scale.set(0.65, 2.2, 0.65);
      crystal.position.set(cx, cy + 2.2, cz);
      this.scene.add(crystal);
      this.crystalNodes.push(crystal);
      this.resources.push({
        id: `crystal_${i}`,
        kind: 'crystal',
        x: cx, y: cy, z: cz, hp: 50, maxHp: 50, alive: true, regrowDay: 0, mesh: crystal,
      });
    }

    // Mountain cave crystals & iron veins
    const ironSpots: [number, number][] = [
      [-10, -135], [-18, -144], [6, -142], [14, -136], [-28, -145], [22, -146], [-4, -152],
    ];
    ironSpots.forEach(([ix, iz], idx) => {
      const iy = groundHeightAt(ix, iz);
      const vein = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), this.mats.iron);
      vein.position.set(ix, iy + 0.85, iz);
      vein.castShadow = true;
      this.scene.add(vein);
      this.resources.push({
        id: `iron_${idx}`, kind: 'iron', x: ix, y: iy, z: iz, hp: 45, maxHp: 45, alive: true, regrowDay: 0, mesh: vein,
      });
    });

    // Starting Berry Bushes
    const berrySpots: [number, number][] = [
      [8, 146], [-8, 144], [14, 134], [-14, 136], [24, 126], [-24, 122], [72, 14], [88, -12],
    ];
    berrySpots.forEach(([bx, bz], idx) => {
      const by = groundHeightAt(bx, bz);
      const bush = new THREE.Group();
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), this.mats.pine);
      body.position.y = 0.65;
      bush.add(body);
      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      for (let i = 0; i < 4; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 5, 5), redMat);
        dot.position.set(Math.cos(i * 1.6) * 0.62, 0.78 + (i % 2) * 0.25, Math.sin(i * 1.6) * 0.62);
        bush.add(dot);
      }
      bush.position.set(bx, by, bz);
      this.scene.add(bush);
      this.resources.push({
        id: `berry_${idx}`, kind: 'berry', x: bx, y: by, z: bz, hp: 15, maxHp: 15, alive: true, regrowDay: 0, mesh: bush,
      });
    });
  }

  // Comprehensive building, road, bridge, lake & landmark clearance so NO trees/rocks/grass spawn indoors!
  private isClearSpot(x: number, z: number, extraPad = 0): boolean {
    if (isWaterAt(x, z)) return false;
    const h = groundHeightAt(x, z);
    if (h < 1.2 || h > 28) return false;
    // All major settlements & Japanese Island zones
    if (Math.hypot(x - 0, z - 148) < 18 + extraPad) return false;
    if (Math.hypot(x - 48, z - 72) < 26 + extraPad) return false;
    if (Math.hypot(x - 54, z - 88) < 10 + extraPad) return false;
    if (Math.hypot(x - 110, z - 100) < 24 + extraPad) return false;
    if (Math.hypot(x - 60, z - -90) < 22 + extraPad) return false;
    if (Math.hypot(x - -40, z - -120) < 24 + extraPad) return false;
    if (Math.hypot(x - 80, z - 0) < 26 + extraPad) return false;
    if (Math.hypot(x - -115, z - 128) < 12 + extraPad) return false;
    if (Math.hypot(x - -235, z - 45) < 12 + extraPad) return false;
    if (Math.hypot(x - 2, z - -118) < 16 + extraPad) return false;
    if (Math.hypot(x - CAVE_ENTRANCE.x, z - CAVE_ENTRANCE.z) < 12 + extraPad) return false;
    // All Jungle Zombie Survival landmarks & vehicles
    if (Math.hypot(x - JUNGLE_LANDMARKS.hospital.x, z - JUNGLE_LANDMARKS.hospital.z) < 24 + extraPad) return false;
    if (Math.hypot(x - JUNGLE_LANDMARKS.lab.x, z - JUNGLE_LANDMARKS.lab.z) < 22 + extraPad) return false;
    if (Math.hypot(x - JUNGLE_LANDMARKS.militaryCamp.x, z - JUNGLE_LANDMARKS.militaryCamp.z) < 26 + extraPad) return false;
    if (Math.hypot(x - JUNGLE_LANDMARKS.parkingLot.x, z - JUNGLE_LANDMARKS.parkingLot.z) < 20 + extraPad) return false;
    if (Math.hypot(x - JUNGLE_LANDMARKS.bunkerHatch.x, z - JUNGLE_LANDMARKS.bunkerHatch.z) < 10 + extraPad) return false;
    if (Math.hypot(x - JUNGLE_LANDMARKS.abandonedVillage.x, z - JUNGLE_LANDMARKS.abandonedVillage.z) < 18 + extraPad) return false;
    if (Math.hypot(x - JUNGLE_LANDMARKS.jungleLake.x, z - JUNGLE_LANDMARKS.jungleLake.z) < 20 + extraPad) return false;
    // River & bridges
    if (distToRiver(x, z) < 12 + extraPad) return false;
    for (const b of BRIDGE_SPOTS) {
      if (Math.hypot(x - b.x, z - b.z) < b.span * 0.56 + 4 + extraPad) return false;
    }
    // Connected road network
    const road = distToRoad(x, z);
    if (road.dist < road.width * 0.72 + extraPad) return false;
    // Also reject any registered solid building box collider
    for (const box of this.boxColliders) {
      if (Math.hypot(x - box.x, z - box.z) < Math.hypot(box.hw, box.hd) + 2.5 + extraPad) return false;
    }
    return true;
  }

  private initInstancedNature() {
    const pineSpots: { x: number; y: number; z: number; s: number }[] = [];
    const sakuraSpots: { x: number; y: number; z: number; s: number }[] = [];
    const mapleSpots: { x: number; y: number; z: number; s: number }[] = [];
    const bambooSpots: { x: number; y: number; z: number; s: number }[] = [];
    const rockSpots: { x: number; y: number; z: number; s: number }[] = [];

    // Deterministic seeded scatter
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Pine Forest + island evergreens
    for (let i = 0; i < 400 && pineSpots.length < 130; i++) {
      const inForest = i < 200;
      const x = inForest ? -110 + (rand() - 0.5) * 110 : (rand() - 0.5) * 280;
      const z = inForest ? -50 + (rand() - 0.5) * 115 : (rand() - 0.5) * 280;
      if (!this.isClearSpot(x, z)) continue;
      pineSpots.push({ x, y: groundHeightAt(x, z), z, s: 0.85 + rand() * 0.55 });
    }

    // Sakura trees around temple, village, starting beach, and Sakura Islet (STRICTLY cleared!)
    for (let i = 0; i < 320 && sakuraSpots.length < 78; i++) {
      let x: number, z: number;
      if (i < 65) {
        const a = rand() * Math.PI * 2;
        const r = 24 + rand() * 30;
        x = 60 + Math.cos(a) * r;
        z = -90 + Math.sin(a) * r;
      } else if (i < 130) {
        const a = rand() * Math.PI * 2;
        const r = 28 + rand() * 28;
        x = 48 + Math.cos(a) * r;
        z = 72 + Math.sin(a) * r;
      } else if (i < 165) {
        x = OUTER_ISLANDS[2].x + (rand() - 0.5) * 32;
        z = OUTER_ISLANDS[2].z + (rand() - 0.5) * 32;
      } else {
        x = (rand() - 0.5) * 260;
        z = (rand() - 0.35) * 270;
      }
      if (!this.isClearSpot(x, z, 1.5)) continue;
      sakuraSpots.push({ x, y: groundHeightAt(x, z), z, s: 0.85 + rand() * 0.55 });
    }

    // Autumn Maples
    for (let i = 0; i < 200 && mapleSpots.length < 44; i++) {
      const x = (rand() - 0.5) * 260;
      const z = (rand() - 0.5) * 250;
      if (!this.isClearSpot(x, z, 1.5)) continue;
      mapleSpots.push({ x, y: groundHeightAt(x, z), z, s: 0.85 + rand() * 0.5 });
    }

    // Bamboo Forest (cleared from roads & buildings)
    for (let i = 0; i < 320 && bambooSpots.length < 115; i++) {
      const x = -90 + (rand() - 0.5) * 82;
      const z = 60 + (rand() - 0.5) * 82;
      if (!this.isClearSpot(x, z, 0.5)) continue;
      bambooSpots.push({ x, y: groundHeightAt(x, z), z, s: 0.85 + rand() * 0.55 });
    }

    // Boulders & Mossy Rocks scattered naturally (cleared from houses & roads!)
    for (let i = 0; i < 280 && rockSpots.length < 90; i++) {
      const x = (rand() - 0.5) * 310;
      const z = (rand() - 0.5) * 310;
      if (!this.isClearSpot(x, z, 0.8)) continue;
      const h = groundHeightAt(x, z);
      rockSpots.push({ x, y: h, z, s: 0.78 + rand() * 1.45 });
    }

    // Build InstancedMeshes (smooth high-segment organic trees)
    const pineTopGeo = new THREE.ConeGeometry(2.5, 6.2, 12);
    pineTopGeo.translate(0, 5.2, 0);
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.46, 3.2, 10);
    trunkGeo.translate(0, 1.6, 0);

    this.pineInst = new THREE.InstancedMesh(pineTopGeo, this.mats.pine, pineSpots.length);
    this.pineTrunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.bark, pineSpots.length);
    this.pineInst.castShadow = !this.isSoftwareGl;
    pineSpots.forEach((p, idx) => {
      _vec3.set(p.x, p.y, p.z);
      _scale.setScalar(p.s);
      _quat.setFromEuler(new THREE.Euler(0, idx * 1.3, 0));
      _mat4.compose(_vec3, _quat, _scale);
      this.pineInst!.setMatrixAt(idx, _mat4);
      this.pineTrunkInst!.setMatrixAt(idx, _mat4);
      _color.setHSL(0.37 + (rand() - 0.5) * 0.04, 0.48, 0.28 + rand() * 0.1);
      this.pineInst!.setColorAt(idx, _color);
      const id = `pine_${idx}`;
      this.treeBaseMats.set(id, { x: p.x, y: p.y, z: p.z, s: p.s, sy: p.s, rotX: 0, rotY: idx * 1.3, rotZ: 0 });
      this.resources.push({ id, kind: 'tree_pine', x: p.x, y: p.y, z: p.z, hp: 30, maxHp: 30, alive: true, regrowDay: 0, instIdx: idx, instGroup: 'pine' });
    });
    this.pineInst.computeBoundingSphere();
    this.pineTrunkInst.computeBoundingSphere();
    this.scene.add(this.pineInst, this.pineTrunkInst);

    const canopyGeo = new THREE.IcosahedronGeometry(2.5, 2);
    canopyGeo.scale(1.15, 0.78, 1.08);
    canopyGeo.translate(0, 4.6, 0);
    this.sakuraInst = new THREE.InstancedMesh(canopyGeo, this.mats.sakura, sakuraSpots.length);
    this.sakuraTrunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.bark, sakuraSpots.length);
    this.sakuraInst.castShadow = !this.isSoftwareGl;
    sakuraSpots.forEach((p, idx) => {
      _vec3.set(p.x, p.y, p.z);
      _scale.setScalar(p.s);
      _quat.setFromEuler(new THREE.Euler(0, idx * 0.9, 0));
      _mat4.compose(_vec3, _quat, _scale);
      this.sakuraInst!.setMatrixAt(idx, _mat4);
      this.sakuraTrunkInst!.setMatrixAt(idx, _mat4);
      _color.setHSL(0.92 + (rand() - 0.5) * 0.04, 0.76, 0.74 + rand() * 0.1);
      this.sakuraInst!.setColorAt(idx, _color);
      const id = `sakura_${idx}`;
      this.treeBaseMats.set(id, { x: p.x, y: p.y, z: p.z, s: p.s, sy: p.s, rotX: 0, rotY: idx * 0.9, rotZ: 0 });
      this.resources.push({ id, kind: 'tree_sakura', x: p.x, y: p.y, z: p.z, hp: 30, maxHp: 30, alive: true, regrowDay: 0, instIdx: idx, instGroup: 'sakura' });
    });
    this.sakuraInst.computeBoundingSphere();
    this.sakuraTrunkInst.computeBoundingSphere();
    this.scene.add(this.sakuraInst, this.sakuraTrunkInst);

    this.mapleInst = new THREE.InstancedMesh(canopyGeo, this.mats.maple, mapleSpots.length);
    this.mapleTrunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.bark, mapleSpots.length);
    mapleSpots.forEach((p, idx) => {
      _vec3.set(p.x, p.y, p.z);
      _scale.setScalar(p.s);
      _quat.setFromEuler(new THREE.Euler(0, idx * 2.1, 0));
      _mat4.compose(_vec3, _quat, _scale);
      this.mapleInst!.setMatrixAt(idx, _mat4);
      this.mapleTrunkInst!.setMatrixAt(idx, _mat4);
      _color.setHSL(0.04 + (rand() - 0.5) * 0.03, 0.8, 0.52 + rand() * 0.1);
      this.mapleInst!.setColorAt(idx, _color);
      const id = `maple_${idx}`;
      this.treeBaseMats.set(id, { x: p.x, y: p.y, z: p.z, s: p.s, sy: p.s, rotX: 0, rotY: idx * 2.1, rotZ: 0 });
      this.resources.push({ id, kind: 'tree_maple', x: p.x, y: p.y, z: p.z, hp: 30, maxHp: 30, alive: true, regrowDay: 0, instIdx: idx, instGroup: 'maple' });
    });
    this.mapleInst.computeBoundingSphere();
    this.mapleTrunkInst.computeBoundingSphere();
    this.scene.add(this.mapleInst, this.mapleTrunkInst);

    const bamGeo = new THREE.CylinderGeometry(0.18, 0.24, 8.2, 6);
    bamGeo.translate(0, 4.1, 0);
    this.bambooInst = new THREE.InstancedMesh(bamGeo, this.mats.bamboo, bambooSpots.length);
    bambooSpots.forEach((p, idx) => {
      const sy = p.s * (0.9 + rand() * 0.35);
      const rx = (rand() - 0.5) * 0.08;
      const rz = (rand() - 0.5) * 0.08;
      _vec3.set(p.x, p.y, p.z);
      _scale.set(p.s, sy, p.s);
      _quat.setFromEuler(new THREE.Euler(rx, idx * 1.1, rz));
      _mat4.compose(_vec3, _quat, _scale);
      this.bambooInst!.setMatrixAt(idx, _mat4);
      const id = `bamboo_${idx}`;
      this.treeBaseMats.set(id, { x: p.x, y: p.y, z: p.z, s: p.s, sy, rotX: rx, rotY: idx * 1.1, rotZ: rz });
      this.resources.push({ id, kind: 'bamboo', x: p.x, y: p.y, z: p.z, hp: 18, maxHp: 18, alive: true, regrowDay: 0, instIdx: idx, instGroup: 'bamboo' });
    });
    this.bambooInst.computeBoundingSphere();
    this.scene.add(this.bambooInst);

    const rockGeo = new THREE.DodecahedronGeometry(1.18, 2);
    const rgPos = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < rgPos.count; vi++) {
      const vx = rgPos.getX(vi);
      const vy = rgPos.getY(vi);
      const vz = rgPos.getZ(vi);
      const n = 0.88 + Math.sin(vx * 2.9 + vz * 2.3) * 0.12 + Math.cos(vy * 3.1) * 0.08;
      rgPos.setXYZ(vi, vx * n, vy * n, vz * n);
    }
    rockGeo.computeVertexNormals();
    rockGeo.translate(0, 0.48, 0);
    this.rockInst = new THREE.InstancedMesh(rockGeo, this.mats.mossStone, rockSpots.length);
    this.rockInst.castShadow = !this.isSoftwareGl;
    this.rockInst.receiveShadow = true;
    rockSpots.forEach((p, idx) => {
      const rx = rand() * 0.35;
      const ry = rand() * 6.28;
      const rz = rand() * 0.35;
      const sx = p.s * (0.9 + rand() * 0.45);
      _vec3.set(p.x, p.y - 0.12, p.z);
      _scale.set(sx, p.s * 0.74, p.s);
      _quat.setFromEuler(new THREE.Euler(rx, ry, rz));
      _mat4.compose(_vec3, _quat, _scale);
      this.rockInst!.setMatrixAt(idx, _mat4);
      const id = `rock_${idx}`;
      this.treeBaseMats.set(id, { x: p.x, y: p.y - 0.12, z: p.z, s: sx, sy: p.s * 0.74, rotX: rx, rotY: ry, rotZ: rz });
      this.resources.push({ id, kind: 'stone', x: p.x, y: p.y, z: p.z, hp: 35, maxHp: 35, alive: true, regrowDay: 0, instIdx: idx, instGroup: 'rock' });
    });
    this.rockInst.computeBoundingSphere();
    this.scene.add(this.rockInst);

    // Lush understory Jungle Ferns / Forest Shrubs (smooth organic InstancedMesh)
    const fernGeo = new THREE.IcosahedronGeometry(0.92, 2);
    fernGeo.scale(1.35, 0.56, 1.35);
    fernGeo.translate(0, 0.36, 0);
    const fernSpots: { x: number; y: number; z: number; s: number }[] = [];
    for (let i = 0; i < 1100 && fernSpots.length < (this.isSoftwareGl ? 220 : 380); i++) {
      const x = (rand() - 0.5) * 320;
      const z = (rand() - 0.5) * 320;
      if (!this.isClearSpot(x, z, 0.1)) continue;
      const h = groundHeightAt(x, z);
      if (h > 19) continue;
      fernSpots.push({ x, y: h, z, s: 0.72 + rand() * 0.95 });
    }
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x2f7a2f, roughness: 0.88, flatShading: false });
    this.fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernSpots.length);
    this.fernInst.receiveShadow = true;
    fernSpots.forEach((p, idx) => {
      _vec3.set(p.x, p.y, p.z);
      _scale.setScalar(p.s);
      _quat.setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0));
      _mat4.compose(_vec3, _quat, _scale);
      this.fernInst!.setMatrixAt(idx, _mat4);
      _color.setHSL(0.3 + (rand() - 0.5) * 0.06, 0.55, 0.28 + rand() * 0.14);
      this.fernInst!.setColorAt(idx, _color);
    });
    this.fernInst.computeBoundingSphere();
    this.scene.add(this.fernInst);
  }

  private initGrassField() {
    // Realistic close-up 5-blade curved, tapered 3D grass tuft with root-to-tip vertex shading
    const positions: number[] = [];
    const colors: number[] = [];
    const rootCol = new THREE.Color(0x1f4a19);
    const midCol = new THREE.Color(0x468f2e);
    const tipCol = new THREE.Color(0x8be055);
    const bladeCount = 5;

    for (let b = 0; b < bladeCount; b++) {
      const a = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.25;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const perpX = -sa;
      const perpZ = ca;
      const ox = ca * 0.12;
      const oz = sa * 0.12;
      const w0 = 0.095;
      const w1 = 0.06;
      const h1 = 0.48 + (b % 2) * 0.14;
      const h2 = 1.02 + (b % 3) * 0.22;
      const bend1 = 0.08 + (b % 2) * 0.05;
      const bend2 = 0.26 + (b % 3) * 0.09;

      // Base quad (2 tris: root -> mid)
      const p0l = [ox - perpX * w0, 0, oz - perpZ * w0];
      const p0r = [ox + perpX * w0, 0, oz + perpZ * w0];
      const p1l = [ox + ca * bend1 - perpX * w1, h1, oz + sa * bend1 - perpZ * w1];
      const p1r = [ox + ca * bend1 + perpX * w1, h1, oz + sa * bend1 + perpZ * w1];
      const p2 = [ox + ca * bend2, h2, oz + sa * bend2];

      positions.push(
        ...p0l, ...p0r, ...p1r,
        ...p0l, ...p1r, ...p1l,
        ...p1l, ...p1r, ...p2,
      );
      colors.push(
        rootCol.r, rootCol.g, rootCol.b,
        rootCol.r, rootCol.g, rootCol.b,
        midCol.r, midCol.g, midCol.b,
        rootCol.r, rootCol.g, rootCol.b,
        midCol.r, midCol.g, midCol.b,
        midCol.r, midCol.g, midCol.b,
        midCol.r, midCol.g, midCol.b,
        midCol.r, midCol.g, midCol.b,
        tipCol.r, tipCol.g, tipCol.b,
      );
    }
    const grassGeo = new THREE.BufferGeometry();
    grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    grassGeo.computeVertexNormals();
    const grassMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const targetCount = this.isSoftwareGl ? 1300 : 2800;
    const spots: { x: number; y: number; z: number; s: number }[] = [];
    let seed = 8899;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 6500 && spots.length < targetCount; i++) {
      let x: number;
      let z: number;
      if (i < 850) {
        x = (rand() - 0.5) * 104;
        z = 88 + rand() * 68;
      } else if (i < 1750) {
        x = -110 + (rand() - 0.5) * 110;
        z = 18 + (rand() - 0.5) * 125;
      } else if (i < 2650) {
        x = 35 + (rand() - 0.5) * 120;
        z = 45 + (rand() - 0.5) * 115;
      } else {
        x = (rand() - 0.5) * 380;
        z = (rand() - 0.42) * 370;
      }
      const h = groundHeightAt(x, z);
      if (h < 1.3 || h > 18.5 || isWaterAt(x, z) || distToRiver(x, z) < 7.8) continue;
      if (distToRoad(x, z).dist < distToRoad(x, z).width * 0.62) continue;
      if (Math.hypot(x - JUNGLE_LANDMARKS.parkingLot.x, z - JUNGLE_LANDMARKS.parkingLot.z) < 18) continue;
      if (Math.hypot(x - JUNGLE_LANDMARKS.hospital.x, z - JUNGLE_LANDMARKS.hospital.z) < 20) continue;
      if (Math.hypot(x - JUNGLE_LANDMARKS.lab.x, z - JUNGLE_LANDMARKS.lab.z) < 18) continue;
      if (Math.hypot(x - JUNGLE_LANDMARKS.militaryCamp.x, z - JUNGLE_LANDMARKS.militaryCamp.z) < 20) continue;
      let insideBuilding = false;
      for (const box of this.boxColliders) {
        if (Math.hypot(x - box.x, z - box.z) < Math.hypot(box.hw, box.hd) + 1.4) {
          insideBuilding = true;
          break;
        }
      }
      if (insideBuilding) continue;
      spots.push({ x, y: h, z, s: 0.78 + rand() * 0.85 });
    }

    this.grassInst = new THREE.InstancedMesh(grassGeo, grassMat, spots.length);
    this.grassNodes = [];
    spots.forEach((p, idx) => {
      _vec3.set(p.x, p.y, p.z);
      _scale.set(p.s, p.s, p.s);
      _quat.setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0));
      _mat4.compose(_vec3, _quat, _scale);
      this.grassInst!.setMatrixAt(idx, _mat4);
      // Slight tint variation on top of vertex shading
      _color.setHSL(0.24 + (rand() - 0.5) * 0.07, 0.22, 0.9 + (rand() - 0.5) * 0.2);
      this.grassInst!.setColorAt(idx, _color);
      this.grassNodes.push({
        idx, x: p.x, y: p.y, z: p.z, scale: p.s, phase: rand() * Math.PI * 2,
        cut: false, regrowDay: 0, currentScale: p.s,
      });
    });
    this.grassInst.computeBoundingSphere();
    this.scene.add(this.grassInst);
  }

  private initFishingVisuals() {
    this.bobberGroup = new THREE.Group();
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), this.mats.redLacquer);
    red.position.y = 0.05;
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    white.position.y = -0.05;
    this.bobberGroup.add(red, white);
    this.bobberGroup.visible = false;
    this.scene.add(this.bobberGroup);

    const pts = new Float32Array(6);
    this.fishingLineGeo = new THREE.BufferGeometry();
    this.fishingLineGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.85 });
    this.fishingLine = new THREE.Line(this.fishingLineGeo, lineMat);
    this.fishingLine.frustumCulled = false;
    this.fishingLine.visible = false;
    this.scene.add(this.fishingLine);
  }

  private initFarmPlots() {
    this.crops = [];
    for (let rx = 0; rx < 4; rx++) {
      for (let rz = 0; rz < 3; rz++) {
        const x = 70 + rx * 5.2;
        const z = -10 + rz * 5.2;
        const id = `plot_${rx}_${rz}`;
        this.crops.push({ id, x, z, cropId: null, plantedDay: 0, watered: false, growthDays: 2 });
      }
    }
    this.rebuildCropMeshes();
  }

  private rebuildCropMeshes() {
    this.cropMeshes.forEach((m) => this.scene.remove(m));
    this.cropMeshes.clear();
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3d22, roughness: 0.96 });
    const wetMat = new THREE.MeshStandardMaterial({ color: 0x3b2412, roughness: 0.85 });
    const plantMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.8 });
    const ripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });

    for (const plot of this.crops) {
      const g = new THREE.Group();
      const y = groundHeightAt(plot.x, plot.z);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 3.8), plot.watered ? wetMat : soilMat);
      bed.position.y = 0.12;
      bed.receiveShadow = true;
      g.add(bed);
      if (plot.cropId) {
        const age = this.day - plot.plantedDay;
        const ready = age >= plot.growthDays;
        const h = ready ? 1.15 : Math.max(0.3, 0.35 + (age / plot.growthDays) * 0.7);
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.28, h, 5), ready ? ripeMat : plantMat);
            sprout.position.set(i * 0.95, 0.25 + h * 0.5, j * 0.95);
            g.add(sprout);
          }
        }
      }
      g.position.set(plot.x, y, plot.z);
      this.scene.add(g);
      this.cropMeshes.set(plot.id, g);
    }
  }

  private initAnimals() {
    const spawns: { kind: AnimalKind; x: number; z: number }[] = [
      { kind: 'deer', x: -102, z: -42 }, { kind: 'deer', x: -118, z: -55 }, { kind: 'deer', x: -95, z: -64 },
      { kind: 'boar', x: -100, z: -26 }, { kind: 'boar', x: -125, z: -38 },
      { kind: 'bear', x: -128, z: -72 }, { kind: 'bear', x: -92, z: -85 },
      { kind: 'wolf', x: -78, z: -76 }, { kind: 'wolf', x: -86, z: -90 },
      { kind: 'rabbit', x: -84, z: 54 }, { kind: 'rabbit', x: -94, z: 66 }, { kind: 'rabbit', x: -76, z: 64 },
      { kind: 'horse', x: 62, z: 16 }, { kind: 'horse', x: 68, z: 24 },
      { kind: 'cow', x: 96, z: 12 }, { kind: 'cow', x: 102, z: 20 },
      { kind: 'goat', x: 96, z: 86 }, { kind: 'goat', x: 104, z: 84 },
      { kind: 'chicken', x: 88, z: 96 }, { kind: 'chicken', x: 92, z: 100 }, { kind: 'chicken', x: 94, z: 94 },
    ];
    spawns.forEach((s, i) => this.spawnAnimal(s.kind, s.x, s.z, `animal_${i}`));
  }

  private spawnAnimal(kind: AnimalKind, x: number, z: number, id: string) {
    const model = createAnimalModel(kind, this.mats);
    const y = groundHeightAt(x, z);
    model.group.position.set(x, y, z);
    this.scene.add(model.group);
    const maxHp = kind === 'bear' ? 90 : kind === 'wolf' ? 50 : kind === 'boar' ? 45 : kind === 'horse' || kind === 'cow' ? 60 : 25;
    this.animals.push({
      id, kind, x, y, z, homeX: x, homeZ: z, yaw: Math.random() * 6.28,
      hp: maxHp, maxHp, state: 'idle', timer: 1 + Math.random() * 3, productCooldown: 0,
      group: model.group, legs: model.legs, head: model.head, alive: true, respawnDay: 0,
    });
  }

  private initEnemies() {
    const spawns: { kind: EnemyKind; x: number; z: number }[] = [
      { kind: 'bandit', x: -36, z: -102 },
      { kind: 'bandit', x: -46, z: -108 },
      { kind: 'archer', x: -50, z: -116 },
      { kind: 'archer', x: -30, z: -118 },
      { kind: 'heavy', x: -40, z: -116 },
      { kind: 'heavy', x: -24, z: -130 },
      { kind: 'boss', x: -40, z: -124 },
    ];
    spawns.forEach((s, i) => this.spawnEnemy(s.kind, s.x, s.z, `enemy_${i}`));
  }

  private spawnEnemy(kind: EnemyKind, x: number, z: number, id: string) {
    const m = createEnemyModel(kind, this.mats);
    const y = groundHeightAt(x, z);
    m.group.position.set(x, y, z);
    this.scene.add(m.group);
    const maxHp = kind === 'boss' ? 320 : kind === 'heavy' ? 110 : kind === 'archer' ? 55 : 65;
    const damage = kind === 'boss' ? 24 : kind === 'heavy' ? 16 : kind === 'archer' ? 10 : 12;
    const speed = kind === 'boss' ? 5.2 : kind === 'heavy' ? 4.0 : 5.6;
    this.enemies.push({
      id, kind, x, y, z, homeX: x, homeZ: z, yaw: 0, hp: maxHp, maxHp, damage, speed,
      state: 'patrol', attackTimer: 0, group: m.group, weaponArm: m.weaponArm, hpBarFill: m.hpBarFill, alive: true,
    });
  }

  private initNpcs() {
    const spots: { kind: NpcKind; x: number; z: number }[] = [
      { kind: 'fisherman', x: 112, z: 108 },
      { kind: 'merchant', x: 41, z: 82 },
      { kind: 'blacksmith', x: 52, z: 82 },
      { kind: 'monk', x: 58, z: -76 },
    ];
    for (const s of spots) {
      const g = createNpcModel(s.kind, this.mats);
      const y = groundHeightAt(s.x, s.z);
      g.position.set(s.x, y, s.z);
      this.scene.add(g);
      this.npcs.push({ kind: s.kind, x: s.x, y, z: s.z, group: g });
    }
  }

  private initJungleWorld() {
    // 1. Abandoned Hospital (+ solid box collider)
    const hospY = groundHeightAt(JUNGLE_LANDMARKS.hospital.x, JUNGLE_LANDMARKS.hospital.z);
    const hosp = createAbandonedHospital(this.mats);
    hosp.position.set(JUNGLE_LANDMARKS.hospital.x, hospY, JUNGLE_LANDMARKS.hospital.z);
    hosp.rotation.y = JUNGLE_LANDMARKS.hospital.rot;
    this.scene.add(hosp);
    this.addBoxCollider(JUNGLE_LANDMARKS.hospital.x, JUNGLE_LANDMARKS.hospital.z, 19.5, 11.5, JUNGLE_LANDMARKS.hospital.rot, hospY + 14);
    this.addPointGlow(JUNGLE_LANDMARKS.hospital.x, hospY + 6, JUNGLE_LANDMARKS.hospital.z + 8, 0xef4444, 24, 1.8);

    // 2. Bio Research Lab (+ solid box collider)
    const labY = groundHeightAt(JUNGLE_LANDMARKS.lab.x, JUNGLE_LANDMARKS.lab.z);
    const lab = createResearchLab(this.mats);
    lab.position.set(JUNGLE_LANDMARKS.lab.x, labY, JUNGLE_LANDMARKS.lab.z);
    lab.rotation.y = JUNGLE_LANDMARKS.lab.rot;
    this.scene.add(lab);
    this.addBoxCollider(JUNGLE_LANDMARKS.lab.x, JUNGLE_LANDMARKS.lab.z, 14.5, 12.5, JUNGLE_LANDMARKS.lab.rot, labY + 14);
    this.addPointGlow(JUNGLE_LANDMARKS.lab.x, labY + 8, JUNGLE_LANDMARKS.lab.z, 0x06b6d4, 26, 2.0);

    // 3. Military Base Camp (+ tent/watchtower colliders)
    const milY = groundHeightAt(JUNGLE_LANDMARKS.militaryCamp.x, JUNGLE_LANDMARKS.militaryCamp.z);
    const mil = createMilitaryCamp(this.mats);
    mil.position.set(JUNGLE_LANDMARKS.militaryCamp.x, milY, JUNGLE_LANDMARKS.militaryCamp.z);
    mil.rotation.y = JUNGLE_LANDMARKS.militaryCamp.rot;
    this.scene.add(mil);
    this.addBoxCollider(JUNGLE_LANDMARKS.militaryCamp.x - 6, JUNGLE_LANDMARKS.militaryCamp.z - 4, 8.5, 6.2, JUNGLE_LANDMARKS.militaryCamp.rot, milY + 5);
    this.addBoxCollider(JUNGLE_LANDMARKS.militaryCamp.x + 8, JUNGLE_LANDMARKS.militaryCamp.z - 3, 6.5, 5.5, JUNGLE_LANDMARKS.militaryCamp.rot, milY + 5);

    // 4. Underground Bunker Hatch
    const hatchY = groundHeightAt(JUNGLE_LANDMARKS.bunkerHatch.x, JUNGLE_LANDMARKS.bunkerHatch.z);
    const hatch = createUndergroundHatch(this.mats);
    hatch.position.set(JUNGLE_LANDMARKS.bunkerHatch.x, hatchY, JUNGLE_LANDMARKS.bunkerHatch.z);
    hatch.rotation.y = JUNGLE_LANDMARKS.bunkerHatch.rot;
    this.scene.add(hatch);
    this.addCircleCollider(JUNGLE_LANDMARKS.bunkerHatch.x, JUNGLE_LANDMARKS.bunkerHatch.z, 2.2, hatchY + 2.5);

    // 5. Paved Parking Lot slab + Abandoned Vehicles (+ solid vehicle colliders!)
    const lot = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.25, 22),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.96 }),
    );
    lot.position.set(JUNGLE_LANDMARKS.parkingLot.x, groundHeightAt(JUNGLE_LANDMARKS.parkingLot.x, JUNGLE_LANDMARKS.parkingLot.z) + 0.08, JUNGLE_LANDMARKS.parkingLot.z);
    lot.rotation.y = JUNGLE_LANDMARKS.parkingLot.rot;
    lot.receiveShadow = true;
    this.scene.add(lot);

    for (const v of ABANDONED_VEHICLES) {
      const vy = groundHeightAt(v.x, v.z);
      const vm = createAbandonedVehicle(v.kind, this.mats);
      vm.position.set(v.x, vy, v.z);
      vm.rotation.y = v.rot;
      this.scene.add(vm);
      const vl = v.kind === 'truck' || v.kind === 'van' ? 5.6 : 4.5;
      this.addBoxCollider(v.x, v.z, 2.4, vl, v.rot, vy + 3.2);
    }

    // 6. Overgrown Abandoned Jungle Village Huts (+ solid colliders)
    const hutSpots: [number, number, number][] = [[-64, 6, 0.4], [-74, 14, -0.7], [-58, 15, 1.2]];
    for (const [hx, hz, hr] of hutSpots) {
      const hy = groundHeightAt(hx, hz);
      const hut = createJapaneseCottage(this.mats, 'shed');
      hut.position.set(hx, hy, hz);
      hut.rotation.y = hr;
      this.scene.add(hut);
      this.addBoxCollider(hx, hz, 4.8, 4.2, hr, hy + 6.5);
    }

    // 7. Massive Tropical Jungle Trees around Dense Jungle & Swamp (+ solid trunk colliders)
    const jSpots: [number, number, number][] = [
      [-115, 10, 1.25], [-128, 22, 1.35], [-110, 34, 1.1], [-134, 38, 1.2], [-96, 20, 1.05],
      [-142, 4, 1.3], [-104, -4, 1.15], [-122, -16, 1.25], [-138, -28, 1.15], [-82, 128, 1.1],
      [-52, 132, 1.05], [-76, 106, 1.2], [-145, -72, 1.25], [-124, -102, 1.15],
    ];
    for (const [tx, tz, sc] of jSpots) {
      const jt = createJungleTree(this.mats, sc);
      const ty = Math.max(0.1, groundHeightAt(tx, tz));
      jt.position.set(tx, ty, tz);
      this.scene.add(jt);
      this.jungleCanopies.push(jt);
      this.addCircleCollider(tx, tz, 1.05 * sc, ty + 14);
    }

    // 8. Misty Swamp Wooden Boardwalk & Reeds
    const boardwalk = createSwampBoardwalk(this.mats, 22);
    boardwalk.position.set(JUNGLE_LANDMARKS.swampCenter.x + 2, SEA_LEVEL + 0.08, JUNGLE_LANDMARKS.swampCenter.z + 1);
    boardwalk.rotation.y = 1.15;
    this.scene.add(boardwalk);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.25;
      const r = 5 + (i % 4) * 3.8;
      const sx = JUNGLE_LANDMARKS.swampCenter.x + Math.cos(a) * r;
      const sz = JUNGLE_LANDMARKS.swampCenter.z + Math.sin(a) * r;
      const reed = createSwampReeds(this.mats);
      reed.position.set(sx, Math.max(SEA_LEVEL - 0.1, groundHeightAt(sx, sz)), sz);
      this.scene.add(reed);
    }

    // 9. Spawn 16 AI Survivors & 22 Zombies (5 types including Night Zombies & Boss)
    this.survivors = createInitialSurvivors(this.scene, this.mats);
    this.zombies = createInitialZombies(this.scene, this.mats);
  }

  private initBoats() {
    const starterBoat = createBoat(this.mats, false);
    starterBoat.position.set(16, SEA_LEVEL + 0.1, 168);
    this.scene.add(starterBoat);
    this.boats.push({ id: 'boat_beach', x: 16, z: 168, yaw: 0.4, group: starterBoat });

    const dockBoat = createBoat(this.mats, false);
    dockBoat.position.set(138, SEA_LEVEL + 0.1, 128);
    this.scene.add(dockBoat);
    this.boats.push({ id: 'boat_dock', x: 138, z: 128, yaw: 1.5, group: dockBoat });

    // Escape ship frame at Fishing Village dock (grows with each crafted ship module!)
    const esc = createBoat(this.mats, true);
    esc.position.set(148, SEA_LEVEL + 0.15, 118);
    esc.rotation.y = -0.6;
    esc.visible = false;
    this.scene.add(esc);
    this.escapeShipPartsGroup.push(esc);
  }

  private initWeatherParticles() {
    this.weatherGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.weatherCount * 3);
    for (let i = 0; i < this.weatherCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 45;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    this.weatherGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.weatherMat = new THREE.PointsMaterial({ color: 0xcbe8ff, size: 0.35, transparent: true, opacity: 0.72 });
    this.weatherPoints = new THREE.Points(this.weatherGeo, this.weatherMat);
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // Ambient seasonal petals (sakura / autumn leaves)
    const pCount = 260;
    this.petalGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 80;
      pPos[i * 3 + 1] = Math.random() * 28;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    this.petalGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.petalMat = new THREE.PointsMaterial({ color: 0xf9a8d4, size: 0.48, transparent: true, opacity: 0.85 });
    this.petalPoints = new THREE.Points(this.petalGeo, this.petalMat);
    this.scene.add(this.petalPoints);
  }

  private initAmbientLife() {
    // 1. Collect all perched birds sitting on tree branches for gentle animation
    this.perchedBirds = [];
    this.scene.traverse((obj) => {
      if (obj.userData?.isBird) {
        this.perchedBirds.push({
          obj,
          baseY: obj.position.y,
          baseRotY: obj.rotation.y,
          phase: Math.random() * Math.PI * 2,
        });
      }
    });

    // 2. Continuous falling leaves / petals spinning organically around the player
    const leafCount = this.isSoftwareGl ? 80 : 140;
    const leafGeo = new THREE.PlaneGeometry(0.32, 0.18);
    const leafMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    this.leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
    this.leafData = [];
    for (let i = 0; i < leafCount; i++) {
      const ld = {
        x: this.px + (Math.random() - 0.5) * 70,
        y: this.py + 2 + Math.random() * 20,
        z: this.pz + (Math.random() - 0.5) * 70,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(0.75 + Math.random() * 0.85),
        vz: (Math.random() - 0.5) * 0.9,
        rx: Math.random() * 6.28,
        ry: Math.random() * 6.28,
        phase: Math.random() * 6.28,
        s: 0.65 + Math.random() * 0.75,
      };
      this.leafData.push(ld);
      const col = i % 3 === 0 ? 0xf9a8d4 : i % 3 === 1 ? 0x65a30d : 0xd97706;
      _color.setHex(col);
      this.leafInst.setColorAt(i, _color);
    }
    this.scene.add(this.leafInst);

    // 3. Fluttering 3D meadow insects & butterflies near grass
    const iCount = 48;
    const iGeo = new THREE.BufferGeometry();
    const iPos = new Float32Array(iCount * 3);
    const iCols = new Float32Array(iCount * 3);
    this.insectBasePos = [];
    for (let i = 0; i < iCount; i++) {
      const bx = (Math.random() - 0.5) * 48;
      const bz = (Math.random() - 0.5) * 48;
      const by = 0.55 + Math.random() * 1.6;
      iPos[i * 3] = this.px + bx;
      iPos[i * 3 + 1] = this.py + by;
      iPos[i * 3 + 2] = this.pz + bz;
      this.insectBasePos.push({ x: bx, y: by, z: bz, phase: Math.random() * 6.28, amp: 0.6 + Math.random() * 1.1 });
      _color.setHex(i % 3 === 0 ? 0xfde047 : i % 3 === 1 ? 0x86efac : 0xfef3c7);
      iCols[i * 3] = _color.r;
      iCols[i * 3 + 1] = _color.g;
      iCols[i * 3 + 2] = _color.b;
    }
    iGeo.setAttribute('position', new THREE.BufferAttribute(iPos, 3));
    iGeo.setAttribute('color', new THREE.BufferAttribute(iCols, 3));
    const iMat = new THREE.PointsMaterial({ size: 0.24, vertexColors: true, transparent: true, opacity: 0.9 });
    this.insectPoints = new THREE.Points(iGeo, iMat);
    this.scene.add(this.insectPoints);

    // 4. 3D Waypoint Beacon (tall translucent light pillar + spinning diamond marker)
    const beacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.95, 130, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    );
    beam.position.y = 65;
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.8, 0),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.2, roughness: 0.2 }),
    );
    diamond.name = 'beaconDiamond';
    diamond.position.y = 14;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 3.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.25;
    beacon.add(beam, diamond, ring);
    beacon.visible = false;
    this.waypointBeacon = beacon;
    this.scene.add(beacon);

    // 5. 3D AI Mission Target Beacon (emerald/cyan glowing beam + floating diamond)
    const mBeacon = new THREE.Group();
    const mBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.15, 150, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }),
    );
    mBeam.position.y = 75;
    const mDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.1, 0),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.4, roughness: 0.2 }),
    );
    mDiamond.name = 'missionDiamond';
    mDiamond.position.y = 18;
    const mRing = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.8, 28),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
    );
    mRing.rotation.x = -Math.PI / 2;
    mRing.position.y = 0.28;
    mBeacon.add(mBeam, mDiamond, mRing);
    this.missionBeacon = mBeacon;
    this.scene.add(mBeacon);
  }

  private initSkyRealism() {
    // Drifting multi-puff 3D sky clouds visible when looking up
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
    });
    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    const count = this.isSoftwareGl ? 14 : 24;
    this.cloudMeshes = [];
    for (let i = 0; i < count; i++) {
      const grp = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        const sx = 9 + Math.random() * 14;
        const sy = 3.2 + Math.random() * 2.8;
        const sz = 7 + Math.random() * 10;
        m.scale.set(sx, sy, sz);
        m.position.set((p - puffs * 0.4) * 11, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 8);
        grp.add(m);
      }
      grp.position.set(
        (Math.random() - 0.5) * 900,
        92 + Math.random() * 55,
        (Math.random() - 0.5) * 900,
      );
      this.scene.add(grp);
      this.cloudMeshes.push({ grp, speed: 1.8 + Math.random() * 2.8 });
    }

    // Crisp night starfield overhead
    const starCount = 320;
    const sPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 480 + Math.random() * 120;
      sPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      sPos[i * 3 + 1] = Math.cos(phi) * r + 40;
      sPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 2.2, transparent: true, opacity: 0.0, sizeAttenuation: true });
    this.starPoints = new THREE.Points(sGeo, sMat);
    this.scene.add(this.starPoints);
  }

  private updateMissionBeaconPos() {
    if (!this.missionBeacon || !this.aiMission) return;
    const my = Math.max(SEA_LEVEL, groundHeightAt(this.aiMission.targetX, this.aiMission.targetZ));
    this.missionBeacon.position.set(this.aiMission.targetX, my, this.aiMission.targetZ);
    this.missionBeacon.visible = true;
  }

  private bearingRelativeToCam(tx: number, tz: number): number {
    const targetAngle = Math.atan2(tx - this.px, tz - this.pz);
    const forwardAngle = Math.atan2(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
    let rel = targetAngle - forwardAngle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    return Math.round((-rel * 180) / Math.PI);
  }

  private advanceAiMission(kind: AiMission['kind'], itemId?: string, amount = 1) {
    if (!this.aiMission) return;
    if (this.aiMission.kind !== kind) return;
    if (kind === 'gather' && this.aiMission.targetItemId && itemId !== this.aiMission.targetItemId) return;
    // For craft missions, accept matching item OR any crafted item once player hits early stage so it never soft-locks
    if (kind === 'craft' && this.aiMission.targetItemId && itemId && itemId !== this.aiMission.targetItemId && this.aiMission.number === 3) {
      // Allow any tool crafted on mission #3
    } else if (kind === 'craft' && this.aiMission.targetItemId && itemId && itemId !== this.aiMission.targetItemId && this.aiMission.number > 3) {
      // Also allow progress smoothly on any meaningful craft so player isn't blocked if missing a rare ingredient
    }
    this.aiMission.progress = Math.min(this.aiMission.targetCount, this.aiMission.progress + amount);
    if (this.aiMission.progress >= this.aiMission.targetCount) {
      this.completeAiMission();
    }
  }

  private completeAiMission() {
    const done = this.aiMission;
    this.missionsCompletedCount++;
    this.gainXp(done.rewardXp);
    this.suppressMissionGather = true;
    for (const r of done.rewardItems) {
      this.addItem(r.itemId, r.count);
    }
    this.suppressMissionGather = false;
    this.sound.playClue();
    const rewardLabel = done.rewardItems
      .map((r) => `${r.count}× ${this.language === 'bn' ? (ITEMS[r.itemId]?.nameBn || r.itemId) : (ITEMS[r.itemId]?.nameEn || r.itemId)}`)
      .join(', ');
    this.toast(
      this.language === 'bn'
        ? `মিশন #${done.number} সম্পন্ন! (+${done.rewardXp} XP, ${rewardLabel})`
        : `Mission #${done.number} Complete! (+${done.rewardXp} XP, ${rewardLabel})`,
      'good',
    );
    this.aiMission = generateNextAiMission(done.number + 1, this.px, this.pz, this.stats.level);
    this.updateMissionBeaconPos();
    this.saveGame();
    this.pushSnapshot();
  }

  public skipAiMission() {
    const nextNum = (this.aiMission?.number || 0) + 1;
    this.aiMission = generateNextAiMission(nextNum, this.px, this.pz, this.stats.level);
    this.updateMissionBeaconPos();
    this.toast(
      this.language === 'bn'
        ? `নতুন AI মিশন #${nextNum} তৈরি হয়েছে!`
        : `Generated new AI Mission #${nextNum}!`,
      'info',
    );
    this.saveGame();
    this.pushSnapshot();
  }

  public setCameraInvertY(v: boolean) {
    this.cameraInvertY = v;
    this.saveGame();
    this.pushSnapshot();
  }

  private updateAmbientLife(dt: number) {
    // Perched birds hop and look around on tree branches
    for (let i = 0; i < this.perchedBirds.length; i++) {
      const b = this.perchedBirds[i];
      const t = this.elapsed + b.phase;
      b.obj.rotation.y = b.baseRotY + Math.sin(t * 1.4) * 0.6;
      const hop = Math.max(0, Math.sin(t * 2.8) - 0.85) * 0.8;
      b.obj.position.y = b.baseY + hop;
    }

    // Falling leaves spinning down around player
    if (this.leafInst) {
      const sec = getSectorAt(this.px, this.pz);
      for (let i = 0; i < this.leafData.length; i++) {
        const ld = this.leafData[i];
        ld.y += ld.vy * dt;
        ld.x += (ld.vx + Math.sin(this.elapsed * 1.1 + ld.phase) * 0.75) * dt;
        ld.z += (ld.vz + Math.cos(this.elapsed * 0.9 + ld.phase) * 0.65) * dt;
        ld.rx += dt * 1.8;
        ld.ry += dt * 1.3;
        const gY = groundHeightAt(ld.x, ld.z);
        if (ld.y < gY + 0.1 || Math.hypot(ld.x - this.px, ld.z - this.pz) > 48) {
          ld.x = this.px + (Math.random() - 0.5) * 68;
          ld.z = this.pz + (Math.random() - 0.5) * 68;
          ld.y = Math.max(this.py, groundHeightAt(ld.x, ld.z)) + 14 + Math.random() * 14;
          const tintHex = sec.biome === 'sakura' || this.season === 'spring'
            ? (i % 2 === 0 ? 0xf9a8d4 : 0x65a30d)
            : sec.biome === 'maple' || this.season === 'autumn'
              ? (i % 2 === 0 ? 0xea580c : 0xfbbf24)
              : (i % 3 === 0 ? 0x4ade80 : sec.treeTint);
          _color.setHex(tintHex);
          this.leafInst.setColorAt(i, _color);
        }
        _vec3.set(ld.x, ld.y, ld.z);
        _quat.setFromEuler(new THREE.Euler(ld.rx, ld.ry, 0));
        _scale.setScalar(ld.s);
        _mat4.compose(_vec3, _quat, _scale);
        this.leafInst.setMatrixAt(i, _mat4);
      }
      this.leafInst.instanceMatrix.needsUpdate = true;
      if (this.leafInst.instanceColor) this.leafInst.instanceColor.needsUpdate = true;
    }

    // Fluttering insects hovering near meadows & grass
    if (this.insectPoints) {
      const arr = this.insectPoints.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < this.insectBasePos.length; i++) {
        const b = this.insectBasePos[i];
        const t = this.elapsed * 2.2 + b.phase;
        const ix = this.px + b.x + Math.sin(t) * b.amp;
        const iz = this.pz + b.z + Math.cos(t * 1.3) * b.amp;
        const iy = groundHeightAt(ix, iz) + b.y + Math.sin(t * 2.6) * 0.25;
        arr[i * 3] = ix;
        arr[i * 3 + 1] = iy;
        arr[i * 3 + 2] = iz;
      }
      this.insectPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 3D Waypoint Beacon animation
    if (this.waypointBeacon && this.waypoint) {
      this.waypointBeacon.visible = true;
      const d = this.waypointBeacon.getObjectByName('beaconDiamond');
      if (d) {
        d.rotation.y += dt * 2.1;
        d.position.y = 14 + Math.sin(this.elapsed * 3.0) * 1.8;
      }
      // Auto-arrive notification when reaching custom waypoint
      const wDist = Math.hypot(this.waypoint.x - this.px, this.waypoint.z - this.pz);
      if (wDist <= 12) {
        this.sound.playClue();
        this.toast(
          this.language === 'bn' ? 'তুমি লোকেশন পিনে পৌঁছে গেছো!' : 'You arrived at your pinned location!',
          'good',
        );
        this.clearWaypoint();
      }
    }

    // 3D AI Mission Beacon animation + 'goto' arrival check
    if (this.missionBeacon && this.aiMission) {
      this.missionBeacon.visible = true;
      const md = this.missionBeacon.getObjectByName('missionDiamond');
      if (md) {
        md.rotation.y -= dt * 1.9;
        md.position.y = 18 + Math.sin(this.elapsed * 2.6 + 1) * 2.2;
      }
      if (this.aiMission.kind === 'goto') {
        const mDist = Math.hypot(this.aiMission.targetX - this.px, this.aiMission.targetZ - this.pz);
        if (mDist <= 20) {
          this.advanceAiMission('goto', undefined, 1);
        }
      }
    }

    // Volumetric 3D drifting sky clouds tracking around player
    for (let i = 0; i < this.cloudMeshes.length; i++) {
      const c = this.cloudMeshes[i];
      c.grp.position.x += c.speed * dt;
      if (c.grp.position.x - this.px > 480) c.grp.position.x = this.px - 480;
      if (c.grp.position.x - this.px < -480) c.grp.position.x = this.px + 480;
      if (c.grp.position.z - this.pz > 480) c.grp.position.z = this.pz - 480;
      if (c.grp.position.z - this.pz < -480) c.grp.position.z = this.pz + 480;
    }

    // Subtle footstep dust puffs when moving fast on dry land
    if (this.onGround && !this.isSwimming && !this.inBoat && this.isSprinting) {
      this.dustAccum += dt;
      if (this.dustAccum > 0.24) {
        this.dustAccum = 0;
        this.spawnParticles(this.px, this.py + 0.12, this.pz, 0xcab892, 2, 1.4);
      }
    }
  }

  private initFootprints() {
    const count = 80;
    const fpGeo = new THREE.PlaneGeometry(0.32, 0.56);
    fpGeo.rotateX(-Math.PI / 2);
    const fpMat = new THREE.MeshBasicMaterial({
      map: this.textures.footprint,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const inst = new THREE.InstancedMesh(fpGeo, fpMat, count);
    inst.frustumCulled = false;
    inst.renderOrder = 1;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    _color.setHex(0x6b533b);
    this.footprints = [];
    for (let i = 0; i < count; i++) {
      inst.setMatrixAt(i, zero);
      inst.setColorAt(i, _color);
      this.footprints.push({ x: 0, y: -999, z: 0, yaw: 0, age: 99, maxAge: 16, active: false });
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.footprintInst = inst;
    this.scene.add(inst);
    this.lastFootX = this.px;
    this.lastFootZ = this.pz;
  }

  private initSmokePool() {
    this.smokePool = [];
    const poolSize = this.isSoftwareGl ? 22 : 36;
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.smoke,
        color: 0xd1d5db,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.smokePool.push({ sprite, vx: 0, vy: 2, vz: 0, age: 99, maxAge: 4.5, baseScale: 0.7 });
    }
  }

  private updateFootprintsAndSmoke(dt: number) {
    // 1. Stamp alternating boot footprints on sand, swamp mud, dirt roads, and snow
    if (this.footprintInst) {
      const moved = Math.hypot(this.px - this.lastFootX, this.pz - this.lastFootZ);
      const stride = this.isSprinting ? 0.92 : 1.15;
      if (this.onGround && !this.isSwimming && !this.inBoat && moved >= stride) {
        const gh = groundHeightAt(this.px, this.pz);
        const swamp = isSwampAt(this.px, this.pz);
        const snow = gh > 25 || this.season === 'winter';
        const sand = gh >= SEA_LEVEL - 0.1 && gh < 2.2;
        const road = distToRoad(this.px, this.pz);
        const onRoad = road.dist < road.width * 0.6;
        if (sand || swamp || snow || onRoad) {
          this.lastFootX = this.px;
          this.lastFootZ = this.pz;
          const side = this.footprintLeft ? -0.17 : 0.17;
          this.footprintLeft = !this.footprintLeft;
          const perpX = Math.cos(this.pyaw) * side;
          const perpZ = -Math.sin(this.pyaw) * side;
          const fx = this.px + perpX;
          const fz = this.pz + perpZ;
          const fy = groundHeightAt(fx, fz) + 0.045;
          const idx = this.footprintCursor;
          this.footprintCursor = (this.footprintCursor + 1) % this.footprints.length;
          this.footprints[idx] = { x: fx, y: fy, z: fz, yaw: this.pyaw, age: 0, maxAge: 16, active: true };
          _color.setHex(swamp ? 0x2c2219 : snow ? 0x8ea4bc : sand ? 0x9d7f55 : 0x5c4632);
          this.footprintInst.setColorAt(idx, _color);
          if (this.footprintInst.instanceColor) this.footprintInst.instanceColor.needsUpdate = true;
        } else {
          this.lastFootX = this.px;
          this.lastFootZ = this.pz;
        }
      }

      let dirty = false;
      const tmpPos = new THREE.Vector3();
      const tmpQuat = new THREE.Quaternion();
      const tmpScale = new THREE.Vector3();
      const tmpMat = new THREE.Matrix4();
      const yAxis = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < this.footprints.length; i++) {
        const f = this.footprints[i];
        if (!f.active) continue;
        f.age += dt;
        dirty = true;
        if (f.age >= f.maxAge) {
          f.active = false;
          tmpMat.makeScale(0, 0, 0);
          this.footprintInst.setMatrixAt(i, tmpMat);
        } else {
          const life = 1 - f.age / f.maxAge;
          const s = life < 0.35 ? life / 0.35 : 1;
          tmpPos.set(f.x, f.y, f.z);
          tmpQuat.setFromAxisAngle(yAxis, f.yaw);
          tmpScale.set(s, 1, s);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          this.footprintInst.setMatrixAt(i, tmpMat);
        }
      }
      if (dirty) this.footprintInst.instanceMatrix.needsUpdate = true;
    }

    // 2. Rising billowing campfire & stove smoke plumes + glowing embers
    if (this.smokePool.length > 0) {
      this.smokeAccum += dt;
      if (this.smokeAccum >= 0.26) {
        this.smokeAccum = 0;
        for (const b of this.builds) {
          if ((b.type !== 'campfire' && b.type !== 'stove') || b.lit === false) continue;
          if (Math.hypot(b.x - this.px, b.z - this.pz) > 55) continue;
          const slot = this.smokePool.find((s) => s.age >= s.maxAge);
          if (slot) {
            slot.age = 0;
            slot.maxAge = 4.2 + Math.random() * 1.4;
            slot.baseScale = 0.55 + Math.random() * 0.3;
            slot.vx = 0.45 + (Math.random() - 0.5) * 0.45;
            slot.vy = 1.65 + Math.random() * 0.85;
            slot.vz = (Math.random() - 0.5) * 0.4;
            slot.sprite.position.set(
              b.x + (Math.random() - 0.5) * 0.35,
              b.y + (b.type === 'stove' ? 1.35 : 0.75),
              b.z + (Math.random() - 0.5) * 0.35,
            );
            slot.sprite.scale.setScalar(slot.baseScale);
            slot.sprite.visible = true;
            const smMat = slot.sprite.material as THREE.SpriteMaterial;
            smMat.opacity = 0.48;
            smMat.rotation = Math.random() * Math.PI * 2;
          }
          if (Math.random() < 0.45) {
            this.spawnParticles(b.x, b.y + (b.type === 'stove' ? 0.9 : 0.45), b.z, 0xff9e3d, 2, 1.3);
          }
        }
      }

      for (const s of this.smokePool) {
        if (s.age >= s.maxAge) continue;
        s.age += dt;
        if (s.age >= s.maxAge) {
          s.sprite.visible = false;
          continue;
        }
        const t = s.age / s.maxAge;
        s.sprite.position.x += (s.vx + Math.sin(this.elapsed * 0.8 + t * 4) * 0.35) * dt;
        s.sprite.position.y += s.vy * dt;
        s.sprite.position.z += s.vz * dt;
        const sc = s.baseScale + t * 3.1;
        s.sprite.scale.setScalar(sc);
        const smMat = s.sprite.material as THREE.SpriteMaterial;
        smMat.opacity = (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85) * 0.46;
        smMat.rotation += dt * 0.28;
      }
    }
  }

  private initWorldRealismExtras() {
    // 1. Soaring 3D Sky Flocks (eagles/hawks over mountains & seagulls over coast)
    this.skyFlock = [];
    const birdBodyGeo = new THREE.ConeGeometry(0.18, 0.95, 5);
    birdBodyGeo.rotateX(Math.PI / 2);
    const wingGeo = new THREE.BoxGeometry(1.45, 0.06, 0.42);
    wingGeo.translate(0.72, 0, 0);
    const birdTailGeo = new THREE.PlaneGeometry(0.38, 0.42);
    birdTailGeo.rotateX(-Math.PI / 2);
    const eagleMat = new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.78 });
    const gullMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const flockCount = this.isSoftwareGl ? 10 : 18;
    for (let i = 0; i < flockCount; i++) {
      const isGull = i % 2 === 0;
      const mat = isGull ? gullMat : eagleMat;
      const grp = new THREE.Group();
      const body = new THREE.Mesh(birdBodyGeo, mat);
      const lw = new THREE.Mesh(wingGeo, mat);
      lw.scale.x = -1;
      const rw = new THREE.Mesh(wingGeo, mat);
      const tail = new THREE.Mesh(birdTailGeo, mat);
      tail.position.z = -0.58;
      grp.add(body, lw, rw, tail);
      const scale = isGull ? 0.9 + Math.random() * 0.3 : 1.35 + Math.random() * 0.45;
      grp.scale.setScalar(scale);
      const cx = isGull ? (Math.random() - 0.5) * 180 : -60 + Math.random() * 140;
      const cz = isGull ? 95 + Math.random() * 85 : -90 + Math.random() * 110;
      const alt = isGull ? 24 + Math.random() * 16 : 38 + Math.random() * 24;
      const radius = 22 + Math.random() * 36;
      const speed = 0.16 + Math.random() * 0.14;
      const angle = Math.random() * Math.PI * 2;
      grp.position.set(cx + Math.cos(angle) * radius, alt, cz + Math.sin(angle) * radius);
      this.scene.add(grp);
      this.skyFlock.push({ grp, lw, rw, cx, cz, radius, alt, speed, angle, phase: Math.random() * Math.PI * 2 });
    }

    // 2. Instanced 3D Wildflower Meadows (2 draw calls total: stems + colorful blossoms)
    const flowerCount = this.isSoftwareGl ? 240 : 480;
    const stemGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.52, 6);
    stemGeo.translate(0, 0.26, 0);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f8f2d, roughness: 0.9 });
    const petalGeo = new THREE.IcosahedronGeometry(0.17, 1);
    petalGeo.scale(1.15, 0.6, 1.15);
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 });
    const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);
    const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, flowerCount);
    const flowerPalette = [0xfef08a, 0xf8fafc, 0xf9a8d4, 0xf87171, 0xc4b5fd, 0xfb923c, 0xfde047, 0x38bdf8];
    let fPlaced = 0;
    let seed = 77321;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const dummyM = new THREE.Matrix4();
    const dummyP = new THREE.Vector3();
    const dummyQ = new THREE.Quaternion();
    const dummyS = new THREE.Vector3();
    const yUp = new THREE.Vector3(0, 1, 0);
    for (let tries = 0; tries < 1800 && fPlaced < flowerCount; tries++) {
      const fx = (rand() - 0.5) * 480;
      const fz = (rand() - 0.5) * 460;
      const fh = groundHeightAt(fx, fz);
      if (fh < 2.0 || fh > 16.0) continue;
      if (distToRoad(fx, fz).dist < distToRoad(fx, fz).width * 0.72) continue;
      if (distToRiver(fx, fz) < 9) continue;
      if (isSwampAt(fx, fz)) continue;
      const sc = 0.75 + rand() * 0.95;
      const ry = rand() * Math.PI * 2;
      dummyP.set(fx, fh - 0.04, fz);
      dummyQ.setFromAxisAngle(yUp, ry);
      dummyS.set(sc, sc, sc);
      dummyM.compose(dummyP, dummyQ, dummyS);
      stemInst.setMatrixAt(fPlaced, dummyM);
      dummyP.set(fx, fh + 0.5 * sc, fz);
      dummyM.compose(dummyP, dummyQ, dummyS);
      petalInst.setMatrixAt(fPlaced, dummyM);
      _color.setHex(flowerPalette[Math.floor(rand() * flowerPalette.length)]);
      petalInst.setColorAt(fPlaced, _color);
      fPlaced++;
    }
    stemInst.count = fPlaced;
    petalInst.count = fPlaced;
    stemInst.instanceMatrix.needsUpdate = true;
    petalInst.instanceMatrix.needsUpdate = true;
    if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
    stemInst.computeBoundingSphere();
    petalInst.computeBoundingSphere();
    this.scene.add(stemInst, petalInst);

    // 2b. Lush Sculpted Rounded Leafy Shrubs & Bushes (1 draw call)
    const shrubCount = this.isSoftwareGl ? 90 : 160;
    const shrubGeo = new THREE.IcosahedronGeometry(0.95, 2);
    const sPos = shrubGeo.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < sPos.count; vi++) {
      const vx = sPos.getX(vi);
      const vy = sPos.getY(vi);
      const vz = sPos.getZ(vi);
      const lump = 0.88 + Math.sin(vx * 3.4 + vz * 2.8) * 0.12 + Math.cos(vy * 3.2) * 0.08;
      sPos.setXYZ(vi, vx * lump * 1.18, vy * lump * 0.78, vz * lump * 1.15);
    }
    shrubGeo.computeVertexNormals();
    shrubGeo.translate(0, 0.42, 0);
    const shrubMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.0,
      flatShading: false,
    });
    const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCount);
    shrubInst.receiveShadow = true;
    let shPlaced = 0;
    for (let tries = 0; tries < 950 && shPlaced < shrubCount; tries++) {
      const sxp = (rand() - 0.5) * 440;
      const szp = (rand() - 0.5) * 420;
      const shh = groundHeightAt(sxp, szp);
      if (shh < 2.1 || shh > 16.5) continue;
      if (distToRoad(sxp, szp).dist < distToRoad(sxp, szp).width * 0.78) continue;
      if (distToRiver(sxp, szp) < 8.5) continue;
      if (this.boxColliders.some((b) => Math.hypot(sxp - b.x, szp - b.z) < Math.hypot(b.hw, b.hd) + 2.2)) continue;
      const sc = 0.65 + rand() * 1.15;
      dummyP.set(sxp, shh - 0.1, szp);
      dummyQ.setFromAxisAngle(yUp, rand() * Math.PI * 2);
      dummyS.set(sc * (0.9 + rand() * 0.3), sc * (0.7 + rand() * 0.45), sc * (0.9 + rand() * 0.3));
      dummyM.compose(dummyP, dummyQ, dummyS);
      shrubInst.setMatrixAt(shPlaced, dummyM);
      _color.setHSL(0.28 + (rand() - 0.5) * 0.06, 0.52 + rand() * 0.16, 0.25 + rand() * 0.14);
      shrubInst.setColorAt(shPlaced, _color);
      shPlaced++;
    }
    shrubInst.count = shPlaced;
    shrubInst.instanceMatrix.needsUpdate = true;
    if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
    shrubInst.computeBoundingSphere();
    this.scene.add(shrubInst);

    // 3. Sculpted 3D Mountain Cliff Outcrops, Mossy Boulders & Shoreline Stones (1 draw call, smooth non-boxy!)
    const rockCount = this.isSoftwareGl ? 115 : 190;
    const boulderGeo = new THREE.DodecahedronGeometry(1.15, 2);
    const bPos = boulderGeo.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < bPos.count; vi++) {
      const vx = bPos.getX(vi);
      const vy = bPos.getY(vi);
      const vz = bPos.getZ(vi);
      const rugged = 0.86 + Math.sin(vx * 3.1 + vz * 2.7) * 0.14 + Math.cos(vy * 3.5) * 0.09;
      bPos.setXYZ(vi, vx * rugged, vy * rugged * 0.72, vz * rugged);
    }
    boulderGeo.computeVertexNormals();
    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: this.textures.stoneNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughness: 0.9,
      metalness: 0.04,
      flatShading: false,
    });
    const boulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, rockCount);
    boulderInst.castShadow = !this.isSoftwareGl;
    boulderInst.receiveShadow = true;
    let rPlaced = 0;
    for (let tries = 0; tries < 1000 && rPlaced < rockCount; tries++) {
      const rx = (rand() - 0.5) * 560;
      const rz = (rand() - 0.5) * 520;
      const rh = groundHeightAt(rx, rz);
      const onShore = rh >= SEA_LEVEL - 0.25 && rh <= 2.3;
      const onSlope = rh > 12.5 && rh < 32;
      if (!onShore && !onSlope) continue;
      if (distToRoad(rx, rz).dist < distToRoad(rx, rz).width * 0.8) continue;
      const sx = onShore ? 0.55 + rand() * 1.1 : 1.2 + rand() * 2.8;
      const sy = onShore ? 0.4 + rand() * 0.65 : 0.9 + rand() * 2.2;
      const sz = onShore ? 0.55 + rand() * 1.05 : 1.1 + rand() * 2.4;
      dummyP.set(rx, rh - sy * 0.35, rz);
      dummyQ.setFromEuler(new THREE.Euler(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4));
      dummyS.set(sx, sy, sz);
      dummyM.compose(dummyP, dummyQ, dummyS);
      boulderInst.setMatrixAt(rPlaced, dummyM);
      _color.setHex(onShore ? (rand() > 0.5 ? 0x6c757d : 0x868e96) : (rand() > 0.45 ? 0x5c6670 : 0x6e7b68));
      boulderInst.setColorAt(rPlaced, _color);
      rPlaced++;
    }
    boulderInst.count = rPlaced;
    boulderInst.instanceMatrix.needsUpdate = true;
    if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
    boulderInst.computeBoundingSphere();
    this.scene.add(boulderInst);

    // 4. Evening & Night Golden Fireflies floating over grass, bamboo & swamps
    const ffCount = this.isSoftwareGl ? 50 : 90;
    const ffPos = new Float32Array(ffCount * 3);
    this.fireflyBase = [];
    for (let i = 0; i < ffCount; i++) {
      const bx = (Math.random() - 0.5) * 90;
      const bz = (Math.random() - 0.5) * 90;
      const by = 0.6 + Math.random() * 4.2;
      ffPos[i * 3] = this.px + bx;
      ffPos[i * 3 + 1] = this.py + by;
      ffPos[i * 3 + 2] = this.pz + bz;
      this.fireflyBase.push({ x: bx, y: by, z: bz, phase: Math.random() * 6.28, amp: 0.7 + Math.random() * 1.6 });
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({
      color: 0xd9f99d,
      size: 0.42,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflyPoints = new THREE.Points(ffGeo, ffMat);
    this.fireflyPoints.frustumCulled = false;
    this.scene.add(this.fireflyPoints);

    // 5. Volumetric Sun God-Ray shafts drifting gently near player on clear days
    const rayCanvas = document.createElement('canvas');
    rayCanvas.width = 64;
    rayCanvas.height = 256;
    const rCtx = rayCanvas.getContext('2d')!;
    const rgx = rCtx.createLinearGradient(0, 0, 64, 0);
    rgx.addColorStop(0, 'rgba(255,248,205,0)');
    rgx.addColorStop(0.5, 'rgba(255,248,205,0.22)');
    rgx.addColorStop(1, 'rgba(255,248,205,0)');
    rCtx.fillStyle = rgx;
    rCtx.fillRect(0, 0, 64, 256);
    rCtx.globalCompositeOperation = 'destination-in';
    const rgy = rCtx.createLinearGradient(0, 0, 0, 256);
    rgy.addColorStop(0, 'rgba(255,255,255,0)');
    rgy.addColorStop(0.25, 'rgba(255,255,255,0.85)');
    rgy.addColorStop(0.85, 'rgba(255,255,255,0.25)');
    rgy.addColorStop(1, 'rgba(255,255,255,0)');
    rCtx.fillStyle = rgy;
    rCtx.fillRect(0, 0, 64, 256);
    const rayTex = new THREE.CanvasTexture(rayCanvas);
    rayTex.colorSpace = THREE.SRGBColorSpace;
    this.sunRayMeshes = [];
    const rayOffsets = [
      { ox: -22, oz: -28, rz: -0.45, w: 12, h: 68, op: 0.16 },
      { ox: 12, oz: -38, rz: -0.38, w: 16, h: 78, op: 0.14 },
      { ox: 36, oz: -18, rz: -0.42, w: 11, h: 64, op: 0.12 },
    ];
    rayOffsets.forEach((ro, idx) => {
      const rMat = new THREE.MeshBasicMaterial({
        map: rayTex,
        transparent: true,
        opacity: ro.op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ro.w, ro.h), rMat);
      rMesh.rotation.z = ro.rz;
      rMesh.frustumCulled = false;
      this.scene.add(rMesh);
      this.sunRayMeshes.push({ mesh: rMesh, baseOpacity: ro.op, phase: idx * 2.1, ox: ro.ox, oz: ro.oz });
    });
  }

  private updateWorldRealismExtras(dt: number, dayFactor: number) {
    const t = this.elapsed;
    // 1. Soaring 3D Sky Flocks (flapping climb + banking glide)
    for (let i = 0; i < this.skyFlock.length; i++) {
      const b = this.skyFlock[i];
      b.angle += b.speed * dt;
      const nx = b.cx + Math.cos(b.angle) * b.radius;
      const nz = b.cz + Math.sin(b.angle) * b.radius;
      const ny = b.alt + Math.sin(t * 0.6 + b.phase) * 2.6;
      b.grp.position.set(nx, ny, nz);
      b.grp.rotation.y = Math.atan2(-Math.sin(b.angle), Math.cos(b.angle));
      b.grp.rotation.z = 0.22;
      const glide = Math.sin(t * 0.45 + b.phase) > 0.25 ? 0.14 : 1.0;
      const flap = Math.sin(t * 7.2 + b.phase) * 0.58 * glide;
      b.lw.rotation.z = -flap;
      b.rw.rotation.z = flap;
    }

    // 2. Evening & Night Golden Fireflies drifting around player
    if (this.fireflyPoints) {
      const nightGlow = THREE.MathUtils.clamp((0.45 - dayFactor) / 0.4, 0, 1);
      const ffMat = this.fireflyPoints.material as THREE.PointsMaterial;
      ffMat.opacity = nightGlow * (0.65 + 0.35 * Math.sin(t * 3.1));
      if (nightGlow > 0.02) {
        const arr = (this.fireflyPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
        for (let i = 0; i < this.fireflyBase.length; i++) {
          const fb = this.fireflyBase[i];
          const wx = this.px + fb.x + Math.sin(t * 0.65 + fb.phase) * fb.amp * 2.2;
          const wz = this.pz + fb.z + Math.cos(t * 0.52 + fb.phase) * fb.amp * 2.2;
          const wy = Math.max(SEA_LEVEL + 0.4, groundHeightAt(wx, wz)) + fb.y + Math.sin(t * 1.4 + fb.phase) * 0.65;
          arr[i * 3] = wx;
          arr[i * 3 + 1] = wy;
          arr[i * 3 + 2] = wz;
        }
        (this.fireflyPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    // 3. Sun God-Rays visible on clear sunlit mornings/afternoons/sunsets
    const clearSky = this.weather === 'sunny' || this.weather === 'fog';
    const rayStrength = clearSky ? dayFactor : dayFactor * 0.15;
    for (const r of this.sunRayMeshes) {
      r.mesh.position.set(this.px + r.ox, this.py + 28, this.pz + r.oz);
      r.mesh.lookAt(this.camera.position.x, r.mesh.position.y, this.camera.position.z);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity =
        r.baseOpacity * rayStrength * (0.72 + 0.28 * Math.sin(t * 0.65 + r.phase));
    }
  }

  private initPlayer() {
    this.playerModel = createPlayerModel(this.mats);
    this.animator = new PlayerAnimator(this.playerModel, this.mats);
    this.animator.onEquipSound = (equipping) => {
      if (equipping) this.sound.playEquip();
      else this.sound.playUnequip();
    };
    this.py = walkableHeightAt(this.px, this.pz);
    this.playerModel.group.position.set(this.px, this.py, this.pz);
    this.scene.add(this.playerModel.group);
  }

  private updateSeasonVisuals() {
    if (this.season === 'spring') {
      this.mats.sakura.color.setHex(0xf472b6);
      this.mats.maple.color.setHex(0x65a30d);
      this.mats.pine.color.setHex(0x26633b);
      this.petalMat.color.setHex(0xf9a8d4);
      this.petalPoints.visible = true;
    } else if (this.season === 'summer') {
      this.mats.sakura.color.setHex(0x4ade80);
      this.mats.maple.color.setHex(0x22c55e);
      this.mats.pine.color.setHex(0x1f5f35);
      this.petalPoints.visible = false;
    } else if (this.season === 'autumn') {
      this.mats.sakura.color.setHex(0xf59e0b);
      this.mats.maple.color.setHex(0xdc2626);
      this.mats.pine.color.setHex(0x3f6212);
      this.petalMat.color.setHex(0xf97316);
      this.petalPoints.visible = true;
    } else {
      this.mats.sakura.color.setHex(0xe2e8f0);
      this.mats.maple.color.setHex(0xcbd5e1);
      this.mats.pine.color.setHex(0xdbeafe);
      this.petalMat.color.setHex(0xffffff);
      this.petalPoints.visible = true;
    }
  }

  // Events
  private attachEvents() {
    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
      if (!this.started || this.paused) return;
      if (e.code === 'Escape' && this.buildMode) { this.toggleBuildMode(false); return; }
      if (e.code === 'Space') { e.preventDefault(); this.jump(); }
      if (e.code === 'KeyE') this.interact();
      if (e.code === 'KeyF') this.attack();
      if (e.code === 'KeyC') this.toggleCrouch();
      if (e.code === 'KeyX') this.toggleSit();
      if (e.code === 'KeyG') this.playDance();
      if (e.code === 'KeyR' && this.buildMode) this.rotateBuild();
      if (e.code >= 'Digit1' && e.code <= 'Digit5') this.selectSlot(Number(e.code.replace('Digit', '')) - 1);
    };
    const onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const el = this.renderer.domElement;
    el.style.touchAction = 'none';

    const onPointerDown = (e: PointerEvent) => {
      this.sound.unlock();
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = this.activePointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;

      if (this.activePointers.size === 1) {
        // Full 360-degree yaw + wide vertical pitch allowing full sky upward look!
        const pitchSign = this.cameraInvertY ? -1 : 1;
        this.camYaw -= dx * 0.0062;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0052 * pitchSign, -0.62, 1.28);
      } else if (this.activePointers.size >= 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.prevPinchDist > 0) {
          const delta = dist - this.prevPinchDist;
          this.camDist = THREE.MathUtils.clamp(this.camDist - delta * 0.05, 5.5, 34);
        }
        this.prevPinchDist = dist;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.prevPinchDist = 0;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.014, 5.5, 34);
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('webglcontextlost', (e) => e.preventDefault());

    this._cleanupEvents = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('wheel', onWheel);
    };
  }
  private _cleanupEvents = () => {};

  // Loop with software WebGL afterDraw pacing
  private startLoop() {
    if (this.loopStarted) return;
    this.loopStarted = true;
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(tick, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private update(dt: number) {
    // Animate ocean ripples gently even on title screen
    this.textures.water.offset.x = (this.elapsed * 0.03) % 1;
    this.textures.water.offset.y = (this.elapsed * 0.022) % 1;

    // Rotating lighthouse beams & bobbing clues
    for (const bm of this.lighthouseBeams) {
      bm.rotation.y += dt * 0.65;
    }
    this.clueMeshes.forEach((cg) => {
      const bob = cg.getObjectByName('bob');
      if (bob) {
        bob.rotation.y += dt * 1.4;
        bob.position.y = 1.45 + Math.sin(this.elapsed * 2.5) * 0.16;
      }
    });
    for (const cr of this.crystalNodes) {
      cr.rotation.y += dt * 0.4;
    }

    this.updateSkyAndWeather(dt);

    if (!this.started) {
      // Gentle cinematic island orbit camera on title screen
      const ang = this.elapsed * 0.08 + 0.3;
      this.camera.position.set(Math.sin(ang) * 95 + 22, 38, Math.cos(ang) * 95 + 50);
      this.camera.lookAt(18, 8, 22);
      return;
    }

    if (this.paused || this.gameOver) return;

    this.updateDayCycleAndStats(dt);
    this.updatePlayer(dt);
    this.updateAnimals(dt);
    this.updateEnemies(dt);
    const isNight = this.timeOfDay < 0.22 || this.timeOfDay > 0.78;
    const colFn = (x: number, z: number, r: number) => this.resolveSolidCollision(x, z, r);
    updateSurvivorsAI(this.survivors, this.zombies, dt, this.px, this.pz, isNight, (z, dmg) => {
      this.damageZombie(z, dmg);
    }, colFn);
    updateZombiesAI(
      this.zombies,
      dt,
      this.px,
      this.py,
      this.pz,
      isNight,
      this.isCrouching(),
      this.camera.position,
      (dmg) => this.damagePlayer(dmg),
      (kind, dist) => this.sound.playZombieGroan(kind, dist),
      colFn,
    );
    // Gentle wind sway on tropical jungle canopies & extra swamp fog feeling
    for (let i = 0; i < this.jungleCanopies.length; i++) {
      this.jungleCanopies[i].rotation.z = Math.sin(this.elapsed * 0.7 + i * 1.3) * 0.018;
    }
    this.updateProjectiles(dt);
    this.updateFishing(dt);
    this.updateGrassAndTrees(dt);
    this.updateParticles(dt);
    this.updateFallingTrees(dt);
    this.updateAmbientLife(dt);
    this.updateFootprintsAndSmoke(dt);
    this.updateDrops(dt);
    this.updateRipples(dt);
    this.updateInteractiveProps(dt);
    this.updateBuildGhost();
    this.updateInteractPrompt();
    this.updateCamera(dt);

    // Update live environment sound ambience mixer
    const rainLevel = this.weather === 'storm' ? 1 : this.weather === 'rain' ? 0.72 : 0;
    const h = groundHeightAt(this.px, this.pz);
    const oceanProx = h < 3.6 ? THREE.MathUtils.clamp(1 - (h - SEA_LEVEL) / 3.2, 0.25, 1) : 0;
    let fireProx = 0;
    for (const b of this.builds) {
      if ((b.type === 'campfire' || b.type === 'stove') && b.lit !== false) {
        const d = Math.hypot(b.x - this.px, b.z - this.pz);
        if (d < 16) fireProx = Math.max(fireProx, 1 - d / 16);
      }
    }
    if (this.customGlbMixer) this.customGlbMixer.update(dt);
    for (const pm of this.propGlbMixers) pm.update(dt);
    const zoneNow = getZoneAt(this.px, this.pz);
    const forestProx = zoneNow.id === 'pine_forest' || zoneNow.id === 'bamboo_forest' || zoneNow.id === 'temple' || zoneNow.id === 'dense_jungle' || zoneNow.id === 'swamp' ? 0.85 : 0.35;
    this.sound.setAmbience(rainLevel, oceanProx, fireProx, forestProx, isNight);

    // Toasts decay
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].ttl -= dt;
      if (this.toasts[i].ttl <= 0) this.toasts.splice(i, 1);
    }

    this.saveTimer += dt;
    if (this.saveTimer > 12) {
      this.saveTimer = 0;
      this.saveGame();
    }

    this.snapTimer += dt;
    if (this.snapTimer >= 0.1) {
      this.snapTimer = 0;
      this.pushSnapshot();
    }
  }

  private updateSkyAndWeather(dt: number) {
    const sunAngle = (this.timeOfDay - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sunHoriz = Math.cos(sunAngle);

    this.sunLight.position.set(this.px + sunHoriz * 110, Math.max(12, sunElev * 120), this.pz + 55);
    this.sunLight.target.position.set(this.px, this.py, this.pz);
    this.sunDisc.position.set(this.px + sunHoriz * 240, sunElev * 190, this.pz - 120);
    this.moonDisc.position.set(this.px - sunHoriz * 240, -sunElev * 190, this.pz - 120);

    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.15) / 0.5, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(sunElev - 0.08) * 5, 0, 1);
    if (this.starPoints) {
      this.starPoints.position.set(this.px, 0, this.pz);
      (this.starPoints.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp((1 - dayFactor) * 0.92, 0, 0.92);
    }

    // Sky color smoothly transitions across day, sunset, night, and weather
    const nightCol = new THREE.Color(0x0b162d);
    const dayCol = this.weather === 'storm' ? new THREE.Color(0x3a4a5e)
      : this.weather === 'rain' ? new THREE.Color(0x5d7a94)
        : this.weather === 'fog' ? new THREE.Color(0x9fb0bd)
          : this.weather === 'snow' ? new THREE.Color(0xc2d4e6)
            : new THREE.Color(0x7cc4fa);
    const sunsetCol = new THREE.Color(0xf4a261);

    _color.copy(nightCol).lerp(dayCol, dayFactor).lerp(sunsetCol, sunsetFactor * 0.45);
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4);
      _color.lerp(new THREE.Color(0xffffff), this.lightningFlash * 0.7);
    }

    (this.scene.background as THREE.Color).copy(_color);
    const secFog = new THREE.Color(getSectorAt(this.px, this.pz).fogHex);
    this.fog.color.copy(_color).lerp(secFog, dayFactor * 0.22);
    const baseDensity = this.weather === 'fog' ? 0.011 : this.weather === 'storm' ? 0.0062 : this.weather === 'rain' ? 0.0048 : this.graphics === 'low' ? 0.0042 : 0.0022;
    this.fog.density = THREE.MathUtils.damp(this.fog.density, baseDensity, 2.5, dt);

    const isStormDim = this.weather === 'storm' || this.weather === 'rain' ? 0.68 : 1;
    this.sunLight.intensity = THREE.MathUtils.lerp(0.28, 1.75, dayFactor) * isStormDim + this.lightningFlash * 3.0;
    this.sunLight.color.setHex(sunsetFactor > 0.35 ? 0xffbf80 : dayFactor > 0.3 ? 0xfff3d8 : 0x9ab4e8);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.32, 0.85, dayFactor);

    // Sync custom GLSL ocean water shader uniforms with dynamic sky, sun, and fog
    if (this.waterShaderMat) {
      const u = this.waterShaderMat.uniforms;
      u.uTime.value = this.elapsed;
      u.uSkyColor.value.copy(_color);
      u.uSunColor.value.copy(this.sunLight.color);
      u.uSunDir.value.set(sunHoriz, Math.max(0.08, sunElev), 0.45).normalize();
      u.uFogColor.value.copy(this.fog.color);
      u.uFogDensity.value = this.fog.density;
    }

    this.updateWorldRealismExtras(dt, dayFactor);

    // Random storm lightning
    if (this.weather === 'storm' && Math.random() < dt * 0.14) {
      this.lightningFlash = 1.0;
      this.spawnLightningBolt();
      this.sound.playThunder();
    }
    if (this.lightningBolt && this.lightningBoltTtl > 0) {
      this.lightningBoltTtl -= dt;
      if (this.lightningBoltTtl <= 0) {
        this.lightningBolt.visible = false;
      } else {
        const mat = this.lightningBolt.material as THREE.LineBasicMaterial;
        mat.opacity = Math.min(1, this.lightningBoltTtl / 0.18);
      }
    }

    // Lantern point lights stronger at night
    for (const pl of this.lanternLights) {
      pl.intensity = (1.1 - dayFactor * 0.75) * 1.85;
    }

    // Weather particles
    const showWeather = this.weather === 'rain' || this.weather === 'storm' || this.weather === 'snow';
    this.weatherPoints.visible = showWeather;
    if (showWeather) {
      this.weatherMat.color.setHex(this.weather === 'snow' ? 0xffffff : 0xc0e4ff);
      this.weatherMat.size = this.weather === 'snow' ? 0.62 : 0.3;
      const arr = this.weatherGeo.attributes.position.array as Float32Array;
      const fallSpeed = this.weather === 'snow' ? 6.5 : this.weather === 'storm' ? 38 : 28;
      for (let i = 0; i < this.weatherCount; i++) {
        arr[i * 3 + 1] -= fallSpeed * dt;
        arr[i * 3] += (this.weather === 'snow' ? Math.sin(this.elapsed + i) * 1.4 : this.weather === 'storm' ? 8 : 1.5) * dt;
        if (arr[i * 3 + 1] < this.py - 8) {
          arr[i * 3] = this.px + (Math.random() - 0.5) * 85;
          arr[i * 3 + 1] = this.py + 28 + Math.random() * 14;
          arr[i * 3 + 2] = this.pz + (Math.random() - 0.5) * 85;
        }
      }
      this.weatherGeo.attributes.position.needsUpdate = true;

      // Rain ground splash ripples around player
      if (this.weather === 'rain' || this.weather === 'storm') {
        this.rainRippleAccum += dt;
        const interval = this.weather === 'storm' ? 0.08 : 0.14;
        if (this.rainRippleAccum >= interval) {
          this.rainRippleAccum = 0;
          const rx = this.px + (Math.random() - 0.5) * 26;
          const rz = this.pz + (Math.random() - 0.5) * 26;
          const ry = Math.max(SEA_LEVEL + 0.08, groundHeightAt(rx, rz) + 0.06);
          this.spawnRipple(rx, ry, rz, 0.9, 0.45);
        }
      }
    }

    // Petals drift
    if (this.petalPoints.visible) {
      const pArr = this.petalGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < pArr.length / 3; i++) {
        pArr[i * 3 + 1] -= 2.1 * dt;
        pArr[i * 3] += Math.sin(this.elapsed * 0.8 + i) * 1.2 * dt;
        if (pArr[i * 3 + 1] < this.py - 4) {
          pArr[i * 3] = this.px + (Math.random() - 0.5) * 72;
          pArr[i * 3 + 1] = this.py + 20 + Math.random() * 8;
          pArr[i * 3 + 2] = this.pz + (Math.random() - 0.5) * 72;
        }
      }
      this.petalGeo.attributes.position.needsUpdate = true;
    }
  }

  private getBangladeshTimeOfDay(): number {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 12) % 24;
      const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
      const s = Number(parts.find((p) => p.type === 'second')?.value ?? 0);
      return (h * 3600 + m * 60 + s) / 86400;
    } catch {
      const now = new Date();
      const utcSec = now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds();
      return ((utcSec + 6 * 3600) % 86400) / 86400;
    }
  }

  private updateDayCycleAndStats(dt: number) {
    // Locked to real Bangladesh time (Asia/Dhaka, UTC+6)
    const prevTime = this.timeOfDay;
    this.timeOfDay = this.getBangladeshTimeOfDay();
    if (this.timeOfDay < prevTime - 0.5) {
      this.onNewDay();
    }

    // Gentle realistic survival decay
    this.stats.hunger = Math.max(0, this.stats.hunger - dt * 0.22);
    this.stats.water = Math.max(0, this.stats.water - dt * 0.28);
    this.stats.sleep = Math.max(0, this.stats.sleep - dt * 0.14);

    // Temperature influenced by weather, season, snow mountain, and nearby campfire/torch
    let targetTemp = this.season === 'winter' ? 40 : this.season === 'summer' ? 84 : 68;
    if (this.weather === 'rain' || this.weather === 'storm') targetTemp -= 18;
    if (this.weather === 'snow') targetTemp -= 26;
    if (this.py > 20) targetTemp -= 22;
    const held = this.hotbar[this.selectedSlot];
    if (held?.itemId === 'torch') targetTemp += 22;
    if (this.builds.some((b) => (b.type === 'campfire' || b.type === 'stove') && b.lit !== false && Math.hypot(b.x - this.px, b.z - this.pz) < 10)) {
      targetTemp += 28;
    }
    targetTemp = THREE.MathUtils.clamp(targetTemp, 10, 95);
    this.stats.temperature = THREE.MathUtils.damp(this.stats.temperature, targetTemp, 0.2, dt);

    if (this.stats.hunger <= 0 || this.stats.water <= 0 || this.stats.temperature < 15) {
      this.stats.hp = Math.max(0, this.stats.hp - dt * 1.8);
      if (this.stats.hp <= 0) this.triggerPlayerDown();
    }

    // Energy recovery when resting
    if (this.isSprinting) {
      this.stats.energy = Math.max(0, this.stats.energy - dt * 6.5);
    } else {
      this.stats.energy = Math.min(100, this.stats.energy + dt * 5.2);
    }

    // Rain extinguishes open campfires
    if (this.weather === 'rain' || this.weather === 'storm') {
      for (const b of this.builds) {
        if (b.type === 'campfire' && b.lit !== false && Math.random() < dt * 0.08) {
          b.lit = false;
          const m = this.buildMeshes.get(b.id);
          const f = m?.getObjectByName('flame');
          if (f) f.visible = false;
        }
      }
    }

    // Armor defense from bag/hotbar
    let def = 0;
    const allSlots = [...this.hotbar, ...this.bag];
    if (allSlots.some((s) => s?.itemId === 'samurai_armor')) def += 42;
    if (allSlots.some((s) => s?.itemId === 'shield')) def += 12;
    this.stats.defense = def;
  }

  private onNewDay() {
    this.day++;
    const seasonOrder: SeasonType[] = ['spring', 'summer', 'autumn', 'winter'];
    if (this.day % 4 === 1) {
      this.season = seasonOrder[(Math.floor((this.day - 1) / 4)) % 4];
      this.updateSeasonVisuals();
      this.toast(this.language === 'bn' ? `নতুন ঋতু শুরু: ${this.seasonLabelBn()}` : `New season: ${this.season}`, 'info');
    }
    // Regrow harvested trees/nodes after 3 days
    for (const node of this.resources) {
      if (!node.alive && this.day >= node.regrowDay) {
        node.alive = true;
        node.hp = node.maxHp;
        if (node.mesh) node.mesh.visible = true;
        this.restoreInstancedNode(node);
      }
    }
    // Regrow cut grass tufts on new day
    for (const gn of this.grassNodes) {
      if (gn.cut && this.day >= gn.regrowDay) {
        gn.cut = false;
      }
    }
    // Respawn animals
    for (const a of this.animals) {
      if (!a.alive && this.day >= a.respawnDay) {
        a.alive = true;
        a.hp = a.maxHp;
        a.x = a.homeX;
        a.z = a.homeZ;
        a.group.visible = true;
      }
    }
    // Random dynamic weather
    const roll = Math.random();
    if (this.season === 'winter' && roll < 0.45) this.weather = 'snow';
    else if (roll < 0.16) this.weather = 'rain';
    else if (roll < 0.24) this.weather = 'fog';
    else if (roll < 0.28) this.weather = 'storm';
    else this.weather = 'sunny';

    // Reset crop watering & rebuild growth
    this.rebuildCropMeshes();

    // Every 7 days: night raid warning & spawn raiders near player
    if (this.day % 7 === 0 && this.day !== this.lastRaidDay) {
      this.lastRaidDay = this.day;
      this.toast(this.language === 'bn' ? 'সতর্কতা! ৭ম দিনে ডাকাতদের হামলা শুরু হয়েছে!' : 'Warning! Day 7 bandit raid incoming!', 'warn');
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        this.spawnEnemy(i === 0 ? 'heavy' : 'bandit', this.px + Math.cos(ang) * 32, this.pz + Math.sin(ang) * 32, `raid_${this.day}_${i}`);
      }
    }
    this.saveGame();
  }

  private updatePlayer(dt: number) {
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.rollTimer > 0) this.rollTimer -= dt;

    // Sleep pose countdown before advancing to morning
    if (this.sleepPoseTimer > 0) {
      this.sleepPoseTimer -= dt;
      this.animator.update(dt, 'sleep', 0, true, false);
      if (this.sleepPoseTimer <= 0) {
        this.onNewDay();
        this.stats.sleep = 100;
        this.stats.energy = 100;
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 35);
        this.saveGame();
        this.sound.playClue();
        this.toast(this.language === 'bn' ? 'বিশ্রাম সম্পন্ন! খেলা সেভ হয়েছে।' : 'Rested! Game saved.', 'good');
        this.pushSnapshot();
      }
      return;
    }

    let ix = this.joyX;
    let iy = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }

    // Cancel sitting or fishing if player walks away
    if (mag > 0.14) {
      if (this.sitHeld) this.sitHeld = false;
      if (this.fishing.active && this.fishing.phase === 'waiting') {
        this.fishing.active = false;
        this.hideFishingVisuals();
      }
    }

    this.isSprinting = (this.sprintHeld || this.keys.has('ShiftLeft')) && this.stats.energy > 6 && mag > 0.1 && !this.sitHeld;
    const sleepSlow = this.stats.sleep < 20 ? 0.72 : 1;
    let speed = this.inBoat ? 17.5 : this.isCrouching() ? 4.8 : this.isSprinting ? 13.0 : 8.4;
    speed *= sleepSlow;
    if (this.rollTimer > 0) speed = 17.5;
    if (this.sitHeld) speed = 0;

    // Camera-relative movement direction
    const forwardX = -Math.sin(this.camYaw);
    const forwardZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    const mx = rightX * ix - forwardX * iy;
    const mz = rightZ * ix - forwardZ * iy;

    const moveSpeed = mag > 0.08 && !this.sitHeld ? speed * mag : 0;

    if (moveSpeed > 0.1) {
      const nextX = THREE.MathUtils.clamp(this.px + mx * speed * dt, -(HALF_WORLD_X - 60), HALF_WORLD_X - 60);
      const nextZ = THREE.MathUtils.clamp(this.pz + mz * speed * dt, -(HALF_WORLD_Z - 60), HALF_WORLD_Z - 60);
      const nextGround = walkableHeightAt(nextX, nextZ);

      if (this.inBoat) {
        // Strict water lock: boats cannot drive onto dry land! Slide smoothly along shoreline.
        const waterOk = (x: number, z: number) =>
          groundHeightAt(x, z) < SEA_LEVEL - 0.12 && walkableHeightAt(x, z) < SEA_LEVEL - 0.12;
        if (waterOk(nextX, nextZ)) {
          this.px = nextX;
          this.pz = nextZ;
        } else if (waterOk(nextX, this.pz)) {
          this.px = nextX;
        } else if (waterOk(this.px, nextZ)) {
          this.pz = nextZ;
        }
        const boat = this.boats.find((b) => b.id === this.activeBoatId);
        if (boat) {
          boat.x = this.px;
          boat.z = this.pz;
          boat.yaw = Math.atan2(mx, mz);
          boat.group.position.set(boat.x, SEA_LEVEL + 0.1 + Math.sin(this.elapsed * 2.5) * 0.12, boat.z);
          boat.group.rotation.y = boat.yaw;
        }
        if (this.elapsed - this.lastWaterRippleTime > 0.25) {
          this.lastWaterRippleTime = this.elapsed;
          this.spawnRipple(this.px, SEA_LEVEL + 0.08, this.pz, 3.2, 1.1);
        }
      } else {
        // Enforce real solid collision against buildings, vehicles, trees, rocks, player builds & sheer cliffs!
        const curG = walkableHeightAt(this.px, this.pz);
        const stepSlope = nextGround - curG;
        const stepDist = Math.max(0.05, Math.hypot(nextX - this.px, nextZ - this.pz));
        let tx = nextX;
        let tz = nextZ;
        if (!isOnBridge(tx, tz) && stepSlope / stepDist > 1.38 && nextGround > 10) {
          // Block walking straight up sheer vertical mountain cliffs
          tx = this.px;
          tz = this.pz;
        }
        const resolved = this.resolveSolidCollision(tx, tz, 0.58, this.py);
        this.px = resolved.x;
        this.pz = resolved.z;
      }

      const targetYaw = Math.atan2(mx, mz);
      let diff = targetYaw - this.pyaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pyaw += diff * (1 - Math.exp(-12 * dt));
      this.walkPhase += dt * (this.isSprinting ? 14 : 9);
    }

    const groundY = walkableHeightAt(this.px, this.pz);
    this.isSwimming = !this.inBoat && groundY < SEA_LEVEL - 0.35;

    if (this.inBoat) {
      this.py = SEA_LEVEL + 0.55;
      this.pvy = 0;
      this.onGround = true;
    } else if (this.isSwimming) {
      this.py = SEA_LEVEL - 0.35 + Math.sin(this.elapsed * 3) * 0.08;
      this.pvy = 0;
      this.onGround = true;
      if (this.elapsed - this.lastWaterRippleTime > (moveSpeed > 0.5 ? 0.22 : 0.65)) {
        this.lastWaterRippleTime = this.elapsed;
        this.spawnRipple(this.px, SEA_LEVEL + 0.08, this.pz, moveSpeed > 0.5 ? 2.4 : 1.6, 0.9);
      }
    } else {
      this.pvy -= 26 * dt;
      this.py += this.pvy * dt;
      if (this.py <= groundY) {
        this.py = groundY;
        this.pvy = 0;
        this.onGround = true;
      }
    }

    this.playerModel.group.position.set(this.px, this.py, this.pz);
    this.playerModel.group.rotation.y = this.pyaw;
    this.playerModel.shieldMesh.visible = this.shieldHeld;

    // Determine full 20+ state LocomotionState & drive PlayerAnimator
    let loco: LocomotionState = 'idle';
    if (this.inBoat) loco = 'boat';
    else if (this.isSwimming) loco = 'swim';
    else if (!this.onGround) loco = 'jump';
    else if (this.sitHeld) loco = 'sit';
    else if (this.fishing.active && this.fishing.phase !== 'caught') loco = 'fish_wait';
    else if (this.isCrouching()) loco = 'sneak';
    else if (moveSpeed > 0.2) loco = this.isSprinting ? 'sprint' : mag > 0.65 ? 'run' : 'walk';

    this.animator.update(dt, loco, moveSpeed, this.onGround, this.shieldHeld);

    // Surface-aware footsteps synced to walk cycle
    if (!this.inBoat && this.onGround && moveSpeed > 0.6 && !this.sitHeld) {
      this.stepAccum += dt * (loco === 'sprint' ? 14.5 : loco === 'run' ? 11 : loco === 'swim' ? 7 : 8.5);
      if (this.stepAccum >= Math.PI) {
        this.stepAccum -= Math.PI;
        const surf = this.getSurfaceAt(this.px, this.pz);
        this.sound.playFootstep(surf);
        if (surf === 'water') {
          this.spawnRipple(this.px, Math.max(SEA_LEVEL + 0.08, this.py + 0.06), this.pz, 1.8, 0.7);
        }
      }
    }

    // Track zone discovery
    const zone = getZoneAt(this.px, this.pz);
    if (!this.discoveredZones.includes(zone.id) && zone.id !== 'ocean' && zone.id !== 'island_wilds') {
      this.discoveredZones.push(zone.id);
      this.gainXp(25);
      this.toast(this.language === 'bn' ? `নতুন এলাকা আবিষ্কৃত: ${zone.nameBn}` : `Discovered: ${zone.nameEn}`, 'good');
    }
  }

  private getSurfaceAt(x: number, z: number): FootstepSurface {
    if (this.isSwimming) return 'water';
    const gh = groundHeightAt(x, z);
    if (gh < SEA_LEVEL + 0.12) return 'water';
    // Check wooden bridges
    for (const b of BRIDGE_SPOTS) {
      if (Math.hypot(x - b.x, z - b.z) < 9.5) return 'wood';
    }
    // Check player-built wood/floor pieces
    for (const b of this.builds) {
      if ((b.type === 'foundation' || b.type === 'floor' || b.type === 'stairs') && Math.hypot(x - b.x, z - b.z) < 2.6) {
        return b.tier === 'stone' ? 'stone' : 'wood';
      }
    }
    if (gh < 1.85) return 'sand';
    if (gh > 18) return 'stone';
    return 'grass';
  }

  private updateCamera(dt: number) {
    const desiredDist = this.inBoat ? Math.max(this.camDist, 18) : this.camDist;
    const pivotX = this.px;
    const pivotY = this.py + 2.15;
    const pivotZ = this.pz;

    const dirX = Math.sin(this.camYaw) * Math.cos(this.camPitch);
    const dirZ = Math.cos(this.camYaw) * Math.cos(this.camPitch);
    const dirY = Math.sin(this.camPitch);

    // Camera Collision System: pull camera forward if blocked by terrain, buildings, or trees
    let safeDist = desiredDist;
    const steps = 10;
    for (let i = 2; i <= steps; i++) {
      const t = i / steps;
      const d = desiredDist * t;
      const sx = pivotX + dirX * d;
      const sy = pivotY + dirY * d;
      const sz = pivotZ + dirZ * d;

      // Ground clearance check
      const gh = groundHeightAt(sx, sz);
      if (sy < gh + 1.2) {
        safeDist = Math.min(safeDist, Math.max(4.5, d - 0.6));
        break;
      }

      // Building collision check
      let blocked = false;
      for (const b of this.builds) {
        if (b.type === 'wall' || b.type === 'door' || b.type === 'window' || b.type === 'two_story_house' || b.type === 'storage_shed') {
          const rad = b.type === 'two_story_house' ? 4.4 : 2.5;
          const height = b.type === 'two_story_house' ? 7.8 : 4.2;
          if (Math.hypot(sx - b.x, sz - b.z) < rad && sy < b.y + height) {
            safeDist = Math.min(safeDist, Math.max(4.2, d - 0.8));
            blocked = true;
            break;
          }
        }
      }
      if (blocked) break;

      // Tree trunk occlusion check (near player only for speed)
      if (d < 14) {
        for (const r of this.resources) {
          if (!r.alive || !r.kind.startsWith('tree')) continue;
          if (Math.hypot(sx - r.x, sz - r.z) < 1.35 && sy < r.y + 5.8) {
            safeDist = Math.min(safeDist, Math.max(4.2, d - 0.9));
            blocked = true;
            break;
          }
        }
      }
      if (blocked) break;
    }

    const tx = pivotX + dirX * safeDist;
    const tz = pivotZ + dirZ * safeDist;
    const terrainUnderCam = groundHeightAt(tx, tz);
    // Allow camera to drop comfortably low when looking UP toward the sky/treetops!
    const ty = Math.max(terrainUnderCam + 0.92, pivotY + dirY * safeDist);

    // When camPitch < 0 (tilted upward), smoothly raise lookAt Y so player sees sky, birds, clouds & peaks
    const lookLift = this.camPitch < 0 ? Math.abs(this.camPitch) * 20 : 0;
    const lookAheadX = -Math.sin(this.camYaw) * (this.camPitch < 0 ? Math.abs(this.camPitch) * 14 : 0);
    const lookAheadZ = -Math.cos(this.camYaw) * (this.camPitch < 0 ? Math.abs(this.camPitch) * 14 : 0);

    _vec3.set(tx, ty, tz);
    this.camPos.lerp(_vec3, 1 - Math.exp(-10 * dt));
    _vec3b.set(pivotX + lookAheadX, pivotY + lookLift, pivotZ + lookAheadZ);
    this.camLook.lerp(_vec3b, 1 - Math.exp(-12 * dt));

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private updateAnimals(dt: number) {
    for (const a of this.animals) {
      if (!a.alive) continue;
      const distPlayer = Math.hypot(a.x - this.px, a.z - this.pz);
      // Distance LOD: pause AI updates for far animals
      if (distPlayer > 140) continue;

      if (a.productCooldown > 0) a.productCooldown -= dt;
      a.timer -= dt;

      if (a.kind === 'deer' || a.kind === 'rabbit') {
        if (distPlayer < 12) a.state = 'flee';
        else if (a.state === 'flee' && distPlayer > 22) a.state = 'wander';
      } else if (a.kind === 'wolf' || a.kind === 'bear' || a.kind === 'boar') {
        if (distPlayer < 14) a.state = 'chase';
        else if (a.state === 'chase' && distPlayer > 26) a.state = 'wander';
      }

      if (a.timer <= 0 && a.state !== 'flee' && a.state !== 'chase') {
        const r = Math.random();
        const canGraze = a.kind === 'deer' || a.kind === 'cow' || a.kind === 'goat' || a.kind === 'horse' || a.kind === 'rabbit' || a.kind === 'chicken' || a.kind === 'boar';
        a.state = canGraze && r < 0.36 ? 'graze' : r < 0.62 ? 'idle' : 'wander';
        a.yaw = Math.random() * Math.PI * 2;
        a.timer = a.state === 'graze' ? 3.2 + Math.random() * 3.5 : 2 + Math.random() * 4;
      }

      let moveSpeed = 0;
      if (a.state === 'wander') moveSpeed = 2.0;
      else if (a.state === 'flee') {
        a.yaw = Math.atan2(a.x - this.px, a.z - this.pz);
        moveSpeed = 6.2;
      } else if (a.state === 'chase') {
        a.yaw = Math.atan2(this.px - a.x, this.pz - a.z);
        moveSpeed = a.kind === 'wolf' ? 6.0 : 4.2;
        if (distPlayer < 2.2) {
          this.damagePlayer(a.kind === 'bear' ? 14 : 8);
          a.timer = 1.2;
        }
      }

      if (a.state === 'graze') {
        // Animals bend down to eat grass; chickens peck rapidly at ground insects
        if (a.kind === 'chicken') {
          a.head.rotation.x = 0.72 + Math.abs(Math.sin(this.elapsed * 14 + a.homeZ)) * 0.32;
        } else {
          a.head.rotation.x = 0.78 + Math.sin(this.elapsed * 4.5 + a.homeX) * 0.14;
        }
        a.legs.forEach((leg) => { leg.rotation.x *= 0.85; });
      } else {
        a.head.rotation.x = THREE.MathUtils.damp(a.head.rotation.x, 0, 5, dt);
      }

      if (moveSpeed > 0) {
        const nx = a.x + Math.sin(a.yaw) * moveSpeed * dt;
        const nz = a.z + Math.cos(a.yaw) * moveSpeed * dt;
        if (!isWaterAt(nx, nz) && Math.hypot(nx - a.homeX, nz - a.homeZ) < 42) {
          a.x = nx;
          a.z = nz;
        } else {
          a.yaw += Math.PI * 0.7;
        }
        const walk = Math.sin(this.elapsed * 9 + a.homeX) * 0.42;
        a.legs.forEach((leg, i) => { leg.rotation.x = i % 2 === 0 ? walk : -walk; });
      }
      a.y = groundHeightAt(a.x, a.z);
      a.group.position.set(a.x, a.y, a.z);
      a.group.rotation.y = a.yaw;
    }
  }

  private updateEnemies(dt: number) {
    let bossRef: EnemyEntity | null = null;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.kind === 'boss') bossRef = e;

      const dist = Math.hypot(e.x - this.px, e.z - this.pz);
      if (dist > 150) continue;

      if (e.attackTimer > 0) e.attackTimer -= dt;
      const detectRange = e.kind === 'boss' ? 30 : this.isCrouching() ? 10 : 20;
      if (dist < detectRange) e.state = 'chase';
      else if (dist > 45) e.state = 'return';

      if (e.state === 'chase') {
        e.yaw = Math.atan2(this.px - e.x, this.pz - e.z);
        const stopDist = e.kind === 'archer' ? 14 : 2.3;
        if (dist > stopDist) {
          const nx = e.x + Math.sin(e.yaw) * e.speed * dt;
          const nz = e.z + Math.cos(e.yaw) * e.speed * dt;
          if (!isWaterAt(nx, nz)) { e.x = nx; e.z = nz; }
        } else if (e.attackTimer <= 0) {
          e.attackTimer = e.kind === 'boss' ? 1.25 : 1.5;
          if (e.kind === 'archer') {
            this.fireProjectile(e.x, e.y + 1.8, e.z, this.px - e.x, this.py + 1.2 - (e.y + 1.8), this.pz - e.z, false, e.damage);
          } else {
            this.damagePlayer(e.damage);
          }
          e.weaponArm.rotation.x = -1.3;
        }
      } else if (e.state === 'return') {
        const hd = Math.hypot(e.homeX - e.x, e.homeZ - e.z);
        if (hd > 2) {
          e.yaw = Math.atan2(e.homeX - e.x, e.homeZ - e.z);
          e.x += Math.sin(e.yaw) * 3.5 * dt;
          e.z += Math.cos(e.yaw) * 3.5 * dt;
        } else e.state = 'patrol';
      }

      e.weaponArm.rotation.x = THREE.MathUtils.damp(e.weaponArm.rotation.x, 0, 6, dt);
      e.y = groundHeightAt(e.x, e.z);
      e.group.position.set(e.x, e.y, e.z);
      e.group.rotation.y = e.yaw;
      e.hpBarFill.scale.x = Math.max(0.01, e.hp / e.maxHp);
      e.hpBarFill.lookAt(this.camera.position);
    }
    if (!bossRef) this.bossDefeated = true;
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = false;
      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.alive && Math.hypot(e.x - p.x, e.z - p.z) < 1.8 && Math.abs(e.y + 1.4 - p.y) < 2.2) {
            this.damageEnemy(e, p.damage);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const z of this.zombies) {
            if (z.alive && z.group.visible && Math.hypot(z.x - p.x, z.z - p.z) < 1.9 && Math.abs(z.y + 1.4 - p.y) < 2.6) {
              this.damageZombie(z, p.damage);
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const a of this.animals) {
            if (a.alive && Math.hypot(a.x - p.x, a.z - p.z) < 1.5) {
              this.damageAnimal(a, p.damage);
              hit = true;
              break;
            }
          }
        }
      } else {
        if (Math.hypot(this.px - p.x, this.pz - p.z) < 1.4) {
          this.damagePlayer(p.damage);
          hit = true;
        }
      }

      if (hit || p.life <= 0 || p.y < groundHeightAt(p.x, p.z)) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private hideFishingVisuals() {
    if (this.bobberGroup) this.bobberGroup.visible = false;
    if (this.fishingLine) this.fishingLine.visible = false;
  }

  private updateFishing(dt: number) {
    if (!this.fishing.active) {
      this.hideFishingVisuals();
      return;
    }

    if (this.bobberGroup && this.fishingLine && this.fishingLineGeo) {
      this.bobberGroup.visible = true;
      this.fishingLine.visible = true;
      this.bobberPos.lerp(this.bobberTarget, 1 - Math.exp(-8 * dt));
      const isBite = this.fishing.phase === 'bite';
      const bobOffset = isBite
        ? -0.22 + Math.sin(this.elapsed * 26) * 0.14
        : Math.sin(this.elapsed * 3.1) * 0.06;
      this.bobberGroup.position.set(this.bobberPos.x, this.bobberPos.y + bobOffset, this.bobberPos.z);

      this.fishingRippleAccum += dt;
      if (this.fishingRippleAccum > (isBite ? 0.25 : 0.9)) {
        this.fishingRippleAccum = 0;
        this.spawnRipple(this.bobberPos.x, this.bobberPos.y + 0.05, this.bobberPos.z, isBite ? 2.4 : 1.4, isBite ? 0.7 : 1.0);
      }

      if (!this.animator.getHeldTipWorld(_vec3)) {
        _vec3.set(this.px, this.py + 2.3, this.pz);
      }
      const posAttr = this.fishingLineGeo.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, _vec3.x, _vec3.y, _vec3.z);
      posAttr.setXYZ(1, this.bobberGroup.position.x, this.bobberGroup.position.y + 0.08, this.bobberGroup.position.z);
      posAttr.needsUpdate = true;
    }

    if (this.fishing.phase === 'waiting') {
      this.fishingTimer -= dt;
      if (this.fishingTimer <= 0) {
        this.fishing.phase = 'bite';
        this.fishing.progress = 1;
        this.sound.playBite();
        this.spawnRipple(this.bobberPos.x, this.bobberPos.y + 0.06, this.bobberPos.z, 2.8, 0.85);
        this.toast(this.language === 'bn' ? 'মাছ টোকা দিয়েছে! এখনই টানো!' : 'Fish biting! Pull now!', 'good');
      }
    } else if (this.fishing.phase === 'bite') {
      this.fishing.progress = Math.max(0, this.fishing.progress - dt * 0.45);
      if (this.fishing.progress <= 0) {
        this.fishing.active = false;
        this.fishing.phase = 'missed';
        this.hideFishingVisuals();
        this.toast(this.language === 'bn' ? 'মাছ ফসকে গেছে!' : 'The fish got away!', 'warn');
      }
    }
  }

  // Turn 2 World Animation & VFX Update Loops
  private updateGrassAndTrees(dt: number) {
    // Wind-swaying cuttable grass tufts (only update near player or visible animations)
    if (this.grassInst) {
      let dirty = false;
      for (const gn of this.grassNodes) {
        const d = Math.hypot(gn.x - this.px, gn.z - this.pz);
        const target = gn.cut ? 0.01 : gn.scale;
        if (Math.abs(gn.currentScale - target) > 0.005) {
          gn.currentScale = THREE.MathUtils.damp(gn.currentScale, target, 10, dt);
          dirty = true;
        }
        if (d < 36 && !gn.cut) {
          const sway = Math.sin(this.elapsed * 2.1 + gn.phase) * 0.14;
          _vec3.set(gn.x, gn.y, gn.z);
          _quat.setFromEuler(new THREE.Euler(sway * 0.4, gn.phase, sway));
          _scale.setScalar(gn.currentScale);
          _mat4.compose(_vec3, _quat, _scale);
          this.grassInst.setMatrixAt(gn.idx, _mat4);
          dirty = true;
        } else if (gn.cut && gn.currentScale <= 0.02 && gn.currentScale > 0) {
          gn.currentScale = 0;
          _mat4.makeScale(0, 0, 0);
          this.grassInst.setMatrixAt(gn.idx, _mat4);
          dirty = true;
        }
      }
      if (dirty) this.grassInst.instanceMatrix.needsUpdate = true;
    }

    // Wobble damaged trees briefly
    if (this.shakeTimers.size > 0) {
      const done: string[] = [];
      this.shakeTimers.forEach((t, id) => {
        const nt = t - dt;
        const node = this.resources.find((r) => r.id === id);
        const base = this.treeBaseMats.get(id);
        if (nt <= 0 || !node || !node.alive || !base) {
          done.push(id);
          if (node && node.alive && base) this.applyTreeTransform(node, base, 0, 0);
          return;
        }
        this.shakeTimers.set(id, nt);
        const wob = Math.sin(nt * 48) * 0.11 * (nt / 0.35);
        this.applyTreeTransform(node, base, wob, wob * 0.5);
      });
      done.forEach((id) => this.shakeTimers.delete(id));
    }
  }

  private applyTreeTransform(r: ResourceNode, base: TreeBaseTransform, rxOffset: number, rzOffset: number) {
    if (r.instIdx === undefined || !r.instGroup) return;
    _vec3.set(base.x, base.y, base.z);
    _quat.setFromEuler(new THREE.Euler(base.rotX + rxOffset, base.rotY, base.rotZ + rzOffset));
    _scale.set(base.s, base.sy, base.s);
    _mat4.compose(_vec3, _quat, _scale);
    if (r.instGroup === 'pine' && this.pineInst && this.pineTrunkInst) {
      this.pineInst.setMatrixAt(r.instIdx, _mat4); this.pineInst.instanceMatrix.needsUpdate = true;
      this.pineTrunkInst.setMatrixAt(r.instIdx, _mat4); this.pineTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'sakura' && this.sakuraInst && this.sakuraTrunkInst) {
      this.sakuraInst.setMatrixAt(r.instIdx, _mat4); this.sakuraInst.instanceMatrix.needsUpdate = true;
      this.sakuraTrunkInst.setMatrixAt(r.instIdx, _mat4); this.sakuraTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'maple' && this.mapleInst && this.mapleTrunkInst) {
      this.mapleInst.setMatrixAt(r.instIdx, _mat4); this.mapleInst.instanceMatrix.needsUpdate = true;
      this.mapleTrunkInst.setMatrixAt(r.instIdx, _mat4); this.mapleTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'bamboo' && this.bambooInst) {
      this.bambooInst.setMatrixAt(r.instIdx, _mat4); this.bambooInst.instanceMatrix.needsUpdate = true;
    }
  }

  private spawnParticles(x: number, y: number, z: number, colorHex: number, count = 8, spread = 4.2) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 75) break;
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.4);
      const s = 0.65 + Math.random() * 0.85;
      m.scale.setScalar(s);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * spread,
        vy: 2.2 + Math.random() * 4.2,
        vz: (Math.random() - 0.5) * spread,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        rotSpeed: (Math.random() - 0.5) * 12,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeed * dt;
      p.mesh.rotation.y += p.rotSpeed * dt;
      const s = Math.max(0.05, (p.life / p.maxLife) * 1.1);
      p.mesh.scale.setScalar(s);
    }
  }

  private spawnFallingTree(node: ResourceNode) {
    const kindMap: Record<string, 'pine' | 'sakura' | 'maple' | 'bamboo'> = {
      tree_pine: 'pine',
      tree_sakura: 'sakura',
      tree_maple: 'maple',
      bamboo: 'bamboo',
    };
    const mk = kindMap[node.kind] || 'pine';
    const g = createTreeModel(mk, this.mats, 0.95);
    g.position.set(node.x, node.y, node.z);
    const fallDir = Math.atan2(node.x - this.px, node.z - this.pz);
    g.rotation.y = fallDir;
    this.scene.add(g);
    this.sound.playTreeFall();
    this.fallingTrees.push({
      group: g,
      angle: 0,
      angVel: 0.2,
      fallDir,
      x: node.x,
      y: node.y,
      z: node.z,
      kind: node.kind as FallingTree['kind'],
      settled: false,
      ttl: 1.8,
    });
  }

  private updateFallingTrees(dt: number) {
    for (let i = this.fallingTrees.length - 1; i >= 0; i--) {
      const ft = this.fallingTrees[i];
      if (!ft.settled) {
        ft.angVel += 4.2 * dt;
        ft.angle = Math.min(Math.PI * 0.49, ft.angle + ft.angVel * dt);
        ft.group.rotation.x = ft.angle;
        if (ft.angle >= Math.PI * 0.49) {
          ft.settled = true;
          const fx = ft.x + Math.sin(ft.fallDir) * 2.5;
          const fz = ft.z + Math.cos(ft.fallDir) * 2.5;
          this.spawnParticles(fx, ft.y + 0.6, fz, ft.kind === 'tree_sakura' ? 0xf472b6 : 0x7a5230, 14, 6);
          if (ft.kind === 'bamboo') {
            this.spawnDrop('bamboo', 3, fx, ft.y + 0.8, fz);
            this.spawnDrop('rope', 1, fx, ft.y + 0.8, fz);
          } else {
            this.spawnDrop('wood', 3, fx, ft.y + 0.8, fz);
            // Spawn 2 physical cut fallen logs resting on the ground beside the stump
            for (let k = 0; k < 2; k++) {
              const log = createFallenLog(this.mats, 2.2 + Math.random() * 1.1, 0.24 + Math.random() * 0.08);
              const lx = fx + (k === 0 ? -0.9 : 0.9) * Math.cos(ft.fallDir);
              const lz = fz + (k === 0 ? 0.9 : -0.9) * Math.sin(ft.fallDir);
              log.position.set(lx, groundHeightAt(lx, lz) + 0.22, lz);
              log.rotation.y = ft.fallDir + (k === 0 ? 0.3 : -0.45);
              this.scene.add(log);
              this.fallingLogs.push(log);
              if (this.fallingLogs.length > 20) {
                const old = this.fallingLogs.shift();
                if (old) this.scene.remove(old);
              }
            }
          }
        }
      } else {
        ft.ttl -= dt;
        if (ft.ttl <= 0) {
          this.scene.remove(ft.group);
          this.fallingTrees.splice(i, 1);
        }
      }
    }
  }

  private spawnDrop(itemId: string, count: number, x: number, y: number, z: number) {
    const col = itemId === 'wood' ? 0x9a6235
      : itemId === 'bamboo' ? 0x65a30d
        : itemId === 'stone' ? 0x94a3b8
          : itemId === 'iron_ore' ? 0x475569
            : itemId === 'crystal' ? 0x8b5cf6
              : itemId === 'berry' ? 0xef4444
                : itemId === 'rope' ? 0xd6b978 : 0xfacc15;
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: itemId === 'crystal' ? new THREE.Color(0x6366f1) : new THREE.Color(0x000000),
      emissiveIntensity: itemId === 'crystal' ? 0.6 : 0,
      roughness: 0.5,
    });
    const m = new THREE.Mesh(this.pickupGeo, mat);
    m.position.set(x, y, z);
    m.castShadow = !this.isSoftwareGl;
    this.scene.add(m);
    const ang = Math.random() * Math.PI * 2;
    this.droppedPickups.push({
      mesh: m, itemId, count, x, y, z,
      vx: Math.cos(ang) * (1.8 + Math.random() * 1.4),
      vy: 4.5 + Math.random() * 1.8,
      vz: Math.sin(ang) * (1.8 + Math.random() * 1.4),
      age: 0,
      life: 45,
    });
  }

  private updateDrops(dt: number) {
    for (let i = this.droppedPickups.length - 1; i >= 0; i--) {
      const d = this.droppedPickups[i];
      d.age += dt;
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.droppedPickups.splice(i, 1);
        continue;
      }
      const gy = groundHeightAt(d.x, d.z) + 0.35;
      d.vy -= 14 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < gy) {
        d.y = gy;
        d.vy = Math.abs(d.vy) > 1.2 ? -d.vy * 0.38 : 0;
        d.vx *= 0.72;
        d.vz *= 0.72;
      }

      // Magnetically collect into player inventory after bounce settles
      const dist = Math.hypot(d.x - this.px, d.z - this.pz);
      if (d.age > 0.35 && dist < 4.8) {
        d.x = THREE.MathUtils.damp(d.x, this.px, 10, dt);
        d.z = THREE.MathUtils.damp(d.z, this.pz, 10, dt);
        d.y = THREE.MathUtils.damp(d.y, this.py + 1.1, 10, dt);
        if (dist < 1.35) {
          this.addItem(d.itemId, d.count);
          this.sound.playPickup();
          const def = ITEMS[d.itemId];
          this.toast(this.language === 'bn' ? `+${d.count} ${def?.nameBn || d.itemId}` : `+${d.count} ${def?.nameEn || d.itemId}`, 'good');
          if (d.itemId === 'wood') this.advanceQuest('collect', 'wood', d.count);
          this.scene.remove(d.mesh);
          this.droppedPickups.splice(i, 1);
          this.pushSnapshot();
          continue;
        }
      }

      d.mesh.position.set(d.x, d.y + Math.sin(this.elapsed * 3.5 + i) * 0.08, d.z);
      d.mesh.rotation.y += dt * 2.2;
    }
  }

  private spawnRipple(x: number, y: number, z: number, maxScale = 1.8, maxAge = 0.85) {
    if (this.ripples.length > 26) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(this.rippleGeo, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(0.3);
    this.scene.add(m);
    this.ripples.push({ mesh: m, age: 0, maxAge, maxScale });
  }

  private updateRipples(dt: number) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.ripples.splice(i, 1);
        continue;
      }
      const p = r.age / r.maxAge;
      r.mesh.scale.setScalar(0.3 + p * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.52;
    }
  }

  private updateInteractiveProps(dt: number) {
    // Smoothly swing placed doors open/closed and flicker campfires/stoves
    for (const b of this.builds) {
      const m = this.buildMeshes.get(b.id);
      if (!m) continue;
      if (b.type === 'door') {
        const pivot = m.getObjectByName('doorPivot');
        if (pivot) {
          pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, b.open ? Math.PI * 0.52 : 0, 8, dt);
        }
      }
      if ((b.type === 'campfire' || b.type === 'stove') && b.lit !== false) {
        const fl = m.getObjectByName('flame');
        if (fl) {
          const s = 0.88 + Math.sin(this.elapsed * 18 + b.x) * 0.16;
          fl.scale.set(s, 0.9 + Math.cos(this.elapsed * 15 + b.z) * 0.22, s);
        }
      }
    }

    // Smoothly hinge open treasure chest lids
    for (const ch of TREASURE_CHESTS) {
      const m = this.chestMeshes.get(ch.id);
      if (!m) continue;
      const lid = m.getObjectByName('lidPivot');
      if (lid) {
        const opened = this.openedChestIds.includes(ch.id);
        lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, opened ? -Math.PI * 0.58 : 0, 7, dt);
      }
    }

    // Animate waterfall cascade texture & mist foam rings
    if (this.waterfallFallTex) {
      this.waterfallFallTex.offset.y = (this.elapsed * 0.65) % 1;
    }
    for (let i = 0; i < this.waterfallFoam.length; i++) {
      const f = this.waterfallFoam[i];
      const pulse = 1 + Math.sin(this.elapsed * 3.1 + i * 1.4) * 0.14;
      f.scale.set(pulse, 1, pulse);
    }

    // Gently bob NPC speech bubbles and spin quest markers
    for (let i = 0; i < this.npcs.length; i++) {
      const g = this.npcs[i].group;
      const bubble = g.getObjectByName('speechBubble');
      if (bubble) {
        bubble.position.y = 3.25 + Math.sin(this.elapsed * 2.4 + i) * 0.12;
      }
      const marker = g.getObjectByName('questMarker');
      if (marker) {
        marker.rotation.y += dt * 2.2;
      }
    }

    // Update glowing slash arc trails
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      const s = this.slashArcs[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.slashArcs.splice(i, 1);
        continue;
      }
      const p = s.age / s.maxAge;
      s.mesh.rotation.z += s.dir * dt * 11;
      const sc = 0.85 + p * 0.5;
      s.mesh.scale.setScalar(sc);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    }

    // Update jumping fish parabolic splash arcs
    for (let i = this.jumpingFish.length - 1; i >= 0; i--) {
      const jf = this.jumpingFish[i];
      jf.t += dt * 1.65;
      if (jf.t >= 1) {
        this.scene.remove(jf.mesh);
        jf.mesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            (child as THREE.Mesh).geometry.dispose();
            ((child as THREE.Mesh).material as THREE.Material).dispose();
          }
        });
        this.jumpingFish.splice(i, 1);
        continue;
      }
      jf.mesh.position.lerpVectors(jf.start, jf.end, jf.t);
      jf.mesh.position.y += Math.sin(jf.t * Math.PI) * 3.8;
      jf.mesh.rotation.x = Math.sin(jf.t * Math.PI * 2) * 0.9;
      jf.mesh.rotation.y += dt * 6;
    }
  }

  private spawnLightningBolt() {
    const ang = Math.random() * Math.PI * 2;
    const dist = 55 + Math.random() * 55;
    const bx = this.px + Math.cos(ang) * dist;
    const bz = this.pz + Math.sin(ang) * dist;
    const groundY = Math.max(SEA_LEVEL, groundHeightAt(bx, bz));
    const topY = groundY + 68;
    const pts: THREE.Vector3[] = [];
    const segs = 10;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const jitter = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 6.5;
      const jitterZ = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 6.5;
      pts.push(new THREE.Vector3(bx + jitter, THREE.MathUtils.lerp(topY, groundY, f), bz + jitterZ));
    }
    if (!this.lightningBolt) {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 1 });
      this.lightningBolt = new THREE.Line(geo, mat);
      this.scene.add(this.lightningBolt);
    } else {
      this.lightningBolt.geometry.dispose();
      this.lightningBolt.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    }
    this.lightningBolt.visible = true;
    this.lightningBoltTtl = 0.22;
  }

  private spawnSlashArc(colorHex = 0xe0f2fe, dir = 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.slashGeo, mat);
    mesh.position.set(
      this.px + Math.sin(this.pyaw) * 1.15,
      this.py + 1.55,
      this.pz + Math.cos(this.pyaw) * 1.15,
    );
    mesh.rotation.set(Math.PI * 0.42, this.pyaw, dir > 0 ? -0.9 : 0.9);
    this.scene.add(mesh);
    this.slashArcs.push({ mesh, age: 0, maxAge: 0.22, dir });
  }

  private spawnJumpingFish(sx: number, sy: number, sz: number) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.25 });
    const finMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.95), bodyMat);
    group.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.4, 4), finMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.62;
    group.add(tail);
    const start = new THREE.Vector3(sx, sy + 0.1, sz);
    const end = new THREE.Vector3(this.px, this.py + 1.4, this.pz);
    group.position.copy(start);
    this.scene.add(group);
    this.jumpingFish.push({ mesh: group, t: 0, start, end });
    this.spawnRipple(sx, sy + 0.06, sz, 2.6, 0.85);
    this.spawnParticles(sx, sy + 0.4, sz, 0xbae6fd, 10, 4.2);
  }

  private updateBuildGhost() {
    if (!this.buildMode) {
      if (this.buildGhost) {
        this.scene.remove(this.buildGhost);
        this.buildGhost = null;
      }
      if (this.buildGrid) {
        this.scene.remove(this.buildGrid);
        this.buildGrid.geometry.dispose();
        (this.buildGrid.material as THREE.Material).dispose();
        this.buildGrid = null;
      }
      return;
    }
    if (!this.buildGhost || this.buildGhost.userData.type !== this.selectedBuildType || this.buildGhost.userData.tier !== this.selectedBuildTier) {
      if (this.buildGhost) this.scene.remove(this.buildGhost);
      this.buildGhost = createBuildMesh(this.selectedBuildType, this.selectedBuildTier, this.mats);
      this.buildGhost.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = ((child as THREE.Mesh).material as THREE.Material).clone() as THREE.MeshStandardMaterial;
          m.transparent = true;
          m.opacity = 0.58;
          (child as THREE.Mesh).material = m;
        }
      });
      this.buildGhost.userData = { type: this.selectedBuildType, tier: this.selectedBuildTier };
      this.scene.add(this.buildGhost);
    }
    if (!this.buildGrid) {
      this.buildGrid = new THREE.GridHelper(12, 6, 0x22c55e, 0x4ade80);
      const gm = this.buildGrid.material as THREE.Material;
      gm.transparent = true;
      gm.opacity = 0.62;
      this.scene.add(this.buildGrid);
    }
    const gx = Math.round((this.px + Math.sin(this.pyaw) * 6.5) / 2) * 2;
    const gz = Math.round((this.pz + Math.cos(this.pyaw) * 6.5) / 2) * 2;
    const gy = walkableHeightAt(gx, gz);
    this.buildGhost.position.set(gx, gy, gz);
    this.buildGhost.rotation.y = this.buildRotation;
    this.buildGrid.position.set(gx, gy + 0.08, gz);
  }

  private updateInteractPrompt() {
    let prompt: InteractPrompt | null = null;

    if (this.fishing.active && this.fishing.phase === 'bite') {
      this.interactPrompt = { id: 'fish_pull', labelBn: 'মাছ টানো!', labelEn: 'Pull Fish!', kind: 'fish' };
      return;
    }
    if (this.inBoat) {
      this.interactPrompt = { id: 'boat_exit', labelBn: 'নৌকা থেকে নামো', labelEn: 'Exit Boat', kind: 'boat' };
      return;
    }
    // NPC
    for (const npc of this.npcs) {
      if (Math.hypot(npc.x - this.px, npc.z - this.pz) < 5.5) {
        prompt = { id: `npc_${npc.kind}`, labelBn: `কথা বলো (${NPC_DATA[npc.kind].nameBn})`, labelEn: `Talk: ${NPC_DATA[npc.kind].nameEn}`, kind: 'npc' };
        break;
      }
    }
    // AI Survivors (recruit as companion / dismiss)
    if (!prompt) {
      for (const s of this.survivors) {
        if (s.alive && Math.hypot(s.x - this.px, s.z - this.pz) < 4.8) {
          prompt = {
            id: `surv_${s.id}`,
            labelBn: s.following ? `${s.name}-কে বিদায় দাও` : `${s.name}-কে সঙ্গী বানাও`,
            labelEn: s.following ? `Dismiss ${s.name}` : `Recruit ${s.name}`,
            kind: 'survivor',
          };
          break;
        }
      }
    }
    // Abandoned Vehicles looting
    if (!prompt) {
      for (const v of ABANDONED_VEHICLES) {
        if (!this.lootedVehicleIds.includes(v.id) && Math.hypot(v.x - this.px, v.z - this.pz) < 5.2) {
          prompt = { id: `veh_${v.id}`, labelBn: 'গাড়ি তল্লাশি করো', labelEn: 'Search Vehicle', kind: 'vehicle' };
          break;
        }
      }
    }
    // Underground Bunker Hatch
    if (!prompt && Math.hypot(JUNGLE_LANDMARKS.bunkerHatch.x - this.px, JUNGLE_LANDMARKS.bunkerHatch.z - this.pz) < 5.5) {
      prompt = { id: 'bunker_hatch', labelBn: 'ভূগর্ভস্থ বাঙ্কার লুট করো', labelEn: 'Enter Bunker Supply Room', kind: 'bunker' };
    }
    // Clues
    if (!prompt) {
      for (const c of INITIAL_CLUE_SPOTS) {
        if (!this.collectedClueIds.includes(c.id) && Math.hypot(c.x - this.px, c.z - this.pz) < 5.5) {
          prompt = { id: c.id, labelBn: 'প্রাচীন সূত্র নাও', labelEn: 'Collect Clue', kind: 'clue' };
          break;
        }
      }
    }
    // Chests
    if (!prompt) {
      for (const ch of TREASURE_CHESTS) {
        if (!this.openedChestIds.includes(ch.id) && Math.hypot(ch.x - this.px, ch.z - this.pz) < 5.2) {
          prompt = { id: ch.id, labelBn: 'গুপ্তধনের বাক্স খোলো', labelEn: 'Open Treasure Chest', kind: 'chest' };
          break;
        }
      }
    }
    // Boats
    if (!prompt) {
      for (const b of this.boats) {
        if (Math.hypot(b.x - this.px, b.z - this.pz) < 6.5) {
          prompt = { id: b.id, labelBn: 'নৌকায় চড়ো', labelEn: 'Board Boat', kind: 'boat' };
          break;
        }
      }
    }
    // Farmable plots
    if (!prompt) {
      for (const p of this.crops) {
        if (Math.hypot(p.x - this.px, p.z - this.pz) < 4.2) {
          const ready = p.cropId && this.day - p.plantedDay >= p.growthDays;
          prompt = {
            id: p.id,
            labelBn: ready ? 'ফসল তোলো' : !p.cropId ? 'বীজ বুনো' : 'পানি দাও',
            labelEn: ready ? 'Harvest Crop' : !p.cropId ? 'Plant Seed' : 'Water Crop',
            kind: 'farm',
          };
          break;
        }
      }
    }
    // Placed buildings (bed, campfire, stove, door, workbench)
    if (!prompt) {
      for (const b of this.builds) {
        if (Math.hypot(b.x - this.px, b.z - this.pz) < 4.8) {
          if (b.type === 'bed') { prompt = { id: b.id, labelBn: 'ঘুমাও ও সেভ করো', labelEn: 'Sleep & Save', kind: 'bed' }; break; }
          if (b.type === 'campfire') { prompt = { id: b.id, labelBn: 'রান্না / আগুন জ্বালাও', labelEn: 'Cook / Campfire', kind: 'campfire' }; break; }
          if (b.type === 'stove') { prompt = { id: b.id, labelBn: 'রান্নাঘরের চুলা ব্যবহার', labelEn: 'Use Kitchen Stove', kind: 'stove' }; break; }
          if (b.type === 'door') {
            prompt = {
              id: b.id,
              labelBn: b.open ? 'দরজা বন্ধ করো' : 'দরজা খোলো',
              labelEn: b.open ? 'Close Door' : 'Open Door',
              kind: 'door',
            };
            break;
          }
          if (b.type === 'workbench') { prompt = { id: b.id, labelBn: 'কাজের টেবিল', labelEn: 'Use Workbench', kind: 'workbench' }; break; }
        }
      }
    }
    // Farm animals (eggs / milk)
    if (!prompt) {
      for (const a of this.animals) {
        if (a.alive && (a.kind === 'cow' || a.kind === 'goat' || a.kind === 'chicken') && a.productCooldown <= 0 && Math.hypot(a.x - this.px, a.z - this.pz) < 4.2) {
          prompt = { id: a.id, labelBn: a.kind === 'chicken' ? 'ডিম সংগ্রহ করো' : 'দুধ সংগ্রহ করো', labelEn: a.kind === 'chicken' ? 'Collect Egg' : 'Collect Milk', kind: 'animal' };
          break;
        }
      }
    }
    // Fishing spot when near water with fishing rod
    if (!prompt && this.hotbar[this.selectedSlot]?.itemId === 'fishing_rod' && (groundHeightAt(this.px, this.pz) < 2.2 || distToRiver(this.px, this.pz) < 12)) {
      prompt = { id: 'fish_cast', labelBn: 'ছিপ ফেলো (মাছ ধরা)', labelEn: 'Cast Fishing Rod', kind: 'fish' };
    }
    // Nearby gatherable resource
    if (!prompt) {
      const node = this.findNearestResource(5.2);
      if (node) {
        prompt = { id: node.id, labelBn: 'সংগ্রহ করো', labelEn: 'Gather', kind: 'gather' };
      }
    }
    // Nearby cuttable grass tuft
    if (!prompt) {
      const gn = this.findNearestGrass(3.8);
      if (gn) {
        prompt = { id: `grass_${gn.idx}`, labelBn: 'ঘাস কাটো', labelEn: 'Cut Grass', kind: 'grass' };
      }
    }
    this.interactPrompt = prompt;
  }

  private findNearestGrass(maxDist: number): GrassNode | null {
    let best: GrassNode | null = null;
    let bestD = maxDist;
    for (const gn of this.grassNodes) {
      if (gn.cut) continue;
      const d = Math.hypot(gn.x - this.px, gn.z - this.pz);
      if (d < bestD) { bestD = d; best = gn; }
    }
    return best;
  }

  private findNearestResource(maxDist: number): ResourceNode | null {
    let best: ResourceNode | null = null;
    let bestD = maxDist;
    for (const r of this.resources) {
      if (!r.alive) continue;
      const d = Math.hypot(r.x - this.px, r.z - this.pz);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  private hideInstancedNode(r: ResourceNode) {
    if (r.instIdx === undefined || !r.instGroup) return;
    _mat4.makeScale(0, 0, 0);
    if (r.instGroup === 'pine' && this.pineInst && this.pineTrunkInst) {
      this.pineInst.setMatrixAt(r.instIdx, _mat4); this.pineInst.instanceMatrix.needsUpdate = true;
      this.pineTrunkInst.setMatrixAt(r.instIdx, _mat4); this.pineTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'sakura' && this.sakuraInst && this.sakuraTrunkInst) {
      this.sakuraInst.setMatrixAt(r.instIdx, _mat4); this.sakuraInst.instanceMatrix.needsUpdate = true;
      this.sakuraTrunkInst.setMatrixAt(r.instIdx, _mat4); this.sakuraTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'maple' && this.mapleInst && this.mapleTrunkInst) {
      this.mapleInst.setMatrixAt(r.instIdx, _mat4); this.mapleInst.instanceMatrix.needsUpdate = true;
      this.mapleTrunkInst.setMatrixAt(r.instIdx, _mat4); this.mapleTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'bamboo' && this.bambooInst) {
      this.bambooInst.setMatrixAt(r.instIdx, _mat4); this.bambooInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'rock' && this.rockInst) {
      this.rockInst.setMatrixAt(r.instIdx, _mat4); this.rockInst.instanceMatrix.needsUpdate = true;
    }
  }

  private restoreInstancedNode(r: ResourceNode) {
    if (r.instIdx === undefined || !r.instGroup) return;
    _vec3.set(r.x, r.y, r.z);
    _quat.setFromEuler(new THREE.Euler(0, r.instIdx * 1.1, 0));
    _scale.setScalar(1);
    _mat4.compose(_vec3, _quat, _scale);
    if (r.instGroup === 'pine' && this.pineInst && this.pineTrunkInst) {
      this.pineInst.setMatrixAt(r.instIdx, _mat4); this.pineInst.instanceMatrix.needsUpdate = true;
      this.pineTrunkInst.setMatrixAt(r.instIdx, _mat4); this.pineTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'sakura' && this.sakuraInst && this.sakuraTrunkInst) {
      this.sakuraInst.setMatrixAt(r.instIdx, _mat4); this.sakuraInst.instanceMatrix.needsUpdate = true;
      this.sakuraTrunkInst.setMatrixAt(r.instIdx, _mat4); this.sakuraTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'maple' && this.mapleInst && this.mapleTrunkInst) {
      this.mapleInst.setMatrixAt(r.instIdx, _mat4); this.mapleInst.instanceMatrix.needsUpdate = true;
      this.mapleTrunkInst.setMatrixAt(r.instIdx, _mat4); this.mapleTrunkInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'bamboo' && this.bambooInst) {
      this.bambooInst.setMatrixAt(r.instIdx, _mat4); this.bambooInst.instanceMatrix.needsUpdate = true;
    } else if (r.instGroup === 'rock' && this.rockInst) {
      this.rockInst.setMatrixAt(r.instIdx, _mat4); this.rockInst.instanceMatrix.needsUpdate = true;
    }
  }

  // Public Controls called by React HUD
  public startGame() {
    if (!this.isReady) return;
    this.sound.unlock();
    this.started = true;
    this.paused = false;
    this.gameOver = false;
    if (!this.loopStarted) {
      this.lastTime = performance.now();
      this.startLoop();
    }
    this.sound.playPickup();
    this.pushSnapshot();
  }

  public setPaused(p: boolean) {
    this.paused = p;
    this.pushSnapshot();
  }

  public setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  public setSprintHeld(v: boolean) { this.sprintHeld = v; }
  public setShieldHeld(v: boolean) { this.shieldHeld = v; }
  public toggleCrouch() { this.crouchHeld = !this.crouchHeld; this.sitHeld = false; this.pushSnapshot(); }
  public toggleSit() { this.sitHeld = !this.sitHeld; this.crouchHeld = false; this.pushSnapshot(); }
  public playDance() {
    if (!this.started || this.paused || this.inBoat) return;
    this.sitHeld = false;
    this.crouchHeld = false;
    this.animator.playClipByName('dance', true);
    this.sound.playClue();
    this.toast(this.language === 'bn' ? 'নাচছো! (AnimationMixer)' : 'Dancing! (AnimationMixer)', 'good');
  }
  private isCrouching() { return this.crouchHeld || this.keys.has('KeyC'); }

  public jump() {
    if (this.inBoat) return;
    if (this.sitHeld) { this.sitHeld = false; return; }
    const groundY = walkableHeightAt(this.px, this.pz);
    const nearGround = this.onGround || this.py <= groundY + 0.45;
    if (nearGround && !this.isSwimming) {
      this.pvy = 10.5;
      this.onGround = false;
      this.stats.energy = Math.max(0, this.stats.energy - 4);
      this.sound.playSwing();
    }
  }

  public rollDodge() {
    if (this.rollTimer > 0 || this.stats.energy < 10) return;
    this.rollTimer = 0.28;
    this.invulnTimer = 0.36;
    this.stats.energy = Math.max(0, this.stats.energy - 10);
    this.animator.play('roll');
    this.sound.playSwing();
  }

  public selectSlot(idx: number) {
    if (idx < 0 || idx > 4) return;
    this.selectedSlot = idx;
    this.sound.playUi();
    this.animator.setHeldItem(this.hotbar[idx]?.itemId || null);
    this.pushSnapshot();
  }

  public attack() {
    if (!this.started || this.paused) return;
    if (this.buildMode) { this.placeCurrentBuild(); return; }
    const busy = this.animator.getAction();
    if (busy === 'chop' || busy === 'mine' || busy === 'grass' || busy === 'attack' || busy === 'fish_cast' || busy === 'fish_pull') return;

    this.sitHeld = false;
    this.stats.energy = Math.max(0, this.stats.energy - 3.5);

    const held = this.hotbar[this.selectedSlot];
    const def = held ? ITEMS[held.itemId] : null;

    // Ranged bow shot
    if (held?.itemId === 'bow') {
      if (this.countItem('arrow') <= 0) {
        this.toast(this.language === 'bn' ? 'তীর শেষ হয়ে গেছে!' : 'Out of arrows!', 'warn');
        return;
      }
      this.consumeItem('arrow', 1);
      this.animator.play('attack', () => {
        this.fireProjectile(this.px, this.py + 1.8, this.pz, Math.sin(this.pyaw), 0.14, Math.cos(this.pyaw), true, def?.damage || 26);
        this.sound.playSwing();
        this.reduceDurability(this.selectedSlot);
      });
      return;
    }

    const dmg = def?.damage || 8;

    // Check enemies in melee range first
    const hitEnemies = this.enemies.filter((e) => e.alive && Math.hypot(e.x - this.px, e.z - this.pz) < 4.5);
    if (hitEnemies.length > 0) {
      this.pyaw = Math.atan2(hitEnemies[0].x - this.px, hitEnemies[0].z - this.pz);
      this.animator.play('attack', () => {
        this.sound.playSwing();
        this.spawnSlashArc(held?.itemId === 'katana' ? 0xfef3c7 : 0xe0f2fe, 1);
        for (const e of hitEnemies) {
          if (e.alive && Math.hypot(e.x - this.px, e.z - this.pz) < 5.0) {
            this.damageEnemy(e, dmg);
            this.spawnParticles(e.x, e.y + 1.5, e.z, 0xfca5a5, 7, 4.5);
          }
        }
        this.reduceDurability(this.selectedSlot);
      });
      return;
    }

    // Check Jungle Zombies in melee range
    const hitZombies = this.zombies.filter((z) => z.alive && z.group.visible && Math.hypot(z.x - this.px, z.z - this.pz) < 4.6);
    if (hitZombies.length > 0) {
      this.pyaw = Math.atan2(hitZombies[0].x - this.px, hitZombies[0].z - this.pz);
      this.animator.play('attack', () => {
        this.sound.playSwing();
        this.spawnSlashArc(held?.itemId === 'machete' || held?.itemId === 'katana' ? 0x84cc16 : 0xe0f2fe, 1);
        for (const z of hitZombies) {
          if (z.alive && Math.hypot(z.x - this.px, z.z - this.pz) < 5.2) {
            this.damageZombie(z, dmg);
          }
        }
        this.reduceDurability(this.selectedSlot);
      });
      return;
    }

    // Check animals
    const hitAnimals = this.animals.filter((a) => a.alive && Math.hypot(a.x - this.px, a.z - this.pz) < 4.3);
    if (hitAnimals.length > 0) {
      this.pyaw = Math.atan2(hitAnimals[0].x - this.px, hitAnimals[0].z - this.pz);
      this.animator.play('attack', () => {
        this.sound.playSwing();
        this.spawnSlashArc(0xe0f2fe, -1);
        for (const a of hitAnimals) {
          if (a.alive && Math.hypot(a.x - this.px, a.z - this.pz) < 4.8) {
            this.damageAnimal(a, dmg);
            this.spawnParticles(a.x, a.y + 1.0, a.z, 0xfef08a, 6, 3.8);
          }
        }
        this.reduceDurability(this.selectedSlot);
      });
      return;
    }

    // Harvest resource node with dedicated animation
    const node = this.findNearestResource(5.5);
    if (node) {
      this.harvestNode(node);
      return;
    }

    // Cut nearby grass tuft with dedicated crouch/cut animation
    const gn = this.findNearestGrass(3.8);
    if (gn) {
      this.cutGrassNode(gn);
      return;
    }

    this.animator.play('attack', () => {
      this.sound.playSwing();
      this.spawnSlashArc(held?.itemId === 'katana' ? 0xfef3c7 : 0xe0f2fe, 1);
    });
  }

  private fireProjectile(x: number, y: number, z: number, dx: number, dy: number, dz: number, fromPlayer: boolean, damage: number) {
    const len = Math.hypot(dx, dy, dz) || 1;
    const speed = fromPlayer ? 36 : 22;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.1), this.mats.gold);
    mesh.position.set(x, y, z);
    mesh.lookAt(x + dx, y + dy, z + dz);
    this.scene.add(mesh);
    this.projectiles.push({ mesh, x, y, z, vx: (dx / len) * speed, vy: (dy / len) * speed, vz: (dz / len) * speed, life: 2.2, fromPlayer, damage });
  }

  private cutGrassNode(gn: GrassNode) {
    if (gn.cut) return;
    this.pyaw = Math.atan2(gn.x - this.px, gn.z - this.pz);
    this.animator.play('grass', () => {
      if (gn.cut) return;
      gn.cut = true;
      gn.regrowDay = this.day + 2;
      this.sound.playGrassCut();
      this.spawnParticles(gn.x, gn.y + 0.5, gn.z, 0x65a30d, 8, 3.6);
      this.spawnDrop(Math.random() < 0.25 ? 'berry' : 'rope', 1, gn.x, gn.y + 0.5, gn.z);
      this.gainXp(5);
    });
  }

  private harvestNode(node: ResourceNode) {
    const held = this.hotbar[this.selectedSlot];
    const power = held ? (ITEMS[held.itemId]?.gatherPower || 1) : 1;
    this.pyaw = Math.atan2(node.x - this.px, node.z - this.pz);

    const isTreeOrBamboo = node.kind.startsWith('tree') || node.kind === 'bamboo';
    const isBerry = node.kind === 'berry';
    const animName = isTreeOrBamboo ? 'chop' : isBerry ? 'collect' : 'mine';

    this.animator.play(animName, () => {
      if (!node.alive) return;
      node.hp -= 12 * power;

      if (isTreeOrBamboo) {
        this.sound.playChop();
        this.spawnSlashArc(0xfef3c7, 1);
        this.shakeTimers.set(node.id, 0.35);
        const leafColor = node.kind === 'tree_sakura' ? 0xf472b6 : node.kind === 'tree_maple' ? 0xdc2626 : 0x2e8b57;
        this.spawnParticles(node.x, node.y + 2.1, node.z, 0x9a6235, 6, 4.2);
        this.spawnParticles(node.x, node.y + 3.6, node.z, leafColor, 5, 4.8);
      } else if (isBerry) {
        this.sound.playGrassCut();
        this.spawnParticles(node.x, node.y + 0.9, node.z, 0xef4444, 6, 3.5);
      } else {
        this.sound.playMine();
        const chipCol = node.kind === 'crystal' ? 0x8b5cf6 : node.kind === 'iron' ? 0x475569 : 0x94a3b8;
        this.spawnParticles(node.x, node.y + 1.1, node.z, chipCol, 9, 5.2);
      }

      if (node.hp <= 0) {
        node.alive = false;
        node.regrowDay = this.day + 3;
        if (node.mesh) node.mesh.visible = false;
        this.hideInstancedNode(node);
        this.reduceDurability(this.selectedSlot);

        if (isTreeOrBamboo) {
          this.spawnFallingTree(node);
        } else if (node.kind === 'stone') {
          this.spawnDrop('stone', 3, node.x, node.y + 0.8, node.z);
          this.spawnDrop('clay', 1, node.x, node.y + 0.8, node.z);
        } else if (node.kind === 'iron') {
          this.spawnDrop('iron_ore', 3, node.x, node.y + 0.8, node.z);
        } else if (node.kind === 'crystal') {
          this.spawnDrop('crystal', 2, node.x, node.y + 1.0, node.z);
          this.gainXp(25);
          this.sound.playClue();
        } else if (node.kind === 'berry') {
          this.spawnDrop('berry', 3, node.x, node.y + 0.7, node.z);
        }
        this.gainXp(10);
        this.pushSnapshot();
      }
    });
  }

  private damageAnimal(a: AnimalEntity, dmg: number) {
    a.hp -= dmg;
    this.sound.playHit();
    if (a.hp <= 0) {
      a.alive = false;
      a.respawnDay = this.day + 3;
      a.group.visible = false;
      if (a.kind === 'chicken') { this.addItem('raw_meat', 1); this.addItem('feather', 3); }
      else { this.addItem('raw_meat', 2); this.addItem('leather', 2); }
      this.gainXp(22);
      this.toast(this.language === 'bn' ? 'শিকার সফল! মাংস ও চামড়া পাওয়া গেছে।' : 'Hunt complete! Got meat & leather.', 'good');
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number) {
    e.hp -= dmg;
    e.state = 'chase';
    this.sound.playHit();
    if (e.hp <= 0) {
      e.alive = false;
      e.group.visible = false;
      this.addItem('iron_ore', e.kind === 'boss' ? 8 : 2);
      this.addItem('leather', 2);
      this.stats.coins += e.kind === 'boss' ? 120 : 25;
      this.gainXp(e.kind === 'boss' ? 220 : 45);
      if (e.kind === 'boss') {
        this.bossDefeated = true;
        this.addItem('cloth', 4);
        this.sound.playClue();
        this.advanceQuest('boss', undefined, 1);
        this.toast(this.language === 'bn' ? 'বিজয়! ডাকাত সর্দার পরাজিত হয়েছে!' : 'Victory! The Warlord Boss is defeated!', 'good');
      } else {
        this.toast(this.language === 'bn' ? 'শত্রু পরাজিত! +২ লোহা' : 'Enemy defeated!', 'good');
      }
      this.pushSnapshot();
    }
  }

  private damagePlayer(rawDmg: number) {
    if (this.invulnTimer > 0) return;
    let dmg = rawDmg * (1 - Math.min(0.65, this.stats.defense / 100));
    if (this.shieldHeld) dmg *= 0.35;
    this.stats.hp = Math.max(0, this.stats.hp - dmg);
    this.invulnTimer = 0.5;
    this.animator.play('hurt');
    this.sound.playHit();
    if (this.stats.hp <= 0) this.triggerPlayerDown();
  }

  private triggerPlayerDown() {
    this.stats.hp = this.stats.maxHp;
    this.stats.hunger = Math.max(55, this.stats.hunger);
    this.stats.water = Math.max(55, this.stats.water);
    this.stats.temperature = 68;
    const bed = this.builds.find((b) => b.type === 'bed');
    this.px = bed ? bed.x + 2 : 0;
    this.pz = bed ? bed.z + 2 : 148;
    this.py = walkableHeightAt(this.px, this.pz);
    this.inBoat = false;
    this.toast(this.language === 'bn' ? 'তুমি অজ্ঞান হয়ে গিয়েছিলে! আশ্রয়ে ফিরে এসেছো।' : 'You fainted and woke up at camp.', 'warn');
    this.pushSnapshot();
  }

  private reduceDurability(slotIdx: number) {
    const s = this.hotbar[slotIdx];
    if (!s || s.durability === undefined) return;
    s.durability = Math.max(0, s.durability - 1);
    if (s.durability === 0) {
      this.toast(this.language === 'bn' ? `${ITEMS[s.itemId]?.nameBn} ভেঙে গেছে!` : `${ITEMS[s.itemId]?.nameEn} broke!`, 'warn');
      this.hotbar[slotIdx] = null;
    }
  }

  public interact() {
    if (!this.started || this.paused) return;
    if (this.buildMode) { this.placeCurrentBuild(); return; }
    const p = this.interactPrompt;
    if (!p) {
      this.attack();
      return;
    }
    this.sound.playUi();

    if (p.kind === 'survivor') {
      const sid = p.id.replace('surv_', '');
      const s = this.survivors.find((x) => x.id === sid);
      if (s) {
        if (s.following) {
          s.following = false;
          this.companionId = null;
          this.toast(this.language === 'bn' ? `${s.name} এখন নিজের বেসে ফিরে যাবে।` : `${s.name} returned to camp.`, 'info');
        } else {
          this.survivors.forEach((other) => { other.following = false; });
          s.following = true;
          this.companionId = s.id;
          this.sound.playClue();
          this.toast(this.language === 'bn' ? `${s.name} এখন তোমার সঙ্গী! সে জম্বিদের বিরুদ্ধে লড়বে।` : `${s.name} joined your squad!`, 'good');
        }
        this.pushSnapshot();
      }
      return;
    }
    if (p.kind === 'vehicle') {
      const vid = p.id.replace('veh_', '');
      if (!this.lootedVehicleIds.includes(vid)) {
        this.lootedVehicleIds.push(vid);
        this.sound.playVehicleLoot();
        this.addItem('scrap_metal', 4);
        this.addItem('canned_food', 2);
        this.addItem('bandage', 1);
        this.gainXp(25);
        this.toast(this.language === 'bn' ? 'গাড়ি থেকে স্ক্র্যাপ মেটাল, খাবার ও ব্যান্ডেজ পাওয়া গেছে!' : 'Looted Scrap Metal, Rations & Bandage!', 'good');
        this.saveGame();
        this.pushSnapshot();
      }
      return;
    }
    if (p.kind === 'bunker') {
      if (!this.lootedVehicleIds.includes('bunker_main')) {
        this.lootedVehicleIds.push('bunker_main');
        this.sound.playClue();
        this.addItem('medkit', 2);
        this.addItem('antidote', 2);
        this.addItem('machete', 1);
        this.addItem('canned_food', 4);
        this.gainXp(65);
        this.toast(this.language === 'bn' ? 'ভূগর্ভস্থ বাঙ্কার থেকে মেডকিট, অ্যান্টিডোট ও ম্যাশেট উদ্ধার!' : 'Bunker raided: Medkits, Antidotes & Machete!', 'good');
        this.saveGame();
      } else {
        this.toast(this.language === 'bn' ? 'এই বাঙ্কারটি আগেই তল্লাশি করা হয়েছে।' : 'Bunker already looted.', 'info');
      }
      this.pushSnapshot();
      return;
    }

    if (p.id === 'fish_pull') {
      this.animator.play('fish_pull', () => {
        const catches = [
          { bn: 'স্যামন মাছ', en: 'Salmon' },
          { bn: 'টুনা মাছ', en: 'Tuna' },
          { bn: 'কার্প মাছ', en: 'Carp' },
          { bn: 'চিংড়ি', en: 'Shrimp' },
        ];
        const c = catches[Math.floor(Math.random() * catches.length)];
        this.addItem('raw_fish', 1);
        this.fishing = { active: false, phase: 'caught', progress: 1, lastCatchBn: c.bn, lastCatchEn: c.en };
        this.hideFishingVisuals();
        this.spawnJumpingFish(this.bobberPos.x, this.bobberPos.y, this.bobberPos.z);
        this.gainXp(18);
        this.sound.playSplash();
        this.sound.playPickup();
        this.toast(this.language === 'bn' ? `মাছ ধরা পড়েছে: ${c.bn}!` : `Caught ${c.en}!`, 'good');
        this.pushSnapshot();
      });
      return;
    }
    if (p.id === 'fish_cast') {
      this.animator.play('fish_cast', () => {
        const castDist = 7.5;
        const tx = this.px + Math.sin(this.pyaw) * castDist;
        const tz = this.pz + Math.cos(this.pyaw) * castDist;
        this.bobberPos.set(this.px, this.py + 2.2, this.pz);
        this.bobberTarget.set(tx, SEA_LEVEL + 0.05, tz);
        this.fishing = { active: true, phase: 'waiting', progress: 0 };
        this.fishingTimer = 2.0 + Math.random() * 2.5;
        this.sound.playSplash();
        this.spawnRipple(tx, SEA_LEVEL + 0.07, tz, 2.5, 0.95);
        this.toast(this.language === 'bn' ? 'ছিপ ফেলা হয়েছে... টোকার অপেক্ষা করো।' : 'Line cast... waiting for a bite.', 'info');
        this.pushSnapshot();
      });
      return;
    }
    if (p.kind === 'boat') {
      if (this.inBoat) {
        this.inBoat = false;
        this.activeBoatId = null;
        this.px += 2.8;
      } else {
        this.inBoat = true;
        this.activeBoatId = p.id;
        this.toast(this.language === 'bn' ? 'নৌকা চালাও! দূরের দ্বীপগুলো ঘুরে দেখো।' : 'Sailing! Explore outer islands.', 'good');
      }
      this.pushSnapshot();
      return;
    }
    if (p.kind === 'npc') {
      const kind = p.id.replace('npc_', '') as NpcKind;
      this.activeNpc = { kind, ...NPC_DATA[kind] };
      this.advanceQuest('talk', kind, 1);
      this.pushSnapshot();
      return;
    }
    if (p.kind === 'clue') {
      this.animator.play('collect', () => {
        this.collectedClueIds.push(p.id);
        const mesh = this.clueMeshes.get(p.id);
        if (mesh) mesh.visible = false;
        this.addItem('clue', 1);
        this.sound.playClue();
        this.gainXp(70);
        this.advanceQuest('clue', undefined, 1);
        this.toast(this.language === 'bn' ? `প্রাচীন সূত্র পাওয়া গেছে (${this.collectedClueIds.length}/৩)!` : `Ancient Clue ${this.collectedClueIds.length}/3 found!`, 'good');
        this.pushSnapshot();
      });
      return;
    }
    if (p.kind === 'chest') {
      this.openedChestIds.push(p.id);
      this.sound.playChest();
      const ch = TREASURE_CHESTS.find((c) => c.id === p.id);
      this.animator.play('collect', () => {
        if (ch) {
          ch.reward.forEach((r) => this.addItem(r.itemId, r.count));
          this.spawnParticles(ch.x, groundHeightAt(ch.x, ch.z) + 1.1, ch.z, 0xfacc15, 10, 4.5);
          this.sound.playClue();
          this.gainXp(60);
          this.toast(this.language === 'bn' ? 'গুপ্তধনের বাক্স খোলা হয়েছে!' : 'Treasure chest looted!', 'good');
        }
        this.pushSnapshot();
      });
      return;
    }
    if (p.kind === 'door') {
      const b = this.builds.find((x) => x.id === p.id);
      if (b) {
        b.open = !b.open;
        this.sound.playDoor(b.open);
        this.pushSnapshot();
      }
      return;
    }
    if (p.kind === 'farm') {
      const plot = this.crops.find((c) => c.id === p.id);
      if (!plot) return;
      this.animator.play('collect', () => {
        if (plot.cropId && this.day - plot.plantedDay >= plot.growthDays) {
          const out = plot.cropId === 'rice_seed' ? 'rice' : 'veg';
          this.addItem(out, 3);
          plot.cropId = null;
          plot.watered = false;
          this.gainXp(20);
          this.sound.playPickup();
          this.toast(this.language === 'bn' ? '+৩ ফসল তোলা হয়েছে!' : '+3 Crops harvested!', 'good');
        } else if (!plot.cropId) {
          const seedId = this.countItem('rice_seed') > 0 ? 'rice_seed' : this.countItem('veg_seed') > 0 ? 'veg_seed' : null;
          if (!seedId) {
            this.toast(this.language === 'bn' ? 'তোমার কাছে বীজ নেই।' : 'You need seeds first.', 'warn');
          } else {
            this.consumeItem(seedId, 1);
            plot.cropId = seedId;
            plot.plantedDay = this.day;
            plot.watered = true;
            this.sound.playBuild();
            this.toast(this.language === 'bn' ? 'বীজ বোনা হয়েছে!' : 'Seed planted!', 'good');
          }
        } else {
          plot.watered = true;
          this.sound.playSplash();
          this.spawnParticles(plot.x, groundHeightAt(plot.x, plot.z) + 0.9, plot.z, 0x38bdf8, 8, 3.6);
          this.toast(this.language === 'bn' ? 'ফসলে পানি দেওয়া হয়েছে।' : 'Crop watered.', 'info');
        }
        this.rebuildCropMeshes();
        this.pushSnapshot();
      });
      return;
    }
    if (p.kind === 'bed') {
      this.sleepPoseTimer = 0.9;
      this.toast(this.language === 'bn' ? 'ঘুমাচ্ছো...' : 'Sleeping...', 'info');
      return;
    }
    if (p.kind === 'campfire') {
      const b = this.builds.find((x) => x.id === p.id);
      if (b && b.lit === false) {
        b.lit = true;
        const f = this.buildMeshes.get(b.id)?.getObjectByName('flame');
        if (f) f.visible = true;
        this.toast(this.language === 'bn' ? 'আগুন জ্বালানো হয়েছে।' : 'Campfire relit.', 'good');
      } else {
        this.toast(this.language === 'bn' ? 'ক্রাফটিং মেনু থেকে খাবার রান্না করো।' : 'Cook food in the Craft menu.', 'info');
      }
      return;
    }
    if (p.kind === 'animal') {
      const a = this.animals.find((x) => x.id === p.id);
      if (a && a.productCooldown <= 0) {
        this.animator.play('collect', () => {
          a.productCooldown = 35;
          if (a.kind === 'chicken') { this.addItem('egg', 2); this.toast(this.language === 'bn' ? '+২ ডিম সংগ্রহ!' : '+2 Eggs!', 'good'); }
          else { this.addItem('milk', 1); this.toast(this.language === 'bn' ? '+১ দুধ সংগ্রহ!' : '+1 Milk!', 'good'); }
          this.sound.playPickup();
          this.pushSnapshot();
        });
      }
      return;
    }
    if (p.kind === 'grass') {
      const idx = Number(p.id.replace('grass_', ''));
      const gn = this.grassNodes.find((g) => g.idx === idx);
      if (gn) this.cutGrassNode(gn);
      return;
    }
    if (p.kind === 'gather') {
      const node = this.resources.find((r) => r.id === p.id);
      if (node) this.harvestNode(node);
    }
  }

  public closeNpcDialog() {
    this.activeNpc = null;
    this.pushSnapshot();
  }

  // Crafting / Inventory / Building / World Commands
  public countItem(itemId: string): number {
    let total = 0;
    for (const s of this.hotbar) if (s?.itemId === itemId) total += s.count;
    for (const s of this.bag) if (s?.itemId === itemId) total += s.count;
    return total;
  }

  public addItem(itemId: string, count: number): boolean {
    const def = ITEMS[itemId];
    if (!def) return false;
    let rem = count;
    const lists = [this.hotbar, this.bag];
    if (def.maxStack > 1) {
      for (const list of lists) {
        for (const s of list) {
          if (s && s.itemId === itemId && s.count < def.maxStack) {
            const add = Math.min(rem, def.maxStack - s.count);
            s.count += add;
            rem -= add;
            if (rem <= 0) {
              if (!this.suppressMissionGather) this.advanceAiMission('gather', itemId, count);
              return true;
            }
          }
        }
      }
    }
    for (const list of [this.bag, this.hotbar]) {
      for (let i = 0; i < list.length; i++) {
        if (!list[i]) {
          const take = Math.min(rem, def.maxStack);
          list[i] = { itemId, count: take, durability: def.maxDurability };
          rem -= take;
          if (rem <= 0) {
            if (!this.suppressMissionGather) this.advanceAiMission('gather', itemId, count);
            return true;
          }
        }
      }
    }
    const gained = count - rem;
    if (gained > 0 && !this.suppressMissionGather) this.advanceAiMission('gather', itemId, gained);
    return gained > 0;
  }

  public consumeItem(itemId: string, count: number): boolean {
    if (this.countItem(itemId) < count) return false;
    let rem = count;
    for (const list of [this.bag, this.hotbar]) {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (s && s.itemId === itemId) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) list[i] = null;
          if (rem <= 0) return true;
        }
      }
    }
    return true;
  }

  public craftRecipe(recipeId: string) {
    const r = RECIPES.find((x) => x.id === recipeId);
    if (!r) return;
    for (const ing of r.ingredients) {
      if (this.countItem(ing.itemId) < ing.count) {
        this.toast(this.language === 'bn' ? 'পর্যাপ্ত উপাদান নেই!' : 'Not enough ingredients!', 'warn');
        return;
      }
    }
    for (const ing of r.ingredients) this.consumeItem(ing.itemId, ing.count);

    if (r.outputId === 'ship_part') {
      this.shipPartsDone++;
      if (this.escapeShipPartsGroup[0]) {
        this.escapeShipPartsGroup[0].visible = true;
        this.escapeShipPartsGroup[0].scale.setScalar(0.5 + this.shipPartsDone * 0.14);
      }
      this.advanceQuest('escape', undefined, 1);
      this.sound.playClue();
      this.toast(this.language === 'bn' ? `বড় নৌকার অংশ তৈরি (${this.shipPartsDone}/৪)!` : `Ship module built (${this.shipPartsDone}/4)!`, 'good');
      if (this.shipPartsDone >= 4) {
        this.victory = true;
        this.saveGame();
      }
    } else {
      this.addItem(r.outputId, r.outputCount);
      this.gainXp(28);
      this.sound.playBuild();
      this.advanceQuest('craft', r.outputId, 1);
      this.advanceAiMission('craft', r.outputId, 1);
      this.toast(this.language === 'bn' ? `তৈরি হয়েছে: ${ITEMS[r.outputId].nameBn}` : `Crafted: ${ITEMS[r.outputId].nameEn}`, 'good');
    }
    this.pushSnapshot();
  }

  public useOrEatItem(location: 'bag' | 'hotbar', index: number) {
    const list = location === 'bag' ? this.bag : this.hotbar;
    const slot = list[index];
    if (!slot) return;
    const def = ITEMS[slot.itemId];
    if (!def) return;

    if (def.category === 'food') {
      const isDrink = slot.itemId === 'water_flask' || slot.itemId === 'milk';
      const usedItemId = slot.itemId;
      if (def.hunger) this.stats.hunger = Math.min(100, this.stats.hunger + def.hunger);
      if (def.water) this.stats.water = Math.min(100, this.stats.water + def.water);
      if (def.energy) this.stats.energy = Math.min(100, this.stats.energy + def.energy);
      if (def.heal) this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + def.heal);
      if (def.warmth) this.stats.temperature = Math.min(95, this.stats.temperature + def.warmth);
      if (def.raw) {
        this.stats.hp = Math.max(5, this.stats.hp - 6);
        this.toast(this.language === 'bn' ? 'কাঁচা খাবার খেয়ে একটু অসুস্থ লাগছে!' : 'Raw food upset your stomach!', 'warn');
      } else {
        this.toast(this.language === 'bn' ? `খেয়েছো: ${def.nameBn}` : `Ate ${def.nameEn}`, 'good');
      }
      slot.count--;
      if (slot.count <= 0) list[index] = null;

      // Visibly hold the food/drink item during eat/drink animation, then restore active tool
      this.animator.setHeldItem(usedItemId, true);
      this.animator.play(
        isDrink ? 'drink' : 'eat',
        () => {
          if (usedItemId === 'medkit' || usedItemId === 'bandage' || usedItemId === 'antidote') this.sound.playMedkit();
          else if (isDrink) this.sound.playDrink();
          else this.sound.playEat();
        },
        () => { this.animator.setHeldItem(this.hotbar[this.selectedSlot]?.itemId || null, true); },
      );
      this.pushSnapshot();
      return;
    }

    // Equip from bag to selected hotbar slot
    if (location === 'bag') {
      const prev = this.hotbar[this.selectedSlot];
      this.hotbar[this.selectedSlot] = slot;
      this.bag[index] = prev;
      this.animator.setHeldItem(slot.itemId);
      this.sound.playUi();
      this.pushSnapshot();
    }
  }

  public repairItem(location: 'bag' | 'hotbar', index: number) {
    const list = location === 'bag' ? this.bag : this.hotbar;
    const slot = list[index];
    if (!slot) return;
    const def = ITEMS[slot.itemId];
    if (!def?.maxDurability) return;
    const mat = def.tier === 'iron' ? 'iron_ore' : def.tier === 'stone' ? 'stone' : 'wood';
    if (!this.consumeItem(mat, 1)) {
      this.toast(this.language === 'bn' ? 'মেরামতের উপাদান নেই।' : `Need 1 ${mat} to repair.`, 'warn');
      return;
    }
    slot.durability = def.maxDurability;
    this.sound.playBuild();
    this.toast(this.language === 'bn' ? `${def.nameBn} মেরামত হয়েছে!` : `${def.nameEn} repaired!`, 'good');
    this.pushSnapshot();
  }

  public transferToChest(bagIndex: number) {
    const s = this.bag[bagIndex];
    if (!s) return;
    const empty = this.chest.findIndex((c) => !c);
    if (empty === -1) return;
    this.chest[empty] = s;
    this.bag[bagIndex] = null;
    this.pushSnapshot();
  }

  public transferFromChest(chestIndex: number) {
    const s = this.chest[chestIndex];
    if (!s) return;
    const empty = this.bag.findIndex((c) => !c);
    if (empty === -1) return;
    this.bag[empty] = s;
    this.chest[chestIndex] = null;
    this.pushSnapshot();
  }

  // Building Mode
  public toggleBuildMode(force?: boolean) {
    this.buildMode = force !== undefined ? force : !this.buildMode;
    this.buildDemolish = false;
    this.sound.playUi();
    this.pushSnapshot();
  }

  public setBuildPiece(type: BuildPieceType, tier?: BuildMaterialTier) {
    this.selectedBuildType = type;
    const def = BUILD_PIECES.find((b) => b.type === type);
    this.selectedBuildTier = tier || def?.defaultTier || 'wood';
    this.buildDemolish = false;
    this.pushSnapshot();
  }

  public setBuildTier(tier: BuildMaterialTier) {
    this.selectedBuildTier = tier;
    this.pushSnapshot();
  }

  public rotateBuild() {
    this.buildRotation = (this.buildRotation + Math.PI / 2) % (Math.PI * 2);
    this.sound.playUi();
    this.pushSnapshot();
  }

  public toggleDemolish() {
    this.buildDemolish = !this.buildDemolish;
    this.pushSnapshot();
  }

  public placeCurrentBuild() {
    if (this.buildDemolish) {
      const idx = this.builds.findIndex((b) => Math.hypot(b.x - this.px, b.z - this.pz) < 10);
      if (idx >= 0) {
        const b = this.builds[idx];
        const m = this.buildMeshes.get(b.id);
        if (m) this.scene.remove(m);
        this.buildMeshes.delete(b.id);
        this.builds.splice(idx, 1);
        this.addItem('wood', 2);
        this.sound.playChop();
        this.toast(this.language === 'bn' ? 'স্থাপনা সরানো হয়েছে (+২ কাঠ)' : 'Structure removed (+2 Wood)', 'info');
        this.pushSnapshot();
      }
      return;
    }

    const def = BUILD_PIECES.find((b) => b.type === this.selectedBuildType);
    if (!def) return;
    for (const c of def.cost) {
      if (this.countItem(c.itemId) < c.count) {
        this.toast(this.language === 'bn' ? 'নির্মাণের জন্য পর্যাপ্ত উপাদান নেই।' : 'Insufficient materials to build.', 'warn');
        return;
      }
    }
    for (const c of def.cost) this.consumeItem(c.itemId, c.count);

    const gx = Math.round((this.px + Math.sin(this.pyaw) * 6.5) / 2) * 2;
    const gz = Math.round((this.pz + Math.cos(this.pyaw) * 6.5) / 2) * 2;
    const gy = walkableHeightAt(gx, gz);
    const id = `build_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const placed: PlacedBuild = {
      id, type: this.selectedBuildType, tier: this.selectedBuildTier,
      x: gx, y: gy, z: gz, rotation: this.buildRotation, lit: true, open: false,
    };
    this.builds.push(placed);
    this.mountBuildMesh(placed);
    this.animator.play('build', () => this.sound.playBuild());
    this.spawnParticles(gx, gy + 1.0, gz, 0xd6b978, 8, 4.0);
    this.advanceQuest('build', undefined, 1);
    this.advanceAiMission('build', undefined, 1);
    this.gainXp(25);
    this.toast(this.language === 'bn' ? `তৈরি হয়েছে: ${def.nameBn}` : `Placed ${def.nameEn}`, 'good');
    this.saveGame();
    this.pushSnapshot();
  }

  private mountBuildMesh(b: PlacedBuild) {
    const m = createBuildMesh(b.type, b.tier, this.mats);
    m.position.set(b.x, b.y, b.z);
    m.rotation.y = b.rotation;
    this.scene.add(m);
    this.buildMeshes.set(b.id, m);
    if (b.type === 'campfire' || b.type === 'lantern' || b.type === 'stove' || b.type === 'two_story_house') {
      this.addPointGlow(b.x, b.y + 1.8, b.z, 0xffaa44, 15, 1.5);
    }
  }

  // Real-Time Interactive Landscape Spawn Console (no teleport & no time override!)
  public applyWorldCommand(input: string): string {
    if (/dance|নাচ/i.test(input)) {
      this.playDance();
      return this.language === 'bn' ? 'নাচের AnimationClip চালু হয়েছে!' : 'Dance AnimationClip started!';
    }
    if (/teleport|hospital|lab|military|camp|jungle|swamp|হাসপাতাল|গবেষণাগার|ক্যাম্প|জঙ্গল|জলাভূমি|টেলিপোর্ট/i.test(input)) {
      return this.language === 'bn'
        ? 'টেলিপোর্ট বন্ধ করা হয়েছে! ম্যাপে পিন দিয়ে নিজে হেঁটে যাও।'
        : 'Teleport is disabled. Pin a location on the map and travel there!';
    }
    const parsed = parseWorldCommand(input);
    if (parsed.timeOfDay !== undefined && !parsed.spawns) {
      return this.language === 'bn'
        ? 'সময় বাংলাদেশের আসল সময়ের (Asia/Dhaka) সাথে লক করা আছে।'
        : 'Time is locked to real Bangladesh time (Asia/Dhaka).';
    }
    if (parsed.weather) this.weather = parsed.weather;
    if (parsed.season) {
      this.season = parsed.season;
      this.updateSeasonVisuals();
    }
    if (parsed.spawns) {
      for (const sp of parsed.spawns) {
        for (let i = 0; i < sp.count; i++) {
          this.spawnCustomProp(sp.type);
        }
      }
      this.sound.playClue();
    }
    const msg = this.language === 'bn' ? parsed.messageBn : parsed.messageEn;
    this.toast(msg, 'good');
    this.saveGame();
    this.pushSnapshot();
    return msg;
  }

  private spawnCustomProp(type: SpawnablePropType) {
    const dist = type === 'boat' ? 18 : 11 + Math.random() * 14;
    const ang = this.pyaw + (Math.random() - 0.5) * 1.4;
    let x = this.px + Math.sin(ang) * dist;
    let z = this.pz + Math.cos(ang) * dist;

    if (type === 'boat') {
      // Find nearest sea edge towards south if player is far inland
      if (!isWaterAt(x, z)) {
        x = this.px + (Math.random() - 0.5) * 32;
        z = Math.max(172, this.pz);
      }
    }
    const y = type === 'boat' ? SEA_LEVEL + 0.1 : Math.max(SEA_LEVEL + 0.1, groundHeightAt(x, z));
    const scale = 0.85 + Math.random() * 0.4;
    const rot = Math.random() * Math.PI * 2;
    const entry: CustomSpawn = { id: `sp_${Date.now()}_${Math.floor(Math.random() * 9999)}`, type, x, y, z, rotation: rot, scale };
    this.customSpawns.push(entry);
    this.mountCustomProp(entry);
  }

  private mountCustomProp(sp: CustomSpawn) {
    let obj: THREE.Object3D;
    switch (sp.type) {
      case 'sakura':
      case 'pine':
      case 'maple':
      case 'bamboo':
        obj = createTreeModel(sp.type, this.mats, sp.scale);
        break;
      case 'lighthouse': {
        const lh = createLighthouse(this.mats);
        this.lighthouseBeams.push(lh.beamGroup);
        obj = lh.group;
        break;
      }
      case 'boat': {
        const bt = createBoat(this.mats, false);
        this.boats.push({ id: sp.id, x: sp.x, z: sp.z, yaw: sp.rotation, group: bt });
        obj = bt;
        break;
      }
      case 'cottage':
        obj = createJapaneseCottage(this.mats, 'cottage');
        break;
      case 'torii':
        obj = createToriiGate(this.mats, 1);
        break;
      case 'lantern':
        obj = createBuildMesh('lantern', 'stone', this.mats);
        break;
      case 'campfire':
        obj = createBuildMesh('campfire', 'stone', this.mats);
        break;
      case 'horse':
      case 'deer': {
        this.spawnAnimal(sp.type, sp.x, sp.z, sp.id);
        return;
      }
    }
    obj.position.set(sp.x, sp.y, sp.z);
    obj.rotation.y = sp.rotation;
    this.customSpawnGroup.add(obj);
  }

  // Settings
  public setGraphics(g: GraphicsQuality) {
    this.graphics = g;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else {
      this.renderer.setPixelRatio(g === 'low' ? 1 : g === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = g !== 'low';
      this.sunLight.castShadow = g !== 'low';
    }
    this.pushSnapshot();
  }

  public setSoundEnabled(v: boolean) { this.soundEnabled = v; this.sound.setSoundEnabled(v); this.pushSnapshot(); }
  public setMusicEnabled(v: boolean) { this.musicEnabled = v; this.sound.setMusicEnabled(v); this.pushSnapshot(); }
  public setTimeSpeed(_v: number) {
    this.timeSpeed = 1;
    this.toast(this.language === 'bn' ? 'সময় বাংলাদেশের আসল সময়ের সাথে লক করা আছে।' : 'Time is locked to real Bangladesh time.', 'info');
    this.pushSnapshot();
  }
  public setLanguage(l: Language) { this.language = l; this.pushSnapshot(); }
  public setWeather(w: WeatherType) { this.weather = w; this.pushSnapshot(); }
  public setSeason(s: SeasonType) { this.season = s; this.updateSeasonVisuals(); this.pushSnapshot(); }
  public setTimeOfDay(_t: number) {
    this.timeOfDay = this.getBangladeshTimeOfDay();
    this.pushSnapshot();
  }

  public teleportToZone(_x: number, _z: number) {
    this.toast(this.language === 'bn' ? 'টেলিপোর্ট বন্ধ! ম্যাপে পিন দিয়ে নিজে হেঁটে যাও।' : 'Teleport disabled. Pin the location on the map!', 'info');
    this.pushSnapshot();
  }

  public setWaypoint(x: number, z: number) {
    const cx = THREE.MathUtils.clamp(x, -(HALF_WORLD_X - 30), HALF_WORLD_X - 30);
    const cz = THREE.MathUtils.clamp(z, -(HALF_WORLD_Z - 30), HALF_WORLD_Z - 30);
    this.waypoint = { x: cx, z: cz };
    if (this.waypointBeacon) {
      this.waypointBeacon.position.set(cx, Math.max(SEA_LEVEL, groundHeightAt(cx, cz)), cz);
      this.waypointBeacon.visible = true;
    }
    const sec = getSectorAt(cx, cz);
    this.toast(
      this.language === 'bn'
        ? `লোকেশন পিন সেট করা হয়েছে: ${sec.nameBn}`
        : `Waypoint set: ${sec.nameEn}`,
      'good',
    );
    this.pushSnapshot();
  }

  public clearWaypoint() {
    this.waypoint = null;
    if (this.waypointBeacon) this.waypointBeacon.visible = false;
    this.pushSnapshot();
  }

  public continueAfterVictory() {
    this.victory = false;
    this.pushSnapshot();
  }

  private gainXp(amount: number) {
    this.stats.xp += amount;
    while (this.stats.xp >= this.stats.nextXp) {
      this.stats.xp -= this.stats.nextXp;
      this.stats.level++;
      this.stats.nextXp = Math.round(this.stats.nextXp * 1.25);
      this.stats.maxHp += 10;
      this.stats.hp = this.stats.maxHp;
      this.sound.playClue();
      this.toast(this.language === 'bn' ? `লেভেল আপ! এখন লেভেল ${this.stats.level}` : `Level Up! Level ${this.stats.level}`, 'good');
    }
  }

  private advanceQuest(goalType: string, targetId: string | undefined, amount: number) {
    const q = QUESTS[this.activeQuestIndex];
    if (!q || q.goalType !== goalType) return;
    if (q.targetId && targetId && q.targetId !== targetId && q.id !== 'q2_axe') return;
    this.questProgress += amount;
    if (this.questProgress >= q.targetCount) {
      this.gainXp(q.rewardXp);
      if (q.rewardItems) q.rewardItems.forEach((ri) => this.addItem(ri.itemId, ri.count));
      this.toast(this.language === 'bn' ? `মিশন সম্পন্ন: ${q.titleBn}!` : `Quest Complete: ${q.titleEn}!`, 'good');
      this.activeQuestIndex = Math.min(QUESTS.length - 1, this.activeQuestIndex + 1);
      this.questProgress = 0;
    }
  }

  private toast(text: string, tone: 'info' | 'good' | 'warn' = 'info') {
    this.toasts.push({ id: this.toastSeq++, text, tone, ttl: 3.4 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  private seasonLabelBn(): string {
    return this.season === 'spring' ? 'বসন্ত' : this.season === 'summer' ? 'গ্রীষ্ম' : this.season === 'autumn' ? 'শরৎ' : 'শীত';
  }

  // Persistence
  public saveGame() {
    try {
      const data: SaveData = {
        version: 2,
        stats: this.stats,
        day: this.day,
        timeOfDay: this.timeOfDay,
        season: this.season,
        weather: this.weather,
        playerX: this.px,
        playerZ: this.pz,
        playerYaw: this.pyaw,
        bag: this.bag,
        hotbar: this.hotbar,
        chest: this.chest,
        selectedSlot: this.selectedSlot,
        builds: this.builds,
        customSpawns: this.customSpawns,
        crops: this.crops,
        cluesFound: this.collectedClueIds.length,
        collectedClueIds: this.collectedClueIds,
        openedChestIds: this.openedChestIds,
        bossDefeated: this.bossDefeated,
        activeQuestIndex: this.activeQuestIndex,
        questProgress: this.questProgress,
        discoveredZones: this.discoveredZones,
        shipPartsDone: this.shipPartsDone,
        regrowList: this.resources.filter((r) => !r.alive).map((r) => ({ id: r.id, day: r.regrowDay })),
        graphics: this.graphics,
        soundEnabled: this.soundEnabled,
        musicEnabled: this.musicEnabled,
        timeSpeed: this.timeSpeed,
        language: this.language,
        zombiesDefeated: this.zombiesDefeated,
        lootedVehicleIds: this.lootedVehicleIds,
        aiMission: this.aiMission,
        missionsCompletedCount: this.missionsCompletedCount,
        cameraInvertY: this.cameraInvertY,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch { /* ignore storage quota errors */ }
  }

  public loadGame(silent = false) {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as SaveData;
      if (!d || !d.stats) return;
      this.stats = d.stats;
      this.day = d.day || 1;
      this.timeOfDay = this.getBangladeshTimeOfDay();
      this.season = d.season || 'spring';
      this.weather = d.weather || 'sunny';
      this.px = d.playerX ?? 0;
      this.pz = d.playerZ ?? 148;
      this.py = walkableHeightAt(this.px, this.pz);
      this.pyaw = d.playerYaw ?? Math.PI;
      if (d.bag) this.bag = d.bag;
      if (d.hotbar) this.hotbar = d.hotbar;
      if (d.chest) this.chest = d.chest;
      this.selectedSlot = d.selectedSlot ?? 0;
      this.collectedClueIds = d.collectedClueIds || [];
      this.openedChestIds = d.openedChestIds || [];
      this.collectedClueIds.forEach((id) => { const m = this.clueMeshes.get(id); if (m) m.visible = false; });
      // Keep opened treasure chests visible with their animated lid swung open
      this.bossDefeated = !!d.bossDefeated;
      if (this.bossDefeated) {
        const b = this.enemies.find((e) => e.kind === 'boss');
        if (b) { b.alive = false; b.group.visible = false; }
      }
      this.activeQuestIndex = d.activeQuestIndex ?? 0;
      this.questProgress = d.questProgress ?? 0;
      this.discoveredZones = d.discoveredZones || ['beach'];
      this.shipPartsDone = d.shipPartsDone || 0;
      if (this.shipPartsDone > 0 && this.escapeShipPartsGroup[0]) {
        this.escapeShipPartsGroup[0].visible = true;
        this.escapeShipPartsGroup[0].scale.setScalar(0.5 + this.shipPartsDone * 0.14);
      }
      if (d.crops?.length) { this.crops = d.crops; this.rebuildCropMeshes(); }
      if (d.builds?.length) {
        this.builds = d.builds;
        this.builds.forEach((b) => this.mountBuildMesh(b));
      }
      if (d.customSpawns?.length) {
        this.customSpawns = d.customSpawns;
        this.customSpawns.forEach((sp) => this.mountCustomProp(sp));
      }
      if (d.graphics) this.setGraphics(d.graphics);
      if (d.soundEnabled !== undefined) this.setSoundEnabled(d.soundEnabled);
      if (d.musicEnabled !== undefined) this.setMusicEnabled(d.musicEnabled);
      if (d.timeSpeed) this.timeSpeed = d.timeSpeed;
      if (d.language) this.language = d.language;
      if (d.zombiesDefeated) this.zombiesDefeated = d.zombiesDefeated;
      if (d.lootedVehicleIds) this.lootedVehicleIds = d.lootedVehicleIds;
      if (d.aiMission && d.aiMission.id) this.aiMission = d.aiMission;
      if (d.missionsCompletedCount !== undefined) this.missionsCompletedCount = d.missionsCompletedCount;
      if (d.cameraInvertY !== undefined) this.cameraInvertY = d.cameraInvertY;
      if (!silent) this.toast(this.language === 'bn' ? 'আগের খেলা লোড হয়েছে!' : 'Saved game loaded!', 'good');
    } catch { /* ignore invalid save */ }
  }

  public resetGame() {
    localStorage.removeItem(SAVE_KEY);
    window.location.reload();
  }

  private pushSnapshot() {
    const zone = getZoneAt(this.px, this.pz);
    const boss = this.enemies.find((e) => e.kind === 'boss' && e.alive);
    const minimapEntities: MinimapEntity[] = [];

    for (const e of this.enemies) {
      if (e.alive) minimapEntities.push({ x: e.x, z: e.z, kind: e.kind === 'boss' ? 'boss' : 'enemy' });
    }
    for (const npc of this.npcs) minimapEntities.push({ x: npc.x, z: npc.z, kind: 'npc' });
    for (const ch of TREASURE_CHESTS) {
      if (!this.openedChestIds.includes(ch.id)) minimapEntities.push({ x: ch.x, z: ch.z, kind: 'chest' });
    }
    for (const cl of INITIAL_CLUE_SPOTS) {
      if (!this.collectedClueIds.includes(cl.id)) minimapEntities.push({ x: cl.x, z: cl.z, kind: 'clue' });
    }
    for (const b of this.boats) minimapEntities.push({ x: b.x, z: b.z, kind: 'boat' });
    for (const isl of OUTER_ISLANDS) minimapEntities.push({ x: isl.x, z: isl.z, kind: 'island', label: this.language === 'bn' ? isl.nameBn : isl.nameEn });
    minimapEntities.push({ x: -115, z: 128, kind: 'lighthouse' });
    minimapEntities.push({ x: CAVE_ENTRANCE.x, z: CAVE_ENTRANCE.z, kind: 'cave' });
    for (const b of this.builds) minimapEntities.push({ x: b.x, z: b.z, kind: 'build' });
    for (const s of this.survivors) if (s.alive) minimapEntities.push({ x: s.x, z: s.z, kind: 'survivor', label: s.name });
    for (const z of this.zombies) if (z.alive && z.group.visible) minimapEntities.push({ x: z.x, z: z.z, kind: z.kind === 'boss' ? 'zombie_boss' : 'zombie' });
    for (const v of ABANDONED_VEHICLES) if (!this.lootedVehicleIds.includes(v.id)) minimapEntities.push({ x: v.x, z: v.z, kind: 'vehicle' });

    this.onSnapshot({
      started: this.started,
      paused: this.paused,
      victory: this.victory,
      gameOver: this.gameOver,
      stats: { ...this.stats },
      day: this.day,
      timeOfDay: this.timeOfDay,
      season: this.season,
      weather: this.weather,
      zoneNameBn: zone.nameBn,
      zoneNameEn: zone.nameEn,
      playerX: this.px,
      playerY: this.py,
      playerZ: this.pz,
      playerYaw: this.pyaw,
      inBoat: this.inBoat,
      isSwimming: this.isSwimming,
      isCrouching: this.isCrouching(),
      isSitting: this.sitHeld,
      isSprinting: this.isSprinting,
      isShielding: this.shieldHeld,
      hotbar: this.hotbar.map((s) => (s ? { ...s } : null)),
      selectedSlot: this.selectedSlot,
      bag: this.bag.map((s) => (s ? { ...s } : null)),
      chest: this.chest.map((s) => (s ? { ...s } : null)),
      cluesFound: this.collectedClueIds.length,
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 320,
      bossActive: !!boss && Math.hypot(boss.x - this.px, boss.z - this.pz) < 42,
      bossDefeated: this.bossDefeated,
      shipProgress: Math.min(100, (this.shipPartsDone / 4) * 100),
      activeQuestIndex: this.activeQuestIndex,
      questProgress: this.questProgress,
      discoveredZones: [...this.discoveredZones],
      minimapEntities,
      interactPrompt: this.interactPrompt,
      activeNpc: this.activeNpc,
      fishing: { ...this.fishing },
      graphics: this.graphics,
      soundEnabled: this.soundEnabled,
      musicEnabled: this.musicEnabled,
      timeSpeed: this.timeSpeed,
      language: this.language,
      buildMode: this.buildMode,
      selectedBuildType: this.selectedBuildType,
      selectedBuildTier: this.selectedBuildTier,
      buildRotation: this.buildRotation,
      buildDemolish: this.buildDemolish,
      toasts: this.toasts.map((t) => ({ id: t.id, text: t.text, tone: t.tone })),
      customPropsCount: this.customSpawns.length,
      dayRaidWarning: this.day % 7 === 0,
      survivorsAlive: this.survivors.filter((s) => s.alive).length,
      zombiesAlive: this.zombies.filter((z) => z.alive && z.group.visible).length,
      zombiesDefeated: this.zombiesDefeated,
      companionName: this.companionId ? this.survivors.find((s) => s.id === this.companionId)?.name || null : null,
      customGlbLoaded: this.customGlbLoaded,
      waypointX: this.waypoint?.x ?? null,
      waypointZ: this.waypoint?.z ?? null,
      waypointDist: this.waypoint ? Math.round(Math.hypot(this.waypoint.x - this.px, this.waypoint.z - this.pz)) : null,
      waypointLabelBn: this.waypoint ? getSectorAt(this.waypoint.x, this.waypoint.z).nameBn : null,
      waypointLabelEn: this.waypoint ? getSectorAt(this.waypoint.x, this.waypoint.z).nameEn : null,
      waypointBearingDeg: this.waypoint ? this.bearingRelativeToCam(this.waypoint.x, this.waypoint.z) : null,
      currentSectorNameBn: getSectorAt(this.px, this.pz).nameBn,
      currentSectorNameEn: getSectorAt(this.px, this.pz).nameEn,
      cameraInvertY: this.cameraInvertY,
      missionNumber: this.aiMission?.number,
      missionTitleBn: this.aiMission?.titleBn,
      missionTitleEn: this.aiMission?.titleEn,
      missionDescBn: this.aiMission?.descBn,
      missionDescEn: this.aiMission?.descEn,
      missionTargetNameBn: this.aiMission?.targetNameBn,
      missionTargetNameEn: this.aiMission?.targetNameEn,
      missionTargetX: this.aiMission?.targetX,
      missionTargetZ: this.aiMission?.targetZ,
      missionDist: this.aiMission ? Math.round(Math.hypot(this.aiMission.targetX - this.px, this.aiMission.targetZ - this.pz)) : undefined,
      missionBearingDeg: this.aiMission ? this.bearingRelativeToCam(this.aiMission.targetX, this.aiMission.targetZ) : undefined,
      missionProgress: this.aiMission?.progress,
      missionTargetCount: this.aiMission?.targetCount,
      missionRewardXp: this.aiMission?.rewardXp,
      missionKind: this.aiMission?.kind,
      missionsCompletedCount: this.missionsCompletedCount,
    });
  }

  private damageZombie(z: ZombieAgent, dmg: number) {
    if (!z.alive) return;
    z.hp -= dmg;
    z.staggerTimer = 0.28;
    this.sound.playHit();
    this.spawnParticles(z.x, z.y + 1.4, z.z, 0x84cc16, 8, 4.4);
    if (z.hp <= 0) {
      z.alive = false;
      z.group.visible = false;
      this.zombiesDefeated++;
      this.advanceAiMission('hunt_zombie', undefined, 1);
      this.sound.playZombieGroan(z.kind, 4);
      if (z.kind === 'boss') {
        this.spawnDrop('antidote', 2, z.x, z.y + 0.8, z.z);
        this.spawnDrop('medkit', 2, z.x, z.y + 0.8, z.z);
        this.spawnDrop('scrap_metal', 6, z.x, z.y + 0.8, z.z);
        this.gainXp(120);
        this.toast(this.language === 'bn' ? 'জম্বি বস পরাজিত! অ্যান্টিডোট ও মেডকিট পড়েছে!' : 'Zombie Boss Defeated! Antidote & Medkits dropped!', 'good');
      } else {
        this.spawnDrop(Math.random() < 0.45 ? 'scrap_metal' : 'bandage', 1, z.x, z.y + 0.7, z.z);
        if (Math.random() < 0.35) this.spawnDrop('canned_food', 1, z.x, z.y + 0.7, z.z);
        this.gainXp(z.kind === 'strong' ? 36 : z.kind === 'night' ? 28 : 20);
      }
      this.saveGame();
      this.pushSnapshot();
    }
  }

  public exportPlayerGlb() {
    exportObjectToGlb(this.playerModel.group, 'jungle_survivor_rig.glb');
    this.toast(this.language === 'bn' ? '3D ক্যারেক্টার .GLB ফাইল ডাউনলোড হচ্ছে!' : 'Exporting 3D character .GLB file!', 'good');
  }

  public async importPlayerGlb(file: File) {
    try {
      const { scene, animations } = await loadGlbCharacterFile(file);
      if (this.customGlbMixer) {
        this.customGlbMixer.stopAllAction();
        this.customGlbMixer = null;
      }
      if (this.customGlbGroup) this.playerModel.group.remove(this.customGlbGroup);
      this.playerModel.bodyRoot.visible = false;
      scene.scale.setScalar(1.0);
      this.playerModel.group.add(scene);
      this.customGlbGroup = scene;
      this.customGlbLoaded = true;
      if (animations.length > 0) {
        const customMixer = new THREE.AnimationMixer(scene);
        customMixer.clipAction(animations[0]).play();
        this.customGlbMixer = customMixer;
      }
      this.toast(this.language === 'bn' ? 'কাস্টম .GLB ক্যারেক্টার লোড হয়েছে!' : 'Custom .GLB character loaded!', 'good');
      this.pushSnapshot();
    } catch {
      this.toast(this.language === 'bn' ? '.GLB ফাইল লোড করতে সমস্যা হয়েছে।' : 'Failed to load .GLB model.', 'warn');
    }
  }

  public async importWorldPropGlb(file: File) {
    try {
      const { scene, animations } = await loadGlbCharacterFile(file);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      let scale = 1.0;
      if (maxDim > 20 || (maxDim > 0.001 && maxDim < 0.35)) {
        scale = 4.2 / maxDim;
      }
      scene.scale.setScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(scene);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);

      const px = this.px + Math.sin(this.pyaw) * 8;
      const pz = this.pz + Math.cos(this.pyaw) * 8;
      const py = Math.max(SEA_LEVEL, groundHeightAt(px, pz));
      scene.position.set(px - center.x, py - scaledBox.min.y, pz - center.z);
      this.scene.add(scene);

      if (animations.length > 0) {
        const mixer = new THREE.AnimationMixer(scene);
        mixer.clipAction(animations[0]).play();
        this.propGlbMixers.push(mixer);
      }
      this.spawnParticles(px, py + 1.2, pz, 0x38bdf8, 12, 4.5);
      this.toast(
        this.language === 'bn'
          ? 'নতুন 3D প্রপ .GLB ম্যাপে যোগ করা হয়েছে!'
          : '3D prop .GLB placed in the world!',
        'good',
      );
    } catch {
      this.toast(
        this.language === 'bn'
          ? 'প্রপ .GLB ফাইল লোড করতে সমস্যা হয়েছে।'
          : 'Failed to load prop .GLB model.',
        'warn',
      );
    }
  }

  // Solid Collision Resolver: oriented boxes (buildings/vehicles), circles (trees/rocks/towers), and player builds
  private resolveSolidCollision(x: number, z: number, radius: number, entityY = 0): { x: number; z: number } {
    let cx = x;
    let cz = z;

    // 1. Oriented box colliders (cottages, hospital, lab, military tents, vehicles, pagoda, watchtowers)
    for (const b of this.boxColliders) {
      if (entityY > b.maxY) continue;
      // Quick bounding radius reject
      if (Math.hypot(cx - b.x, cz - b.z) > b.hw + b.hd + radius) continue;
      const cos = Math.cos(b.rot);
      const sin = Math.sin(b.rot);
      const dx = cx - b.x;
      const dz = cz - b.z;
      // Transform into box local frame (inverse Three.js Y rotation)
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const clampX = Math.max(-b.hw, Math.min(b.hw, lx));
      const clampZ = Math.max(-b.hd, Math.min(b.hd, lz));
      const penX = lx - clampX;
      const penZ = lz - clampZ;
      const distSq = penX * penX + penZ * penZ;
      if (distSq < radius * radius) {
        let pushLX = lx;
        let pushLZ = lz;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pushLX += (penX / dist) * push;
          pushLZ += (penZ / dist) * push;
        } else {
          // Inside box: push out along nearest face
          const ox = b.hw - Math.abs(lx);
          const oz = b.hd - Math.abs(lz);
          if (ox < oz) pushLX = lx >= 0 ? b.hw + radius : -b.hw - radius;
          else pushLZ = lz >= 0 ? b.hd + radius : -b.hd - radius;
        }
        cx = b.x + pushLX * cos + pushLZ * sin;
        cz = b.z - pushLX * sin + pushLZ * cos;
      }
    }

    // 2. Circle colliders (lighthouses, bunker hatch, jungle trees, torii pillars)
    for (const c of this.circleColliders) {
      if (entityY > c.maxY) continue;
      const dx = cx - c.x;
      const dz = cz - c.z;
      const minD = c.r + radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        cx += (dx / d) * push;
        cz += (dz / d) * push;
      }
    }

    // 3. Alive trees, bamboo & solid boulders (resource trunks)
    for (const r of this.resources) {
      if (!r.alive) continue;
      if (r.kind !== 'stone' && r.kind !== 'iron' && r.kind !== 'crystal' && !r.kind.startsWith('tree')) continue;
      const dx = cx - r.x;
      const dz = cz - r.z;
      const rad = r.kind === 'stone' || r.kind === 'iron' ? 1.15 : r.kind === 'crystal' ? 0.95 : 0.72;
      const minD = rad + radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        cx += (dx / d) * push;
        cz += (dz / d) * push;
      }
    }

    // 4. Player-built walls, storage sheds, and houses
    for (const b of this.builds) {
      if (b.type === 'wall' || b.type === 'window' || b.type === 'two_story_house' || b.type === 'storage_shed') {
        const rad = b.type === 'two_story_house' ? 3.8 : b.type === 'storage_shed' ? 2.1 : 1.3;
        const dx = cx - b.x;
        const dz = cz - b.z;
        const minD = rad + radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const push = minD - d;
          cx += (dx / d) * push;
          cz += (dz / d) * push;
        }
      }
    }

    return { x: cx, z: cz };
  }

  public getIsInSwamp(): boolean {
    return isSwampAt(this.px, this.pz);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this._cleanupEvents();
    this.particleGeo.dispose();
    this.pickupGeo.dispose();
    this.rippleGeo.dispose();
    this.slashGeo.dispose();
    this.waterfallFallTex?.dispose();
    if (this.lightningBolt) {
      this.lightningBolt.geometry.dispose();
      (this.lightningBolt.material as THREE.Material).dispose();
    }
    if (this.buildGrid) {
      this.buildGrid.geometry.dispose();
      (this.buildGrid.material as THREE.Material).dispose();
    }
    for (const s of this.slashArcs) {
      (s.mesh.material as THREE.Material).dispose();
    }
    this.customGlbMixer?.stopAllAction();
    this.customGlbMixer = null;
    for (const pm of this.propGlbMixers) pm.stopAllAction();
    this.propGlbMixers = [];
    this.fishingLineGeo?.dispose();
    this.sound?.dispose();
    this.textures?.dispose();
    this.mats?.dispose();
    this.renderer?.dispose();
  }
}
