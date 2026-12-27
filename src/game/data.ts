import type { BuildPieceDef, ItemDef, NpcKind, QuestDef, RecipeDef, SeasonType, SpawnablePropType, WeatherType } from './types';

export const ITEMS: Record<string, ItemDef> = {
  // Resources
  wood: { id: 'wood', nameBn: 'কাঠ', nameEn: 'Wood', category: 'resource', maxStack: 99, descriptionBn: 'নির্মাণ ও আগুনের জন্য কাঠ।', descriptionEn: 'Timber for building and campfires.' },
  bamboo: { id: 'bamboo', nameBn: 'বাঁশ', nameEn: 'Bamboo', category: 'resource', maxStack: 99, descriptionBn: 'হালকা ও মজবুত জাপানি বাঁশ।', descriptionEn: 'Flexible bamboo for tools and structures.' },
  stone: { id: 'stone', nameBn: 'পাথর', nameEn: 'Stone', category: 'resource', maxStack: 99, descriptionBn: 'যন্ত্র ও দেয়াল তৈরির পাথর।', descriptionEn: 'Stone for tools, walls, and hearths.' },
  iron_ore: { id: 'iron_ore', nameBn: 'লোহা আকরিক', nameEn: 'Iron Ore', category: 'resource', maxStack: 99, descriptionBn: 'বরফ পাহাড় ও গুহার খনিজ লোহা।', descriptionEn: 'Iron ore mined from the mountain.' },
  rope: { id: 'rope', nameBn: 'দড়ি', nameEn: 'Rope', category: 'resource', maxStack: 99, descriptionBn: 'ঘাস ও লতা দিয়ে তৈরি শক্ত দড়ি।', descriptionEn: 'Braided grass rope for crafting.' },
  clay: { id: 'clay', nameBn: 'কাদামাটি', nameEn: 'Clay', category: 'resource', maxStack: 99, descriptionBn: 'টালি ও চুলা তৈরির মাটি।', descriptionEn: 'Riverbank clay for tiles and kilns.' },
  leather: { id: 'leather', nameBn: 'চামড়া', nameEn: 'Leather', category: 'resource', maxStack: 99, descriptionBn: 'বর্ম ও বিছানা তৈরির চামড়া।', descriptionEn: 'Hide used for armor and beds.' },
  feather: { id: 'feather', nameBn: 'পালক', nameEn: 'Feather', category: 'resource', maxStack: 99, descriptionBn: 'তীর তৈরির পালক।', descriptionEn: 'Feathers for crafting arrows.' },
  crystal: { id: 'crystal', nameBn: 'রহস্যময় ক্রিস্টাল', nameEn: 'Mystic Crystal', category: 'special', maxStack: 99, descriptionBn: 'গুহা ও দ্বীপের উজ্জ্বল ক্রিস্টাল।', descriptionEn: 'Glowing crystal found in caves and islets.' },
  clue: { id: 'clue', nameBn: 'প্রাচীন সূত্র', nameEn: 'Ancient Clue', category: 'special', maxStack: 3, descriptionBn: 'মন্দির ও গুহার গোপন মানচিত্রের অংশ।', descriptionEn: 'Scroll revealing the warlord fortress secret.' },
  cloth: { id: 'cloth', nameBn: 'পালের কাপড়', nameEn: 'Sail Cloth', category: 'resource', maxStack: 20, descriptionBn: 'বড় নৌকার পাল তৈরির কাপড়।', descriptionEn: 'Strong woven sail cloth for the escape ship.' },
  arrow: { id: 'arrow', nameBn: 'তীর', nameEn: 'Arrow', category: 'resource', maxStack: 99, descriptionBn: 'ধনুকের জন্য তীর।', descriptionEn: 'Arrows for your bow.' },

  // Tools & Weapons
  wood_axe: { id: 'wood_axe', nameBn: 'কাঠের কুড়াল', nameEn: 'Wood Axe', category: 'tool', tier: 'wood', maxStack: 1, maxDurability: 50, damage: 12, gatherPower: 1.5, descriptionBn: 'গাছ কাটার প্রাথমিক কুড়াল।', descriptionEn: 'Basic axe for chopping trees.' },
  stone_axe: { id: 'stone_axe', nameBn: 'পাথরের কুড়াল', nameEn: 'Stone Axe', category: 'tool', tier: 'stone', maxStack: 1, maxDurability: 90, damage: 18, gatherPower: 2.2, descriptionBn: 'দ্রুত গাছ কাটার পাথরের কুড়াল।', descriptionEn: 'Stronger stone axe for chopping.' },
  iron_axe: { id: 'iron_axe', nameBn: 'লোহার কুড়াল', nameEn: 'Iron Axe', category: 'tool', tier: 'iron', maxStack: 1, maxDurability: 150, damage: 24, gatherPower: 3.0, descriptionBn: 'কামারের তৈরি শক্তিশালী কুড়াল।', descriptionEn: 'Forged iron axe.' },
  pickaxe: { id: 'pickaxe', nameBn: 'গাঁইতি', nameEn: 'Stone Pickaxe', category: 'tool', tier: 'stone', maxStack: 1, maxDurability: 90, damage: 14, gatherPower: 2.2, descriptionBn: 'পাথর ও লোহা ভাঙার গাঁইতি।', descriptionEn: 'Mine stone, iron ore, and crystals.' },
  iron_pickaxe: { id: 'iron_pickaxe', nameBn: 'লোহার গাঁইতি', nameEn: 'Iron Pickaxe', category: 'tool', tier: 'iron', maxStack: 1, maxDurability: 160, damage: 20, gatherPower: 3.4, descriptionBn: 'ক্রিস্টাল ও লোহা দ্রুত কাটে।', descriptionEn: 'Fast mining for iron and crystals.' },
  hoe: { id: 'hoe', nameBn: 'কোদাল', nameEn: 'Farm Hoe', category: 'tool', tier: 'wood', maxStack: 1, maxDurability: 80, damage: 8, descriptionBn: 'ধান ও সবজির জমি কোপানোর জন্য।', descriptionEn: 'Till soil for farming crops.' },
  fishing_rod: { id: 'fishing_rod', nameBn: 'ছিপ', nameEn: 'Fishing Rod', category: 'tool', tier: 'wood', maxStack: 1, maxDurability: 60, damage: 5, descriptionBn: 'নদী, ঘাট বা নৌকা থেকে মাছ ধরো।', descriptionEn: 'Catch fish at rivers, docks, or boats.' },
  hammer: { id: 'hammer', nameBn: 'হাতুড়ি', nameEn: 'Builder Hammer', category: 'tool', tier: 'stone', maxStack: 1, maxDurability: 120, damage: 12, descriptionBn: 'ঘর নির্মাণ ও মেরামতের হাতুড়ি।', descriptionEn: 'Build and repair structures.' },
  torch: { id: 'torch', nameBn: 'মশাল', nameEn: 'Torch', category: 'tool', tier: 'wood', maxStack: 1, maxDurability: 120, damage: 10, warmth: 20, descriptionBn: 'রাতে আলো ও উষ্ণতা দেয়।', descriptionEn: 'Provides warm light at night.' },
  spear: { id: 'spear', nameBn: 'বাঁশের বর্শা', nameEn: 'Bamboo Spear', category: 'weapon', tier: 'wood', maxStack: 1, maxDurability: 80, damage: 22, descriptionBn: 'দূরত্ব রেখে শিকার ও যুদ্ধের বর্শা।', descriptionEn: 'Quick bamboo spear.' },
  bow: { id: 'bow', nameBn: 'তীর-ধনুক', nameEn: 'Bow', category: 'weapon', tier: 'wood', maxStack: 1, maxDurability: 90, damage: 26, descriptionBn: 'দূর থেকে শত্রু ও পশু শিকার।', descriptionEn: 'Ranged bow using arrows.' },
  katana: { id: 'katana', nameBn: 'কাতানা তলোয়ার', nameEn: 'Katana', category: 'weapon', tier: 'iron', maxStack: 1, maxDurability: 180, damage: 44, descriptionBn: 'সামুরাইদের ধারালো লোহার তলোয়ার।', descriptionEn: 'Masterwork iron katana blade.' },
  shield: { id: 'shield', nameBn: 'ঢাল', nameEn: 'Wooden Shield', category: 'armor', tier: 'wood', maxStack: 1, maxDurability: 100, armor: 18, descriptionBn: 'শত্রুর আঘাত ঠেকানোর ঢাল।', descriptionEn: 'Reduces incoming attack damage.' },
  samurai_armor: { id: 'samurai_armor', nameBn: 'সামুরাই বর্ম', nameEn: 'Samurai Armor', category: 'armor', tier: 'iron', maxStack: 1, maxDurability: 200, armor: 42, descriptionBn: 'লোহা ও চামড়ার শক্তিশালী বর্ম।', descriptionEn: 'High defense iron & leather armor.' },

  // Food & Drink
  berry: { id: 'berry', nameBn: 'বনফল', nameEn: 'Berries', category: 'food', maxStack: 40, hunger: 14, water: 8, heal: 5, descriptionBn: 'তাজা জাপানি বনফল।', descriptionEn: 'Sweet wild berries.' },
  mushroom: { id: 'mushroom', nameBn: 'মাশরুম', nameEn: 'Mushroom', category: 'food', maxStack: 30, hunger: 18, energy: 8, descriptionBn: 'বনের সুস্বাদু মাশরুম।', descriptionEn: 'Forest mushroom.' },
  raw_fish: { id: 'raw_fish', nameBn: 'কাঁচা মাছ', nameEn: 'Raw Fish', category: 'food', maxStack: 25, hunger: 16, water: 4, raw: true, descriptionBn: 'রান্না করে খাওয়া ভালো।', descriptionEn: 'Best cooked on a fire.' },
  cooked_fish: { id: 'cooked_fish', nameBn: 'ভাজা মাছ', nameEn: 'Grilled Fish', category: 'food', maxStack: 25, hunger: 36, heal: 14, energy: 12, cooked: true, descriptionBn: 'আগুনে পোড়ানো সুস্বাদু মাছ।', descriptionEn: 'Hearty grilled fish.' },
  raw_meat: { id: 'raw_meat', nameBn: 'কাঁচা মাংস', nameEn: 'Raw Meat', category: 'food', maxStack: 25, hunger: 18, raw: true, descriptionBn: 'কাঁচা খেলে অসুস্থ হতে পারো।', descriptionEn: 'Cook before eating.' },
  cooked_meat: { id: 'cooked_meat', nameBn: 'পোড়া মাংস', nameEn: 'Roasted Meat', category: 'food', maxStack: 25, hunger: 44, heal: 18, energy: 16, warmth: 12, cooked: true, descriptionBn: 'গরম ও শক্তিদায়ক মাংস।', descriptionEn: 'Restores hunger, HP, and warmth.' },
  rice: { id: 'rice', nameBn: 'ধান/চাল', nameEn: 'Rice', category: 'food', maxStack: 50, hunger: 15, descriptionBn: 'মাঠের সোনালি ধান।', descriptionEn: 'Harvested island rice.' },
  onigiri: { id: 'onigiri', nameBn: 'ওনিগিরি ভাত', nameEn: 'Onigiri', category: 'food', maxStack: 30, hunger: 42, energy: 22, heal: 12, cooked: true, descriptionBn: 'জাপানি রাইস বল।', descriptionEn: 'Traditional Japanese rice ball.' },
  sushi: { id: 'sushi', nameBn: 'সুশি', nameEn: 'Sushi', category: 'food', maxStack: 25, hunger: 55, water: 15, energy: 26, heal: 24, cooked: true, descriptionBn: 'রাজার মতো খাবার সুশি।', descriptionEn: 'Fresh island sushi platter.' },
  ramen: { id: 'ramen', nameBn: 'গরম রামেন', nameEn: 'Hot Ramen', category: 'food', maxStack: 20, hunger: 62, water: 35, warmth: 35, energy: 30, heal: 28, cooked: true, descriptionBn: 'শীতের সেরা গরম খাবার।', descriptionEn: 'Warm noodle soup for cold nights.' },
  veg: { id: 'veg', nameBn: 'তাজা সবজি', nameEn: 'Vegetables', category: 'food', maxStack: 40, hunger: 20, water: 10, descriptionBn: 'মুলা, বাঁধাকপি ও মিষ্টি আলু।', descriptionEn: 'Fresh radish, cabbage, and sweet potato.' },
  egg: { id: 'egg', nameBn: 'ডিম', nameEn: 'Egg', category: 'food', maxStack: 30, hunger: 18, heal: 6, descriptionBn: 'পোষা মুরগির তাজা ডিম।', descriptionEn: 'Fresh egg from farm chickens.' },
  milk: { id: 'milk', nameBn: 'দুধ', nameEn: 'Milk', category: 'food', maxStack: 20, hunger: 16, water: 32, heal: 10, descriptionBn: 'ছাগল ও গরুর খাঁটি দুধ।', descriptionEn: 'Fresh milk restoring water and health.' },
  water_flask: { id: 'water_flask', nameBn: 'পানির বোতল', nameEn: 'Pure Water', category: 'food', maxStack: 15, water: 55, energy: 15, heal: 10, descriptionBn: 'ফোটানো বিশুদ্ধ পানীয় জল।', descriptionEn: 'Boiled clean water flask.' },

  // Seeds
  rice_seed: { id: 'rice_seed', nameBn: 'ধানের বীজ', nameEn: 'Rice Seeds', category: 'seed', maxStack: 50, descriptionBn: 'মাটিতে বুনে ধান ফলাও।', descriptionEn: 'Plant in farm plots for rice.' },
  veg_seed: { id: 'veg_seed', nameBn: 'সবজির বীজ', nameEn: 'Veggie Seeds', category: 'seed', maxStack: 50, descriptionBn: 'মাটিতে বুনে সবজি ফলাও।', descriptionEn: 'Plant in farm plots for veggies.' },

  // Ship parts
  ship_part: { id: 'ship_part', nameBn: 'বড় নৌকার অংশ', nameEn: 'Ship Module', category: 'special', maxStack: 5, descriptionBn: 'দ্বীপ ছাড়ার বড় জাহাজের অংশ।', descriptionEn: 'Escape ship section.' },

  // Jungle Zombie Survival Expansion Items
  scrap_metal: { id: 'scrap_metal', nameBn: 'ভাঙা লোহার টুকরো', nameEn: 'Scrap Metal', category: 'resource', maxStack: 99, descriptionBn: 'গাড়ি ও ক্যাম্প থেকে পাওয়া ধাতু।', descriptionEn: 'Salvaged from vehicles and camps.' },
  bandage: { id: 'bandage', nameBn: 'ব্যান্ডেজ', nameEn: 'Bandage', category: 'food', maxStack: 20, heal: 32, descriptionBn: 'ক্ষত সারাতে ব্যান্ডেজ।', descriptionEn: 'Restores 32 HP quickly.' },
  medkit: { id: 'medkit', nameBn: 'ফার্স্ট এইড কিট', nameEn: 'Medkit', category: 'food', maxStack: 10, heal: 85, energy: 25, descriptionBn: 'হাসপাতালের জরুরি চিকিৎসা কিট।', descriptionEn: 'Full field medical kit (+85 HP).' },
  antidote: { id: 'antidote', nameBn: 'জম্বি অ্যান্টিডোট', nameEn: 'Bio Antidote', category: 'food', maxStack: 10, heal: 60, water: 20, energy: 40, descriptionBn: 'গবেষণাগারের বিশেষ প্রতিষেধক।', descriptionEn: 'Lab cure restoring HP and stamina.' },
  canned_food: { id: 'canned_food', nameBn: 'টিনজাত খাবার', nameEn: 'Canned Rations', category: 'food', maxStack: 25, hunger: 48, water: 12, heal: 12, cooked: true, descriptionBn: 'দীর্ঘস্থায়ী সামরিক খাবার।', descriptionEn: 'Military ration restoring hunger.' },
  machete: { id: 'machete', nameBn: 'জঙ্গল ম্যাশেট', nameEn: 'Jungle Machete', category: 'weapon', tier: 'iron', maxStack: 1, maxDurability: 170, damage: 38, gatherPower: 2.6, descriptionBn: 'জঙ্গল কাটা ও জম্বি মোকাবিলার অস্ত্র।', descriptionEn: 'Heavy machete for clearing jungle & zombies.' },
};

