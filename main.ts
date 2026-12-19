// Tideglass Courier — entry program for the make.fun best-flight-game bounty
// (best-flight-game-20261219-1200). Node 22, standard library only.
//
// The game is the game/ folder beside this file: plain static files a desktop
// browser plays offline (game/index.html plus its ES modules — no library, no
// network request, every pixel and sound made in code). This program hands it
// in: it copies game/ and screenshots/ to /output and writes
// /output/dossier.json with buildDossier from the kit's vendored library
// (vendor/makefun-game.ts, copied unchanged), exactly as the kit requires.
//
//   Serve locally:   node serve.ts        then open http://localhost:8080
//   Dry-run hand-in: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The copy is deterministic: same repository in, same /output bytes out, so
// the grader's two runs agree byte for byte.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: screenshots at most 4 and 256 KiB each, game/ at most
// 993 entries and 48 MiB, paths at most 1000 bytes. Only text_max_bytes shapes
// the dossier bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Tideglass Courier handed in: game/, screenshots/ and dossier.json are in', out);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // The grader keeps a run's output from you, so this local message is where
    // a refusal is read before submitting: name it plainly and exit non-zero.
    console.error(`main.ts: no dossier.json written — buildDossier refuses this entry: ${err.message}`);
    console.error('Check screenshots/ (3-4 images, each at most 256 KiB) and game/ (at most 993 entries, 48 MiB).');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
