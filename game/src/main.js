// FARLIGHT SURVEY — boot and the game loop: owns the run's state, the
// camera, the particle effects and the phase changes (title, play,
// won, lost). The ?shot= setups at the bottom compose real mid-game
// states so the entry's screenshots are renders of the game itself.

import { WORLD, SCAN } from './config.js';
import { generateSector, nebulaFields } from './world.js';
import { createInput } from './input.js';
import { newRun, goalMet, note } from './state.js';
import { createShip, stepShip, driftCheck, docked } from './ship.js';
import { createScanner, tryPing, stepScanner, surveyTarget, survey } from './scan.js';
import { findingText } from './discoveries.js';
import { mulberry32 } from './random.js';
import { sfx } from './audio.js';
import {
  drawBackdrop, drawBody, drawStarbase, drawShip, drawScannerRing,
  drawParticles, drawVignette, drawAsteroids,
} from './render.js';
import {
  drawGauges, drawLog, drawMinimap, drawCenterMessage, drawSurveyPrompt,
  drawControlsHint, drawTitle, drawEnd,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') ?? 7) || 7;
const SHOT = params.get('shot');

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let input;
let state;
let scanner;
let fields;
let particles;

function startRun() {
  const sector = generateSector(SEED);
  fields = nebulaFields(SEED);
  state = newRun(sector);
  state.ship = createShip();
  scanner = createScanner();
  particles = [];
  if (SHOT) composeShot(SHOT);
  else state.phase = 'title';
}

function spawnParticle(x, y, vx, vy, life, color, size) {
  if (particles.length > 420) return;
  particles.push({ x, y, vx, vy, life, maxLife: life, color, size });
}

function burst(x, y, colour, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.9);
    spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.5 + Math.random() * 0.7, colour, 2 + Math.random() * 2.4);
  }
}

function stepParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
}

function camera() {
  const w = canvas.width;
  const h = canvas.height;
  const cx = Math.max(0, Math.min(WORLD.size - w, state.ship.x - w / 2));
  const cy = Math.max(0, Math.min(WORLD.size - h, state.ship.y - h / 2));
  return { w, h, camX: WORLD.size < w ? (WORLD.size - w) / 2 : cx, camY: WORLD.size < h ? (WORLD.size - h) / 2 : cy };
}

function update(dt) {
  state.time += dt;
  if (state.messageTime > 0) state.messageTime -= dt;
  stepParticles(dt);

  if (state.phase === 'title') {
    if (input.takeClick() || input.pressed('Enter')) {
      sfx.unlock();
      state.phase = 'play';
    }
    input.endFrame();
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (input.pressed('KeyR')) startRun();
    input.endFrame();
    return;
  }

  // Play phase.
  stepShip(state, input, dt, (x, y, dx, dy) => {
    spawnParticle(x, y, dx * 60 + (Math.random() - 0.5) * 22, dy * 60 + (Math.random() - 0.5) * 22,
      0.32 + Math.random() * 0.25, 'rgba(255,170,80,A)', 2 + Math.random() * 1.6);
  });
  stepScanner(state, scanner, dt, (body) => {
    burst(body.x, body.y, 'rgba(120,230,255,A)', 7, 60);
    sfx.chart();
  });
  if (input.pressed('Space')) tryPing(state, scanner);
  const target = surveyTarget(state);
  if (target && input.pressed('KeyE')) {
    const entry = survey(state, target);
    if (entry) {
      burst(target.x, target.y, 'rgba(255,209,84,A)', 26, 130);
      note(state, `Catalogued ${entry.name}: +${entry.data} data${entry.artifact ? ' · artifact recovered' : ''}`);
      if (goalMet(state)) note(state, 'Catalogue complete — return to FARLIGHT BASE and dock.');
    }
  }
  if (goalMet(state) && docked(state)) {
    state.won = true;
    state.phase = 'won';
    sfx.win();
  } else if (driftCheck(state, dt)) {
    state.phase = 'lost';
    sfx.lost();
  }
  input.endFrame();
  state.surveyTarget = target;
}