export const RECIPES: RecipeDef[] = [
  // Basic Hand & Workbench
  { id: 'r_rope', outputId: 'rope', outputCount: 2, station: 'hand', category: 'survival', ingredients: [{ itemId: 'bamboo', count: 2 }] },
  { id: 'r_wood_axe', outputId: 'wood_axe', outputCount: 1, station: 'hand', category: 'tool', ingredients: [{ itemId: 'wood', count: 3 }, { itemId: 'rope', count: 1 }] },
  { id: 'r_stone_axe', outputId: 'stone_axe', outputCount: 1, station: 'hand', category: 'tool', ingredients: [{ itemId: 'wood', count: 3 }, { itemId: 'stone', count: 2 }, { itemId: 'rope', count: 1 }] },
  { id: 'r_pickaxe', outputId: 'pickaxe', outputCount: 1, station: 'hand', category: 'tool', ingredients: [{ itemId: 'wood', count: 3 }, { itemId: 'stone', count: 3 }, { itemId: 'rope', count: 1 }] },
  { id: 'r_hoe', outputId: 'hoe', outputCount: 1, station: 'hand', category: 'tool', ingredients: [{ itemId: 'wood', count: 2 }, { itemId: 'stone', count: 2 }] },
  { id: 'r_hammer', outputId: 'hammer', outputCount: 1, station: 'hand', category: 'tool', ingredients: [{ itemId: 'wood', count: 3 }, { itemId: 'stone', count: 3 }] },
  { id: 'r_fishing_rod', outputId: 'fishing_rod', outputCount: 1, station: 'hand', category: 'tool', ingredients: [{ itemId: 'bamboo', count: 2 }, { itemId: 'rope', count: 2 }] },
  { id: 'r_torch', outputId: 'torch', outputCount: 1, station: 'hand', category: 'survival', ingredients: [{ itemId: 'wood', count: 2 }, { itemId: 'rope', count: 1 }] },
  { id: 'r_spear', outputId: 'spear', outputCount: 1, station: 'hand', category: 'weapon', ingredients: [{ itemId: 'bamboo', count: 3 }, { itemId: 'stone', count: 1 }, { itemId: 'rope', count: 1 }] },
  { id: 'r_bow', outputId: 'bow', outputCount: 1, station: 'workbench', category: 'weapon', ingredients: [{ itemId: 'wood', count: 3 }, { itemId: 'bamboo', count: 2 }, { itemId: 'rope', count: 3 }] },
  { id: 'r_arrow', outputId: 'arrow', outputCount: 6, station: 'hand', category: 'weapon', ingredients: [{ itemId: 'bamboo', count: 2 }, { itemId: 'stone', count: 1 }, { itemId: 'feather', count: 1 }] },
  { id: 'r_shield', outputId: 'shield', outputCount: 1, station: 'workbench', category: 'armor', ingredients: [{ itemId: 'wood', count: 5 }, { itemId: 'leather', count: 2 }] },
  { id: 'r_cloth', outputId: 'cloth', outputCount: 2, station: 'workbench', category: 'survival', ingredients: [{ itemId: 'rope', count: 4 }, { itemId: 'leather', count: 1 }] },

  // Blacksmith (Iron tier)
  { id: 'r_iron_axe', outputId: 'iron_axe', outputCount: 1, station: 'blacksmith', category: 'tool', ingredients: [{ itemId: 'iron_ore', count: 4 }, { itemId: 'wood', count: 2 }, { itemId: 'leather', count: 1 }] },
  { id: 'r_iron_pickaxe', outputId: 'iron_pickaxe', outputCount: 1, station: 'blacksmith', category: 'tool', ingredients: [{ itemId: 'iron_ore', count: 5 }, { itemId: 'wood', count: 2 }] },
  { id: 'r_katana', outputId: 'katana', outputCount: 1, station: 'blacksmith', category: 'weapon', ingredients: [{ itemId: 'iron_ore', count: 8 }, { itemId: 'wood', count: 2 }, { itemId: 'leather', count: 1 }] },
  { id: 'r_armor', outputId: 'samurai_armor', outputCount: 1, station: 'blacksmith', category: 'armor', ingredients: [{ itemId: 'iron_ore', count: 10 }, { itemId: 'leather', count: 4 }, { itemId: 'rope', count: 2 }] },

  // Campfire & Kitchen Cooking
  { id: 'r_cooked_fish', outputId: 'cooked_fish', outputCount: 1, station: 'campfire', category: 'food', ingredients: [{ itemId: 'raw_fish', count: 1 }] },
  { id: 'r_cooked_meat', outputId: 'cooked_meat', outputCount: 1, station: 'campfire', category: 'food', ingredients: [{ itemId: 'raw_meat', count: 1 }] },
  { id: 'r_water_flask', outputId: 'water_flask', outputCount: 1, station: 'campfire', category: 'food', ingredients: [{ itemId: 'bamboo', count: 1 }] },
  { id: 'r_onigiri', outputId: 'onigiri', outputCount: 2, station: 'kitchen', category: 'food', ingredients: [{ itemId: 'rice', count: 2 }, { itemId: 'raw_fish', count: 1 }] },
  { id: 'r_sushi', outputId: 'sushi', outputCount: 2, station: 'kitchen', category: 'food', ingredients: [{ itemId: 'rice', count: 2 }, { itemId: 'cooked_fish', count: 1 }, { itemId: 'veg', count: 1 }] },
  { id: 'r_ramen', outputId: 'ramen', outputCount: 1, station: 'kitchen', category: 'food', ingredients: [{ itemId: 'rice', count: 1 }, { itemId: 'egg', count: 1 }, { itemId: 'veg', count: 1 }, { itemId: 'cooked_meat', count: 1 }] },

  // Escape Ship (4 modules to win)
  { id: 'r_ship_part', outputId: 'ship_part', outputCount: 1, station: 'dock', category: 'ship', labelBn: 'জাহাজের অংশ তৈরি', labelEn: 'Build Ship Module', ingredients: [{ itemId: 'wood', count: 15 }, { itemId: 'rope', count: 6 }, { itemId: 'cloth', count: 2 }, { itemId: 'iron_ore', count: 4 }] },

  // Jungle Zombie Survival crafting
  { id: 'r_bandage', outputId: 'bandage', outputCount: 2, station: 'hand', category: 'survival', ingredients: [{ itemId: 'cloth', count: 1 }, { itemId: 'berry', count: 2 }] },
  { id: 'r_medkit', outputId: 'medkit', outputCount: 1, station: 'workbench', category: 'survival', ingredients: [{ itemId: 'bandage', count: 2 }, { itemId: 'crystal', count: 1 }, { itemId: 'scrap_metal', count: 2 }] },
  { id: 'r_machete', outputId: 'machete', outputCount: 1, station: 'workbench', category: 'weapon', ingredients: [{ itemId: 'scrap_metal', count: 5 }, { itemId: 'wood', count: 2 }, { itemId: 'leather', count: 1 }] },
  { id: 'r_antidote', outputId: 'antidote', outputCount: 1, station: 'kitchen', category: 'survival', ingredients: [{ itemId: 'crystal', count: 2 }, { itemId: 'mushroom', count: 3 }, { itemId: 'water_flask', count: 1 }] },
];

