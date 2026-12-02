// config.js — all tunable constants for CHAINWORDS: Word Chain Rush.
// One job: hold the numbers and letters every other module reads.

'use strict';

// Fixed seed: every round deals the same tiles and golden letter,
// so two runs of the game (or of ?sim=) are byte-identical in play.
const SEED = 20261203;

// Round and time rules.
const ROUND_SECONDS = 90;          // starting clock
const MAX_TOTAL_SECONDS = 150;     // clock never grows past this
const TIME_BONUS_PER_LEVEL = 10;   // seconds added on each level-up
const WORDS_PER_LEVEL = 5;         // accepted words per level
const MAX_MIN_WORD_LENGTH = 5;     // minimum word length caps here

// Rack and scoring rules.
const RACK_SIZE = 7;               // tiles on the rack
const BASE_MIN_WORD_LENGTH = 3;    // minimum length at level 1
const GOLDEN_MULTIPLIER = 2;       // word containing the golden letter scores x2

// Grade cut-offs on total score.
const GRADES = [
  { grade: 'S', minScore: 3000 },
  { grade: 'A', minScore: 2000 },
  { grade: 'B', minScore: 1200 },
  { grade: 'C', minScore: 600 },
  { grade: 'D', minScore: 0 },
];

// English letter frequency (per 100 tiles) used to fill the letter bag.
const LETTER_FREQUENCY = {
  a: 8, b: 2, c: 3, d: 4, e: 12, f: 2, g: 3, h: 6, i: 7, j: 1, k: 1,
  l: 4, m: 3, n: 7, o: 8, p: 2, q: 1, r: 6, s: 6, t: 9, u: 4, v: 1,
  w: 2, x: 1, y: 2, z: 1,
};

// The full letter bag, built once from the frequencies above.
function buildLetterBag() {
  const bag = [];
  for (const letter of Object.keys(LETTER_FREQUENCY).sort()) {
    for (let i = 0; i < LETTER_FREQUENCY[letter]; i++) bag.push(letter);
  }
  return bag;
}

// Minimum word length at a given level (level 1 -> 3, level 2 -> 4, level 3+ -> 5).
function minWordLengthForLevel(level) {
  return Math.min(BASE_MIN_WORD_LENGTH + level - 1, MAX_MIN_WORD_LENGTH);
}

// Level from accepted-word count: level rises every WORDS_PER_LEVEL words.
function levelForWordCount(acceptedCount) {
  return 1 + Math.floor(acceptedCount / WORDS_PER_LEVEL);
}

// Grade letter for a final score.
function gradeForScore(score) {
  for (const entry of GRADES) {
    if (score >= entry.minScore) return entry.grade;
  }
  return 'D';
}
