import type { TerrainFeature, ZoneDef } from './types';

// 40× larger Open World: 8 columns × 5 rows = 40 distinct regions, each 400×400!
// Total area = 3200 × 2000 = 6,400,000 sq units (vs original 400 × 400 = 160,000 sq units).
export const WORLD_WIDTH = 3200;
export const WORLD_DEPTH = 2000;
export const WORLD_SIZE = WORLD_WIDTH;
export const HALF_WORLD_X = WORLD_WIDTH / 2;
export const HALF_WORLD_Z = WORLD_DEPTH / 2;
export const HALF_WORLD = HALF_WORLD_X;
export const SEA_LEVEL = 0;

export interface WorldSector {
  id: string;
  col: number;
  row: number;
  x: number;
  z: number;
  size: number;
  nameBn: string;
  nameEn: string;
  biome: 'jungle' | 'sakura' | 'pine' | 'bamboo' | 'swamp' | 'desert' | 'savanna' | 'volcanic' | 'snow' | 'tundra' | 'maple' | 'crystal' | 'city' | 'military' | 'beach' | 'highland';
  color: string;
  groundHex: number;
  fogHex: number;
  elevation: number;
  treeTint: number;
}

const SECTOR_BLUEPRINTS: Omit<WorldSector, 'col' | 'row' | 'x' | 'z' | 'size'>[] = [
  // Row 0 (Far North: z = -800)
  { id: 'sec_01', nameBn: 'উত্তর হিম-শিখর', nameEn: 'North Frost Peaks', biome: 'snow', color: '#e2e8f0', groundHex: 0xdbeafe, fogHex: 0xcbd5e1, elevation: 18, treeTint: 0x3b6064 },
  { id: 'sec_02', nameBn: 'বরফ-পাইন উপত্যকা', nameEn: 'Frozen Pine Valley', biome: 'tundra', color: '#94a3b8', groundHex: 0x9fb0bd, fogHex: 0xbfd0dc, elevation: 11, treeTint: 0x2b5446 },
  { id: 'sec_03', nameBn: 'আগ্নেয়গিরি প্রান্তর', nameEn: 'Volcanic Ashlands', biome: 'volcanic', color: '#57534e', groundHex: 0x5c534d, fogHex: 0x78716c, elevation: 16, treeTint: 0x44403c },
  { id: 'sec_04', nameBn: 'হিমবাহ পর্বতমালা', nameEn: 'Glacier Highlands', biome: 'snow', color: '#cbd5e1', groundHex: 0xe2e8f0, fogHex: 0xc7d2fe, elevation: 22, treeTint: 0x334155 },
  { id: 'sec_05', nameBn: 'ক্রিস্টাল গিরিপথ', nameEn: 'Crystal Ridge Pass', biome: 'crystal', color: '#8b5cf6', groundHex: 0x7c74a8, fogHex: 0xa5b4fc, elevation: 15, treeTint: 0x6d28d9 },
  { id: 'sec_06', nameBn: 'শীতল ফার বন', nameEn: 'Cold Fir Taiga', biome: 'pine', color: '#1e5245', groundHex: 0x466d58, fogHex: 0x93b5a7, elevation: 9, treeTint: 0x1d4d3e },
  { id: 'sec_07', nameBn: 'লাল পাথরের খাঁড়ি', nameEn: 'Red Canyon Heights', biome: 'highland', color: '#b45309', groundHex: 0x9e633c, fogHex: 0xd6b092, elevation: 14, treeTint: 0x7c4a2d },
  { id: 'sec_08', nameBn: 'পূর্ব মেরু অন্তরীপ', nameEn: 'East Frost Cape', biome: 'tundra', color: '#64748b', groundHex: 0x94a3b8, fogHex: 0xcbd5e1, elevation: 8, treeTint: 0x365558 },

  // Row 1 (Upper Mid: z = -400)
  { id: 'sec_09', nameBn: 'পশ্চিম কুয়াশা-জঙ্গল', nameEn: 'West Mist Jungle', biome: 'jungle', color: '#166534', groundHex: 0x3a6b35, fogHex: 0x86a38c, elevation: 6, treeTint: 0x1d5c2b },
  { id: 'sec_10', nameBn: 'সামরিক পাহাড়ি ঘাঁটি', nameEn: 'Highland Military Base', biome: 'military', color: '#4d7c0f', groundHex: 0x626b4f, fogHex: 0xa3ad8e, elevation: 8, treeTint: 0x3f5e24 },
  { id: 'sec_11', nameBn: 'ডাকাতদের উত্তরা গিরি', nameEn: 'Bandit North Ridge', biome: 'highland', color: '#7c5243', groundHex: 0x7d6552, fogHex: 0xa89f96, elevation: 12, treeTint: 0x4b5c34 },
  { id: 'sec_12', nameBn: 'সোনালি ম্যাপল বন', nameEn: 'Golden Maple Woods', biome: 'maple', color: '#ea580c', groundHex: 0x9c8244, fogHex: 0xe6c8a2, elevation: 7, treeTint: 0xc2410c },
  { id: 'sec_13', nameBn: 'জৈব গবেষণাগারের মালভূমি', nameEn: 'Bio-Lab Plateau', biome: 'city', color: '#0891b2', groundHex: 0x6b7c85, fogHex: 0x9ec5cf, elevation: 9, treeTint: 0x2c6e58 },
  { id: 'sec_14', nameBn: 'রহস্যময় বাঁশ-পাহাড়', nameEn: 'Mystic Bamboo Hills', biome: 'bamboo', color: '#4d9b54', groundHex: 0x5c9646, fogHex: 0xa6cca0, elevation: 8, treeTint: 0x3d823b },
  { id: 'sec_15', nameBn: 'শুকনো মরুভূমির প্রান্ত', nameEn: 'Arid Dune Outskirts', biome: 'desert', color: '#d97706', groundHex: 0xd9b36c, fogHex: 0xead4ad, elevation: 6, treeTint: 0x8a7d3a },
  { id: 'sec_16', nameBn: 'সূর্যোদয় বালির মরু', nameEn: 'Sunrise Sand Dunes', biome: 'desert', color: '#f59e0b', groundHex: 0xe2c07a, fogHex: 0xf1deb5, elevation: 9, treeTint: 0x947936 },

  // Row 2 (Center Belt: z = 0)
  { id: 'sec_17', nameBn: 'আদি রেইনফরেস্ট', nameEn: 'Ancient Rainforest', biome: 'jungle', color: '#14532d', groundHex: 0x2f682f, fogHex: 0x76997a, elevation: 5, treeTint: 0x165928 },
  { id: 'sec_18', nameBn: 'কালো ছায়া জঙ্গল', nameEn: 'Dark Canopy Forest', biome: 'jungle', color: '#1f4d2e', groundHex: 0x385e36, fogHex: 0x708a73, elevation: 6, treeTint: 0x1b4528 },
  { id: 'sec_19', nameBn: 'পুরোনো জঙ্গল-গ্রাম', nameEn: 'Overgrown Jungle Town', biome: 'bamboo', color: '#558b2f', groundHex: 0x56823b, fogHex: 0x9eb892, elevation: 4, treeTint: 0x356b2e },
  { id: 'sec_20', nameBn: 'জাপানি দ্বীপ ও জঙ্গল (কেন্দ্র)', nameEn: 'Core Island & Village', biome: 'sakura', color: '#65a30d', groundHex: 0x6bc047, fogHex: 0xb6d6e6, elevation: 4, treeTint: 0x2e6f3b },
  { id: 'sec_21', nameBn: 'সবুজ ধানের সমভূমি', nameEn: 'Emerald Rice Plains', biome: 'savanna', color: '#84cc16', groundHex: 0x8cc248, fogHex: 0xc2d9a8, elevation: 3, treeTint: 0x4d8232 },
  { id: 'sec_22', nameBn: 'পরিত্যক্ত শহর অঞ্চল', nameEn: 'Abandoned City Ruins', biome: 'city', color: '#64748b', groundHex: 0x787e85, fogHex: 0xadb8c2, elevation: 5, treeTint: 0x466340 },
  { id: 'sec_23', nameBn: 'সোনালি সাভানা মাঠ', nameEn: 'Golden Savanna', biome: 'savanna', color: '#ca8a04', groundHex: 0xbda84f, fogHex: 0xe3d8a3, elevation: 4, treeTint: 0x6d7a2d },
  { id: 'sec_24', nameBn: 'পূর্ব ক্রিস্টাল উপত্যকা', nameEn: 'East Crystal Valley', biome: 'crystal', color: '#7c3aed', groundHex: 0x756a9c, fogHex: 0xb5a6db, elevation: 7, treeTint: 0x5b21b6 },

  // Row 3 (Lower Mid: z = 400)
  { id: 'sec_25', nameBn: 'ম্যানগ্রোভ জলাভূমি', nameEn: 'Mangrove Wetlands', biome: 'swamp', color: '#3f6212', groundHex: 0x465c2b, fogHex: 0x7e8f6d, elevation: 2, treeTint: 0x2e4a22 },
  { id: 'sec_26', nameBn: 'কাদামাটির ডোবা বন', nameEn: 'Muddy Mire Forest', biome: 'swamp', color: '#4d5d2b', groundHex: 0x4f5c35, fogHex: 0x889476, elevation: 2.5, treeTint: 0x374724 },
  { id: 'sec_27', nameBn: 'শ্যাওলা-ধ্বংসাবশেষ বন', nameEn: 'Mossy Ruin Woods', biome: 'maple', color: '#7e6a3b', groundHex: 0x6f7f44, fogHex: 0xaab58f, elevation: 4, treeTint: 0x47662e },
  { id: 'sec_28', nameBn: 'সাকুরা ব্লসম উপত্যকা', nameEn: 'Sakura Blossom Valley', biome: 'sakura', color: '#f472b6', groundHex: 0x74b856, fogHex: 0xf2d5e5, elevation: 3.5, treeTint: 0xec4899 },
  { id: 'sec_29', nameBn: 'নদী-মোহনা চরভূমি', nameEn: 'River Delta Marsh', biome: 'swamp', color: '#0ea5e9', groundHex: 0x63994d, fogHex: 0xa7cedb, elevation: 2, treeTint: 0x2f6b3a },
  { id: 'sec_30', nameBn: 'বাদামি ম্যাপল বাগান', nameEn: 'Crimson Maple Grove', biome: 'maple', color: '#dc2626', groundHex: 0x997942, fogHex: 0xe3bfa8, elevation: 5, treeTint: 0xb91c1c },
  { id: 'sec_31', nameBn: 'শুষ্ক তৃণভূমি', nameEn: 'Dry Steppe Grasslands', biome: 'savanna', color: '#a16207', groundHex: 0xaba054, fogHex: 0xd6cfa0, elevation: 4, treeTint: 0x6e6a2e },
  { id: 'sec_32', nameBn: 'প্রবাল সৈকত প্রান্তর', nameEn: 'Coral Lagoon Coast', biome: 'beach', color: '#22d3ee', groundHex: 0xdec68c, fogHex: 0xb3e3eb, elevation: 2.5, treeTint: 0x2d7a48 },

  // Row 4 (Far South: z = 800)
  { id: 'sec_33', nameBn: 'দক্ষিণ-পশ্চিম বাতিঘর দ্বীপ', nameEn: 'SW Beacon Peninsula', biome: 'beach', color: '#f59e0b', groundHex: 0xd8be82, fogHex: 0xc2dbe8, elevation: 3, treeTint: 0x356e3f },
  { id: 'sec_34', nameBn: 'কুয়াশাচ্ছন্ন খাঁড়ি', nameEn: 'Foggy Bayou Coast', biome: 'swamp', color: '#365314', groundHex: 0x4b5c34, fogHex: 0x879982, elevation: 2, treeTint: 0x2a4520 },
  { id: 'sec_35', nameBn: 'নারিকেল বালুকাবেলা', nameEn: 'Palm Sandy Shore', biome: 'beach', color: '#eab308', groundHex: 0xe3ca8d, fogHex: 0xd1e6f0, elevation: 2.2, treeTint: 0x3f8236 },
  { id: 'sec_36', nameBn: 'দক্ষিণ বন্দর সৈকত', nameEn: 'South Harbor Beach', biome: 'beach', color: '#e6c280', groundHex: 0xe6cb8e, fogHex: 0xc4e0f0, elevation: 2.2, treeTint: 0x347539 },
  { id: 'sec_37', nameBn: 'জেলেদের দক্ষিণা চর', nameEn: 'Fisherman South Cay', biome: 'beach', color: '#38bdf8', groundHex: 0xdcc48c, fogHex: 0xbce0ed, elevation: 2.5, treeTint: 0x2d7042 },
  { id: 'sec_38', nameBn: 'সোনালি বালির দ্বীপ', nameEn: 'Golden Sand Isle', biome: 'desert', color: '#f59e0b', groundHex: 0xe0c179, fogHex: 0xeddcb5, elevation: 3.5, treeTint: 0x6b7032 },
  { id: 'sec_39', nameBn: 'রক্তিম সূর্যাস্ত পাহাড়', nameEn: 'Sunset Cliff Isle', biome: 'highland', color: '#ea580c', groundHex: 0x9c724c, fogHex: 0xe3bca1, elevation: 8, treeTint: 0x5c4b2e },
  { id: 'sec_40', nameBn: 'দূর ক্রিস্টাল প্রান্ত', nameEn: 'Far Crystal Atoll', biome: 'crystal', color: '#a855f7', groundHex: 0x8070a8, fogHex: 0xc7b3e6, elevation: 6, treeTint: 0x6b21a8 },
];

