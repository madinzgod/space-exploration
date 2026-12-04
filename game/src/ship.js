// FARLIGHT SURVEY — the survey ship: thrust-and-drift flight, fuel burn
// and docking. The ship never stops dead in space; every burn is a
// decision the fuel gauge remembers.

import { SHIP, WORLD } from './config.js';

export function createShip() {
  return {
    x: WORLD.baseX,
    y: WORLD.baseY - WORLD.baseRadius - 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,      // nose up, away from the base
    thrusting: false,
    braking: false,
    flame: 0,                 // 0..1, how hard the drive is lit (rendering)
  };
}

export function speed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function docked(state) {
  const dx = state.ship.x - state.sector.base.x;
  const dy = state.ship.y - state.sector.base.y;
  return dx * dx + dy * dy < state.sector.base.radius * state.sector.base.radius;
}

// Advance the ship one step. Returns exhaust particles for the renderer
// via the callback, so ship.js never touches the canvas.
export function stepShip(state, input, dt, onExhaust) {
  const ship = state.ship;
  ship.thrusting = false;
  ship.braking = false;

  if (input.left()) ship.angle -= SHIP.turnRate * dt;
  if (input.right()) ship.angle += SHIP.turnRate * dt;

  if (input.thrust() && state.fuel > 0) {
    const burn = Math.min(state.fuel, SHIP.thrustBurn * dt);
    state.fuel -= burn;
    ship.thrusting = burn > 0;
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    if (onExhaust) {
      onExhaust(
        ship.x - Math.cos(ship.angle) * SHIP.radius,
        ship.y - Math.sin(ship.angle) * SHIP.radius,
        -Math.cos(ship.angle), -Math.sin(ship.angle),
      );
    }
  }
  if (input.brake() && state.fuel > 0) {
    const s = speed(ship);
    if (s > 1) {
      state.fuel = Math.max(0, state.fuel - SHIP.brakeBurn * dt);
      const cut = Math.min(1, (SHIP.thrustAccel * 0.8 * dt) / s);
      ship.vx -= ship.vx * cut;
      ship.vy -= ship.vy * cut;
      ship.braking = true;
    }
  }

  const s = speed(ship);
  if (s > SHIP.maxSpeed) {
    ship.vx = (ship.vx / s) * SHIP.maxSpeed;
    ship.vy = (ship.vy / s) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD.size - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.size - 30, ship.y));
  ship.flame += ((ship.thrusting ? 1 : 0) - ship.flame) * Math.min(1, dt * 10);

  // Docked at the starbase: the tanks fill and the drift clock resets.
  if (docked(state)) {
    state.fuel = Math.min(SHIP.maxFuel, state.fuel + 26 * dt);
    state.driftTime = 0;
  }
}

// The rescue rule: an empty ship that has nearly stopped moving, far
// from home, is picked up — the run ends with what it already found.
export function driftCheck(state, dt) {
  if (state.fuel > 0 || docked(state)) {
    state.driftTime = 0;
    return false;
  }
  if (speed(state.ship) < 14) {
    state.driftTime += dt;
    return state.driftTime > 2.5;
  }
  state.driftTime = 0;
  return false;
}
