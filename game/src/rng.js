// Deterministic seeded randomness for Twin Lanterns.
// Decorations (stars, speckles, ripples) are generated once per scene from a
// fixed seed and reused for both panels, so the two pictures differ ONLY at
// the authored difference spots — never by a shifted random sequence.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tiny helper bundle over one seeded stream.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(lo, hi) {
      return lo + next() * (hi - lo);
    },
    int(lo, hi) {
      return Math.floor(lo + next() * (hi - lo + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length) % list.length];
    },
    chance(p) {
      return next() < p;
    },
  };
}

// Pre-compute `count` points inside a rectangle, each with a size and a phase.
// The same array is painted into the left and right panels.
export function scatter(seed, count, x0, y0, x1, y1, rLo = 1, rHi = 2.6) {
  const rng = makeRng(seed);
  const pts = [];
  for (let i = 0; i < count; i++) {
    pts.push({
      x: rng.range(x0, x1),
      y: rng.range(y0, y1),
      r: rng.range(rLo, rHi),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return pts;
}
