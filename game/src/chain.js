// chain.js — the game state and rules for CHAINWORDS.
// One job: own the rack, the chain, the score, the level and the timer,
// and decide whether a word is accepted. No DOM here, so the autopilot
// and the human player run through the exact same rules.

'use strict';

// Build a fresh game state. The rng is seeded, so the rack, the refills
// and the golden letter are the same on every run with the same seed.
function createGame() {
  const rng = mulberry32(SEED);
  const game = {
    rng,
    bag: shuffleSeeded(buildLetterBag(), rng),
    rack: [],               // 7 tiles: { letter, id }
    nextTileId: 1,
    input: [],              // tiles picked for the word being typed: rack indexes
    chain: [],              // accepted words, in order
    score: 0,
    wordsAccepted: 0,
    level: 1,
    timeLeft: ROUND_SECONDS,
    goldenLetter: pickSeeded('abcdefghijklmnopqrstuvwxyz'.split(''), rng),
    reshufflesLeft: 1,      // one reshuffle per accepted word
    status: 'title',        // title | playing | paused | over
    message: '',            // feedback line under the rack
    messageKind: '',        // '' | 'ok' | 'bad'
    longestWord: '',
    goldenWords: 0,
    lastGain: 0,
    lastWordWasGolden: false,
  };
  drawRack(game);
  rescueIfStuck(game);
  return game;
}

// The longest dictionary word the rack can spell right now, honouring the
// chain rule and the current minimum length. Ties prefer a word holding
// the golden letter, then the word whose last letter opens the most
// follow-up words. Deterministic: the dictionary order never changes.
// Also the "is this rack playable at all?" check the rescue uses.
function findBestWord(game) {
  const required = requiredStartLetter(game);
  const minLen = currentMinLength(game);
  const candidates = required === null ? WORDS : wordsStartingWith(required);
  let best = null;
  let bestScore = -1;
  let bestOpenings = -1;
  for (const word of candidates) {
    if (word.length < minLen) continue;
    if (rackIndexesForWord(game, word) === null) continue;
    const golden = word.includes(game.goldenLetter) ? 1 : 0;
    const openings = (WORDS_BY_FIRST_LETTER[word.slice(-1)] || []).length;
    // Length squared is the real score; openings keep the chain alive
    // (a word ending in k, x or z can strand the next turn).
    const score = word.length * word.length * 2 + Math.min(openings, 40) + golden * 8;
    if (score > bestScore || (score === bestScore && openings > bestOpenings)) {
      best = word;
      bestScore = score;
      bestOpenings = openings;
    }
  }
  return best;
}

// The rack is stuck when no dictionary word can be played from it. A
// stuck rack is reshuffled for free (up to 200 tries) so a round can never
// dead-lock: the player's one reshuffle per word is a choice, never a
// trap. Returns how many free reshuffles were used.
function rescueIfStuck(game) {
  let tries = 0;
  while (findBestWord(game) === null && tries < 200) {
    const letters = game.rack.map((t) => t.letter);
    game.bag.push(...letters);
    game.bag = shuffleSeeded(game.bag, game.rng);
    game.rack = [];
    game.input = [];
    drawRack(game);
    ensureRequiredLetter(game);
    tries++;
  }
  if (tries > 0) {
    game.message = (game.message ? game.message + ' ' : '') + 'No word possible from this rack — free reshuffle!';
    game.messageKind = '';
  }
  return tries;
}

// The rack must always hold the letter the next word starts with,
// or the chain would stall on luck alone: after every deal, if the
// required letter is missing, swap one rack tile for that letter from
// the bag. The challenge stays finding the word, not hoping the tile
// shows up.
function ensureRequiredLetter(game) {
  const required = requiredStartLetter(game);
  if (required === null) return;
  if (game.rack.some((tile) => tile.letter === required)) return;
  const at0 = game.bag.indexOf(required);
  if (at0 < 0) {
    // Used tiles never return to the bag, so a letter can run out
    // entirely: top the bag up with a fresh shuffled set and try again.
    game.bag.push(...shuffleSeeded(buildLetterBag(), game.rng));
  }
  const at = game.bag.indexOf(required);
  if (at < 0) return;
  game.bag.splice(at, 1);
  const swapAt = Math.floor(game.rng() * game.rack.length);
  game.bag.push(game.rack[swapAt].letter);
  game.rack[swapAt] = { letter: required, id: game.nextTileId++ };
}

// Refill the bag when it runs low, then deal tiles until the rack is full.
function drawRack(game) {
  while (game.rack.length < RACK_SIZE) {
    if (game.bag.length === 0) game.bag = shuffleSeeded(buildLetterBag(), game.rng);
    const letter = game.bag.pop();
    game.rack.push({ letter, id: game.nextTileId++ });
  }
}

