import { ITEMS } from './data';
import { JUNGLE_LANDMARKS, SECTORS_40, ZONES } from './mapData';

export type AiMissionKind = 'goto' | 'gather' | 'hunt_zombie' | 'craft' | 'build';

export interface AiMission {
  id: string;
  number: number;
  kind: AiMissionKind;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  targetNameBn: string;
  targetNameEn: string;
  targetX: number;
  targetZ: number;
  targetItemId?: string;
  targetCount: number;
  progress: number;
  rewardXp: number;
  rewardItems: { itemId: string; count: number }[];
}

const GATHER_POOL: { itemId: string; baseCount: number; x: number; z: number; locBn: string; locEn: string }[] = [
  { itemId: 'wood', baseCount: 5, x: -35, z: 112, locBn: 'পাইন বনের প্রান্ত', locEn: 'Pine Forest Edge' },
  { itemId: 'bamboo', baseCount: 5, x: -90, z: 60, locBn: 'বাঁশ বন', locEn: 'Bamboo Grove' },
  { itemId: 'stone', baseCount: 4, x: -110, z: -30, locBn: 'পাহাড়ি পাথরের ঢাল', locEn: 'Rocky Ridge' },
  { itemId: 'berry', baseCount: 4, x: 25, z: 120, locBn: 'দক্ষিণের ফলের ঝোপ', locEn: 'South Berry Bushes' },
  { itemId: 'iron_ore', baseCount: 3, x: 0, z: -145, locBn: 'উত্তরের বরফ পাহাড়', locEn: 'Snow Mountain Mine' },
  { itemId: 'crystal', baseCount: 2, x: 24, z: -120, locBn: 'পাহাড়ি গুহা', locEn: 'Mountain Cave' },
  { itemId: 'scrap_metal', baseCount: 3, x: JUNGLE_LANDMARKS.parkingLot.x, z: JUNGLE_LANDMARKS.parkingLot.z, locBn: 'পরিত্যক্ত গাড়ি পার্কিং', locEn: 'Abandoned Parking' },
];

const ZOMBIE_HOTSPOTS: { x: number; z: number; locBn: string; locEn: string }[] = [
  { x: JUNGLE_LANDMARKS.hospital.x, z: JUNGLE_LANDMARKS.hospital.z + 10, locBn: 'পরিত্যক্ত হাসপাতাল', locEn: 'Abandoned Hospital' },
  { x: JUNGLE_LANDMARKS.lab.x, z: JUNGLE_LANDMARKS.lab.z + 10, locBn: 'গোপন গবেষণাগার', locEn: 'Bio Research Lab' },
  { x: JUNGLE_LANDMARKS.militaryCamp.x, z: JUNGLE_LANDMARKS.militaryCamp.z + 12, locBn: 'সামরিক ক্যাম্প', locEn: 'Military Camp' },
  { x: JUNGLE_LANDMARKS.swampCenter.x, z: JUNGLE_LANDMARKS.swampCenter.z, locBn: 'কুয়াশাচ্ছন্ন জলাভূমি', locEn: 'Misty Swamp' },
  { x: -108, z: 22, locBn: 'ঘন জঙ্গল', locEn: 'Dense Jungle' },
];

const CRAFT_POOL: { itemId: string; x: number; z: number; locBn: string; locEn: string; minMission: number }[] = [
  { itemId: 'rope', x: -90, z: 60, locBn: 'বাঁশ বন (দড়ির জন্য বাঁশ কাটো)', locEn: 'Bamboo Grove', minMission: 1 },
  { itemId: 'stone_axe', x: 18, z: 120, locBn: 'ক্যাম্প এলাকা', locEn: 'Camp Area', minMission: 2 },
  { itemId: 'pickaxe', x: -28, z: 95, locBn: 'পাথরের প্রান্ত', locEn: 'Stone Outcrop', minMission: 3 },
  { itemId: 'spear', x: -85, z: 58, locBn: 'বাঁশ বন', locEn: 'Bamboo Forest', minMission: 3 },
  { itemId: 'torch', x: 0, z: 142, locBn: 'শুরুর সৈকত', locEn: 'Starting Beach', minMission: 2 },
  { itemId: 'bandage', x: 25, z: 120, locBn: 'ফলের ঝোপ ও ক্যাম্প', locEn: 'Berry Patch & Camp', minMission: 4 },
  { itemId: 'bow', x: 45, z: 75, locBn: 'জাপানি গ্রাম', locEn: 'Japanese Village', minMission: 5 },
  { itemId: 'machete', x: JUNGLE_LANDMARKS.militaryCamp.x, z: JUNGLE_LANDMARKS.militaryCamp.z + 10, locBn: 'সামরিক ক্যাম্প', locEn: 'Military Camp', minMission: 6 },
];