function draw() {
  const view = camera();
  drawBackdrop(ctx, view, fields, state.time);
  drawStarbase(ctx, view, state.sector.base, state.time);
  for (const body of state.sector.bodies) drawBody(ctx, view, body, state.ship, state.time);
  drawAsteroids(ctx, view, state.sector.asteroids, state.time);
  drawParticles(ctx, view, particles);
  drawScannerRing(ctx, view, state.ship, scanner);
  drawShip(ctx, view, state.ship, state.time);
  drawVignette(ctx, view);
  if (state.phase === 'title') {
    drawTitle(ctx, state, view);
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    drawEnd(ctx, state, view);
    return;
  }
  drawGauges(ctx, state, view);
  drawLog(ctx, state, view);
  drawMinimap(ctx, state, view);
  drawSurveyPrompt(ctx, state, view, state.surveyTarget ?? null);
  drawCenterMessage(ctx, state, view);
  drawControlsHint(ctx, view);
}

// ---- screenshot setups ----------------------------------------------
// Each setup puts the real game into a composed mid-run state: worlds
// charted by an imaginary earlier ping, a log with genuine entries, the
// ship posed in flight. Nothing is faked that the game cannot show.

function fakeEntry(body, rng, data, artifact, fuel) {
  body.catalogued = true;
  body.charted = true;
  return {
    name: body.name, type: body.type, label: body.label,
    text: findingText(rng, body.type), data, artifact, fuel, depth: body.depth,
  };
}