// The letter the next word must start with: the last letter of the last
// accepted word, or null while the chain is still empty (first word free).
function requiredStartLetter(game) {
  if (game.chain.length === 0) return null;
  return game.chain[game.chain.length - 1].slice(-1);
}

// The minimum word length right now (grows with the level).
function currentMinLength(game) {
  return minWordLengthForLevel(game.level);
}

// Can the rack spell this word? Returns the rack indexes used, or null.
function rackIndexesForWord(game, word) {
  const used = [];
  const free = game.rack.map((tile, i) => ({ letter: tile.letter, i }));
  for (const letter of word) {
    const at = free.findIndex((t) => t.letter === letter);
    if (at < 0) return null;
    used.push(free[at].i);
    free.splice(at, 1);
  }
  return used;
}

// Check a word against every rule, in the order the player should hear.
// Returns { ok: true } or { ok: false, reason }.
function validateWord(game, word) {
  if (word.length < currentMinLength(game)) {
    return { ok: false, reason: 'too short: need at least ' + currentMinLength(game) + ' letters (level ' + game.level + ')' };
  }
  const required = requiredStartLetter(game);
  if (required !== null && word[0] !== required) {
    return { ok: false, reason: 'must start with "' + required.toUpperCase() + '" — the last letter of "' + game.chain[game.chain.length - 1] + '"' };
  }
  if (!isWord(word)) {
    return { ok: false, reason: '"' + word + '" is not in the dictionary' };
  }
  if (rackIndexesForWord(game, word) === null) {
    return { ok: false, reason: 'the rack has no tiles for "' + word + '"' };
  }
  return { ok: true };
}

// Score for a word: length squared, times the chain number it lands on
// (chain 1 = first word), doubled when it holds the golden letter.
function scoreForWord(game, word) {
  const chainNumber = game.wordsAccepted + 1;
  const golden = word.includes(game.goldenLetter);
  return { points: word.length * word.length * chainNumber * (golden ? GOLDEN_MULTIPLIER : 1), golden, chainNumber };
}

// Accept a word: score it, extend the chain, replace the used tiles,
// and maybe level up. The caller must have validated it first.
function acceptWord(game, word) {
  const used = rackIndexesForWord(game, word);
  const scored = scoreForWord(game, word);
  game.score += scored.points;
  game.lastGain = scored.points;
  game.lastWordWasGolden = scored.golden;
  if (scored.golden) game.goldenWords++;
  game.chain.push(word);
  game.wordsAccepted++;
  if (word.length > game.longestWord.length) game.longestWord = word;
  game.rack = game.rack.filter((tile, i) => !used.includes(i));
  drawRack(game);
  ensureRequiredLetter(game);
  game.input = [];
  game.reshufflesLeft = 1;
  const newLevel = levelForWordCount(game.wordsAccepted);
  if (newLevel > game.level) {
    game.level = newLevel;
    game.timeLeft = Math.min(game.timeLeft + TIME_BONUS_PER_LEVEL, MAX_TOTAL_SECONDS);
    game.message = 'Level ' + game.level + '! Minimum length is now ' + currentMinLength(game) + ', +10s on the clock.';
  } else {
    game.message = '"' + word.toUpperCase() + '" +' + scored.points + (scored.golden ? '  GOLDEN x2!' : '');
  }
  game.messageKind = 'ok';
  rescueIfStuck(game);
  return scored;
}

// Submit the word the player typed. Rejection never breaks the chain.
function submitWord(game, word) {
  const clean = (word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length === 0) {
    game.message = 'type a word first';
    game.messageKind = 'bad';
    return { ok: false, reason: 'type a word first' };
  }
  const check = validateWord(game, clean);
  if (!check.ok) {
    game.message = check.reason;
    game.messageKind = 'bad';
    return { ok: false, reason: check.reason };
  }
  return { ok: true, scored: acceptWord(game, clean) };
}

// Shuffle the rack back through the bag. One per accepted word.
function reshuffleRack(game) {
  if (game.reshufflesLeft <= 0) {
    game.message = 'no reshuffle left — accept a word to earn one';
    game.messageKind = 'bad';
    return false;
  }
  const letters = game.rack.map((t) => t.letter);
  game.bag.push(...letters);
  game.bag = shuffleSeeded(game.bag, game.rng);
  game.rack = [];
  game.input = [];
  drawRack(game);
  ensureRequiredLetter(game);
  game.reshufflesLeft--;
  game.message = 'rack reshuffled (' + game.reshufflesLeft + ' left until your next word)';
  game.messageKind = '';
  rescueIfStuck(game);
  return true;
}

// Advance the clock by dt seconds. Returns true the moment time runs out.
function tickClock(game, dt) {
  if (game.status !== 'playing') return false;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.status = 'over';
    return true;
  }
  return false;
}

// Final grade for the finished round.
function finalGrade(game) {
  return gradeForScore(game.score);
}
