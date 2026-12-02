// Moonroot — tiny synthesized sounds, no audio files: a soft thock for
// planting, a falling gliss for water, a small arpeggio for a harvest and
// a coin ding at dawn. The context opens on the first pointer gesture,
// as browsers require; every call is guarded so silence never breaks play.

let ctx = null;

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freqFrom, freqTo, seconds, type, gain) {
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  } catch {
    /* sound is a garnish, never a blocker */
  }
}

export function soundFor(action) {
  if (action === 'plant') tone(210, 90, 0.14, 'sine', 0.20);
  else if (action === 'water') tone(640, 260, 0.30, 'sine', 0.10);
  else if (action === 'harvest') { tone(523, 523, 0.10, 'triangle', 0.16); setTimeout(() => tone(784, 784, 0.14, 'triangle', 0.16), 70); }
  else if (action === 'coin') tone(988, 988, 0.16, 'sine', 0.14);
  else if (action === 'error') tone(130, 110, 0.12, 'square', 0.06);
}
