// main.js — bootstrap and the round loop for CHAINWORDS.
// One job: start rounds, run the clock, switch screens, and run the
// ?sim= autopilot when asked. No rules live here.

'use strict';

// The live game, replaced on every restart.
const ref = { game: createGame() };

// The clock ticks every 100 ms from the wall clock, so pausing and tab
// switches never warp the round.
let lastTickAt = 0;

function startRound() {
  ref.game = createGame();
  ref.game.status = 'playing';
  ref.game.message = 'Type any word from the rack to start the chain.';
  ref.game.messageKind = '';
  lastTickAt = performance.now();
  renderPlay(ref.game);
  showScreen('screen-play');
}

function pauseGame(game) {
  if (game.status !== 'playing') return;
  game.status = 'paused';
  showScreen('screen-pause');
}

function resumeGame(game) {
  if (game.status !== 'paused') return;
  game.status = 'playing';
  lastTickAt = performance.now();
  renderPlay(game);
  showScreen('screen-play');
}

function endRound(game) {
  renderGameOver(game);
}

// One clock tick: advance the timer, end the round at zero.
function tickClockUi() {
  const game = ref.game;
  if (game.status !== 'playing') return;
  const now = performance.now();
  const dt = Math.min(1, (now - lastTickAt) / 1000);
  lastTickAt = now;
  if (tickClock(game, dt)) {
    endRound(game);
    return;
  }
  renderHud(game);
}

// Simulation mode (?sim=N): the autopilot plays a virtual round of N
// seconds, then the game-over screen shows its result and the result
// lands in document.title and the console for headless tests.
function runSimMode(seconds) {
  const game = createGame();
  const result = runSim(game, seconds);
  ref.game = game;
  renderGameOver(game);
  const line = simResultLine(result);
  document.title = line;
  console.log(line);
  console.log('CHAINWORDS SIM chain: ' + result.chain.join(' > '));
}

function boot() {
  wireButtons(ref, { start: startRound });
  setInterval(tickClockUi, 100);
  // Debug hook for headless tests (read-only view of the live game).
  window.__chainwords = { ref, findBestWord, WORDS, rackIndexesForWord };
  const params = new URLSearchParams(window.location.search);
  const simSeconds = params.get('sim');
  if (simSeconds !== null) {
    const seconds = Math.max(1, parseInt(simSeconds, 10) || 120);
    runSimMode(seconds);
    return;
  }
  renderPlay(ref.game);
  showScreen('screen-title');
}

document.addEventListener('DOMContentLoaded', boot);
