// FARLIGHT SURVEY — small deterministic random helpers.
// The sector is generated from a seed so a run (and a screenshot setup)
// is always the same place: mulberry32 for streams, a cell hash for the
// starfield so stars stay put while the camera moves.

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

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

// Hash two integer cell coordinates + a layer into a stable 0..1 value.
export function cellHash(x, y, layer) {
  let h = (x * 374761393 + y * 668265263 + layer * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
