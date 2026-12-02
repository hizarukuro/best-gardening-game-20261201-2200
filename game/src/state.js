// Moonroot — the garden's state and its rules: planting, watering,
// harvesting, buying seed, and what happens when the gardener sleeps
// till dawn (growth, thirst, wilting, the dawn sale, the season's gift).

import {
  BED_COUNT, CROPS, CROP_ORDER, GOAL_COINS, SEASON_NIGHTS,
  START_COINS, seasonOf,
} from './config.js';

export function createGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    beds.push({ crop: null, progress: 0, moisture: 40, dryNights: 0 });
  }
  const seeds = {};
  const basket = {};
  for (const id of CROP_ORDER) {
    seeds[id] = CROPS[id].seedStart;
    basket[id] = 0;
  }
  return {
    screen: 'title', // title | play | summary | end
    night: 1,
    coins: START_COINS,
    seeds,
    basket,
    beds,
    hand: { tool: 'glove', crop: 'moonmint' }, // glove | can | seed
    gardener: { x: 640, y: 700, destX: 640, destY: 700, targetBed: -1, action: null, actionT: 0, pending: null },
    particles: [],
    message: '',
    messageT: 0,
    summary: null,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0 },
    frame: 0,
    frozen: false,
  };
}

/** Drawing stage of a bed: -1 empty, 0 seed, 1 sprout, 2 budding, 3 mature. */
export function stageOf(bed) {
  if (!bed.crop) return -1;
  const crop = CROPS[bed.crop];
  if (bed.progress >= crop.nights) return 3;
  if (bed.progress === 0) return 0;
  return bed.progress * 2 >= crop.nights ? 2 : 1;
}

export function isMature(bed) {
  return stageOf(bed) === 3;
}

function say(state, text) {
  state.message = text;
  state.messageT = 150;
}

export function selectSeed(state, cropId) {
  state.hand = { tool: 'seed', crop: cropId };
}

export function selectTool(state, tool) {
  state.hand = { tool, crop: state.hand.crop };
}

export function plantCrop(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const cropId = state.hand.crop;
  if (bed.crop) { say(state, 'That bed is taken — pick an empty one.'); return false; }
  if (state.seeds[cropId] <= 0) { say(state, `No ${CROPS[cropId].name} seed left — buy one below.`); return false; }
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.progress = 0;
  bed.dryNights = 0;
  state.stats.planted += 1;
  say(state, `Planted ${CROPS[cropId].name}. It wakes thirsty — water it tonight.`);
  return true;
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.moisture >= 95) { say(state, 'That soil is already soaked through.'); return false; }
  bed.moisture = 100;
  bed.dryNights = 0;
  state.stats.watered += 1;
  say(state, bed.crop ? 'Watered deep. It will grow by dawn.' : 'Watered the empty soil — it keeps till planting.');
  return true;
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) { say(state, 'Nothing grows there yet. Plant a seed first.'); return false; }
  if (!isMature(bed)) {
    const left = CROPS[bed.crop].nights - bed.progress;
    say(state, `Not ripe yet — ${left} more watered night${left === 1 ? '' : 's'}.`);
    return false;
  }
  state.basket[bed.crop] += 1;
  state.stats.harvested += 1;
  say(state, `Harvested ${CROPS[bed.crop].name} — it sells at dawn.`);
  bed.crop = null;
  bed.progress = 0;
  bed.dryNights = 0;
  bed.moisture = Math.floor(bed.moisture / 2);
  return true;
}

/** Clicking a bed applies whatever is in hand. Returns the action name. */
export function useBed(state, bedIndex) {
  if (state.hand.tool === 'seed') return plantCrop(state, bedIndex) ? 'plant' : null;
  if (state.hand.tool === 'can') return waterBed(state, bedIndex) ? 'water' : null;
  return harvestBed(state, bedIndex) ? 'harvest' : null;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) { say(state, `A ${crop.name} seed costs ${crop.seedCost} coins.`); return false; }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Bought one ${crop.name} seed.`);
  return true;
}

/** What the basket in hand would fetch at dawn, tonight's prices. */
export function basketValue(state) {
  const season = seasonOf(state.night);
  let total = 0;
  for (const id of CROP_ORDER) {
    const each = CROPS[id].price * (season.featured === id ? 2 : 1);
    total += each * state.basket[id];
  }
  return total;
}

/**
 * Sleep till dawn: the basket sells at the ending night's prices, watered
 * crops grow one night and drink, dry crops stall and then wilt back,
 * soil dries a little everywhere, and the new season band gifts a seed.
 */
export function sleepTillDawn(state) {
  const season = seasonOf(state.night);
  const report = { sold: 0, coins: 0, grew: 0, wilted: 0, gift: null, nightEnded: state.night };

  for (const id of CROP_ORDER) {
    const n = state.basket[id];
    if (n > 0) {
      const each = CROPS[id].price * (season.featured === id ? 2 : 1);
      report.coins += each * n;
      report.sold += n;
    }
    state.basket[id] = 0;
  }
  state.coins += report.coins;
  state.stats.earned += report.coins;

  for (const bed of state.beds) {
    if (!bed.crop) { bed.moisture = Math.max(0, bed.moisture - 10); continue; }
    const crop = CROPS[bed.crop];
    if (bed.moisture >= 30) {
      if (bed.progress < crop.nights) { bed.progress += 1; report.grew += 1; }
      bed.moisture = Math.max(0, bed.moisture - crop.thirst);
      bed.dryNights = 0;
    } else {
      bed.dryNights += 1;
      if (bed.dryNights >= 2 && bed.progress > 0) {
        bed.progress -= 1;
        bed.dryNights = 1;
        report.wilted += 1;
      }
    }
    bed.moisture = Math.max(0, bed.moisture - 10);
  }

  state.night += 1;
  state.summary = report;
  if (state.night > SEASON_NIGHTS) {
    state.screen = 'end';
  } else {
    const next = seasonOf(state.night);
    state.seeds[next.featured] += 1;
    report.gift = next.featured;
    state.screen = 'summary';
  }
  return report;
}

export function seasonWon(state) {
  return state.coins >= GOAL_COINS;
}
