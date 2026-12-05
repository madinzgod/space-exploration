// FARLIGHT SURVEY — sector generation: where the starbase, the worlds
// and the anomalies are. Near the base the worlds are modest; the deep
// sector holds the rich, strange ones — and the long, thirsty way home.

import { WORLD, PLANET_TYPES, ANOMALY_TYPES } from './config.js';
import { mulberry32, range, pick } from './random.js';
import { worldName, discoveryStream } from './discoveries.js';

const NEAR_TYPES = Object.keys(PLANET_TYPES).filter((t) => PLANET_TYPES[t].near);
const FAR_TYPES = Object.keys(PLANET_TYPES).filter((t) => !PLANET_TYPES[t].near);
const ANOMALY_KEYS = Object.keys(ANOMALY_TYPES);

function farEnough(x, y, placed, minDist) {
  for (const p of placed) {
    const dx = p.x - x;
    const dy = p.y - y;
    if (dx * dx + dy * dy < minDist * minDist) return false;
  }
  return true;
}

export function generateSector(seed) {
  const rng = mulberry32(seed);
  const names = discoveryStream(seed);
  const bodies = [];
  const { baseX, baseY } = WORLD;

  const place = (kind, type, ringLo, ringHi) => {
    for (let tries = 0; tries < 60; tries++) {
      const ang = rng() * Math.PI * 2;
      const dist = range(rng, ringLo, ringHi);
      const x = baseX + Math.cos(ang) * dist;
      const y = baseY + Math.sin(ang) * dist;
      if (x < 260 || y < 260 || x > WORLD.size - 260 || y > WORLD.size - 260) continue;
      if (!farEnough(x, y, bodies, 560)) continue;
      const radius = kind === 'planet' ? range(rng, 46, 104) : range(rng, 26, 44);
      bodies.push({
        id: bodies.length,
        kind,
        type,
        label: kind === 'planet' ? PLANET_TYPES[type].label : ANOMALY_TYPES[type].label,
        name: worldName(names),
        x, y, radius,
        seed: Math.floor(rng() * 1e9),
        depth: Math.round(dist),
        charted: false,     // revealed by a scanner ping
        catalogued: false,  // surveyed up close: a discovery
      });
      return;
    }
  };

  // Inner rings: friendly worlds, short hops from base.
  for (let i = 0; i < 16; i++) place('planet', pick(rng, NEAR_TYPES), 620, 2100);
  // Mid sector: a mix, the working survey ground.
  for (let i = 0; i < 16; i++) {
    place('planet', pick(rng, rng() < 0.55 ? NEAR_TYPES : FAR_TYPES), 2100, 3600);
  }
  // Deep sector: the rich far worlds, near the edge of the fuel gauge.
  for (let i = 0; i < WORLD.planetCount - 32; i++) place('planet', pick(rng, FAR_TYPES), 3600, 5300);
  // Anomalies hide at every range, thickest far out.
  for (let i = 0; i < WORLD.anomalyCount; i++) {
    const ring = rng();
    const [lo, hi] = ring < 0.3 ? [900, 2200] : ring < 0.65 ? [2200, 3800] : [3800, 5400];
    place('anomaly', pick(rng, ANOMALY_KEYS), lo, hi);
  }

  // Moons: small cratered worlds riding beside the big planets, so a
  // frame that holds one world often holds two. They are dressing, not
  // discoveries — the scanner and the survey ignore them. The largest
  // planets get them first, so the cover shot's gas giant has one.
  const big = bodies.filter((b) => b.kind === 'planet' && b.radius >= 68)
    .sort((a, b) => b.radius - a.radius);
  for (let i = 0; i < Math.min(7, big.length); i++) {
    const parent = big[i];
    const ang = rng() * Math.PI * 2;
    const orbit = parent.radius + range(rng, 96, 190);
    bodies.push({
      id: bodies.length,
      kind: 'moon',
      type: 'rock',
      label: 'Moon',
      name: `${parent.name} moon`,
      x: parent.x + Math.cos(ang) * orbit,
      y: parent.y + Math.sin(ang) * orbit,
      radius: range(rng, 11, 19),
      seed: Math.floor(rng() * 1e9),
      depth: parent.depth,
      parent: parent.id,
      charted: false,
      catalogued: false,
    });
  }

  return {
    seed,
    base: { x: baseX, y: baseY, radius: WORLD.baseRadius },
    bodies,
    asteroids: asteroidFields(seed, bodies),
  };
}

// Asteroid dressing: tight clusters of tumbling rocks parked near worlds,
// plus a scattering of lone rocks, so no stretch of space reads empty.
export function asteroidFields(seed, bodies) {
  const rng = mulberry32(seed ^ 0xae57);
  const rocks = [];
  const planets = bodies.filter((b) => b.kind === 'planet');
  const clusters = 9;
  for (let c = 0; c < clusters; c++) {
    const anchor = planets[Math.floor(rng() * planets.length)];
    const ca = rng() * Math.PI * 2;
    const cd = anchor.radius + range(rng, 190, 430);
    const cx = anchor.x + Math.cos(ca) * cd;
    const cy = anchor.y + Math.sin(ca) * cd;
    const n = 10 + Math.floor(rng() * 7);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const d = range(rng, 0, 150);
      rocks.push({
        x: cx + Math.cos(a) * d,
        y: cy + Math.sin(a) * d,
        r: range(rng, 5, 17),
        seed: Math.floor(rng() * 1e9),
        rot: rng() * Math.PI * 2,
      });
    }
  }
  for (let i = 0; i < 26; i++) {
    rocks.push({
      x: range(rng, 300, WORLD.size - 300),
      y: range(rng, 300, WORLD.size - 300),
      r: range(rng, 4, 12),
      seed: Math.floor(rng() * 1e9),
      rot: rng() * Math.PI * 2,
    });
  }
  return rocks;
}

// Nebula clouds for the backdrop, in three parallax layers: a far wash
// of huge soft fields, the main mid layer, and near bright wisps — so the
// sky reads deep instead of flat. Each layer is a field list the renderer
// bakes into its own seamless tile.
export function nebulaFields(seed) {
  const palettes = {
    far: [
      [64, 32, 130],   // deep violet
      [12, 70, 110],   // abyss teal
      [110, 36, 90],   // wine rose
      [20, 44, 140],   // midnight blue
    ],
    main: [
      [88, 44, 150],   // violet
      [16, 92, 120],   // teal
      [150, 52, 96],   // magenta rose
      [30, 60, 160],   // deep blue
      [170, 92, 34],   // ember amber
      [22, 120, 96],   // jade
      [190, 60, 60],   // ember red
      [40, 110, 170],  // bright azure
    ],
    near: [
      [220, 110, 60],  // bright ember
      [200, 70, 160],  // bright magenta
      [70, 190, 220],  // bright cyan
      [150, 90, 240],  // bright violet
    ],
  };
  const make = (key, count, rLo, rHi) => {
    const rng = mulberry32((seed ^ 0x51ab) + key.length * 7919 + key.charCodeAt(0));
    const fields = [];
    for (let i = 0; i < count; i++) {
      fields.push({
        x: range(rng, 0, WORLD.size),
        y: range(rng, 0, WORLD.size),
        r: range(rng, rLo, rHi),
        colour: palettes[key][i % palettes[key].length],
      });
    }
    return fields;
  };
  return {
    far: make('far', 8, 2200, 4200),
    main: make('main', 15, 1300, 3200),
    near: make('near', 7, 420, 950),
  };
}