export const SECTORS_40: WorldSector[] = SECTOR_BLUEPRINTS.map((bp, i) => {
  const col = i % 8;
  const row = Math.floor(i / 8);
  const x = (col - 3.5) * 400; // -1400 .. +1400
  const z = (row - 2) * 400;   // -800 .. +800
  return { ...bp, col, row, x, z, size: 400 };
});

export function getSectorAt(x: number, z: number): WorldSector {
  const col = Math.max(0, Math.min(7, Math.floor((x + HALF_WORLD_X) / 400)));
  const row = Math.max(0, Math.min(4, Math.floor((z + HALF_WORLD_Z) / 400)));
  return SECTORS_40[row * 8 + col] || SECTORS_40[19];
}

// Balanced natural mountain heights proportional to the expanded 40x open world
export const TERRAIN_FEATURES: TerrainFeature[] = [
  { name: 'mountain', x: 0, z: -160, radius: 74, height: 34 },
  { name: 'temple_hill', x: 60, z: -90, radius: 38, height: 11.5 },
  { name: 'bandit_ridge', x: -40, z: -120, radius: 36, height: 10 },
  { name: 'west_hill', x: -125, z: -30, radius: 44, height: 12 },
  { name: 'lighthouse_point', x: -115, z: 128, radius: 28, height: 8.5 },
  { name: 'village_terrace', x: 45, z: 75, radius: 38, height: 3.8 },
];