export function generateNextAiMission(
  missionNumber: number,
  playerX: number,
  playerZ: number,
  playerLevel: number,
): AiMission {
  const id = `ai_m_${missionNumber}_${Date.now()}`;
  const scale = Math.max(1, Math.floor(missionNumber / 5) + 1);
  const rewardXp = 45 + missionNumber * 12;

  // Structured early survival curve (no freebies — every mission teaches earning & surviving!)
  if (missionNumber === 1) {
    return {
      id,
      number: 1,
      kind: 'gather',
      titleBn: 'AI মিশন #1 · প্রথম কাঠ সংগ্রহ',
      titleEn: 'AI Mission #1 · First Timber',
      descBn: 'কুড়াল দিয়ে ৪টি কাঠ কাটো ও সংগ্রহ করো।',
      descEn: 'Chop trees with your axe and collect 4 Wood.',
      targetNameBn: 'পাইন বনের প্রান্ত',
      targetNameEn: 'Pine Forest Edge',
      targetX: -24,
      targetZ: 128,
      targetItemId: 'wood',
      targetCount: 4,
      progress: 0,
      rewardXp: 50,
      rewardItems: [{ itemId: 'rope', count: 2 }, { itemId: 'berry', count: 3 }],
    };
  }
  if (missionNumber === 2) {
    return {
      id,
      number: 2,
      kind: 'gather',
      titleBn: 'AI মিশন #2 · পাথর ও খাবার খোঁজো',
      titleEn: 'AI Mission #2 · Gather Stone',
      descBn: 'যন্ত্র বানানোর জন্য ৩টি পাথর সংগ্রহ করো।',
      descEn: 'Mine or gather 3 Stone for stronger tools.',
      targetNameBn: 'দক্ষিণ পাথরের ঢাল',
      targetNameEn: 'South Rocky Slope',
      targetX: 28,
      targetZ: 118,
      targetItemId: 'stone',
      targetCount: 3,
      progress: 0,
      rewardXp: 65,
      rewardItems: [{ itemId: 'water_flask', count: 1 }, { itemId: 'wood', count: 3 }],
    };
  }
  if (missionNumber === 3) {
    return {
      id,
      number: 3,
      kind: 'craft',
      titleBn: 'AI মিশন #3 · শক্তিশালী হাতিয়ার তৈরি',
      titleEn: 'AI Mission #3 · Craft Survival Tool',
      descBn: 'ক্রাফট মেনু খুলে একটি পাথরের কুড়াল বা যেকোনো যন্ত্র তৈরি করো।',
      descEn: 'Open Craft menu and craft a Stone Axe or any tool.',
      targetNameBn: 'তোমার ক্যাম্প / গ্রাম',
      targetNameEn: 'Camp / Village',
      targetX: 45,
      targetZ: 75,
      targetItemId: 'stone_axe',
      targetCount: 1,
      progress: 0,
      rewardXp: 80,
      rewardItems: [{ itemId: 'cooked_fish', count: 2 }, { itemId: 'bandage', count: 1 }],
    };
  }
  if (missionNumber === 4) {
    return {
      id,
      number: 4,
      kind: 'build',
      titleBn: 'AI মিশন #4 · আশ্রয় ও আগুন বানাও',
      titleEn: 'AI Mission #4 · Build Campfire or Shelter',
      descBn: 'বিল্ড মোড ব্যবহার করে ১টি আগুন বা ঘরের অংশ বসাও।',
      descEn: 'Use Build mode to place 1 campfire or structure.',
      targetNameBn: 'নিরাপদ ক্যাম্প স্থান',
      targetNameEn: 'Safe Camp Spot',
      targetX: 12,
      targetZ: 132,
      targetCount: 1,
      progress: 0,
      rewardXp: 90,
      rewardItems: [{ itemId: 'canned_food', count: 1 }, { itemId: 'rope', count: 3 }],
    };
  }

  // Infinite rotating AI mission generator across all 5 mission kinds & all 40 sectors!
  const cycle = ['goto', 'gather', 'hunt_zombie', 'craft', 'build'] as AiMissionKind[];
  const kind = cycle[(missionNumber + Math.floor(Math.random() * 2)) % cycle.length];

  if (kind === 'gather') {
    const pick = GATHER_POOL[(missionNumber + playerLevel) % GATHER_POOL.length];
    const itemDef = ITEMS[pick.itemId];
    const cnt = Math.min(18, pick.baseCount + Math.floor(scale * 1.4));
    return {
      id,
      number: missionNumber,
      kind: 'gather',
      titleBn: `AI মিশন #${missionNumber} · ${itemDef?.nameBn || pick.itemId} সংগ্রহ`,
      titleEn: `AI Mission #${missionNumber} · Gather ${itemDef?.nameEn || pick.itemId}`,
      descBn: `${pick.locBn} এলাকা থেকে ${cnt}টি ${itemDef?.nameBn || pick.itemId} জোগাড় করো।`,
      descEn: `Collect ${cnt} ${itemDef?.nameEn || pick.itemId} around ${pick.locEn}.`,
      targetNameBn: pick.locBn,
      targetNameEn: pick.locEn,
      targetX: pick.x,
      targetZ: pick.z,
      targetItemId: pick.itemId,
      targetCount: cnt,
      progress: 0,
      rewardXp,
      rewardItems: [
        { itemId: missionNumber % 2 === 0 ? 'canned_food' : 'water_flask', count: 1 },
        { itemId: 'bandage', count: 1 },
      ],
    };
  }

  if (kind === 'hunt_zombie') {
    const spot = ZOMBIE_HOTSPOTS[missionNumber % ZOMBIE_HOTSPOTS.length];
    const cnt = Math.min(10, 2 + Math.floor(scale * 0.8));
    return {
      id,
      number: missionNumber,
      kind: 'hunt_zombie',
      titleBn: `AI মিশন #${missionNumber} · জম্বি দমন`,
      titleEn: `AI Mission #${missionNumber} · Clear Zombies`,
      descBn: `${spot.locBn} এলাকায় গিয়ে ${cnt}টি জম্বি পরাজিত করো।`,
      descEn: `Travel to ${spot.locEn} and defeat ${cnt} zombies.`,
      targetNameBn: spot.locBn,
      targetNameEn: spot.locEn,
      targetX: spot.x,
      targetZ: spot.z,
      targetCount: cnt,
      progress: 0,
      rewardXp: rewardXp + 35,
      rewardItems: [
        { itemId: 'medkit', count: 1 },
        { itemId: 'scrap_metal', count: 3 + scale },
      ],
    };
  }

  if (kind === 'craft') {
    const candidates = CRAFT_POOL.filter((c) => missionNumber >= c.minMission);
    const pick = candidates[missionNumber % candidates.length] || CRAFT_POOL[0];
    const itemDef = ITEMS[pick.itemId];
    return {
      id,
      number: missionNumber,
      kind: 'craft',
      titleBn: `AI মিশন #${missionNumber} · ${itemDef?.nameBn || pick.itemId} তৈরি`,
      titleEn: `AI Mission #${missionNumber} · Craft ${itemDef?.nameEn || pick.itemId}`,
      descBn: `ক্রাফট মেনুতে গিয়ে ১টি ${itemDef?.nameBn || pick.itemId} (অথবা যেকোনো জিনিস) বানাও।`,
      descEn: `Craft 1 ${itemDef?.nameEn || pick.itemId} (or any item) in Craft menu.`,
      targetNameBn: pick.locBn,
      targetNameEn: pick.locEn,
      targetX: pick.x,
      targetZ: pick.z,
      targetItemId: pick.itemId,
      targetCount: 1,
      progress: 0,
      rewardXp,
      rewardItems: [
        { itemId: 'cooked_meat', count: 2 },
        { itemId: 'iron_ore', count: 2 },
      ],
    };
  }

  if (kind === 'build') {
    const cnt = Math.min(4, 1 + Math.floor(scale / 2));
    const bz = ZONES[missionNumber % ZONES.length];
    return {
      id,
      number: missionNumber,
      kind: 'build',
      titleBn: `AI মিশন #${missionNumber} · ঘাঁটি নির্মাণ`,
      titleEn: `AI Mission #${missionNumber} · Expand Base`,
      descBn: `বেঁচে থাকার জন্য ${cnt}টি নতুন ঘরের অংশ, দেয়াল বা আগুন তৈরি করো।`,
      descEn: `Place ${cnt} new building piece(s) or campfires.`,
      targetNameBn: bz.nameBn,
      targetNameEn: bz.nameEn,
      targetX: bz.x,
      targetZ: bz.z,
      targetCount: cnt,
      progress: 0,
      rewardXp,
      rewardItems: [
        { itemId: 'wood', count: 6 },
        { itemId: 'berry', count: 4 },
      ],
    };
  }

  // 'goto' — send player to explore either a core landmark or one of the 40 outer regions!
  const useOuter = missionNumber >= 6 && missionNumber % 2 === 0;
  if (useOuter) {
    // Pick a sector reasonably far from player for real open-world adventure
    const sorted = [...SECTORS_40].sort((a, b) => {
      const da = Math.abs(Math.hypot(a.x - playerX, a.z - playerZ) - 480);
      const db = Math.abs(Math.hypot(b.x - playerX, b.z - playerZ) - 480);
      return da - db;
    });
    const sec = sorted[(missionNumber * 3) % Math.min(12, sorted.length)];
    return {
      id,
      number: missionNumber,
      kind: 'goto',
      titleBn: `AI মিশন #${missionNumber} · ${sec.nameBn} অভিযান`,
      titleEn: `AI Mission #${missionNumber} · Scout ${sec.nameEn}`,
      descBn: `ম্যাপের চিহ্ন অনুসরণ করে ${sec.nameBn} অঞ্চলে পৌঁছাও।`,
      descEn: `Follow the beacon & map marker to reach ${sec.nameEn}.`,
      targetNameBn: sec.nameBn,
      targetNameEn: sec.nameEn,
      targetX: sec.x,
      targetZ: sec.z,
      targetCount: 1,
      progress: 0,
      rewardXp: rewardXp + 40,
      rewardItems: [
        { itemId: 'canned_food', count: 2 },
        { itemId: 'water_flask', count: 1 },
        { itemId: 'bandage', count: 2 },
      ],
    };
  }

  const z = ZONES[(missionNumber + 3) % ZONES.length];
  return {
    id,
    number: missionNumber,
    kind: 'goto',
    titleBn: `AI মিশন #${missionNumber} · ${z.nameBn} যাও`,
    titleEn: `AI Mission #${missionNumber} · Reach ${z.nameEn}`,
    descBn: `ইস্কিনের দিকনির্দেশ ও ম্যাপ দেখে ${z.nameBn} স্থানে পৌঁছাও।`,
    descEn: `Follow the on-screen distance marker to ${z.nameEn}.`,
    targetNameBn: z.nameBn,
    targetNameEn: z.nameEn,
    targetX: z.x,
    targetZ: z.z,
    targetCount: 1,
    progress: 0,
    rewardXp,
    rewardItems: [
      { itemId: 'cooked_meat', count: 1 },
      { itemId: 'rope', count: 3 },
    ],
  };
}
