// random.js — deterministic randomness for CHAINWORDS.
// One job: mulberry32 PRNG plus seeded helpers (shuffle, pick).

'use strict';

// mulberry32: a small, fast, deterministic PRNG. Same seed -> same stream.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates shuffle driven by the given rng; returns a new array.
function shuffleSeeded(array, rng) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Draw one random element from an array with the given rng.
function pickSeeded(array, rng) {
  return array[Math.floor(rng() * array.length)];
}