export const RIVER_POINTS: [number, number][] = [
  [0, -132],
  [8, -90],
  [4, -55],
  [10, -20],
  [20, 22],
  [36, 62],
  [52, 110],
  [60, 185],
];

export const RIVER_WIDTH = 9;

export const ZONES: ZoneDef[] = [
  { id: 'beach', nameBn: 'শুরুর সৈকত', nameEn: 'Starting Beach', x: 0, z: 155, radius: 42, color: '#e6c280' },
  { id: 'fishing_village', nameBn: 'মাছের গ্রাম', nameEn: 'Fishing Village', x: 110, z: 100, radius: 38, color: '#84b86a' },
  { id: 'japanese_town', nameBn: 'জাপানি গ্রাম ও বাজার', nameEn: 'Village Market & Forge', x: 48, z: 72, radius: 34, color: '#c49a6c' },
  { id: 'rice_field', nameBn: 'ধানের মাঠ', nameEn: 'Rice Fields', x: 80, z: 0, radius: 44, color: '#9ec458' },
  { id: 'bamboo_forest', nameBn: 'বাঁশ বন', nameEn: 'Bamboo Forest', x: -90, z: 60, radius: 42, color: '#4d9b54' },
  { id: 'pine_forest', nameBn: 'পাইন বন', nameEn: 'Pine Forest', x: -110, z: -50, radius: 52, color: '#2f6f47' },
  { id: 'river', nameBn: 'নদী ও ঝরনা', nameEn: 'River & Stream', x: 10, z: -20, radius: 22, color: '#38bdf8' },
  { id: 'temple', nameBn: 'পুরোনো মন্দির', nameEn: 'Old Temple', x: 60, z: -90, radius: 32, color: '#e07a5f' },
  { id: 'bandit_fort', nameBn: 'ডাকাতের দুর্গ', nameEn: 'Bandit Fortress', x: -40, z: -120, radius: 32, color: '#7c5243' },
  { id: 'snow_mountain', nameBn: 'বরফ পাহাড় ও গুহা', nameEn: 'Snow Mountain & Cave', x: 0, z: -160, radius: 48, color: '#e2e8f0' },
  { id: 'lighthouse_cape', nameBn: 'বাতিঘর অন্তরীপ', nameEn: 'Lighthouse Cape', x: -115, z: 128, radius: 28, color: '#f59e0b' },
  { id: 'crystal_island', nameBn: 'ক্রিস্টাল দ্বীপ', nameEn: 'Crystal Island', x: 245, z: 120, radius: 34, color: '#8b5cf6' },
  { id: 'harbor_island', nameBn: 'দূরের বাতিঘর দ্বীপ', nameEn: 'Outer Beacon Island', x: -235, z: 45, radius: 30, color: '#0ea5e9' },
  // Jungle Zombie Survival Expansion Zones
  { id: 'dense_jungle', nameBn: 'ঘন গ্রীষ্মমন্ডলীয় জঙ্গল', nameEn: 'Dense Tropical Jungle', x: -120, z: 18, radius: 42, color: '#15803d' },
  { id: 'swamp', nameBn: 'রহস্যময় জলাভূমি', nameEn: 'Misty Jungle Swamp', x: -62, z: 118, radius: 28, color: '#3f6212' },
  { id: 'abandoned_village', nameBn: 'পরিত্যক্ত জঙ্গল গ্রাম', nameEn: 'Abandoned Village', x: -66, z: 10, radius: 24, color: '#78716c' },
  { id: 'parking_area', nameBn: 'পার্কিং ও ভাঙা গাড়ি', nameEn: 'Parking Lot & Wrecks', x: 88, z: -42, radius: 22, color: '#64748b' },
  { id: 'abandoned_hospital', nameBn: 'পরিত্যক্ত হাসপাতাল', nameEn: 'Abandoned Hospital', x: 118, z: -58, radius: 26, color: '#ef4444' },
  { id: 'research_lab', nameBn: 'গোপন গবেষণাগার', nameEn: 'Bio Research Lab', x: 132, z: -116, radius: 26, color: '#06b6d4' },
  { id: 'underground_bunker', nameBn: 'ভূগর্ভস্থ বাঙ্কার', nameEn: 'Underground Bunker', x: 108, z: -92, radius: 16, color: '#f59e0b' },
  { id: 'military_camp', nameBn: 'সামরিক ক্যাম্প', nameEn: 'Military Base Camp', x: -96, z: -118, radius: 30, color: '#4d7c0f' },
  { id: 'jungle_lake', nameBn: 'জঙ্গল লেক ও ঝরনা', nameEn: 'Jungle Lake & Falls', x: -136, z: -86, radius: 28, color: '#0284c7' },
];

