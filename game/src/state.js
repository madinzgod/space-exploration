// FARLIGHT SURVEY — the run's state: phase, resources, score and the
// rules that end a run. One object the whole game reads; main.js owns
// the transitions.

import { SHIP, GOAL } from './config.js';
import { makeLog } from './discoveries.js';

export function newRun(sector) {
  return {
    phase: 'title',           // title | play | won | lost
    sector,
    ship: null,               // filled by ship.js createShip
    fuel: SHIP.startFuel,
    data: 0,
    artifacts: 0,
    log: makeLog(),
    time: 0,
    driftTime: 0,             // seconds spent empty and nearly stopped
    message: '',
    messageTime: 0,
    won: false,
  };
}

export function discoveryCount(state) {
  return state.log.count();
}

export function goalMet(state) {
  return discoveryCount(state) >= GOAL.discoveriesNeeded;
}

export function score(state) {
  let total = state.data + state.artifacts * GOAL.dataPerArtifact;
  if (state.won) total += Math.round(state.fuel) * GOAL.fuelScoreValue;
  return total;
}

export function note(state, text) {
  state.message = text;
  state.messageTime = 3.2;
}
