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

  return {
    seed,
    base: { x: baseX, y: baseY, radius: WORLD.baseRadius },
    bodies,
  };
}

// Nebula clouds for the backdrop: a handful of huge soft colour fields
// in world space, drawn with parallax so they drift behind the action.
export function nebulaFields(seed) {
  const rng = mulberry32(seed ^ 0x51ab);
  const palettes = [
    [88, 44, 150],   // violet
    [16, 92, 120],   // teal
    [150, 52, 96],   // magenta rose
    [30, 60, 160],   // deep blue
    [170, 92, 34],   // ember amber
    [22, 120, 96],   // jade
  ];
  const fields = [];
  for (let i = 0; i < 9; i++) {
    fields.push({
      x: range(rng, 0, WORLD.size),
      y: range(rng, 0, WORLD.size),
      r: range(rng, 1500, 3200),
      colour: palettes[i % palettes.length],
    });
  }
  return fields;
}
