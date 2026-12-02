// input.js — keyboard and mouse input for CHAINWORDS.
// One job: turn keys and clicks into game actions. No rules live here.
// R and P are letters too, so they double as commands only when the rack
// holds no free tile for that letter: pressing R with an R tile types R,
// pressing R without one reshuffles; same for P and pause. Escape always
// pauses, and the on-screen buttons always work.
// The handlers read the live game through `ref.game`, so a restart that
// replaces the game object needs no rewiring.

'use strict';

// Add a letter to the word being typed, using the first free rack tile
// that holds it. Returns false when the rack has no free tile for it.
function addLetterToInput(game, letter) {
  for (let i = 0; i < game.rack.length; i++) {
    if (game.rack[i].letter === letter && !game.input.includes(i)) {
      game.input.push(i);
      return true;
    }
  }
  return false;
}

// Remove the last typed letter.
function removeLastInput(game) {
  game.input.pop();
}

// Clear the whole word being typed.
function clearInput(game) {
  game.input = [];
}

// Click a rack tile: pick it into the word, or take it back out.
function onTileClick(game, rackIndex) {
  if (game.status !== 'playing') return;
  const at = game.input.indexOf(rackIndex);
  if (at >= 0) game.input.splice(at, 1);
  else game.input.push(rackIndex);
  renderPlay(game);
}

// Submit the word being typed; a shake marks a rejection.
function submitCurrentWord(game) {
  const word = game.input.map((i) => game.rack[i].letter).join('');
  const result = submitWord(game, word);
  if (!result.ok) {
    const box = $('current-word-box');
    box.classList.remove('shake');
    void box.offsetWidth; // restart the shake animation
    box.classList.add('shake');
    // The red border is part of the shake only; drop the class when done.
    setTimeout(() => box.classList.remove('shake'), 350);
  }
  renderPlay(game);
  return result;
}

// One key press while the play screen is up.
function onGameKey(game, event) {
  if (game.status === 'paused') {
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') resumeGame(game);
    return;
  }
  if (game.status !== 'playing') return;
  const key = event.key;
  if (/^[a-zA-Z]$/.test(key)) {
    const letter = key.toLowerCase();
    // R and P double as commands, but only when the rack holds no free
    // tile for that letter (typing the letter always wins otherwise).
    const hasFreeTile = game.rack.some((tile, i) => tile.letter === letter && !game.input.includes(i));
    if (letter === 'r' && game.input.length === 0 && !hasFreeTile) {
      reshuffleRack(game);
      renderPlay(game);
      return;
    }
    if (letter === 'p' && game.input.length === 0 && !hasFreeTile) {
      pauseGame(game);
      return;
    }
    addLetterToInput(game, letter);
    renderPlay(game);
    return;
  }
  if (key === 'Backspace') {
    removeLastInput(game);
    renderPlay(game);
    return;
  }
  if (key === 'Enter') {
    submitCurrentWord(game);
    return;
  }
  if (key === 'Escape') {
    pauseGame(game);
    return;
  }
}

// Wire the on-screen buttons to the same actions as the keys.
// `ref` holds the live game object; `actions.start` begins a new round.
function wireButtons(ref, actions) {
  const game = () => ref.game;
  $('btn-submit').addEventListener('click', () => submitCurrentWord(game()));
  $('btn-clear').addEventListener('click', () => {
    clearInput(game());
    renderPlay(game());
  });
  $('btn-reshuffle').addEventListener('click', () => {
    reshuffleRack(game());
    renderPlay(game());
  });
  $('btn-pause').addEventListener('click', () => pauseGame(game()));
  $('btn-resume').addEventListener('click', () => resumeGame(game()));
  $('btn-restart-pause').addEventListener('click', () => actions.start());
  $('btn-start').addEventListener('click', () => actions.start());
  $('btn-again').addEventListener('click', () => actions.start());
  document.addEventListener('keydown', (event) => {
    if (ref.game.status === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      actions.start();
      return;
    }
    onGameKey(ref.game, event);
  });
}
