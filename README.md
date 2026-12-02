# CHAINWORDS — Word Chain Rush

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun)
[![build](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/duckey11/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A word game people want to play: build words from a rack of 7 letter tiles, but every word must **start with the last letter of the word before it**. Score is length squared times your chain number, so a long chain turns good words into huge ones. The twist is not finding *a* word, it is ending each word on a letter that opens the next one.

## How to play

- Your rack holds **7 letter tiles**. Type a word from the rack, at least **3 letters**, found in the built-in dictionary (3,174 common English words).
- The **first word is free**. Every word after it must **start with the last letter** of the word before it, shown big on screen.
- Score per word = **length² × chain number**. A 5-letter word as your 3rd word scores 25 × 3 = **75**.
- Words holding the **golden letter** score **×2**.
- Every **5 words** you level up: longer words required, **+10 seconds** on the clock (max 150s).
- One **reshuffle per word** (R). Wrong words only cost you time, the chain never breaks.
- Round lasts **90 seconds**. Grades: S ≥ 3000, A ≥ 2000, B ≥ 1200, C ≥ 600, D below.

**Controls:** type letters · **Enter** submit · **Backspace** delete · **R** reshuffle (empty word box) · **P** pause (empty word box) · **Esc** pause · click tiles to pick them.

The game is fully deterministic (seeded PRNG, seed `20261203`): the same round always deals the same tiles and golden letter. `?sim=120` runs the greedy autopilot for a 120-second virtual round and prints the result to `document.title` and the console, so the game can be tested headlessly.

## Run it locally

```sh
cd game
python3 -m http.server 8000
# open http://localhost:8000 in a desktop browser
```

No build step, no network, no install. All files are static and local.

## Files

- `game/index.html` — the page, all screens
- `game/src/config.js` — constants: seed, timing, scoring, grades, letter bag
- `game/src/random.js` — mulberry32 PRNG and seeded shuffle
- `game/src/dictionary.js` — the 3,174-word dictionary and lookups
- `game/src/chain.js` — game state: rack, chain, score, level, timer, validation, reshuffle
- `game/src/render.js` — all DOM rendering
- `game/src/input.js` — keyboard and mouse input
- `game/src/sim.js` — the greedy autopilot (`?sim=N`)
- `game/src/main.js` — bootstrap and the clock loop
- `game/style.css` — the whole look
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun dossier library (copied unchanged from the kit)
