// FARLIGHT SURVEY — the scanner: a fuel-paid ping that charts the
// worlds it washes over, and the close survey that turns a charted
// world into a discovery in the log.

import { SCAN, PLANET_TYPES, ANOMALY_TYPES } from './config.js';
import { mulberry32 } from './random.js';
import { findingText } from './discoveries.js';
import { note } from './state.js';
import { sfx } from './audio.js';

export function createScanner() {
  return { pingAge: -1, cooldown: 0 };   // pingAge < 0: no ping in flight
}

export function pingRadius(scanner) {
  if (scanner.pingAge < 0) return 0;
  const t = Math.min(1, scanner.pingAge / SCAN.pingSeconds);
  return SCAN.pingRadius * (1 - Math.pow(1 - t, 2.2));   // fast out, easing off
}

export function tryPing(state, scanner) {
  if (scanner.cooldown > 0 || scanner.pingAge >= 0) return false;
  if (state.fuel < SCAN.pingCost) {
    note(state, 'Not enough fuel to ping the scanner.');
    sfx.deny();
    return false;
  }
  state.fuel -= SCAN.pingCost;
  scanner.pingAge = 0;
  scanner.cooldown = SCAN.pingCooldown;
  sfx.ping();
  return true;
}

export function stepScanner(state, scanner, dt, onChart) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  if (scanner.pingAge < 0) return;
  scanner.pingAge += dt;
  const r = pingRadius(scanner);
  const { x, y } = state.ship;
  for (const body of state.sector.bodies) {
    if (body.charted) continue;
    if (body.kind === 'moon') continue;   // moons are dressing, not targets
    const dx = body.x - x;
    const dy = body.y - y;
    if (dx * dx + dy * dy < r * r) {
      body.charted = true;
      if (onChart) onChart(body);
    }
  }
  if (scanner.pingAge >= SCAN.pingSeconds) scanner.pingAge = -1;
}

// The nearest charted, unsurveyed body inside survey reach, if any.
export function surveyTarget(state) {
  const { x, y } = state.ship;
  let best = null;
  let bestDist = Infinity;
  for (const body of state.sector.bodies) {
    if (!body.charted || body.catalogued) continue;
    if (body.kind === 'moon') continue;   // moons are dressing, not targets
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return bestDist <= SCAN.surveyRange ? best : null;
}

// Resolve a survey: roll the yield (deeper sectors pay more), write the
// log entry, and hand back the entry so the caller can celebrate it.
export function survey(state, body) {
  if (state.fuel < SCAN.surveyCost) {
    note(state, 'Not enough fuel to run a survey.');
    sfx.deny();
    return null;
  }
  state.fuel -= SCAN.surveyCost;
  body.catalogued = true;
  const table = body.kind === 'planet' ? PLANET_TYPES[body.type] : ANOMALY_TYPES[body.type];
  const rng = mulberry32(body.seed ^ 0x77c3);
  const depthBonus = 1 + body.depth / 4200;                 // up to ~2.3x far out
  const data = Math.round((table.data[0] + rng() * (table.data[1] - table.data[0])) * depthBonus);
  const artifact = rng() < (body.kind === 'anomaly' ? 0.55 : body.depth > 3400 ? 0.3 : 0.12);
  const fuelCache = !artifact && rng() < 0.16 ? Math.round(10 + rng() * 10) : 0;
  state.data += data;
  if (artifact) state.artifacts += 1;
  if (fuelCache) state.fuel = Math.min(100, state.fuel + fuelCache);
  const entry = state.log.add({
    name: body.name,
    type: body.type,
    label: body.label,
    text: findingText(rng, body.type),
    data,
    artifact,
    fuel: fuelCache,
    depth: body.depth,
  });
  sfx.discover();
  return entry;
}
