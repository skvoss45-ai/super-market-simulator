export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherType = 'sunny' | 'rain' | 'storm' | 'fog' | 'snow';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type Language = 'bn' | 'en';

export type ItemCategory = 'resource' | 'tool' | 'weapon' | 'food' | 'seed' | 'special' | 'armor';
export type ItemTier = 'wood' | 'stone' | 'iron';

export interface ItemDef {
  id: string;
  nameBn: string;
  nameEn: string;
  category: ItemCategory;
  tier?: ItemTier;
  maxStack: number;
  maxDurability?: number;
  damage?: number;
  gatherPower?: number;
  armor?: number;
  heal?: number;
  hunger?: number;
  water?: number;
  energy?: number;
  warmth?: number;
  raw?: boolean;
  cooked?: boolean;
  descriptionBn: string;
  descriptionEn: string;
}

export interface InventorySlot {
  itemId: string;
  count: number;
  durability?: number;
}

export interface RecipeDef {
  id: string;
  outputId: string;
  outputCount: number;
  station: 'hand' | 'workbench' | 'blacksmith' | 'campfire' | 'kitchen' | 'dock';
  ingredients: { itemId: string; count: number }[];
  category: 'tool' | 'weapon' | 'food' | 'survival' | 'armor' | 'ship';
  labelBn?: string;
  labelEn?: string;
}

export type BuildPieceType =
  | 'foundation'
  | 'wall'
  | 'door'
  | 'window'
  | 'floor'
  | 'roof'
  | 'stairs'
  | 'fence'
  | 'campfire'
  | 'bed'
  | 'chest'
  | 'workbench'
  | 'stove'
  | 'lantern'
  | 'table'
  | 'chair'
  | 'scarecrow'
  | 'storage_shed'
  | 'two_story_house';

export type BuildMaterialTier = 'bamboo' | 'wood' | 'stone';

export interface BuildPieceDef {
  type: BuildPieceType;
  nameBn: string;
  nameEn: string;
  category: 'structure' | 'furniture' | 'utility';
  defaultTier: BuildMaterialTier;
  cost: { itemId: string; count: number }[];
  height: number;
  walkable?: boolean;
  collides?: boolean;
  isInteractable?: boolean;
  isLight?: boolean;
}

export interface PlacedBuild {
  id: string;
  type: BuildPieceType;
  tier: BuildMaterialTier;
  x: number;
  y: number;
  z: number;
  rotation: number;
  lit?: boolean;
  open?: boolean;
  burnTimer?: number;
}

export type SpawnablePropType =
  | 'sakura'
  | 'pine'
  | 'maple'
  | 'bamboo'
  | 'lighthouse'
  | 'boat'
  | 'cottage'
  | 'torii'
  | 'lantern'
  | 'campfire'
  | 'horse'
  | 'deer';

export interface CustomSpawn {
  id: string;
  type: SpawnablePropType;
  x: number;
  y: number;
  z: number;
  rotation: number;
  scale: number;
}

export type AnimalKind = 'deer' | 'boar' | 'bear' | 'rabbit' | 'wolf' | 'horse' | 'cow' | 'chicken' | 'goat';
export type EnemyKind = 'bandit' | 'archer' | 'heavy' | 'boss' | 'zombie' | 'zombie_fast' | 'zombie_strong' | 'zombie_night' | 'zombie_boss';
export type ZombieKind = 'normal' | 'fast' | 'strong' | 'night' | 'boss';
export type ZombieState = 'idle' | 'patrol' | 'alert' | 'investigate' | 'chase' | 'attack' | 'stagger' | 'return';
export type SurvivorRole = 'gatherer' | 'builder' | 'farmer' | 'hunter' | 'medic' | 'defender';
export type SurvivorState = 'idle' | 'gather' | 'chop' | 'build' | 'farm' | 'fish' | 'cook' | 'sleep' | 'rest' | 'explore' | 'flee_zombie' | 'defend_base' | 'follow_player';
export type NpcKind = 'fisherman' | 'merchant' | 'blacksmith' | 'monk';

export interface CropPlotState {
  id: string;
  x: number;
  z: number;
  cropId: string | null;
  plantedDay: number;
  watered: boolean;
  growthDays: number;
}

export interface QuestDef {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  goalType: 'collect' | 'craft' | 'build' | 'talk' | 'clue' | 'boss' | 'escape' | 'explore';
  targetId?: string;
  targetCount: number;
  rewardXp: number;
  rewardItems?: { itemId: string; count: number }[];
}

export interface MinimapEntity {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'animal' | 'npc' | 'chest' | 'clue' | 'boat' | 'lighthouse' | 'cave' | 'build' | 'crystal' | 'island' | 'survivor' | 'zombie' | 'zombie_boss' | 'vehicle';
  label?: string;
}