function composeShot(kind) {
  const rng = mulberry32(SEED ^ 0x5eed);
  const bodies = state.sector.bodies;
  const byType = (t) => bodies.find((b) => b.type === t);
  const chartNear = (x, y, r) => {
    for (const b of bodies) if (Math.hypot(b.x - x, b.y - y) < r) b.charted = true;
  };
  const fillLog = (n, dataEach, artifacts) => {
    const far = [...bodies].filter((b) => !b.catalogued && b.kind !== 'moon')
      .sort((a, b) => Math.abs(a.depth - 2400) - Math.abs(b.depth - 2400));
    for (let i = 0; i < n && i < far.length; i++) {
      const e = fakeEntry(far[i], rng, dataEach + i * 3, i < artifacts, i === 1 ? 12 : 0);
      state.log.add(e);
      state.data += e.data;
      if (e.artifact) state.artifacts += 1;
    }
  };
  const pose = (body, dx, dy, angle) => {
    state.ship.x = body.x + dx;
    state.ship.y = body.y + dy;
    state.ship.angle = angle;
    chartNear(state.ship.x, state.ship.y, 1500);
  };

  // Compose the cover between a gas giant and its nearest neighbour
  // (380–950 u away), so the frame holds two worlds with the ship
  // drifting between them and its drive lit. The tight pass keeps both
  // worlds' labels inside the frame; the loose pass takes any pair.
  const pairPose = (anchor, tight) => {
    const cands = bodies
      .filter((b) => b !== anchor && b.kind === 'planet')
      .map((b) => ({ b, d: Math.hypot(b.x - anchor.x, b.y - anchor.y) }))
      .filter((o) => o.d > 380 && o.d < 950);
    const picked = (tight
      // Tight: both worlds keep their discs and labels inside the
      // 1280x960 frame from the midpoint — half the pair vector plus
      // the world's radius must clear the frame's half-size.
      ? cands.filter((o) => Math.abs(o.b.x - anchor.x) < 900 && Math.abs(o.b.y - anchor.y) < 680)
      : cands
    ).sort((a, c) => a.d - c.d)[0];
    if (!picked) return false;
    const mx = (anchor.x + picked.b.x) / 2;
    const my = (anchor.y + picked.b.y) / 2;
    state.ship.x = mx;
    state.ship.y = my;
    state.ship.angle = Math.atan2(anchor.y - my, anchor.x - mx);
    chartNear(mx, my, 1500);
    return true;
  };

  state.phase = 'play';
  if (kind === 'cover') {
    let posed = false;
    for (const g of bodies.filter((b) => b.type === 'gas')) {
      if (pairPose(g, true)) { posed = true; break; }
    }
    if (!posed) {
      for (const g of bodies.filter((b) => b.type === 'gas')) {
        if (pairPose(g, false)) { posed = true; break; }
      }
    }
    if (!posed) pose(byType('gas'), -byType('gas').radius - 250, 90, -0.35);
    state.ship.flame = 0.9;
    state.ship.thrusting = true;
    fillLog(4, 16, 1);
    state.fuel = 62;
    scanner.pingAge = SCAN.pingSeconds * 0.38;
    scanner.cooldown = 1;
  } else if (kind === 'ping') {
    const ice = byType('ice') ?? byType('ocean');
    pose(ice, -ice.radius - 190, -60, 0.5);
    state.ship.flame = 0.55;
    state.ship.thrusting = true;
    fillLog(6, 18, 1);
    state.fuel = 48;
    // A later ping: the ring is wide enough to cross the ice world and
    // read as a scanner answer, not a thin arc.
    scanner.pingAge = SCAN.pingSeconds * 0.52;
    scanner.cooldown = 1;
  } else if (kind === 'far') {
    // Deep sector, low fuel: ship between a far world and its nearest
    // neighbour — the first lava or crystal world that has one close
    // enough to share the frame (Zorsova Minor's lava + crystal pair).
    let posed = false;
    for (const anchor of bodies.filter((b) => b.type === 'lava' || b.type === 'crystal')) {
      if (pairPose(anchor, true)) { posed = true; break; }
    }
    if (!posed) {
      // No close pair: fall back to the nearest asteroid cluster so the
      // frame holds the molten world and rocks, not just empty sky.
      const lava = byType('lava') ?? byType('crystal');
      let best = null;
      let bestD = Infinity;
      for (const a of state.sector.asteroids) {
        const d = Math.hypot(a.x - lava.x, a.y - lava.y);
        if (d < bestD) { bestD = d; best = a; }
      }
      if (best && bestD < 1100) {
        state.ship.x = (lava.x + best.x) / 2;
        state.ship.y = (lava.y + best.y) / 2;
        state.ship.angle = Math.atan2(lava.y - state.ship.y, lava.x - state.ship.x);
        chartNear(state.ship.x, state.ship.y, 1500);
      } else {
        pose(lava, -lava.radius - 150, 120, -0.9);
      }
    }
    state.ship.flame = 0.8;
    state.ship.thrusting = true;
    fillLog(9, 26, 3);
    state.fuel = 19;
    state.message = 'Fuel low — the way home is long.';
    state.messageTime = 99;
  } else if (kind === 'end') {
    fillLog(12, 24, 4);
    state.fuel = 23;
    state.won = true;
    state.phase = 'won';
    state.ship.x = state.sector.base.x + 40;
    state.ship.y = state.sector.base.y - 40;
  } else {
    // 'start' or anything else: the honest title screen.
    state.phase = 'title';
    state.ship.x = state.sector.base.x + 260;
    state.ship.y = state.sector.base.y - 200;
    chartNear(state.ship.x, state.ship.y, 1300);
  }
}

input = createInput(canvas);
startRun();
window.__farlight = { get state() { return state; } };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else {
    // In a shot setup the world holds its pose; only the living details
    // (twinkle, lava pulse, flame) keep moving.
    state.time += dt;
    stepParticles(dt);
    if (state.ship.thrusting && Math.random() < 0.7) {
      const a = state.ship.angle;
      spawnParticle(
        state.ship.x - Math.cos(a) * 14, state.ship.y - Math.sin(a) * 14,
        -Math.cos(a) * 70 + (Math.random() - 0.5) * 20,
        -Math.sin(a) * 70 + (Math.random() - 0.5) * 20,
        0.35, 'rgba(255,170,80,A)', 2.2,
      );
    }
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
