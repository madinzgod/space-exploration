// FARLIGHT SURVEY — the catalogue: names for new worlds, the findings
// a survey can turn up, and the discovery log the player reads.
// Every discovery is written into the log the moment it lands, with the
// yield that changes what the ship does next.

import { mulberry32, pick } from './random.js';

const NAME_A = ['Ves', 'Ond', 'Kel', 'Tha', 'Mir', 'Zor', 'Hal', 'Esk', 'Vor', 'Tan', 'Ilm', 'Ru', 'Cael', 'Nor', 'Ash', 'Bel'];
const NAME_B = ['kar', 'dine', 'thos', 'mere', 'vane', 'rith', 'shan', 'gara', 'lune', 'phar', 'tis', 'wold', 'rek', 'sova', 'mire', 'quen'];
const NAME_C = ['', '', ' Prime', ' Minor', ' Major', ' II', ' III', ' IV', ' Reach', ' Verge', ' Deep'];

export function worldName(rng) {
  return pick(rng, NAME_A) + pick(rng, NAME_B) + pick(rng, NAME_C);
}

// What a survey finds, per planet family. `text` is what the log prints;
// the yields themselves are rolled in scan.js.
export const FINDINGS = {
  gas: [
    'skimmed storm-cells rich in volatiles',
    'charted a band of singing helium rain',
    'found a shepherd moonlet in the rings',
  ],
  rock: [
    'cored ancient basalt, older than the base',
    'mapped a canyon system a kilometre deep',
    'found impact glass in a fresh crater',
  ],
  ocean: [
    'sampled black water under a skin of ice-dust',
    'recorded a tide that answers no moon',
    'found reef-light blooming in the deeps',
  ],
  desert: [
    'dug a buried riverbed out of the dunes',
    'found glass dunes that ring like bells',
    'charted salt flats white as bone',
  ],
  ice: [
    'drilled a geyser of bright blue ice',
    'found a frozen sea with something under it',
    'mapped pressure ridges tall as towers',
  ],
  lava: [
    'skimmed a lava lake at a safe, hot distance',
    'found obsidian fields still cooling',
    'charted a caldera breathing slow fire',
  ],
  crystal: [
    'harvested a singing crystal cluster',
    'found a cavern that hums in radio',
    'mapped a lattice growing toward the sun',
  ],
  derelict: [
    'boarded a hulk older than the survey charter',
    'recovered a log buoy from a lost expedition',
    'found a hold of pre-collapse star charts',
  ],
  comet: [
    'rode the tail of a rogue comet',
    'sampled ice older than the sector itself',
    'found organic snow in the coma',
  ],
  rift: [
    'took readings at the edge of a pale rift',
    'found light arriving before it left',
    'charted a seam where the stars double',
  ],
};

export function findingText(rng, type) {
  const list = FINDINGS[type] ?? FINDINGS.rock;
  return list[Math.floor(rng() * list.length) % list.length];
}

// A discovery record: { name, type, label, text, data, artifact, fuel,
// depth } — depth is distance from base, kept for the log and score.
export function makeLog() {
  return {
    entries: [],
    add(entry) {
      this.entries.push(entry);
      return entry;
    },
    count() {
      return this.entries.length;
    },
  };
}

// A private stream for naming + findings, seeded per run so the
// catalogue never repeats between the charted worlds of one sector.
export function discoveryStream(seed) {
  return mulberry32(seed ^ 0x9e3779b9);
}