export const JUNGLE_LANDMARKS = {
  hospital: { x: 118, z: -58, rot: -0.25 },
  lab: { x: 132, z: -116, rot: 0.35 },
  militaryCamp: { x: -96, z: -118, rot: 0.2 },
  parkingLot: { x: 88, z: -42, rot: -0.22 },
  bunkerHatch: { x: 108, z: -92, rot: 0.1 },
  abandonedVillage: { x: -66, z: 10 },
  swampCenter: { x: -62, z: 118, radius: 22 },
  jungleLake: { x: -136, z: -86, radius: 17 },
};

export const ABANDONED_VEHICLES: { id: string; kind: 'suv' | 'truck' | 'van' | 'sedan'; x: number; z: number; rot: number }[] = [
  { id: 'veh_1', kind: 'suv', x: 82, z: -36, rot: 0.45 },
  { id: 'veh_2', kind: 'truck', x: 95, z: -40, rot: -1.1 },
  { id: 'veh_3', kind: 'van', x: 86, z: -50, rot: 0.18 },
  { id: 'veh_4', kind: 'sedan', x: 101, z: -52, rot: 2.3 },
  { id: 'veh_5', kind: 'truck', x: -84, z: -108, rot: 0.75 },
  { id: 'veh_6', kind: 'suv', x: -62, z: 22, rot: -0.6 },
];

