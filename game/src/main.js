// Moonroot — boot and the frame loop: wire the canvas, the input and the
// gardener's walk together, and honour the ?shot= scenes the screenshots
// are taken from (a staged garden, frozen, that reports when it is ready).

import { VIEW, bedRect } from './config.js';
import { createGarden } from './state.js';
import { drawScene } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stageScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = shot ? stageScene(shot) : createGarden();

// A handle for the maker's own playtests: the live garden, always current.
Object.defineProperty(window, '__moonroot', { get: () => state });

function restart() {
  state = createGarden();
  state.screen = 'play';
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toGameCoords(event);
  handleClick(state, x, y, restart);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  handleKey(state, event.key, restart);
});

function updateGardener(dt) {
  const g = state.gardener;
  if (g.action !== null) {
    g.actionT += dt / 0.5;
    if (g.actionT >= 1) { g.action = null; g.actionT = 0; }
    return;
  }
  if (g.targetBed >= 0) {
    const dx = g.destX - g.x;
    const dy = g.destY - g.y;
    const dist = Math.hypot(dx, dy);
    const step = 950 * dt;
    if (dist <= step) {
      g.x = g.destX;
      g.y = g.destY;
      g.action = g.pending;
      g.actionT = 0;
      g.targetBed = -1;
    } else {
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
    }
  }
}

function updateParticles(dt) {
  const keep = [];
  for (const p of state.particles) {
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.vy += 0.012 * dt * 60;
    p.life -= p.decay * dt * 60;
    if (p.life > 0) keep.push(p);
  }
  state.particles = keep;
}

let last = performance.now();
let frames = 0;
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!state.frozen) {
    state.frame += 1;
    updateGardener(dt);
    updateParticles(dt);
    if (state.messageT > 0) state.messageT -= 1;
  }
  drawScene(ctx, state);
  frames += 1;
  if (shot && frames === 12) window.__shotReady = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
