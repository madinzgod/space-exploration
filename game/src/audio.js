// FARLIGHT SURVEY — tiny WebAudio synth: no audio assets, just a few
// shaped oscillator blips for the ping, a discovery and the dock.
// Everything is guarded: no gesture yet, no sound, no error.

let ctx = null;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(freqA, freqB, seconds, type = 'sine', gain = 0.08, when = 0) {
  const ac = ensure();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch {
    /* sound is decoration; never break the game for it */
  }
}

export const sfx = {
  unlock() { ensure(); },
  ping() { blip(320, 1180, 0.55, 'sine', 0.06); },
  chart() { blip(880, 1320, 0.12, 'triangle', 0.05); },
  discover() {
    blip(523, 523, 0.12, 'triangle', 0.07);
    blip(659, 659, 0.12, 'triangle', 0.07, 0.1);
    blip(784, 988, 0.22, 'triangle', 0.08, 0.2);
  },
  dock() { blip(392, 523, 0.25, 'sine', 0.07); },
  win() {
    blip(523, 523, 0.14, 'triangle', 0.08);
    blip(659, 659, 0.14, 'triangle', 0.08, 0.12);
    blip(784, 784, 0.14, 'triangle', 0.08, 0.24);
    blip(1046, 1318, 0.4, 'triangle', 0.09, 0.36);
  },
  lost() { blip(330, 82, 0.9, 'sawtooth', 0.05); },
  deny() { blip(180, 140, 0.12, 'square', 0.04); },
};