export const OUTER_ISLANDS = [
  { id: 'crystal_island', x: 245, z: 120, radius: 34, height: 11, nameBn: 'ক্রিস্টাল দ্বীপ', nameEn: 'Crystal Island' },
  { id: 'harbor_island', x: -235, z: 45, radius: 28, height: 9, nameBn: 'দূরের বাতিঘর দ্বীপ', nameEn: 'Outer Beacon Island' },
  { id: 'sakura_isle', x: 120, z: 245, radius: 24, height: 7, nameBn: 'সাকুরা দ্বীপ', nameEn: 'Sakura Islet' },
];

export const CAVE_ENTRANCE = { x: -18, z: -128, radius: 10 };

export const INITIAL_CLUE_SPOTS = [
  { id: 'clue_temple_1', x: 60, z: -82, nameBn: 'মন্দিরের প্রথম সূত্র', nameEn: 'Temple Scroll I' },
  { id: 'clue_temple_2', x: 74, z: -98, nameBn: 'প্যাগোডার গোপন সূত্র', nameEn: 'Pagoda Scroll II' },
  { id: 'clue_cave_3', x: -2, z: -135, nameBn: 'গুহার ক্রিস্টাল সূত্র', nameEn: 'Cave Crystal Clue III' },
];

export const TREASURE_CHESTS = [
  { id: 'chest_beach', x: 26, z: 156, reward: [{ itemId: 'wood', count: 8 }, { itemId: 'rope', count: 4 }, { itemId: 'berry', count: 5 }] },
  { id: 'chest_temple', x: 50, z: -96, reward: [{ itemId: 'iron_ore', count: 6 }, { itemId: 'crystal', count: 2 }, { itemId: 'rice', count: 6 }] },
  { id: 'chest_cave', x: 8, z: -140, reward: [{ itemId: 'crystal', count: 5 }, { itemId: 'iron_ore', count: 10 }, { itemId: 'katana', count: 1 }] },
  { id: 'chest_bandit', x: -46, z: -126, reward: [{ itemId: 'iron_ore', count: 8 }, { itemId: 'leather', count: 6 }, { itemId: 'cooked_meat', count: 4 }] },
  { id: 'chest_island', x: 246, z: 122, reward: [{ itemId: 'crystal', count: 8 }, { itemId: 'iron_ore', count: 12 }, { itemId: 'sushi', count: 4 }] },
];

export interface BridgeSpot {
  x: number;
  z: number;
  rotation: number;
  style: 'red' | 'wood';
  span: number;
  baseY: number;
  archHeight: number;
}

// Precisely aligned perpendicular to RIVER_POINTS with full bank-to-bank spans
export const BRIDGE_SPOTS: BridgeSpot[] = [
  { x: 10, z: -20, rotation: 0.21, style: 'red', span: 28, baseY: 1.55, archHeight: 2.35 },
  { x: 32.8, z: 54, rotation: 0.36, style: 'red', span: 30, baseY: 1.45, archHeight: 2.4 },
  { x: 52.2, z: 112, rotation: 0.14, style: 'wood', span: 32, baseY: 1.35, archHeight: 2.2 },
];

