// Central configuration for Cube Master.
// Edit this file to tune game metadata, colors, difficulty curve, coin prices, and ad defaults.

export const GAME_NAME = 'Cube Master';
export const APP_VERSION = '1.0.0';
export const PRIVACY_URL = 'https://example.github.io/privacy.html';
export const SAVE_KEY = 'csm_save_v1';
export const MAX_LEVEL = 1000;
export const TUBE_CAPACITY = 4;

// Ultra-vivid HDR neon crystal & jewel palette tuned for high-contrast 3D rendering
export const ITEM_COLORS = [
  { id: 0, name: 'Hyper Crimson', hex: '#FF1E56', light: '#FF9EBB', dark: '#8F0028', symbol: 'circle' },
  { id: 1, name: 'Solar Blaze', hex: '#FF6B00', light: '#FFC880', dark: '#9E3200', symbol: 'triangle' },
  { id: 2, name: 'Supernova Gold', hex: '#FFE600', light: '#FFFAA8', dark: '#A67800', symbol: 'star' },
  { id: 3, name: 'Bio Lime', hex: '#84FF00', light: '#D8FF99', dark: '#2F8200', symbol: 'diamond' },
  { id: 4, name: 'Aurora Emerald', hex: '#00FF9D', light: '#A6FFE0', dark: '#007A49', symbol: 'cross' },
  { id: 5, name: 'Cyber Aqua', hex: '#00F5E9', light: '#A8FFF9', dark: '#007A74', symbol: 'square' },
  { id: 6, name: 'Glacier Cyan', hex: '#00CCFF', light: '#A6EEFF', dark: '#005F99', symbol: 'ring' },
  { id: 7, name: 'Electric Cobalt', hex: '#2962FF', light: '#99BDFF', dark: '#0B2B99', symbol: 'chevron' },
  { id: 8, name: 'Quantum Indigo', hex: '#7A5CFF', light: '#C8B8FF', dark: '#2D179E', symbol: 'hex' },
  { id: 9, name: 'Ultraviolet', hex: '#D438FF', light: '#F4AEFF', dark: '#6A079E', symbol: 'wave' },
  { id: 10, name: 'Plasma Magenta', hex: '#FF2EA6', light: '#FFAEE0', dark: '#99065C', symbol: 'dots' },
  { id: 11, name: 'Amber Flare', hex: '#FFA200', light: '#FFE099', dark: '#944800', symbol: 'slash' },
];

// Difficulty curve: L1 Easy (3 colors), L2 Medium (4 colors), L3-4 Hard (5 colors), scaling smoothly
export const DIFFICULTY_TABLE = [
  { minLevel: 1, maxLevel: 1, colors: 3, emptyTubes: 2 },
  { minLevel: 2, maxLevel: 2, colors: 4, emptyTubes: 2 },
  { minLevel: 3, maxLevel: 4, colors: 5, emptyTubes: 2 },
  { minLevel: 5, maxLevel: 9, colors: 6, emptyTubes: 2 },
  { minLevel: 10, maxLevel: 18, colors: 7, emptyTubes: 2 },
  { minLevel: 19, maxLevel: 35, colors: 8, emptyTubes: 2 },
  { minLevel: 36, maxLevel: 70, colors: 9, emptyTubes: 2 },
  { minLevel: 71, maxLevel: 130, colors: 10, emptyTubes: 2 },
  { minLevel: 131, maxLevel: 230, colors: 11, emptyTubes: 2 },
  { minLevel: 231, maxLevel: 1000, colors: 12, emptyTubes: 2 },
];

export function getDifficultyForLevel(level) {
  const lvl = Math.max(1, Math.min(MAX_LEVEL, level));
  for (const row of DIFFICULTY_TABLE) {
    if (lvl >= row.minLevel && lvl <= row.maxLevel) {
      return { colors: row.colors, emptyTubes: row.emptyTubes };
    }
  }
  return { colors: 12, emptyTubes: 2 };
}

