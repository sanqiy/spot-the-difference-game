// Twin Lanterns hand-in program.
//
// The grader runs this file with Node 22 in a sandbox: the repository sits
// read-only beside it and /output is writable. The job is to hand in the
// playable game exactly as it ships here — copy game/ and screenshots/ into
// the output directory, then write dossier.json with the kit library's
// buildDossier so the judge's summary matches the files byte for byte.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this bounty grades with (see competition.yaml in the kit):
// dossier text 160 KiB, at most 4 screenshots of 256 KiB, game/ at most
// 993 entries and 48 MiB so the whole output stays under the platform cap.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function requireDir(name: string): string {
  const path = join(repoRoot, name);
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    fail(`${name}/ is missing beside main.ts — the entry cannot hand in its game`);
  }
  return path;
}

const gameDir = requireDir('game');
const shotsDir = requireDir('screenshots');

if (!existsSync(join(gameDir, 'index.html'))) {
  fail('game/index.html is missing — there is no page for a browser to open');
}

const shots = readdirSync(shotsDir)
  .filter((name) => !name.startsWith('.'))
  .sort();
if (shots.length < 3 || shots.length > CAPS.screenshots.max) {
  fail(`screenshots/ holds ${shots.length} files; the bounty wants 3 or 4 renders of the game`);
}
for (const name of shots) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > CAPS.screenshots.max_bytes) {
    fail(`screenshots/${name} is ${bytes} bytes, over the ${CAPS.screenshots.max_bytes}-byte cap`);
  }
}

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(
  `Twin Lanterns handed in: game/ + ${shots.length} screenshots (${shots.join(', ')}) ` +
  `+ dossier.json (${dossier.length} bytes) -> ${outDir}`,
);
