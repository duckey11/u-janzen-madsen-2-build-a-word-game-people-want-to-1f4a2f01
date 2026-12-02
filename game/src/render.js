// render.js — everything CHAINWORDS shows on screen.
// One job: turn the game state into DOM. No rules live here.

'use strict';

function $(id) {
  return document.getElementById(id);
}

// Show one screen, hide the others.
function showScreen(name) {
  const screens = ['screen-title', 'screen-play', 'screen-pause', 'screen-over'];
  for (const id of screens) $(id).classList.toggle('hidden', id !== name);
}

// Format seconds as M:SS.
function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}

// The chain strip: played words joined by arrows, the linking letter of
// each word (its first letter, matching the previous word's last) in gold.
function renderChainStrip(game) {
  const strip = $('chain-strip');
  strip.innerHTML = '';
  if (game.chain.length === 0) {
    strip.textContent = 'No words yet — any word kicks off the chain.';
    return;
  }
  game.chain.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = ' → ';
      strip.appendChild(arrow);
    }
    const wordEl = document.createElement('span');
    wordEl.className = 'chain-word';
    if (i === 0) {
      wordEl.textContent = word;
    } else {
      const link = document.createElement('span');
      link.className = 'chain-link';
      link.textContent = word[0];
      wordEl.appendChild(link);
      wordEl.appendChild(document.createTextNode(word.slice(1)));
    }
    if (game.lastWordWasGolden && i === game.chain.length - 1) wordEl.classList.add('chain-golden');
    strip.appendChild(wordEl);
  });
}

// The rack: 7 big tiles; tiles already picked for the current word dim.
function renderRack(game) {
  const rack = $('rack');
  rack.innerHTML = '';
  game.rack.forEach((tile, i) => {
    const used = game.input.includes(i);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile' + (used ? ' tile-used' : '') + (tile.letter === game.goldenLetter ? ' tile-golden' : '');
    btn.textContent = tile.letter.toUpperCase();
    btn.setAttribute('aria-label', 'tile ' + tile.letter.toUpperCase());
    btn.addEventListener('click', () => onTileClick(game, i));
    rack.appendChild(btn);
  });
}

// The word being typed, with the required starting letter shown when set.
function renderCurrentWord(game) {
  const typed = game.input.map((i) => game.rack[i].letter).join('');
  $('current-word').textContent = typed === '' ? '—' : typed.toUpperCase();
  const required = requiredStartLetter(game);
  const reqEl = $('required-letter');
  if (required === null) {
    reqEl.textContent = 'FIRST WORD: ANY LETTER';
    reqEl.classList.remove('required-set');
  } else {
    reqEl.textContent = 'NEXT WORD MUST START WITH: ' + required.toUpperCase();
    reqEl.classList.add('required-set');
  }
}

// Score, level, golden letter, timer bar, reshuffle count, message.
function renderHud(game) {
  $('score-value').textContent = String(game.score);
  $('level-value').textContent = 'LEVEL ' + game.level + ' · min ' + currentMinLength(game) + ' letters';
  $('golden-value').textContent = game.goldenLetter.toUpperCase();
  $('time-value').textContent = formatTime(game.timeLeft);
  const bar = $('timer-bar-fill');
  const pct = Math.max(0, Math.min(100, (game.timeLeft / MAX_TOTAL_SECONDS) * 100));
  bar.style.width = pct + '%';
  bar.classList.toggle('timer-low', game.timeLeft <= 10);
  $('reshuffle-count').textContent = game.reshufflesLeft > 0 ? 'R reshuffle: ' + game.reshufflesLeft + ' left' : 'reshuffle used — accept a word to earn one';
  const msg = $('message');
  msg.textContent = game.message;
  msg.className = 'message' + (game.messageKind === 'bad' ? ' message-bad' : game.messageKind === 'ok' ? ' message-ok' : '');
  $('chain-count').textContent = game.chain.length + (game.chain.length === 1 ? ' word' : ' words') + ' in the chain';
}

// Redraw the whole play screen from the state.
function renderPlay(game) {
  renderHud(game);
  renderChainStrip(game);
  renderCurrentWord(game);
  renderRack(game);
}

// Fill the game-over screen with the round's results.
function renderGameOver(game) {
  $('final-score').textContent = String(game.score);
  $('final-grade').textContent = finalGrade(game);
  $('final-grade').className = 'grade grade-' + finalGrade(game).toLowerCase();
  $('final-words').textContent = String(game.wordsAccepted);
  $('final-chain').textContent = String(game.chain.length);
  $('final-longest').textContent = game.longestWord === '' ? '—' : game.longestWord.toUpperCase();
  $('final-golden').textContent = String(game.goldenWords);
  const list = $('final-word-list');
  list.innerHTML = '';
  game.chain.forEach((word) => {
    const chip = document.createElement('span');
    chip.className = 'final-chip';
    chip.textContent = word;
    list.appendChild(chip);
  });
  showScreen('screen-over');
}
