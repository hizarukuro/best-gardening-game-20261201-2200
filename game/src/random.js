// A small seeded random generator (mulberry32). The garden's stars,
// fireflies and sparkles all draw from it, so a given seed always paints
// the same night sky — that is what makes the screenshot scenes exact.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed scatter of `count` points in a rectangle, from one seed. */
export function scatter(seed, count, x, y, w, h) {
  const next = makeRandom(seed);
  const points = [];
  for (let i = 0; i < count; i += 1) {
    points.push({ x: x + next() * w, y: y + next() * h, r: 0.6 + next() * 1.7, p: next() * Math.PI * 2 });
  }
  return points;
}
