// Moonroot — everything the canvas shows: the night sky and its moon, the
// stone terrace and its twelve beds, each crop drawn recognisably at every
// growth stage, the gardener with whatever is in her hand, and the HUD —
// one fixed anatomy in every state: night top-left, the season calendar
// top-centre, coins top-right, seed pouch bottom-left, the hand bottom-
// centre, the harvest basket and the sleep button bottom-right.

import {
  BED_H, BED_W, CROPS, CROP_ORDER, GOAL_COINS, SEASON_NIGHTS, SEASONS,
  STAGE_NAMES, VIEW, bedRect, moonPhase, seasonOf,
} from './config.js';
import { scatter } from './random.js';
import { basketValue, isMature, stageOf } from './state.js';

// Rectangles the input module hit-tests; one source for both modules.
export const LAYOUT = {
  nightPanel: { x: 14, y: 12, w: 252, h: 64 },
  calendar: { x: 282, y: 12, cell: 54, gap: 5, h: 46 },
  coinsPanel: { x: 1002, y: 12, w: 264, h: 64 },
  pouch: { x: 14, y: 688, w: 560, h: 100 },
  cardW: 176, cardGap: 10, cardY: 712, cardH: 72,
  handPanel: { x: 590, y: 688, w: 250, h: 100 },
  basketPanel: { x: 856, y: 688, w: 410, h: 100 },
  sleepButton: { x: 1096, y: 706, w: 156, h: 64 },
  buyZoneH: 22,
};

