// FARLIGHT SURVEY — tuning constants for the whole game.
// One place for the numbers that decide how a run feels: sector size,
// fuel economy, scanner reach and the discovery target.

export const WORLD = {
  size: 12000,              // the sector is a square this many units across
  baseX: 6000,              // the starbase sits at the sector's heart
  baseY: 6000,
  baseRadius: 120,          // dock / refuel when the ship is inside this ring
  planetCount: 44,
  anomalyCount: 11,
};

export const SHIP = {
  startFuel: 100,
  maxFuel: 100,
  thrustAccel: 150,         // units per second^2 while the drive burns
  thrustBurn: 2.4,          // fuel per second of thrust
  brakeBurn: 1.1,           // fuel per second of retro burn
  turnRate: 3.1,            // radians per second
  maxSpeed: 430,
  radius: 13,
};

export const SCAN = {
  pingCost: 1,              // fuel per scanner ping
  pingRadius: 980,          // how far a ping reaches
  pingSeconds: 1.7,         // how long the ring takes to expand
  pingCooldown: 2.4,        // seconds between pings
  surveyCost: 2,            // fuel to survey a charted world up close
  surveyRange: 96,          // extra reach beyond a planet's rim for surveying
  ghostRange: 300,          // uncharted worlds show as faint ghosts this close
};

export const GOAL = {
  discoveriesNeeded: 12,    // catalogue this many, then dock at base to win
  dataPerArtifact: 50,      // score value of one artifact
  fuelScoreValue: 2,        // score per unit of fuel left in the tank at dock
};

// Planet families: palette + drawing style per type. `far` types only
// appear in the deep sector, where the rewards (and the risk) grow.
export const PLANET_TYPES = {
  gas:     { label: 'Gas giant',   near: true,  data: [14, 26] },
  rock:    { label: 'Rock world',  near: true,  data: [10, 20] },
  ocean:   { label: 'Ocean world', near: true,  data: [12, 24] },
  desert:  { label: 'Desert world', near: true, data: [10, 18] },
  ice:     { label: 'Ice world',   near: false, data: [18, 32] },
  lava:    { label: 'Lava world',  near: false, data: [20, 36] },
  crystal: { label: 'Crystal world', near: false, data: [24, 44] },
};

export const ANOMALY_TYPES = {
  derelict: { label: 'Derelict hulk', data: [22, 38] },
  comet:    { label: 'Rogue comet',   data: [16, 30] },
  rift:     { label: 'Pale rift',     data: [28, 48] },
};
