// Moonroot — pointer and keyboard input: turning clicks on beds, seed
// cards, tool buttons and the sleep button into game actions, and the
// gardener's walk to whichever bed was clicked.

import { BED_COUNT, CROP_ORDER, bedRect } from './config.js';
import { LAYOUT } from './render.js';
import { buySeed, selectSeed, selectTool, sleepTillDawn, useBed } from './state.js';
import { soundFor, unlockAudio } from './audio.js';

export function bedAt(x, y) {
  for (let i = 0; i < BED_COUNT; i += 1) {
    const r = bedRect(i);
    if (x >= r.x - 5 && x <= r.x + r.w + 5 && y >= r.y - 5 && y <= r.y + r.h + 5) return i;
  }
  return -1;
}

function cardAt(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const cx = LAYOUT.pouch.x + 12 + i * (LAYOUT.cardW + LAYOUT.cardGap);
    if (x >= cx && x <= cx + LAYOUT.cardW && y >= LAYOUT.cardY && y <= LAYOUT.cardY + LAYOUT.cardH) {
      const inBuy = x >= cx + LAYOUT.cardW - 64 && y >= LAYOUT.cardY + LAYOUT.cardH - LAYOUT.buyZoneH - 4;
      return { crop: CROP_ORDER[i], buy: inBuy };
    }
  }
  return null;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Send the gardener to a bed and have her mime the action there. */
export function sendGardener(state, bedIndex, action) {
  const r = bedRect(bedIndex);
  state.gardener.targetBed = bedIndex;
  state.gardener.pending = action;
  state.gardener.destX = r.x + r.w / 2 - 46;
  state.gardener.destY = r.y + r.h + 34;
}

export function burst(state, bedIndex, kind) {
  const r = bedRect(bedIndex);
  const colors = { plant: '#9ff5d2', water: '#7cc4ff', harvest: '#ffe08a' };
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    state.particles.push({
      x: r.x + r.w / 2 + Math.cos(a) * 18,
      y: r.y + r.h - 44 + Math.sin(a) * 10,
      vx: Math.cos(a) * (0.4 + (i % 5) * 0.22),
      vy: -0.6 - (i % 4) * 0.3,
      life: 1,
      decay: 0.022 + (i % 3) * 0.008,
      r: 2 + (i % 3),
      color: colors[kind] || '#ffffff',
    });
  }
}

function clickBed(state, bedIndex) {
  const action = useBed(state, bedIndex);
  if (action) {
    sendGardener(state, bedIndex, action);
    burst(state, bedIndex, action);
    soundFor(action);
  } else {
    soundFor('error');
  }
}

export function handleClick(state, x, y, restart) {
  unlockAudio();
  if (state.screen === 'title') { state.screen = 'play'; return; }
  if (state.screen === 'summary') { state.screen = 'play'; return; }
  if (state.screen === 'end') { restart(); return; }
  if (state.screen !== 'play') return;

  const bed = bedAt(x, y);
  if (bed >= 0) { clickBed(state, bed); return; }

  const card = cardAt(x, y);
  if (card) {
    if (card.buy) { if (buySeed(state, card.crop)) soundFor('coin'); else soundFor('error'); }
    else selectSeed(state, card.crop);
    return;
  }
  if (inRect(x, y, { x: 606, y: 752, w: 96, h: 26 })) { selectTool(state, 'glove'); return; }
  if (inRect(x, y, { x: 712, y: 752, w: 96, h: 26 })) { selectTool(state, 'can'); return; }
  if (inRect(x, y, LAYOUT.sleepButton)) {
    sleepTillDawn(state);
    soundFor('coin');
  }
}

export function handleKey(state, key, restart) {
  unlockAudio();
  if (state.screen === 'title') { state.screen = 'play'; return; }
  if (state.screen === 'summary' && (key === ' ' || key === 'Enter')) { state.screen = 'play'; return; }
  if (state.screen === 'end' && (key === 'r' || key === 'R')) { restart(); return; }
  if (state.screen !== 'play') return;
  if (key === '1') selectSeed(state, CROP_ORDER[0]);
  else if (key === '2') selectSeed(state, CROP_ORDER[1]);
  else if (key === '3') selectSeed(state, CROP_ORDER[2]);
  else if (key === 'w' || key === 'W') selectTool(state, 'can');
  else if (key === 'g' || key === 'G' || key === 'h' || key === 'H') selectTool(state, 'glove');
  else if (key === 'b' || key === 'B') { if (buySeed(state, state.hand.crop)) soundFor('coin'); }
  else if (key === ' ' || key === 'Enter') { sleepTillDawn(state); soundFor('coin'); }
}