// Connected 8-region Open World road network (dirt/stone/broken paths across terrain)
export const WORLD_ROADS: { name: string; width: number; points: [number, number][] }[] = [
  // Beach -> Survivor Village -> Fishing Village
  { name: 'south_coast', width: 4.8, points: [[0, 148], [16, 128], [32, 110], [48, 72], [78, 86], [110, 100]] },
  // Beach -> Bridge 3 -> Fishing Village
  { name: 'south_bridge', width: 4.4, points: [[16, 128], [36, 114], [52.2, 112], [76, 108], [110, 100]] },
  // Village -> Rice Fields -> Parking -> Hospital
  { name: 'east_highway', width: 5.0, points: [[48, 72], [68, 42], [80, 0], [88, -42], [118, -58]] },
  // Rice Fields -> Bridge 1 -> Abandoned Village -> Dense Jungle
  { name: 'central_cross', width: 4.6, points: [[80, 0], [46, -12], [10, -20], [-28, -8], [-66, 10], [-120, 18]] },
  // Hospital -> Underground Bunker -> Research Lab
  { name: 'lab_corridor', width: 4.6, points: [[118, -58], [112, -76], [108, -92], [132, -116]] },
  // Temple <-> Bunker <-> Rice Fields
  { name: 'temple_trail', width: 4.2, points: [[80, 0], [72, -45], [60, -90], [86, -92], [108, -92]] },
  // Abandoned Village -> Bridge 2 -> Survivor Village
  { name: 'west_village', width: 4.2, points: [[48, 72], [32.8, 54], [-10, 38], [-66, 10]] },
  // Dense Jungle -> Jungle Lake -> Military Base -> Bandit Fort -> Cave
  { name: 'highland_loop', width: 4.5, points: [[-120, 18], [-124, -36], [-136, -86], [-96, -118], [-40, -120], [-18, -128]] },
  // Starting Beach -> Swamp -> Lighthouse Cape
  { name: 'swamp_path', width: 3.8, points: [[0, 148], [-32, 134], [-62, 118], [-92, 124], [-115, 128]] },
];

// Fast deterministic pseudo-noise
function hash2(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number): number {
  return smoothNoise(x, z) * 0.55 + smoothNoise(x * 2.1, z * 2.1) * 0.3 + smoothNoise(x * 4.3, z * 4.3) * 0.15;
}

function distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
  let t = ((px - x1) * dx + (pz - z1) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export function distToRiver(x: number, z: number): number {
  let minD = 9999;
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const [x1, z1] = RIVER_POINTS[i];
    const [x2, z2] = RIVER_POINTS[i + 1];
    const d = distToSegment(x, z, x1, z1, x2, z2);
    if (d < minD) minD = d;
  }
  return minD;
}

export function distToRoad(x: number, z: number): { dist: number; width: number } {
  let minD = 9999;
  let bestW = 4.2;
  for (const road of WORLD_ROADS) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [x1, z1] = road.points[i];
      const [x2, z2] = road.points[i + 1];
      const d = distToSegment(x, z, x1, z1, x2, z2);
      if (d < minD) {
        minD = d;
        bestW = road.width;
      }
    }
  }
  return { dist: minD, width: bestW };
}

// Correct inverse of Three.js Y-rotation (x = lx*cos + lz*sin, z = -lx*sin + lz*cos)
function toBridgeLocal(x: number, z: number, b: BridgeSpot): { lx: number; lz: number } {
  const dx = x - b.x;
  const dz = z - b.z;
  const cos = Math.cos(b.rotation);
  const sin = Math.sin(b.rotation);
  return {
    lx: dx * cos - dz * sin,
    lz: dx * sin + dz * cos,
  };
}

export function isOnBridge(x: number, z: number): boolean {
  for (const b of BRIDGE_SPOTS) {
    const { lx, lz } = toBridgeLocal(x, z, b);
    if (Math.abs(lx) < b.span * 0.52 && Math.abs(lz) < 3.4) return true;
  }
  return false;
}

export function bridgeHeightAt(x: number, z: number): number | null {
  for (const b of BRIDGE_SPOTS) {
    const { lx, lz } = toBridgeLocal(x, z, b);
    const half = b.span * 0.5;
    if (Math.abs(lx) < half + 1.2 && Math.abs(lz) < 3.1) {
      const norm = Math.min(1, Math.abs(lx) / half);
      const arch = Math.cos(norm * (Math.PI / 2)) * b.archHeight;
      return b.baseY + arch;
    }
  }
  return null;
}

