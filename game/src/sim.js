// sim.js — the greedy autopilot for CHAINWORDS.
// One job: play a whole round by itself through the same rules a human
// uses, so ?sim=N can be tested headlessly and deterministically.
// Word choice lives in chain.js (findBestWord); this file only drives it.

'use strict';

// Play a virtual round of `seconds` seconds. Each accepted word costs
// 2 virtual seconds of thinking and typing, a reshuffle costs 1.
// Returns the finished summary; the game state is left at game over.
function runSim(game, seconds) {
  game.status = 'playing';
  let virtualElapsed = 0;
  let reshufflesUsed = 0;
  while (virtualElapsed < seconds && game.status === 'playing') {
    const word = findBestWord(game);
    if (word !== null) {
      submitWord(game, word);
      virtualElapsed += 2;
    } else if (game.reshufflesLeft > 0) {
      reshuffleRack(game);
      reshufflesUsed++;
      virtualElapsed += 1;
    } else {
      break; // no word and no reshuffle: the rack is stuck
    }
    game.timeLeft = Math.max(0, seconds - virtualElapsed);
  }
  game.timeLeft = 0;
  game.status = 'over';
  return {
    score: game.score,
    words: game.wordsAccepted,
    chain: game.chain.slice(),
    longestWord: game.longestWord,
    longestChain: game.chain.length,
    grade: finalGrade(game),
    goldenWords: game.goldenWords,
    reshufflesUsed,
    goldenLetter: game.goldenLetter,
  };
}

// One line the headless test reads: score, words and chain in the title.
function simResultLine(result) {
  return 'CHAINWORDS SIM score=' + result.score +
    ' words=' + result.words +
    ' chain=' + result.longestChain +
    ' longest=' + (result.longestWord || '-') +
    ' grade=' + result.grade;
}