export function getTimeRushDuration(numColors) {
  // Starts around 60 seconds for 3 colors and grows smoothly with color count
  return 60 + Math.max(0, numColors - 3) * 8;
}

export const COIN_PRICES = {
  extraUndoPack: 50,      // +5 undos
  extraTube: 100,         // +1 empty tube
  hint: 30,               // 1 solver hint (when ads disabled)
  skipLevel: 150,         // skip level (when ads disabled)
  revealAll: 100,         // reveal all mystery items (when ads disabled)
  timeRushBonus: 80,      // +15s in Time Rush (when ads disabled)
  skinUnlock: 300,        // unlock second skin of any mode
  winBase: 10,            // base coins per win
  winPerStar: 5,          // bonus coins per star
  dailyReward: 50,        // daily gift base coins
  startingCoins: 120,     // initial wallet balance
  spinCost: 80,           // extra Lucky Spin Wheel cost (when ads disabled)
};

export const DAILY_STREAK_REWARDS = [50, 80, 120, 160, 220, 300, 500];

export const SPIN_WHEEL_SLICES = [
  { label: '+25', coins: 25, hex: '#2962FF', light: '#99BDFF' },
  { label: '+100', coins: 100, hex: '#00F5E9', light: '#A8FFF9' },
  { label: '+50', coins: 50, hex: '#7A5CFF', light: '#C8B8FF' },
  { label: '+200', coins: 200, hex: '#FF1E56', light: '#FF9EBB' },
  { label: '+75', coins: 75, hex: '#00FF9D', light: '#A6FFE0' },
  { label: '+400', coins: 400, hex: '#FFE600', light: '#FFFAA8' },
  { label: '+40', coins: 40, hex: '#D438FF', light: '#F4AEFF' },
  { label: '+150', coins: 150, hex: '#FF6B00', light: '#FFC880' },
];

export const MILESTONE_QUESTS = [
  { id: 'q_first_win', title: 'First Victory', desc: 'Clear any 1 level', type: 'cleared', target: 1, reward: 50 },
  { id: 'q_stars_15', title: 'Star Collector', desc: 'Earn 15 total stars', type: 'stars', target: 15, reward: 90 },
  { id: 'q_worlds_5', title: 'World Explorer', desc: 'Play 5 different game worlds', type: 'worlds', target: 5, reward: 120 },
  { id: 'q_gun_win', title: 'Crate Marksman', desc: 'Win 1 Gun Blaster mission', type: 'gunWins', target: 1, reward: 140 },
  { id: 'q_agario_win', title: 'Arena Apex', desc: 'Win 1 Agar.io arena battle', type: 'agarioWins', target: 1, reward: 140 },
  { id: 'q_ludo_win', title: 'Ludo Champion', desc: 'Win 1 Ludo Master match', type: 'ludoWins', target: 1, reward: 130 },
  { id: 'q_statewar_win', title: 'Map Conqueror', desc: 'Win 1 State War battle', type: 'stateWarWins', target: 1, reward: 130 },
  { id: 'q_cleared_25', title: 'Cube Legend', desc: 'Clear 25 total levels', type: 'cleared', target: 25, reward: 260 },
  { id: 'q_skins_13', title: 'Style Collector', desc: 'Unlock 15 total skins', type: 'skins', target: 15, reward: 240 },
];

export const PLAYER_RANKS = [
  { minLevel: 1, title: 'Rookie', hex: '#00CCFF', badge: 'TIER I' },
  { minLevel: 3, title: 'Bronze Striker', hex: '#FF9500', badge: 'TIER II' },
  { minLevel: 6, title: 'Silver Ace', hex: '#E2E8F0', badge: 'TIER III' },
  { minLevel: 10, title: 'Gold Tactician', hex: '#FFE600', badge: 'TIER IV' },
  { minLevel: 16, title: 'Diamond Titan', hex: '#00F5E9', badge: 'TIER V' },
  { minLevel: 24, title: 'Cube Master', hex: '#D438FF', badge: 'LEGEND' },
];

