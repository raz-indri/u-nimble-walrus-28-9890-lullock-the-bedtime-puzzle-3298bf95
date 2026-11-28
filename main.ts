// main.ts — hand in the Lullock entry.
// Copies game/ and screenshots/ from beside this file into the output
// directory (MAKEFUN_OUTPUT_DIR, default /output), then writes
// dossier.json there with buildDossier from the dossier house library.
// Run it with Node 22, standard library only:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Print every refusal the dossier house reports, one line each, and fail.
function reportRefusal(error: unknown): never {
  if (error instanceof DossierError) {
    const limit = error.limit === null ? 'input' : `cap ${error.limit}`;
    console.error(`dossier refused (${limit}): ${error.message}`);
  } else if (error instanceof Error) {
    console.error(`dossier refused: ${error.message}`);
  } else {
    console.error(`dossier refused: ${String(error)}`);
  }
  process.exit(1);
}

function copyEntry(name: string): void {
  const from = join(REPO_ROOT, name);
  const to = join(OUTPUT_DIR, name);
  if (!existsSync(from)) {
    console.error(`dossier refused (input): ${name}/ is missing beside main.ts`);
    process.exit(1);
  }
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyEntry('game');
  copyEntry('screenshots');
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT_DIR, CAPS);
  } catch (error) {
    reportRefusal(error);
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote ${join(OUTPUT_DIR, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
