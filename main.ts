// NEONFALL's handover program (Node 22, standard library only). The game is
// this directory's game/ folder: plain static files a desktop browser loads
// offline, no build step and no network. This program hands it in: it copies
// game/ and screenshots/ to the output directory and writes dossier.json
// there with the vendored make.fun library, which is what the judge reads.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: at most 4 screenshots of 256 KiB each, at most 993
// files and 48 MiB under game/, no path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`handed in: game/ and screenshots/ copied to ${out}, dossier.json written`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused this entry: ${err.message}`);
  } else {
    console.error(`handover failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