export function getXpForAccountLevel(accountLevel) {
  const lvl = Math.max(1, Math.floor(accountLevel));
  return 100 + (lvl - 1) * 60;
}

export function getRankForAccountLevel(accountLevel) {
  let active = PLAYER_RANKS[0];
  for (const r of PLAYER_RANKS) {
    if (accountLevel >= r.minLevel) active = r;
  }
  return active;
}

export const SHOP_UPGRADES = [
  {
    id: 'coin_magnet',
    name: 'Coin Magnet',
    desc: '+15% bonus coins on every level win',
    accent: '#FFE600',
    maxLevel: 5,
    costs: [100, 200, 340, 500, 720],
  },
  {
    id: 'gun_power',
    name: 'Gun Blaster Core',
    desc: '+14% fire rate & bullet power in Gun Blaster',
    accent: '#FF6B00',
    maxLevel: 5,
    costs: [90, 180, 300, 450, 650],
  },
  {
    id: 'sw_surge',
    name: 'State War Surge',
    desc: '+10% troop regen & march speed in State War',
    accent: '#00CCFF',
    maxLevel: 5,
    costs: [90, 180, 300, 450, 650],
  },
  {
    id: 'ag_boost',
    name: 'Agar.io Bio-Boost',
    desc: '+6 start mass & +4% glide speed in Agar.io',
    accent: '#00FF9D',
    maxLevel: 5,
    costs: [90, 180, 300, 450, 650],
  },
];

export const SHOP_CHESTS = [
  {
    id: 'chest_neon',
    name: 'Neon Mystery Chest',
    desc: 'Chance for a random locked Skin + bonus Coins & XP',
    cost: 220,
    accent: '#00F5E9',
    skinChance: 0.72,
    minCoins: 90,
    maxCoins: 280,
    xp: 80,
  },
  {
    id: 'chest_royal',
    name: 'Royal Legend Vault',
    desc: 'Guaranteed random Skin (or 650 Coins) + big XP boost',
    cost: 500,
    accent: '#FFE600',
    skinChance: 1.0,
    minCoins: 180,
    maxCoins: 460,
    xp: 180,
  },
];

export const TROPHY_ROAD_MILESTONES = [
  { id: 'tr_5', stars: 5, title: 'Starter Cache', coins: 80, xp: 60, accent: '#00CCFF' },
  { id: 'tr_15', stars: 15, title: 'Silver Vault', coins: 150, xp: 100, accent: '#E2E8F0' },
  { id: 'tr_35', stars: 35, title: 'Gold Arsenal', coins: 260, xp: 160, accent: '#FFE600' },
  { id: 'tr_65', stars: 65, title: 'Diamond Core', coins: 420, xp: 240, accent: '#00F5E9' },
  { id: 'tr_120', stars: 120, title: 'Master Crown', coins: 750, xp: 400, accent: '#D438FF' },
  { id: 'tr_220', stars: 220, title: 'Grand Legend', coins: 1250, xp: 650, accent: '#FF6B00' },
];

export const AD_DEFAULTS = {
  adsEnabled: true,
  interstitialEvery: 3,
  interstitialMinGapSec: 90,
  firstInterstitialLevel: 3,
};

