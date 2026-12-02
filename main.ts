// main.ts — the hand-in program for CHAINWORDS (make.fun entry).
// Node 22 stdlib only. It copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts.
//
// Usage:  node main.ts
// The output directory is /output, or $MAKEFUN_OUTPUT_DIR when set.
// Never chmods the output directory itself; only files it writes.

import { chmodSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory holding this file.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// The platform's output directory, or its stand-in outside the grader.
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The dossier caps from this bounty's gate.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(name: string): void {
  const from = join(REPO_ROOT, name);
  const to = join(OUTPUT_DIR, name);
  if (!existsSync(from)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

function main(): void {
  // Folders the program creates inside /output are 0755 from birth;
  // the output directory itself is never chmodded.
  mkdirSync(OUTPUT_DIR, { recursive: true, mode: 0o755 });
  copyTreeIntoOutput('game');
  copyTreeIntoOutput('screenshots');
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
  console.log(`main.ts: wrote ${dossierPath} (${dossier.length} bytes)`);
}

main();