export function groundHeightAt(x: number, z: number): number {
  // Check outer islands first (kept intact)
  let outerH = -99;
  for (const isl of OUTER_ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.radius + 18) {
      const t = Math.max(0, 1 - d / isl.radius);
      const h = -5 + Math.pow(t, 0.72) * (isl.height + 5) + (fbm(x * 0.04, z * 0.04) - 0.5) * 2.2 * t;
      if (h > outerH) outerH = h;
    }
  }

  // Distance from core classic island (0,0) — keeps inner world 100% intact while seamlessly expanding into 40× continent!
  const coreNorm = Math.hypot(x / 185, z / 195);

  // Outer 40-region continent silhouette & rolling biome heightfield
  const contNormX = x / (HALF_WORLD_X - 90);
  const contNormZ = z / (HALF_WORLD_Z - 90);
  const contDist = Math.max(Math.abs(contNormX), Math.abs(contNormZ));
  const contNoise = (fbm(x * 0.0028, z * 0.0028) - 0.45) * 14 + (fbm(x * 0.011, z * 0.011) - 0.5) * 5.5;
  let outerContH = -8;
  if (contDist < 1.08) {
    const sec = getSectorAt(x, z);
    const coastFalloff = contDist > 0.86 ? Math.max(0, 1 - (contDist - 0.86) / 0.22) : 1;
    const biomeElev = sec.elevation + (fbm(x * 0.0055, z * 0.0055) - 0.42) * (sec.biome === 'snow' || sec.biome === 'highland' || sec.biome === 'volcanic' ? 22 : 9.5);
    const rawH = Math.max(-0.2, biomeElev * 0.58 + contNoise * 0.42);
    outerContH = -5.5 + (rawH + 5.5) * coastFalloff;
  }

  // Inner classic island base height
  const angle = Math.atan2(z, x);
  const coastNoise = (Math.sin(angle * 3 + 0.7) * 0.07 + Math.cos(angle * 5 - 1.1) * 0.05 + (fbm(x * 0.014, z * 0.014) - 0.5) * 0.14);
  const rx = 175 * (1 + coastNoise);
  const rz = 188 * (1 + coastNoise * 0.9);
  const normDist = Math.hypot(x / rx, z / rz);

  let h = outerContH;
  if (normDist < 1.18) {
    const islandMask = Math.max(0, 1 - normDist);
    const base = Math.min(1, islandMask * 3.1);
    const rolling = (fbm(x * 0.018, z * 0.018) - 0.45) * 3.8 * base;
    let innerH = -4.5 + Math.pow(Math.max(0, Math.min(1, (1.08 - normDist) * 1.45)), 0.75) * 7.8 + rolling;
    const blend = coreNorm < 0.88 ? 1 : Math.max(0, 1 - (coreNorm - 0.88) / 0.45);
    h = outerContH * (1 - blend) + innerH * blend;
  }

  // Add named core hills / balanced mountain
  for (const tf of TERRAIN_FEATURES) {
    const d = Math.hypot(x - tf.x, z - tf.z);
    if (d < tf.radius) {
      const u = 1 - d / tf.radius;
      const ridge = tf.name === 'mountain'
        ? Math.pow(u, 1.42) * tf.height + (fbm(x * 0.045, z * 0.045) - 0.5) * 5.0 * u
        : (u * u * (3 - 2 * u)) * tf.height;
      h += ridge;
    }
  }

  // Flatten village market, EVERY individual cottage pad, & rice field so NO building ever floats!
  const flattenPads: [number, number, number, number, number][] = [
    [80, 0, 36, 2.8, 0.88],       // Rice field
    [110, 100, 28, 2.4, 0.85],    // Fishing village
    [48, 72, 22, 3.8, 0.92],      // Main Japanese village two-story & plaza
    [35, 80, 10, 3.8, 0.94],      // Market west
    [61, 68, 10, 3.8, 0.94],      // Market east
    [54, 88, 12, 3.6, 0.94],      // Blacksmith forge
    [108, 96, 10, 2.4, 0.92],     // Fishing cottage 1
    [118, 106, 10, 2.4, 0.92],    // Fishing cottage 2
    [98, 108, 10, 2.4, 0.92],     // Shed
    [0, 148, 26, 1.45, 0.78],     // Starting beach
    [60, -90, 20, 13.8, 0.88],    // Temple courtyard plateau
    [-40, -120, 22, 11.8, 0.82],  // Bandit fortress yard
  ];
  for (const [fx, fz, rad, targetY, strength] of flattenPads) {
    const d = Math.hypot(x - fx, z - fz);
    if (d < rad) {
      const t = Math.max(0, 1 - d / rad);
      const sm = t * t * (3 - 2 * t);
      h = h * (1 - sm * strength) + targetY * (sm * strength);
    }
  }

  // Carve freshwater river channel (gentle slope outside bridge approach abutments)
  if (z > -130 && z < 190 && x > -25 && x < 85) {
    const rd = distToRiver(x, z);
    const rw = RIVER_WIDTH * (0.85 + Math.max(0, (z + 100) / 360) * 0.7);
    if (rd < rw + 6) {
      const bank = Math.max(0, 1 - rd / (rw + 6));
      const carve = Math.min(1, bank * 1.45);
      h = h * (1 - carve) + (rd < rw ? -1.4 : 0.6) * carve;
    }
  }

  // Smoothly build up earth embankments at both ends of every bridge so decks sit flush!
  for (const b of BRIDGE_SPOTS) {
    const { lx, lz } = toBridgeLocal(x, z, b);
    const half = b.span * 0.5;
    const endDist = Math.abs(Math.abs(lx) - half);
    if (endDist < 5.2 && Math.abs(lz) < 5.0) {
      const tX = Math.max(0, 1 - endDist / 5.2);
      const tZ = Math.max(0, 1 - Math.abs(lz) / 5.0);
      const w = tX * tZ;
      h = h * (1 - w * 0.88) + b.baseY * (w * 0.88);
    }
  }

  // Flatten new Jungle Zombie Survival landmarks cleanly
  const hospD = Math.hypot(x - 118, z - -58);
  if (hospD < 24) {
    const t = Math.max(0, 1 - hospD / 24);
    h = h * (1 - t * 0.88) + 3.4 * (t * 0.88);
  }
  const parkD = Math.hypot(x - 88, z - -42);
  if (parkD < 22) {
    const t = Math.max(0, 1 - parkD / 22);
    h = h * (1 - t * 0.88) + 3.2 * (t * 0.88);
  }
  const labD = Math.hypot(x - 132, z - -116);
  if (labD < 22) {
    const t = Math.max(0, 1 - labD / 22);
    h = h * (1 - t * 0.85) + 4.8 * (t * 0.85);
  }
  const milD = Math.hypot(x - -96, z - -118);
  if (milD < 26) {
    const t = Math.max(0, 1 - milD / 26);
    h = h * (1 - t * 0.85) + 5.2 * (t * 0.85);
  }
  const bunkD = Math.hypot(x - 108, z - -92);
  if (bunkD < 12) {
    const t = Math.max(0, 1 - bunkD / 12);
    h = h * (1 - t * 0.85) + 4.2 * (t * 0.85);
  }
  const abvD = Math.hypot(x - -66, z - 10);
  if (abvD < 18) {
    const t = Math.max(0, 1 - abvD / 18);
    h = h * (1 - t * 0.72) + 3.1 * (t * 0.72);
  }
  // Natural highland ridge behind the Jungle Lake waterfall
  const fallRidgeD = Math.hypot(x - -150, z - -102);
  if (fallRidgeD < 24) {
    const u = 1 - fallRidgeD / 24;
    h += u * u * (3 - 2 * u) * 14.5;
  }
  // Shallow swamp basin & jungle lake pocket
  const swampD = Math.hypot(x - -62, z - 118);
  if (swampD < 22) {
    const t = Math.max(0, 1 - swampD / 22);
    h = h * (1 - t * 0.82) + 0.12 * (t * 0.82);
  }
  const lakeD = Math.hypot(x - -136, z - -86);
  if (lakeD < 18) {
    const t = Math.max(0, 1 - lakeD / 18);
    h = h * (1 - t * 0.92) + -1.25 * (t * 0.92);
  }

  return Math.max(h, outerH);
}