export const GAME_MODES = [
  {
    id: 'classic',
    index: 0,
    name: 'Colour Slot',
    shortName: 'Colour Slot',
    subtitle: 'Sort prismatic 3D crystal cubes',
    accent: '#00F5E9',
    cardBg: 'linear-gradient(145deg, rgba(0,245,233,0.34), rgba(122,92,255,0.22))',
    skins: [
      {
        id: 'classic_marbles',
        name: 'Prismatic Void',
        desc: 'Obsidian crystal slots & glowing 3D neon cubes',
        free: true,
        accent: '#00F5E9',
        bgTop: '#05041C',
        bgBottom: '#151047',
        isLight: false,
      },
      {
        id: 'classic_candy',
        name: 'Sakura Frost',
        desc: 'Translucent frosted jars & glossed pearl sweets',
        free: false,
        accent: '#FF2EA6',
        bgTop: '#FFF0F7',
        bgBottom: '#DFF9F4',
        isLight: true,
      },
      {
        id: 'classic_emerald',
        name: 'Aurora Jade',
        desc: 'Deep emerald vault & faceted jade power cubes',
        free: false,
        accent: '#00FF9D',
        bgTop: '#021712',
        bgBottom: '#083D30',
        isLight: false,
      },
    ],
  },
  {
    id: 'water',
    index: 1,
    name: 'Water Sort',
    shortName: 'Water',
    subtitle: 'Pour luminous 3D aurora liquids',
    accent: '#00CCFF',
    cardBg: 'linear-gradient(145deg, rgba(0,204,255,0.34), rgba(0,255,157,0.18))',
    skins: [
      {
        id: 'water_neon',
        name: 'Aurora Lab',
        desc: 'Luminous reactor tubes & rising plasma bubbles',
        free: true,
        accent: '#00FF9D',
        bgTop: '#030B22',
        bgBottom: '#0B2358',
        isLight: false,
      },
      {
        id: 'water_juice',
        name: 'Tropical Glass',
        desc: 'Crystal-cut chalices & shimmering nectar waves',
        free: false,
        accent: '#FF6B00',
        bgTop: '#FFF5E1',
        bgBottom: '#D6FBF0',
        isLight: true,
      },
      {
        id: 'water_cobalt',
        name: 'Sapphire Cryo',
        desc: 'Zero-K sapphire tubes & glowing glacier ripples',
        free: false,
        accent: '#00CCFF',
        bgTop: '#020B2B',
        bgBottom: '#0B2D78',
        isLight: false,
      },
    ],
  },
  {
    id: 'mystery',
    index: 2,
    name: 'Mystery Sort',
    shortName: 'Mystery',
    subtitle: 'Unlock hidden holographic relics',
    accent: '#D438FF',
    cardBg: 'linear-gradient(145deg, rgba(212,56,255,0.34), rgba(122,92,255,0.22))',
    skins: [
      {
        id: 'mystery_gems',
        name: 'Astral Relics',
        desc: 'Cut crystal prisms & ultraviolet velvet slots',
        free: true,
        accent: '#D438FF',
        bgTop: '#0F0426',
        bgBottom: '#290C5E',
        isLight: false,
      },
      {
        id: 'mystery_galaxy',
        name: 'Nebula Orbs',
        desc: 'Orbital Saturn spheres in deep stardust space',
        free: false,
        accent: '#00F5E9',
        bgTop: '#030414',
        bgBottom: '#101545',
        isLight: false,
      },
      {
        id: 'mystery_ruby',
        name: 'Imperial Ruby',
        desc: 'Crimson vault glass & gilded shield emblems',
        free: false,
        accent: '#FF1E56',
        bgTop: '#1A0414',
        bgBottom: '#42092E',
        isLight: false,
      },
    ],
  },
  {
    id: 'timerush',
    index: 3,
    name: 'Time Rush',
    shortName: 'Time Rush',
    subtitle: 'Race hyper-speed neon combos',
    accent: '#FFE600',
    cardBg: 'linear-gradient(145deg, rgba(255,230,0,0.30), rgba(255,46,166,0.22))',
    skins: [
      {
        id: 'timerush_arcade',
        name: 'Synth Overdrive',
        desc: 'Laser horizon grid & glowing plasma tubes',
        free: true,
        accent: '#FF2EA6',
        bgTop: '#110429',
        bgBottom: '#340A59',
        isLight: false,
      },
      {
        id: 'timerush_gold',
        name: '24K Hyper Gold',
        desc: 'Molten gold trims & royal obsidian cylinders',
        free: false,
        accent: '#FFE600',
        bgTop: '#160D03',
        bgBottom: '#361F06',
        isLight: false,
      },
      {
        id: 'timerush_cyber',
        name: 'Turbo Cobalt',
        desc: 'Electric blue speedways & cryo energy rings',
        free: false,
        accent: '#00CCFF',
        bgTop: '#030926',
        bgBottom: '#0E2873',
        isLight: false,
      },
    ],
  },
  {
    id: 'screw',
    index: 4,
    name: 'Screw Cube',
    shortName: 'Screw Cube',
    subtitle: 'Unbolt 3D plates & machined alloys',
    accent: '#FF6B00',
    maxLevel: 1000,
    featuredBadge: 'BEST GAME',
    cardBg: 'linear-gradient(135deg, rgba(255,107,0,0.40), rgba(255,230,0,0.24))',
    skins: [
      {
        id: 'screw_steel',
        name: 'Carbon Alloy',
        desc: 'Brushed obsidian titanium & anodized hex bolts',
        free: true,
        accent: '#00CCFF',
        bgTop: '#060B1A',
        bgBottom: '#14203E',
        isLight: false,
      },
      {
        id: 'screw_timber',
        name: 'Royal Rosewood',
        desc: 'Sculpted mahogany craft deck & brass bolts',
        free: false,
        accent: '#FFE600',
        bgTop: '#24120A',
        bgBottom: '#472210',
        isLight: false,
      },
      {
        id: 'screw_cobalt',
        name: 'Cyber Chrome',
        desc: 'Electric cobalt chassis & illuminated plasma bolts',
        free: false,
        accent: '#00F5E9',
        bgTop: '#030E2E',
        bgBottom: '#0C2D75',
        isLight: false,
      },
    ],
  },
  {
    id: 'candy',
    index: 5,
    name: 'Candy Crush',
    shortName: 'Candy',
    subtitle: 'Blast glossy 3D jewel sweets',
    accent: '#FF2EA6',
    maxLevel: 500,
    featuredBadge: 'HOT 500',
    cardBg: 'linear-gradient(135deg, rgba(255,46,166,0.42), rgba(212,56,255,0.28))',
    skins: [
      {
        id: 'candy_kingdom',
        name: 'Prism Jelly',
        desc: 'Ultra-glossy 3D jelly sweets & rainbow flares',
        free: true,
        accent: '#FF2EA6',
        bgTop: '#18052E',
        bgBottom: '#390C5E',
        isLight: false,
      },
      {
        id: 'candy_choco',
        name: 'Velvet Caramel',
        desc: 'Dark truffle grid & 24K caramel gems',
        free: false,
        accent: '#FFE600',
        bgTop: '#1F0E08',
        bgBottom: '#421C0E',
        isLight: false,
      },
      {
        id: 'candy_cobalt',
        name: 'Crystal Glaze',
        desc: 'Sapphire ice realm & diamond-cut candies',
        free: false,
        accent: '#00CCFF',
        bgTop: '#040F33',
        bgBottom: '#112D7D',
        isLight: false,
      },
    ],
  },
  {
    id: 'blocks',
    index: 6,
    name: 'Cube Blast',
    shortName: 'Cube Blast',
    subtitle: 'Drop 3D holo-cubes & shatter lines',
    accent: '#00CCFF',
    maxLevel: 1000,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(0,204,255,0.40), rgba(122,92,255,0.30))',
    skins: [
      {
        id: 'block_neon',
        name: 'Holo Matrix',
        desc: '3D beveled holo-cubes on deep space grid',
        free: true,
        accent: '#00CCFF',
        bgTop: '#04081E',
        bgBottom: '#0F1E59',
        isLight: false,
      },
      {
        id: 'block_wood',
        name: 'Amber Craft',
        desc: 'Carved walnut board & glossy golden 3D blocks',
        free: false,
        accent: '#FFE600',
        bgTop: '#211108',
        bgBottom: '#40210E',
        isLight: false,
      },
      {
        id: 'block_emerald',
        name: 'Emerald Reactor',
        desc: 'Cyber jade circuit grid & radioactive crystal cubes',
        free: false,
        accent: '#00FF9D',
        bgTop: '#031A13',
        bgBottom: '#0A3E2F',
        isLight: false,
      },
    ],
  },
  {
    id: 'flow',
    index: 7,
    name: 'Colour Link',
    shortName: 'Colour Link',
    subtitle: 'Link glowing neon plasma beams',
    accent: '#00F5E9',
    maxLevel: 1000,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(0,245,233,0.40), rgba(41,98,255,0.28))',
    skins: [
      {
        id: 'flow_cyber',
        name: 'Plasma Beams',
        desc: 'Luminous aurora conduits & 3D glowing nodes',
        free: true,
        accent: '#00F5E9',
        bgTop: '#040A1C',
        bgBottom: '#0D214A',
        isLight: false,
      },
      {
        id: 'flow_candy',
        name: 'Neon Ribbons',
        desc: 'Velvet dark grid & bright frosted prism streams',
        free: false,
        accent: '#FF2EA6',
        bgTop: '#1A062E',
        bgBottom: '#3B0D5E',
        isLight: false,
      },
      {
        id: 'flow_cobalt',
        name: 'Arc Reactor',
        desc: 'Sapphire circuit deck & high-voltage energy arcs',
        free: false,
        accent: '#2962FF',
        bgTop: '#030C2B',
        bgBottom: '#0E2873',
        isLight: false,
      },
    ],
  },
  {
    id: 'ludo',
    index: 8,
    name: 'Ludo Master',
    shortName: 'Ludo',
    subtitle: '4-Player championship 3D board & AI',
    accent: '#FF2EA6',
    maxLevel: 100,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(255,46,166,0.40), rgba(255,230,0,0.28))',
    skins: [
      {
        id: 'ludo_neon',
        name: 'Cyber Championship',
        desc: 'Obsidian neon arena & 3D jewel crown pawns',
        free: true,
        accent: '#FF2EA6',
        bgTop: '#05081A',
        bgBottom: '#190F45',
        isLight: false,
      },
      {
        id: 'ludo_classic',
        name: '24K Maharaja',
        desc: 'Carved rosewood arena & gilded crown pawns',
        free: false,
        accent: '#FFE600',
        bgTop: '#241209',
        bgBottom: '#472310',
        isLight: false,
      },
      {
        id: 'ludo_cobalt',
        name: 'Sapphire Crown',
        desc: 'Electric cobalt stadium & diamond-rimmed pawns',
        free: false,
        accent: '#00CCFF',
        bgTop: '#030C2B',
        bgBottom: '#0F2A75',
        isLight: false,
      },
    ],
  },
  {
    id: 'cube2048',
    index: 9,
    name: 'Cube 2048',
    shortName: 'Cube 2048',
    subtitle: 'Merge glowing 3D holo number cubes',
    accent: '#00FF9D',
    maxLevel: 1000,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(0,255,157,0.40), rgba(122,92,255,0.30))',
    skins: [
      {
        id: 'cube2048_cyber',
        name: 'Quantum Neon',
        desc: 'Cyber obsidian grid & luminous 3D number cubes',
        free: true,
        accent: '#00FF9D',
        bgTop: '#05081D',
        bgBottom: '#18114E',
        isLight: false,
      },
      {
        id: 'cube2048_gold',
        name: 'Imperial 24K',
        desc: 'Obsidian onyx vault & molten gold 3D blocks',
        free: false,
        accent: '#FFE600',
        bgTop: '#160D04',
        bgBottom: '#361D07',
        isLight: false,
      },
      {
        id: 'cube2048_cobalt',
        name: 'Cobalt Cryo',
        desc: 'Sapphire holo-deck & chrome beveled 3D cubes',
        free: false,
        accent: '#00CCFF',
        bgTop: '#030C2B',
        bgBottom: '#0E2C7A',
        isLight: false,
      },
    ],
  },
  {
    id: 'statewar',
    index: 10,
    name: 'State War',
    shortName: 'State War',
    subtitle: 'State.io 3D territory battle',
    accent: '#2962FF',
    maxLevel: 1000,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(41,98,255,0.48), rgba(0,245,233,0.30))',
    skins: [
      {
        id: 'statewar_cobalt',
        name: 'Sapphire Atlas',
        desc: 'Deep sapphire ocean & 3D illuminated territories',
        free: true,
        accent: '#00CCFF',
        bgTop: '#030A24',
        bgBottom: '#0C2563',
        isLight: false,
      },
      {
        id: 'statewar_royal',
        name: '24K Dominion',
        desc: 'Obsidian midnight globe & gilded royal borders',
        free: false,
        accent: '#FFE600',
        bgTop: '#0A071E',
        bgBottom: '#1F164A',
        isLight: false,
      },
      {
        id: 'statewar_crimson',
        name: 'Magma Rift',
        desc: 'Volcanic obsidian sea & glowing plasma coastlines',
        free: false,
        accent: '#FF1E56',
        bgTop: '#170414',
        bgBottom: '#38092E',
        isLight: false,
      },
    ],
  },
  {
    id: 'agario',
    index: 11,
    name: 'Agar.io',
    shortName: 'Agar.io',
    subtitle: 'Grow 3D bio-cells, split & rule the arena',
    accent: '#00FF9D',
    maxLevel: 1000,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(0,255,157,0.44), rgba(0,204,255,0.32))',
    skins: [
      {
        id: 'agario_bio',
        name: 'Bioluminescent Abyss',
        desc: 'Deep ocean bio-arena & glowing 3D membrane cells',
        free: true,
        accent: '#00FF9D',
        bgTop: '#030B1A',
        bgBottom: '#07273E',
        isLight: false,
      },
      {
        id: 'agario_galaxy',
        name: 'Supernova Cosmos',
        desc: 'Stardust vortex & ringed cosmic nebula cells',
        free: false,
        accent: '#D438FF',
        bgTop: '#07031A',
        bgBottom: '#1F0B4A',
        isLight: false,
      },
      {
        id: 'agario_cyber',
        name: 'Hyper Synthwave',
        desc: 'Neon laser grid & holographic plasma core cells',
        free: false,
        accent: '#FF2EA6',
        bgTop: '#130422',
        bgBottom: '#330A4D',
        isLight: false,
      },
    ],
  },
  {
    id: 'gunblaster',
    index: 12,
    name: 'Gun Blaster',
    shortName: 'Gun Blaster',
    subtitle: 'Blast 3D crates, unlock power ammo & clear missions',
    accent: '#FF6B00',
    maxLevel: 1000,
    featuredBadge: 'NEW GAME',
    cardBg: 'linear-gradient(135deg, rgba(255,107,0,0.48), rgba(255,30,86,0.34))',
    skins: [
      {
        id: 'gun_neon',
        name: 'Cyber Striker',
        desc: 'Obsidian firing range & neon orange pulse rifle',
        free: true,
        accent: '#FF6B00',
        bgTop: '#07061C',
        bgBottom: '#260C2E',
        isLight: false,
      },
      {
        id: 'gun_gold',
        name: '24K Tactical',
        desc: 'Gilded command bunker & golden tracer rounds',
        free: false,
        accent: '#FFE600',
        bgTop: '#160C04',
        bgBottom: '#361E08',
        isLight: false,
      },
      {
        id: 'gun_plasma',
        name: 'Plasma Titan',
        desc: 'Hyper cobalt hangar & twin cyan plasma cannon',
        free: false,
        accent: '#00F5E9',
        bgTop: '#030C2B',
        bgBottom: '#0B2E66',
        isLight: false,
      },
    ],
  },
];

export function getModeById(modeId) {
  return GAME_MODES.find((m) => m.id === modeId) || GAME_MODES[0];
}

export function getMaxLevelForMode(modeId) {
  const mode = getModeById(modeId);
  return mode.maxLevel || MAX_LEVEL;
}

export function getSkinById(modeId, skinId) {
  const mode = getModeById(modeId);
  return mode.skins.find((s) => s.id === skinId) || mode.skins[0];
}