const STARS = scatter(1234, 130, 0, 84, VIEW.width, 110);
const FLIES = scatter(777, 24, 60, 220, VIEW.width - 120, 420);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(9, 13, 29, 0.86)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#7787c4';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 600, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, 210);
  grad.addColorStop(0, '#0d1230');
  grad.addColorStop(1, '#27335f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, 210);
  for (const s of STARS) {
    const tw = 0.55 + 0.45 * Math.sin(state.frame * 0.03 + s.p);
    ctx.fillStyle = `rgba(230, 238, 255, ${0.75 * tw})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The moon, waxing with the season, and two slow clouds across it.
  const phase = moonPhase(state.night);
  const mx = 640; const my = 128; const mr = 30;
  const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.1);
  glow.addColorStop(0, 'rgba(240, 244, 210, 0.35)');
  glow.addColorStop(1, 'rgba(240, 244, 210, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.fillStyle = '#eef0d2';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  // The shadow disc slides away as the season waxes: at lit 1 it has left
  // the moon entirely (a true full moon), at lit 0 it covers it whole.
  // It is clipped to the moon's disc, so it never spills into the sky.
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#131a3d';
  const shadeX = phase.lit * mr * 2.1;
  ctx.beginPath(); ctx.arc(mx - shadeX, my, mr * 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(38, 48, 92, 0.75)';
  for (const c of [{ dx: -420, s: 1.2 }, { dx: 300, s: 0.9 }]) {
    const cx = ((c.dx + state.frame * 0.11 * c.s) % (VIEW.width + 320)) - 160;
    ctx.beginPath();
    ctx.ellipse(cx, 108 + c.s * 22, 74 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * c.s, 100 + c.s * 22, 48 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTerrace(ctx) {
  ctx.fillStyle = '#232038';
  ctx.fillRect(0, 190, VIEW.width, 486);
  ctx.fillStyle = '#2b2547';
  for (let y = 226; y < 676; y += 56) ctx.fillRect(0, y, VIEW.width, 3);
  for (let x = 40; x < VIEW.width; x += 92) ctx.fillRect(x, 190, 3, 486);
  ctx.fillStyle = '#1a1730';
  ctx.fillRect(0, 676, VIEW.width, 12);
}

function soilColor(moisture) {
  const t = moisture / 100;
  const r = Math.round(107 + (52 - 107) * t);
  const g = Math.round(74 + (36 - 74) * t);
  const b = Math.round(51 + (22 - 51) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function drawCrop(ctx, bed, cx, soilY, frame) {
  const crop = CROPS[bed.crop];
  const stage = stageOf(bed);
  const wilted = bed.dryNights >= 1 && bed.moisture < 30;
  const leaf = wilted ? '#6f7a63' : crop.leaf;
  const deep = wilted ? '#4c5546' : crop.deep;
  const sway = Math.sin(frame * 0.04 + cx * 0.05) * (stage >= 2 ? 2.2 : 1);
  ctx.save();
  ctx.translate(cx, soilY);
  ctx.scale(1.45, 1.45);
  if (stage === 0) {
    ctx.fillStyle = '#2e2015';
    ctx.beginPath(); ctx.ellipse(0, 2, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -12, sway * 1.6, -17); ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.ellipse(sway * 1.6 - 4, -16, 6, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sway * 1.6 + 4, -16, 6, 3, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = deep; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(sway, -18, sway * 1.4, -30); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, a] of [[-11, -22, -0.7], [10, -27, 0.7], [-4, -33, -0.2]]) {
      ctx.beginPath(); ctx.ellipse(sway + dx, dy, 11, 5, a, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 2) {
    ctx.strokeStyle = deep; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(sway, -26, sway * 1.3, -44); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rx] of [[-17, -26, 15], [15, -32, 14], [-8, -42, 13], [9, -46, 12]]) {
      ctx.beginPath(); ctx.ellipse(sway + dx, dy, rx, 7, dx * 0.03, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.glow;
    for (const [dx, dy] of [[-7, -40], [8, -48], [0, -30]]) {
      ctx.beginPath(); ctx.arc(sway + dx, dy, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Mature: a full plant, and the crop itself, glowing and gently pulsing.
    const pulse = 1 + 0.05 * Math.sin(frame * 0.08 + cx);
    ctx.strokeStyle = deep; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(sway, -30, sway * 1.3, -52); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rx] of [[-22, -30, 17], [20, -36, 16], [-12, -48, 15], [13, -54, 14], [0, -60, 13]]) {
      ctx.beginPath(); ctx.ellipse(sway + dx, dy, rx, 8, dx * 0.03, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save();
    ctx.translate(sway, -38);
    ctx.scale(pulse, pulse);
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    halo.addColorStop(0, crop.glow + 'cc');
    halo.addColorStop(1, crop.glow + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(-32, -32, 64, 64);
    if (bed.crop === 'moonmint') {
      ctx.fillStyle = crop.glow;
      for (const [dx, dy] of [[-10, -6], [9, -10], [0, 4], [-4, -16], [12, 2]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (bed.crop === 'duskberry') {
      ctx.fillStyle = '#8a63e8';
      for (const [dx, dy] of [[-11, -4], [10, -8], [-2, 6], [4, -16], [-13, 6]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c4a8ff';
        ctx.beginPath(); ctx.arc(dx - 2, dy - 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a63e8';
      }
    } else {
      ctx.fillStyle = '#f2b63c';
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 12, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      const cxp = 3; const cyp = -6;
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const a2 = a + Math.PI / 5;
        ctx.lineTo(cxp + Math.cos(a) * 6.5, cyp + Math.sin(a) * 6.5);
        ctx.lineTo(cxp + Math.cos(a2) * 2.8, cyp + Math.sin(a2) * 2.8);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawBed(ctx, state, index) {
  const bed = state.beds[index];
  const r = bedRect(index);
  ctx.fillStyle = '#4c4568';
  rr(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 12); ctx.fill();
  ctx.fillStyle = '#655d85';
  rr(ctx, r.x - 5, r.y - 5, r.w + 10, 12, 6); ctx.fill();
  ctx.fillStyle = soilColor(bed.moisture);
  rr(ctx, r.x + 5, r.y + 8, r.w - 10, r.h - 30, 8); ctx.fill();

  if (bed.crop) drawCrop(ctx, bed, r.x + r.w / 2, r.y + r.h - 38, state.frame);
  else {
    ctx.strokeStyle = 'rgba(240, 240, 255, 0.20)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    rr(ctx, r.x + 62, r.y + 34, r.w - 124, r.h - 76, 8); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Soil moisture: three droplet pips, bottom-left of the bed.
  for (let i = 0; i < 3; i += 1) {
    const filled = bed.moisture > i * 33;
    ctx.fillStyle = filled ? '#57b6ff' : 'rgba(120, 140, 180, 0.35)';
    const px = r.x + 14 + i * 13;
    const py = r.y + r.h - 13;
    ctx.beginPath();
    ctx.moveTo(px, py - 6);
    ctx.quadraticCurveTo(px + 5, py + 2, px, py + 5);
    ctx.quadraticCurveTo(px - 5, py + 2, px, py - 6);
    ctx.fill();
  }
  // Crop label chip, bottom-right: name and stage, or the empty-bed word.
  const label = bed.crop ? `${CROPS[bed.crop].name} · ${STAGE_NAMES[stageOf(bed)]}` : 'Empty bed';
  ctx.font = '600 13px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(9, 13, 29, 0.78)';
  rr(ctx, r.x + r.w - w - 6, r.y + r.h - 22, w, 18, 5); ctx.fill();
  text(ctx, label, r.x + r.w - w + 1, r.y + r.h - 8, 13, bed.crop ? '#dfe6ff' : '#9aa5c9', 'left', 600);

  if (bed.crop && isMature(bed)) {
    const pulse = 0.72 + 0.28 * Math.sin(state.frame * 0.1 + index);
    ctx.fillStyle = `rgba(242, 182, 60, ${pulse})`;
    rr(ctx, r.x + r.w - 66, r.y + 8, 58, 19, 6); ctx.fill();
    text(ctx, 'READY', r.x + r.w - 37, r.y + 22, 12, '#23180a', 'center', 800);
  }
  if (bed.crop && bed.dryNights >= 1 && bed.moisture < 30) {
    ctx.fillStyle = '#e86a5e';
    rr(ctx, r.x + 8, r.y + 8, 66, 19, 6); ctx.fill();
    text(ctx, 'THIRSTY', r.x + 41, r.y + 22, 12, '#2b0d0a', 'center', 800);
  }
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const acting = g.action !== null;
  const bob = acting ? 0 : Math.sin(state.frame * 0.06) * 1.6;
  const x = g.x; const y = g.y + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.32, 1.32);
  ctx.translate(-x, -y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath(); ctx.ellipse(x, g.y + 6, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Lantern glow first, so the body sits inside it.
  const glow = ctx.createRadialGradient(x + 26, y - 34, 2, x + 26, y - 34, 52);
  glow.addColorStop(0, 'rgba(255, 196, 86, 0.5)');
  glow.addColorStop(1, 'rgba(255, 196, 86, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 30, y - 90, 112, 112);
  // Cloak and hood.
  ctx.fillStyle = '#4a3566';
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 4);
  ctx.quadraticCurveTo(x - 19, y - 34, x, -44 + y);
  ctx.quadraticCurveTo(x + 19, y - 34, x + 17, y + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4480';
  ctx.beginPath(); ctx.arc(x, y - 42, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 40, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1d3d';
  ctx.beginPath(); ctx.arc(x - 3.4, y - 40, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3.4, y - 40, 1.4, 0, Math.PI * 2); ctx.fill();
  // Lantern in the left hand.
  ctx.fillStyle = '#2c2438';
  rr(ctx, x + 20, y - 40, 11, 14, 3); ctx.fill();
  ctx.fillStyle = '#ffc456';
  ctx.beginPath(); ctx.arc(x + 25.5, y - 33, 4, 0, Math.PI * 2); ctx.fill();

  if (acting && g.action === 'water') {
    // The watering can, held up over the bed's front edge: a silver body
    // with a handle and a down-pointing spout, and a near-vertical stream
    // of droplets falling from the spout tip onto the soil, splashing there.
    const t = g.actionT;
    const dip = Math.sin(Math.min(t, 1) * Math.PI) * 3;
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 6, y - 34); ctx.lineTo(x - 18, y - 56 + dip); ctx.stroke();
    ctx.save();
    ctx.translate(x - 30, y - 62 + dip);
    ctx.rotate(-0.16);
    ctx.fillStyle = '#c3cedf';
    rr(ctx, -17, -11, 34, 22, 5); ctx.fill();
    ctx.strokeStyle = '#7e8ca6'; ctx.lineWidth = 2;
    rr(ctx, -17, -11, 34, 22, 5); ctx.stroke();
    ctx.strokeStyle = '#c3cedf'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-15, 4); ctx.lineTo(-26, 13); ctx.stroke();
    ctx.beginPath(); ctx.arc(6, -13, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#7cc4ff';
    ctx.beginPath(); ctx.arc(-27, 15, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#8fd0ff';
    for (let i = 0; i <= 6; i += 1) {
      const p = i / 6;
      const dx = x - 58 - p * 3;
      const dy = y - 44 + dip + p * p * 11;
      ctx.beginPath(); ctx.arc(dx, dy, 2.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(160, 210, 255, 0.9)';
    ctx.lineWidth = 2;
    for (const s of [0, 6, 12]) {
      ctx.beginPath(); ctx.ellipse(x - 62, y - 31, 4 + s * 0.55, 1.8 + s * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (acting && g.action === 'plant') {
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 8, y - 30); ctx.lineTo(x - 20, y - 48); ctx.stroke();
    ctx.fillStyle = '#9ff5d2';
    for (const [dx, dy] of [[-22, -52], [-17, -58], [-27, -60]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy + g.actionT * 9, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (acting && g.action === 'harvest') {
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 6, y - 32); ctx.lineTo(x + 30, y - 76); ctx.stroke();
    ctx.fillStyle = '#ffe08a';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + state.frame * 0.05;
      const px = x + 44 + Math.cos(a) * (10 + g.actionT * 10);
      const py = y - 92 + Math.sin(a) * (8 + g.actionT * 8);
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const f of FLIES) {
    const fx = f.x + Math.sin(state.frame * 0.012 + f.p) * 16;
    const fy = f.y + Math.cos(state.frame * 0.017 + f.p * 1.7) * 10;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.frame * 0.03 + f.p * 3));
    ctx.fillStyle = `rgba(255, 230, 140, ${0.75 * tw})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of state.particles) {
    const life = Math.max(p.life, 0);
    ctx.fillStyle = p.color + Math.round(life * 255).toString(16).padStart(2, '0');
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCalendar(ctx, state) {
  const { x, y, cell, gap } = LAYOUT.calendar;
  for (let n = 1; n <= SEASON_NIGHTS; n += 1) {
    const season = seasonOf(n);
    const cx = x + (n - 1) * (cell + gap);
    ctx.fillStyle = season.band;
    rr(ctx, cx, y, cell, LAYOUT.calendar.h, 7); ctx.fill();
    if (n === state.night) {
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 3;
      rr(ctx, cx, y, cell, LAYOUT.calendar.h, 7); ctx.stroke();
    }
    text(ctx, String(n), cx + cell / 2, y + 21, 15, '#ffffff', 'center', 800);
    text(ctx, n === 1 || n === 5 || n === 9 ? season.name.toUpperCase() : '·', cx + cell / 2, y + 38, 8, '#cfd8ff', 'center', 700);
  }
  const season = seasonOf(state.night);
  text(ctx, `Season calendar — ${season.name}: ${CROPS[season.featured].name} sells ×2`, x + 2, y + 62, 12.5, '#aebadd', 'left', 600);
}

function drawHud(ctx, state) {
  const season = seasonOf(state.night);
  const phase = moonPhase(state.night);
  // Top-left: the night.
  panel(ctx, LAYOUT.nightPanel.x, LAYOUT.nightPanel.y, LAYOUT.nightPanel.w, LAYOUT.nightPanel.h);
  text(ctx, `NIGHT ${state.night} / ${SEASON_NIGHTS}`, 30, 40, 21, '#ffffff', 'left', 800);
  text(ctx, `${season.name} · ${phase.name}`, 30, 62, 13.5, '#aebadd', 'left', 600);
  // Top-centre: the season calendar.
  drawCalendar(ctx, state);
  // Top-right: coins and the goal.
  panel(ctx, LAYOUT.coinsPanel.x, LAYOUT.coinsPanel.y, LAYOUT.coinsPanel.w, LAYOUT.coinsPanel.h);
  text(ctx, `COINS ${state.coins}`, 1022, 40, 21, '#ffd75e', 'left', 800);
  text(ctx, `Goal ${GOAL_COINS}`, 1246, 40, 14, '#aebadd', 'right', 700);
  ctx.fillStyle = '#39406b';
  rr(ctx, 1022, 50, 224, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  rr(ctx, 1022, 50, Math.min(224, (224 * state.coins) / GOAL_COINS), 10, 5); ctx.fill();

  // Bottom-left: the seed pouch.
  panel(ctx, LAYOUT.pouch.x, LAYOUT.pouch.y, LAYOUT.pouch.w, LAYOUT.pouch.h);
  text(ctx, 'SEED POUCH — click a card, then a bed', 28, 706, 12.5, '#aebadd', 'left', 700);
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const cx = LAYOUT.pouch.x + 12 + i * (LAYOUT.cardW + LAYOUT.cardGap);
    const cy = LAYOUT.cardY;
    ctx.fillStyle = 'rgba(38, 46, 84, 0.9)';
    rr(ctx, cx, cy, LAYOUT.cardW, LAYOUT.cardH, 9); ctx.fill();
    if (state.hand.tool === 'seed' && state.hand.crop === id) {
      ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3;
      rr(ctx, cx, cy, LAYOUT.cardW, LAYOUT.cardH, 9); ctx.stroke();
    }
    ctx.fillStyle = crop.glow;
    ctx.beginPath(); ctx.arc(cx + 20, cy + 20, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.deep;
    ctx.beginPath(); ctx.arc(cx + 20, cy + 20, 4.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, cx + 34, cy + 24, 15.5, '#ffffff', 'left', 800);
    text(ctx, `Seeds ×${state.seeds[id]} · ${crop.nights} nights`, cx + 10, cy + 44, 12.5, '#cfd8ff', 'left', 600);
    text(ctx, `Sells ${crop.price}c · ${crop.blurb}`, cx + 10, cy + 61, 11.5, '#9aa5c9', 'left', 600);
    ctx.fillStyle = state.coins >= crop.seedCost ? '#31457e' : '#3a3f57';
    rr(ctx, cx + LAYOUT.cardW - 64, cy + LAYOUT.cardH - LAYOUT.buyZoneH - 4, 58, LAYOUT.buyZoneH, 6); ctx.fill();
    text(ctx, `BUY ${crop.seedCost}c`, cx + LAYOUT.cardW - 35, cy + LAYOUT.cardH - 9, 12, '#ffffff', 'center', 800);
  });

  // Bottom-centre: what is in hand, and the two tool buttons.
  panel(ctx, LAYOUT.handPanel.x, LAYOUT.handPanel.y, LAYOUT.handPanel.w, LAYOUT.handPanel.h);
  text(ctx, 'IN HAND', 606, 716, 12.5, '#aebadd', 'left', 700);
  const handName = state.hand.tool === 'can' ? 'Watering Can'
    : state.hand.tool === 'seed' ? `${CROPS[state.hand.crop].name} Seeds` : 'Harvest Glove';
  text(ctx, handName, 606, 742, 19, '#ffffff', 'left', 800);
  for (const [tool, label, tx] of [['glove', 'GLOVE', 606], ['can', 'CAN', 712]]) {
    ctx.fillStyle = state.hand.tool === tool ? '#ffd75e' : '#31457e';
    rr(ctx, tx, 752, 96, 26, 7); ctx.fill();
    text(ctx, label, tx + 48, 770, 13, state.hand.tool === tool ? '#23180a' : '#ffffff', 'center', 800);
  }

  // Bottom-right: the harvest basket and sleep.
  panel(ctx, LAYOUT.basketPanel.x, LAYOUT.basketPanel.y, LAYOUT.basketPanel.w, LAYOUT.basketPanel.h);
  text(ctx, 'HARVEST BASKET', 872, 716, 12.5, '#aebadd', 'left', 700);
  text(ctx, `≈ ${basketValue(state)}c at dawn`, 1088, 716, 13, '#ffd75e', 'right', 700);
  CROP_ORDER.forEach((id, i) => {
    text(ctx, `${CROPS[id].name} ×${state.basket[id]}`, 872, 740 + i * 17, 13.5, '#ffffff', 'left', 600);
  });
  ctx.fillStyle = '#c98f1f';
  rr(ctx, LAYOUT.sleepButton.x, LAYOUT.sleepButton.y, LAYOUT.sleepButton.w, LAYOUT.sleepButton.h, 10); ctx.fill();
  text(ctx, 'SLEEP', LAYOUT.sleepButton.x + 78, LAYOUT.sleepButton.y + 30, 19, '#23180a', 'center', 800);
  text(ctx, 'till dawn ⏎', LAYOUT.sleepButton.x + 78, LAYOUT.sleepButton.y + 50, 12.5, '#23180a', 'center', 700);

  // Toast message.
  if (state.messageT > 0 && state.message) {
    ctx.font = '600 15px system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 30;
    ctx.fillStyle = 'rgba(9, 13, 29, 0.9)';
    rr(ctx, (VIEW.width - w) / 2, 648, w, 30, 8); ctx.fill();
    text(ctx, state.message, VIEW.width / 2, 668, 15, '#ffffff', 'center', 600);
  }
}

function overlayPanel(ctx, w, h) {
  ctx.fillStyle = 'rgba(5, 7, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = (VIEW.width - w) / 2; const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(13, 18, 40, 0.97)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#7787c4'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state) {
  const { x, y } = overlayPanel(ctx, 640, 300);
  text(ctx, 'MOONROOT', x + 320, y + 84, 54, '#ffe08a', 'center', 800, 'Georgia, serif');
  text(ctx, 'T h e   N i g h t   G a r d e n', x + 320, y + 118, 19, '#cfd8ff', 'center', 600, 'Georgia, serif');
  text(ctx, 'Twelve nights. Three moon-crops. One watering can.', x + 320, y + 162, 16.5, '#ffffff', 'center', 600);
  text(ctx, 'Plant by moonlight, water before dawn, and earn 150 coins', x + 320, y + 188, 15, '#aebadd', 'center', 600);
  text(ctx, 'before the Full Moon Feast ends the season.', x + 320, y + 210, 15, '#aebadd', 'center', 600);
  text(ctx, '— click anywhere to begin Night 1 —', x + 320, y + 262, 16, '#ffd75e', 'center', 800);
}

function drawSummary(ctx, state) {
  const s = state.summary;
  if (!s) return;
  const { x, y } = overlayPanel(ctx, 520, 300);
  text(ctx, `DAWN — NIGHT ${s.nightEnded} DONE`, x + 260, y + 58, 24, '#ffe08a', 'center', 800, 'Georgia, serif');
  const lines = [
    s.sold > 0 ? `Sold ${s.sold} from the basket for ${s.coins} coins.` : 'The basket was empty — nothing sold.',
    s.grew > 0 ? `${s.grew} crop${s.grew === 1 ? '' : 's'} grew in the night.` : 'Nothing grew — dry soil grows nothing.',
  ];
  if (s.wilted > 0) lines.push(`${s.wilted} crop${s.wilted === 1 ? '' : 's'} wilted back for want of water.`);
  if (s.gift) lines.push(`The ${seasonOf(state.night).name} dawn gifts you a ${CROPS[s.gift].name} seed.`);
  lines.push(`Coins: ${state.coins} of ${GOAL_COINS}.`);
  lines.forEach((line, i) => text(ctx, line, x + 260, y + 104 + i * 28, 15.5, '#ffffff', 'center', 600));
  text(ctx, `— click or press Space for Night ${state.night} —`, x + 260, y + 262, 15.5, '#ffd75e', 'center', 800);
}

function drawEnd(ctx, state) {
  const won = state.coins >= GOAL_COINS;
  const { x, y } = overlayPanel(ctx, 580, 320);
  text(ctx, won ? 'THE CONSERVATORY GLOWS' : 'THE SEASON RESTS', x + 290, y + 62, 27, '#ffe08a', 'center', 800, 'Georgia, serif');
  text(ctx, won ? 'The Full Moon Feast is served from your own beds.' : 'The moon sets on a quieter garden.', x + 290, y + 96, 15.5, '#cfd8ff', 'center', 600);
  const lines = [
    `Coins earned: ${state.coins} (goal ${GOAL_COINS})`,
    `Crops planted: ${state.stats.planted} · Waterings: ${state.stats.watered}`,
    `Harvested: ${state.stats.harvested} · Total dawn sales: ${state.stats.earned} coins`,
  ];
  lines.forEach((line, i) => text(ctx, line, x + 290, y + 138 + i * 30, 16.5, '#ffffff', 'center', 600));
  text(ctx, '— press R or click to garden again —', x + 290, y + 282, 15.5, '#ffd75e', 'center', 800);
}

export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawTerrace(ctx);
  for (let i = 0; i < state.beds.length; i += 1) drawBed(ctx, state, i);
  drawParticles(ctx, state);
  drawGardener(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'summary') drawSummary(ctx, state);
  else if (state.screen === 'end') drawEnd(ctx, state);
}