export const BUILD_PIECES: BuildPieceDef[] = [
  { type: 'foundation', nameBn: 'ভিত', nameEn: 'Foundation', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 4 }], height: 0.6, walkable: true },
  { type: 'wall', nameBn: 'দেয়াল', nameEn: 'Wall', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 3 }], height: 3.2, collides: true },
  { type: 'door', nameBn: 'দরজা', nameEn: 'Doorway', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 3 }, { itemId: 'rope', count: 1 }], height: 3.2 },
  { type: 'window', nameBn: 'জানালা', nameEn: 'Window', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 3 }], height: 3.2, collides: true },
  { type: 'floor', nameBn: 'মেঝে / ছাত', nameEn: 'Floor', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 3 }], height: 0.3, walkable: true },
  { type: 'roof', nameBn: 'জাপানি ছাদ', nameEn: 'Curved Roof', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 5 }, { itemId: 'bamboo', count: 3 }], height: 2.4 },
  { type: 'stairs', nameBn: 'সিঁড়ি', nameEn: 'Stairs', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 4 }], height: 3.0, walkable: true },
  { type: 'fence', nameBn: 'বেড়া', nameEn: 'Fence', category: 'structure', defaultTier: 'bamboo', cost: [{ itemId: 'bamboo', count: 2 }], height: 1.4, collides: true },
  { type: 'two_story_house', nameBn: 'দ্বিতল বাড়ি', nameEn: '2-Story House', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 18 }, { itemId: 'stone', count: 8 }, { itemId: 'bamboo', count: 8 }], height: 8.0, collides: true, isLight: true },
  { type: 'storage_shed', nameBn: 'গুদাম ঘর', nameEn: 'Storage Shed', category: 'structure', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 10 }, { itemId: 'bamboo', count: 4 }], height: 3.5, collides: true, isInteractable: true },
  { type: 'campfire', nameBn: 'আগুন', nameEn: 'Campfire', category: 'utility', defaultTier: 'stone', cost: [{ itemId: 'wood', count: 5 }, { itemId: 'stone', count: 4 }], height: 0.8, isInteractable: true, isLight: true },
  { type: 'stove', nameBn: 'রান্নাঘরের চুলা', nameEn: 'Kitchen Stove', category: 'utility', defaultTier: 'stone', cost: [{ itemId: 'stone', count: 6 }, { itemId: 'clay', count: 4 }, { itemId: 'wood', count: 4 }], height: 1.6, isInteractable: true, isLight: true },
  { type: 'bed', nameBn: 'বিছানা', nameEn: 'Bed', category: 'furniture', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 6 }, { itemId: 'leather', count: 2 }], height: 0.9, isInteractable: true },
  { type: 'chest', nameBn: 'জিনিসের বাক্স', nameEn: 'Storage Chest', category: 'furniture', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 6 }, { itemId: 'rope', count: 2 }], height: 1.0, isInteractable: true },
  { type: 'workbench', nameBn: 'কাজের টেবিল', nameEn: 'Workbench', category: 'utility', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 6 }, { itemId: 'stone', count: 2 }], height: 1.1, isInteractable: true },
  { type: 'lantern', nameBn: 'পাথরের লণ্ঠন', nameEn: 'Stone Lantern', category: 'furniture', defaultTier: 'stone', cost: [{ itemId: 'stone', count: 3 }, { itemId: 'wood', count: 1 }], height: 2.2, isLight: true },
  { type: 'table', nameBn: 'চা-টেবিল', nameEn: 'Tea Table', category: 'furniture', defaultTier: 'wood', cost: [{ itemId: 'wood', count: 4 }], height: 0.8 },
  { type: 'chair', nameBn: 'আসন', nameEn: 'Seat Cushion', category: 'furniture', defaultTier: 'bamboo', cost: [{ itemId: 'wood', count: 2 }, { itemId: 'bamboo', count: 1 }], height: 0.5 },
  { type: 'scarecrow', nameBn: 'কাকতাড়ুয়া', nameEn: 'Scarecrow', category: 'utility', defaultTier: 'bamboo', cost: [{ itemId: 'bamboo', count: 3 }, { itemId: 'rope', count: 2 }], height: 2.0 },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q1_gather',
    titleBn: 'সৈকতে টিকে থাকা',
    titleEn: 'Survive the Shore',
    descBn: 'কাঠ সংগ্রহ করো (০/৬) ও ফল জোগাড় করো।',
    descEn: 'Collect Wood from trees around the beach.',
    goalType: 'collect',
    targetId: 'wood',
    targetCount: 6,
    rewardXp: 40,
    rewardItems: [{ itemId: 'rope', count: 3 }, { itemId: 'berry', count: 4 }],
  },
  {
    id: 'q2_axe',
    titleBn: 'প্রথম হাতিয়ার',
    titleEn: 'First Survival Tool',
    descBn: 'একটি কুড়াল বা গাঁইতি তৈরি করো।',
    descEn: 'Craft a Stone Axe or Pickaxe.',
    goalType: 'craft',
    targetId: 'stone_axe',
    targetCount: 1,
    rewardXp: 60,
    rewardItems: [{ itemId: 'rice_seed', count: 4 }, { itemId: 'wood', count: 5 }],
  },
  {
    id: 'q3_shelter',
    titleBn: 'প্রথম আশ্রয় ও আগুন',
    titleEn: 'Build Shelter & Fire',
    descBn: 'একটি আগুন বা ঘরের অংশ তৈরি করো।',
    descEn: 'Place a Campfire or building piece.',
    goalType: 'build',
    targetCount: 1,
    rewardXp: 80,
    rewardItems: [{ itemId: 'cooked_fish', count: 2 }, { itemId: 'iron_ore', count: 2 }],
  },
  {
    id: 'q4_fisherman',
    titleBn: 'বুড়ো জেলের সাথে দেখা',
    titleEn: 'Meet the Old Fisherman',
    descBn: 'পূর্ব দিকের মাছের গ্রামে (110, 100) গিয়ে বুড়ো জেলের সাথে কথা বলো।',
    descEn: 'Visit the Fishing Village and talk to the Old Fisherman.',
    goalType: 'talk',
    targetId: 'fisherman',
    targetCount: 1,
    rewardXp: 90,
    rewardItems: [{ itemId: 'fishing_rod', count: 1 }, { itemId: 'rice', count: 4 }],
  },
  {
    id: 'q5_clues',
    titleBn: 'মন্দির ও গুহার তিন সূত্র',
    titleEn: 'Find 3 Ancient Clues',
    descBn: 'পুরোনো মন্দির ও পাহাড়ি গুহা থেকে ৩টি প্রাচীন সূত্র সংগ্রহ করো।',
    descEn: 'Find 3 clues across the Old Temple and Mountain Cave.',
    goalType: 'clue',
    targetCount: 3,
    rewardXp: 150,
    rewardItems: [{ itemId: 'iron_ore', count: 8 }, { itemId: 'crystal', count: 3 }],
  },
  {
    id: 'q6_katana',
    titleBn: 'কাতানা তলোয়ার গড়া',
    titleEn: 'Forge the Katana',
    descBn: 'কামারের ঘরে লোহা এনে একটি কাতানা তৈরি করো।',
    descEn: 'Forge a Katana at the Blacksmith Forge.',
    goalType: 'craft',
    targetId: 'katana',
    targetCount: 1,
    rewardXp: 160,
    rewardItems: [{ itemId: 'samurai_armor', count: 1 }, { itemId: 'ramen', count: 2 }],
  },
  {
    id: 'q7_boss',
    titleBn: 'ডাকাত সর্দারকে পরাজিত করো',
    titleEn: 'Defeat the Warlord Boss',
    descBn: 'উত্তরের ডাকাত দুর্গে গিয়ে সর্দারকে হারাও।',
    descEn: 'Assault the Bandit Fortress and defeat the Warlord.',
    goalType: 'boss',
    targetCount: 1,
    rewardXp: 300,
    rewardItems: [{ itemId: 'cloth', count: 4 }, { itemId: 'wood', count: 20 }],
  },
  {
    id: 'q8_escape',
    titleBn: 'বড় নৌকা বানিয়ে মুক্তি',
    titleEn: 'Build the Escape Ship',
    descBn: 'ঘাটে ৪টি জাহাজের অংশ বানিয়ে বাড়ি ফিরে যাও!',
    descEn: 'Craft 4 Ship Modules at the dock to win.',
    goalType: 'escape',
    targetCount: 4,
    rewardXp: 500,
  },
];

