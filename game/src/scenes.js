// Moonroot — the screenshot scenes behind ?shot=title|cover|harvest|end.
// Each one builds a real garden with the game's own state functions and
// places real crops at real stages, so the frame is what honest play
// produces; only the clock is frozen, so the still can be taken exactly.

import { bedRect } from './config.js';
import { createGarden } from './state.js';

function setBed(state, index, crop, progress, moisture, dryNights = 0) {
  const bed = state.beds[index];
  bed.crop = crop;
  bed.progress = progress;
  bed.moisture = moisture;
  bed.dryNights = dryNights;
}

function placeGardener(state, bedIndex, action, actionT) {
  const r = bedRect(bedIndex);
  state.gardener.x = r.x + r.w / 2 - (action === 'harvest' ? 78 : 46);
  state.gardener.y = r.y + r.h + 34;
  state.gardener.action = action;
  state.gardener.actionT = actionT;
  state.gardener.targetBed = -1;
}

export function stageScene(name) {
  const state = createGarden();
  state.frozen = true;
  state.frame = 400;

  if (name === 'title') {
    setBed(state, 1, 'moonmint', 1, 70);
    setBed(state, 2, 'duskberry', 2, 60);
    setBed(state, 5, 'stargourd', 1, 80);
    setBed(state, 6, 'moonmint', 2, 55);
    state.gardener.x = 640;
    state.gardener.y = 700;
    state.screen = 'title';
    return state;
  }

  if (name === 'cover') {
    // Night 6, Starfall: a garden mid-stride — every stage on the terrace,
    // one golden gourd ripe, and the gardener mid-pour over a dry bed.
    state.screen = 'play';
    state.night = 6;
    state.coins = 86;
    state.seeds = { moonmint: 2, duskberry: 1, stargourd: 2 };
    state.basket = { moonmint: 2, duskberry: 0, stargourd: 1 };
    state.hand = { tool: 'can', crop: 'duskberry' };
    setBed(state, 0, 'duskberry', 3, 62);
    setBed(state, 1, 'moonmint', 1, 74);
    setBed(state, 2, 'stargourd', 2, 48);
    setBed(state, 4, 'moonmint', 2, 66);
    setBed(state, 5, 'moonmint', 0, 100);
    setBed(state, 6, 'duskberry', 1, 58);
    setBed(state, 7, 'stargourd', 5, 44);
    setBed(state, 9, 'duskberry', 2, 70);
    setBed(state, 10, 'moonmint', 1, 8, 1);
    setBed(state, 11, 'stargourd', 3, 52);
    placeGardener(state, 5, 'water', 0.55);
    state.message = 'Watered deep. It will grow by dawn.';
    state.messageT = 150;
    state.stats = { planted: 11, watered: 14, harvested: 3, earned: 66 };
    return state;
  }

  if (name === 'harvest') {
    // Night 8: harvest hour — ripe crops waiting, the basket filling.
    state.screen = 'play';
    state.night = 8;
    state.coins = 118;
    state.seeds = { moonmint: 1, duskberry: 2, stargourd: 1 };
    state.basket = { moonmint: 3, duskberry: 2, stargourd: 1 };
    state.hand = { tool: 'glove', crop: 'moonmint' };
    setBed(state, 0, 'moonmint', 2, 58);
    setBed(state, 1, 'stargourd', 5, 40);
    setBed(state, 3, 'duskberry', 3, 64);
    setBed(state, 4, 'duskberry', 2, 72);
    setBed(state, 6, 'duskberry', 3, 68);
    setBed(state, 7, 'moonmint', 1, 50);
    setBed(state, 9, 'stargourd', 4, 36);
    setBed(state, 10, 'moonmint', 2, 60);
    setBed(state, 11, 'duskberry', 1, 78);
    placeGardener(state, 6, 'harvest', 0.5);
    state.message = 'Harvested Duskberry — it sells at dawn.';
    state.messageT = 150;
    state.stats = { planted: 14, watered: 19, harvested: 6, earned: 98 };
    return state;
  }

  // end: the season is over and the goal was met — a garden in full bloom.
  state.screen = 'end';
  state.night = 12;
  state.coins = 164;
  state.seeds = { moonmint: 3, duskberry: 1, stargourd: 1 };
  state.basket = { moonmint: 0, duskberry: 0, stargourd: 0 };
  setBed(state, 0, 'moonmint', 2, 70);
  setBed(state, 1, 'duskberry', 3, 62);
  setBed(state, 2, 'stargourd', 5, 55);
  setBed(state, 3, 'moonmint', 2, 74);
  setBed(state, 4, 'duskberry', 3, 66);
  setBed(state, 5, 'stargourd', 5, 48);
  setBed(state, 6, 'moonmint', 2, 71);
  setBed(state, 7, 'duskberry', 3, 59);
  setBed(state, 8, 'stargourd', 5, 52);
  setBed(state, 9, 'moonmint', 2, 77);
  setBed(state, 10, 'duskberry', 3, 63);
  setBed(state, 11, 'stargourd', 5, 57);
  state.gardener.x = 640;
  state.gardener.y = 700;
  state.stats = { planted: 23, watered: 31, harvested: 21, earned: 214 };
  return state;
}