export interface InteractPrompt {
  id: string;
  labelBn: string;
  labelEn: string;
  kind: 'gather' | 'pickup' | 'npc' | 'chest' | 'clue' | 'campfire' | 'stove' | 'bed' | 'boat' | 'fish' | 'farm' | 'cave' | 'workbench' | 'blacksmith' | 'dock' | 'animal' | 'crystal' | 'door' | 'grass' | 'survivor' | 'vehicle' | 'bunker';
  progress?: number;
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  hunger: number;
  water: number;
  energy: number;
  sleep: number;
  temperature: number;
  level: number;
  xp: number;
  nextXp: number;
  defense: number;
  coins: number;
}

export interface FishingState {
  active: boolean;
  phase: 'casting' | 'waiting' | 'bite' | 'caught' | 'missed';
  progress: number;
  lastCatchBn?: string;
  lastCatchEn?: string;
}

export interface GameSnapshot {
  started: boolean;
  paused: boolean;
  victory: boolean;
  gameOver: boolean;
  stats: PlayerStats;
  day: number;
  timeOfDay: number; // 0..1 (0.25 = 06:00, 0.5 = 12:00)
  season: SeasonType;
  weather: WeatherType;
  zoneNameBn: string;
  zoneNameEn: string;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  inBoat: boolean;
  isSwimming: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  isShielding: boolean;
  isSitting: boolean;
  hotbar: (InventorySlot | null)[];
  selectedSlot: number;
  bag: (InventorySlot | null)[];
  chest: (InventorySlot | null)[];
  cluesFound: number;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  bossDefeated: boolean;
  shipProgress: number; // 0..100
  activeQuestIndex: number;
  questProgress: number;
  discoveredZones: string[];
  minimapEntities: MinimapEntity[];
  interactPrompt: InteractPrompt | null;
  activeNpc: { kind: NpcKind; nameBn: string; nameEn: string; linesBn: string[]; linesEn: string[] } | null;
  fishing: FishingState;
  graphics: GraphicsQuality;
  soundEnabled: boolean;
  musicEnabled: boolean;
  timeSpeed: number;
  language: Language;
  buildMode: boolean;
  selectedBuildType: BuildPieceType;
  selectedBuildTier: BuildMaterialTier;
  buildRotation: number;
  buildDemolish: boolean;
  toasts: { id: number; text: string; tone?: 'info' | 'good' | 'warn' }[];
  customPropsCount: number;
  dayRaidWarning: boolean;
  // Jungle Zombie Survival expansion (all optional-safe / defaulted)
  survivorsAlive?: number;
  zombiesAlive?: number;
  zombiesDefeated?: number;
  companionName?: string | null;
  activeSurvivorInfo?: { id: string; name: string; role: SurvivorRole; hp: number; maxHp: number; state: SurvivorState; following: boolean } | null;
  customGlbLoaded?: boolean;
  waypointX?: number | null;
  waypointZ?: number | null;
  waypointDist?: number | null;
  waypointLabelBn?: string | null;
  waypointLabelEn?: string | null;
  waypointBearingDeg?: number | null;
  currentSectorNameBn?: string;
  currentSectorNameEn?: string;
  cameraInvertY?: boolean;
  missionNumber?: number;
  missionTitleBn?: string;
  missionTitleEn?: string;
  missionDescBn?: string;
  missionDescEn?: string;
  missionTargetNameBn?: string;
  missionTargetNameEn?: string;
  missionTargetX?: number;
  missionTargetZ?: number;
  missionDist?: number;
  missionBearingDeg?: number;
  missionProgress?: number;
  missionTargetCount?: number;
  missionRewardXp?: number;
  missionKind?: string;
  missionsCompletedCount?: number;
}

export interface SaveData {
  version: number;
  stats: PlayerStats;
  day: number;
  timeOfDay: number;
  season: SeasonType;
  weather: WeatherType;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  bag: (InventorySlot | null)[];
  hotbar: (InventorySlot | null)[];
  chest: (InventorySlot | null)[];
  selectedSlot: number;
  builds: PlacedBuild[];
  customSpawns: CustomSpawn[];
  crops: CropPlotState[];
  cluesFound: number;
  collectedClueIds: string[];
  openedChestIds: string[];
  bossDefeated: boolean;
  activeQuestIndex: number;
  questProgress: number;
  discoveredZones: string[];
  shipPartsDone: number;
  regrowList: { id: string; day: number }[];
  graphics: GraphicsQuality;
  soundEnabled: boolean;
  musicEnabled: boolean;
  timeSpeed: number;
  language: Language;
  zombiesDefeated?: number;
  lootedVehicleIds?: string[];
  rescuedSurvivorIds?: string[];
  aiMission?: any;
  missionsCompletedCount?: number;
  cameraInvertY?: boolean;
}

export interface ZoneDef {
  id: string;
  nameBn: string;
  nameEn: string;
  x: number;
  z: number;
  radius: number;
  color: string;
}

export interface TerrainFeature {
  name: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}