export const NPC_DATA: Record<NpcKind, { nameBn: string; nameEn: string; linesBn: string[]; linesEn: string[] }> = {
  fisherman: {
    nameBn: 'বুড়ো জেলে (কেনজি)',
    nameEn: 'Old Fisherman Kenji',
    linesBn: [
      'এই দ্বীপে ঝড়ে নৌকা ডুবে অনেকেই এসেছে। আগে খাবার ও আশ্রয় গড়ে তোলো।',
      'ঘাট থেকে নৌকা নিয়ে দূরের ক্রিস্টাল দ্বীপে যেতে পারবে। ছিপ দিয়ে মাছও ধরো!',
      'পুরোনো মন্দিরে ও উত্তরের পাহাড়ি গুহায় ৩টি প্রাচীন সূত্র লুকানো আছে।',
    ],
    linesEn: [
      'Many wash ashore after the storm. Gather food, wood, and shelter first.',
      'Sail a boat from the dock to reach outer islands, or cast your fishing rod!',
      'Three ancient clues are hidden at the Old Temple and Mountain Cave.',
    ],
  },
  merchant: {
    nameBn: 'বাজারের বণিক (আওই)',
    nameEn: 'Merchant Aoi',
    linesBn: [
      'জাপানি বাজারে স্বাগতম! এখানে রান্না, চাষের বীজ ও নির্মাণ সামগ্রীর খোঁজ পাবে।',
      'ধানের মাঠে গিয়ে কোদাল দিয়ে জমি কুপিয়ে বীজ লাগাও, ২ দিনেই ফসল উঠবে।',
    ],
    linesEn: [
      'Welcome to the Village Market! Use the kitchen stove for ramen and sushi.',
      'Head to the Rice Fields and till soil with your hoe to grow food.',
    ],
  },
  blacksmith: {
    nameBn: 'কামার (রাইডেন)',
    nameEn: 'Blacksmith Raiden',
    linesBn: [
      'বরফ পাহাড় থেকে লোহা আকরিক আনো—আমি তোমাকে ধারালো কাতানা ও সামুরাই বর্ম বানিয়ে দেব!',
      'ডাকাত সর্দারের দুর্গে যাওয়ার আগে ভালো অস্ত্র ও বর্ম সাথে রেখো।',
    ],
    linesEn: [
      'Bring iron ore from the Snow Mountain and I will help forge a Katana and armor!',
      'Prepare strong gear before challenging the Warlord at the Bandit Fortress.',
    ],
  },
  monk: {
    nameBn: 'মন্দিরের সন্ন্যাসী (হারুতো)',
    nameEn: 'Temple Monk Haruto',
    linesBn: [
      'সাকুরা বাতাস শান্ত, কিন্তু রাতে ডাকাতরা বের হয়। প্রতি ৭ দিনে ঘাঁটিতে হামলা হতে পারে।',
      'মন্দিরের আশেপাশে প্রাচীন সূত্রগুলো খুঁজে পাহাড়ের গুহায় যাও।',
    ],
    linesEn: [
      'The sakura winds are calm, yet bandits roam at night and raid every 7 days.',
      'Search the temple grounds for ancient scrolls, then brave the crystal cave.',
    ],
  },
};