export function isSwampAt(x: number, z: number): boolean {
  return Math.hypot(x - JUNGLE_LANDMARKS.swampCenter.x, z - JUNGLE_LANDMARKS.swampCenter.z) < JUNGLE_LANDMARKS.swampCenter.radius;
}

export function walkableHeightAt(x: number, z: number): number {
  const b = bridgeHeightAt(x, z);
  const g = groundHeightAt(x, z);
  if (b !== null) return Math.max(b, g);
  return g;
}

export function isWaterAt(x: number, z: number): boolean {
  if (isOnBridge(x, z)) return false;
  return groundHeightAt(x, z) < SEA_LEVEL - 0.15;
}

export function getZoneAt(x: number, z: number): ZoneDef {
  let closest = ZONES[0];
  let bestScore = Infinity;
  for (const zone of ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < zone.radius && d < bestScore) {
      bestScore = d;
      closest = zone;
    }
  }
  if (bestScore < Infinity) return closest;
  if (groundHeightAt(x, z) < SEA_LEVEL - 0.2) {
    return { id: 'ocean', nameBn: 'মহাসাগর', nameEn: 'Open Sea', x: 0, z: 0, radius: 999, color: '#0284c7' };
  }
  return { id: 'island_wilds', nameBn: 'দ্বীপের বনভূমি', nameEn: 'Island Wilds', x: 0, z: 0, radius: 999, color: '#65a30d' };
}
