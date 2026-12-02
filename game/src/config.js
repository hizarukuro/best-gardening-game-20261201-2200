// Moonroot — configuration: the crops, the seasons, the terrace layout.
// Everything the other modules agree on lives here: what can be planted,
// what a season rewards, and where the beds and panels sit on screen.

export const VIEW = { width: 1280, height: 800 };

export const GOAL_COINS = 150;
export const SEASON_NIGHTS = 12;
export const START_COINS = 20;

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

// Bed geometry on the terrace (see render.js for the drawing).
export const BED_X0 = 104;
export const BED_Y0 = 206;
export const BED_W = 250;
export const BED_H = 128;
export const BED_GAP_X = 24;
export const BED_GAP_Y = 26;

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: BED_X0 + col * (BED_W + BED_GAP_X),
    y: BED_Y0 + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

// The three moon-crops. nights: nights of watered growth to maturity.
// thirst: soil moisture a growing crop drinks each dawn. price: dawn sale
// price in coins (doubled in the season that features the crop).
export const CROPS = {
  moonmint: {
    id: 'moonmint',
    name: 'Moonmint',
    nights: 2,
    thirst: 55,
    seedCost: 3,
    price: 7,
    seedStart: 4,
    leaf: '#37d99a',
    deep: '#1d7a54',
    glow: '#9ff5d2',
    blurb: 'thirsty',
  },
  duskberry: {
    id: 'duskberry',
    name: 'Duskberry',
    nights: 3,
    thirst: 40,
    seedCost: 5,
    price: 15,
    seedStart: 3,
    leaf: '#7a5fd0',
    deep: '#46307e',
    glow: '#c4a8ff',
    blurb: 'steady',
  },
  stargourd: {
    id: 'stargourd',
    name: 'Star Gourd',
    nights: 5,
    thirst: 25,
    seedCost: 8,
    price: 34,
    seedStart: 2,
    leaf: '#d9a83f',
    deep: '#7e5c1d',
    glow: '#ffe08a',
    blurb: 'sips',
  },
};
export const CROP_ORDER = ['moonmint', 'duskberry', 'stargourd'];

// The season is twelve nights in three bands of four. Each band doubles
// the dawn price of one featured crop and gifts a seed of it each dawn,
// so what to plant now against what the coming band rewards is the game.
export const SEASONS = [
  { name: 'Bloomtide', first: 1, last: 4, featured: 'duskberry', band: '#6e3350' },
  { name: 'Starfall', first: 5, last: 8, featured: 'stargourd', band: '#2e3a6e' },
  { name: 'Frostmoon', first: 9, last: 12, featured: 'moonmint', band: '#2c5566' },
];

export function seasonOf(night) {
  for (const season of SEASONS) {
    if (night >= season.first && night <= season.last) return season;
  }
  return SEASONS[SEASONS.length - 1];
}

// The moon waxes across the season toward the Full Moon Feast on night 12.
const PHASE_NAMES = [
  'New Moon', 'Waxing Crescent', 'Waxing Crescent', 'First Quarter',
  'First Quarter', 'Waxing Gibbous', 'Waxing Gibbous', 'Waxing Gibbous',
  'Full Moon', 'Full Moon', 'Full Moon', 'Full Moon Feast',
];
export function moonPhase(night) {
  const clamped = Math.min(Math.max(night, 1), SEASON_NIGHTS);
  return { name: PHASE_NAMES[clamped - 1], lit: clamped / SEASON_NIGHTS };
}

// Growth stages every crop passes through, by name and by drawing index.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Budding', 'Mature'];