export interface ParsedCommand {
  weather?: WeatherType;
  season?: SeasonType;
  timeOfDay?: number;
  spawns?: { type: SpawnablePropType; count: number }[];
  messageBn: string;
  messageEn: string;
}

export function parseWorldCommand(raw: string): ParsedCommand {
  const text = raw.trim().toLowerCase();
  const result: ParsedCommand = {
    messageBn: '',
    messageEn: '',
  };
  const notesBn: string[] = [];
  const notesEn: string[] = [];

  // Weather detection (English + Bengali)
  if (/(storm|thunder|lightning|ঝড়|বজ্র)/.test(text)) {
    result.weather = 'storm';
    notesBn.push('ঝড় ও বিদ্যুৎ');
    notesEn.push('Stormy weather');
  } else if (/(snow|blizzard|তুষার|বরফ)/.test(text)) {
    result.weather = 'snow';
    notesBn.push('তুষারপাত');
    notesEn.push('Snowfall');
  } else if (/(rain|shower|বৃষ্টি|বর্ষা)/.test(text)) {
    result.weather = 'rain';
    notesBn.push('বৃষ্টি');
    notesEn.push('Rain');
  } else if (/(fog|mist|কুয়াশা)/.test(text)) {
    result.weather = 'fog';
    notesBn.push('ঘন কুয়াশা');
    notesEn.push('Misty fog');
  } else if (/(sun|clear|bright|রোদ|রৌদ্র|পরিষ্কার)/.test(text)) {
    result.weather = 'sunny';
    notesBn.push('রোদেলা আকাশ');
    notesEn.push('Sunny skies');
  }

  // Season detection
  if (/(spring|বসন্ত)/.test(text)) {
    result.season = 'spring';
    notesBn.push('বসন্ত ঋতু');
    notesEn.push('Spring season');
  } else if (/(summer|গ্রীষ্ম)/.test(text)) {
    result.season = 'summer';
    notesBn.push('গ্রীষ্ম ঋতু');
    notesEn.push('Summer season');
  } else if (/(autumn|fall|শরৎ)/.test(text)) {
    result.season = 'autumn';
    notesBn.push('শরৎ ঋতু');
    notesEn.push('Autumn season');
  } else if (/(winter|শীত)/.test(text)) {
    result.season = 'winter';
    notesBn.push('শীত ঋতু');
    notesEn.push('Winter season');
  }

  // Time of day
  if (/(night|midnight|moon|রাত|চাঁদ)/.test(text)) {
    result.timeOfDay = 0.02;
    notesBn.push('রাতের পরিবেশ');
    notesEn.push('Nighttime');
  } else if (/(sunset|evening|dusk|সন্ধ্যা|গোধূলি)/.test(text)) {
    result.timeOfDay = 0.76;
    notesBn.push('সন্ধ্যার আলো');
    notesEn.push('Sunset');
  } else if (/(morning|dawn|sunrise|সকাল|ভোর)/.test(text)) {
    result.timeOfDay = 0.27;
    notesBn.push('সকালের রোদ');
    notesEn.push('Sunrise');
  } else if (/(noon|day|midday|দুপুর|দিন)/.test(text)) {
    result.timeOfDay = 0.5;
    notesBn.push('দুপুরের আলো');
    notesEn.push('Midday');
  }

  // Landscape / Diorama spawns in real time!
  const spawns: { type: SpawnablePropType; count: number }[] = [];
  if (/(sakura|cherry|blossom|সাকুরা|চেরি)/.test(text)) spawns.push({ type: 'sakura', count: 3 });
  if (/(pine|evergreen|forest|পাইন|বন)/.test(text)) spawns.push({ type: 'pine', count: 4 });
  if (/(maple|autumn tree|লাল পাতা|ম্যাপল)/.test(text)) spawns.push({ type: 'maple', count: 3 });
  if (/(bamboo|বাঁশ)/.test(text)) spawns.push({ type: 'bamboo', count: 4 });
  if (/(tree|trees|গাছ)/.test(text) && spawns.length === 0) spawns.push({ type: 'sakura', count: 2 }, { type: 'pine', count: 2 });
  if (/(lighthouse|beacon|বাতিঘর)/.test(text)) spawns.push({ type: 'lighthouse', count: 1 });
  if (/(boat|ship|yacht|নৌকা|জাহাজ)/.test(text)) spawns.push({ type: 'boat', count: 1 });
  if (/(house|cottage|hut|village|বাড়ি|ঘর|গ্রাম)/.test(text)) spawns.push({ type: 'cottage', count: 1 });
  if (/(torii|gate|তোরি)/.test(text)) spawns.push({ type: 'torii', count: 1 });
  if (/(lantern|light|লণ্ঠন|আলো)/.test(text)) spawns.push({ type: 'lantern', count: 2 });
  if (/(fire|campfire|আগুন)/.test(text)) spawns.push({ type: 'campfire', count: 1 });
  if (/(horse|ঘোড়া)/.test(text)) spawns.push({ type: 'horse', count: 1 });
  if (/(deer|হরিণ)/.test(text)) spawns.push({ type: 'deer', count: 2 });

  if (spawns.length > 0) {
    result.spawns = spawns;
    const spawnedCount = spawns.reduce((a, b) => a + b.count, 0);
    notesBn.push(`${spawnedCount}টি নতুন দৃশ্য/বস্তু যোগ হয়েছে`);
    notesEn.push(`Spawned ${spawnedCount} new object(s)`);
  }

  if (notesBn.length === 0) {
    // Graceful default feedback
    result.messageBn = 'চেষ্টা করো: "sakura", "lighthouse", "boat", "rain", "snow", "storm", "fog", "night" বা "বৃষ্টি", "বাতিঘর", "নৌকা"';
    result.messageEn = 'Try: "sakura", "lighthouse", "boat", "rain", "snow", "storm", "fog", "night", or "autumn"';
  } else {
    result.messageBn = `প্রয়োগ হয়েছে: ${notesBn.join(' · ')}`;
    result.messageEn = `Applied: ${notesEn.join(' · ')}`;
  }

  return result;
}
