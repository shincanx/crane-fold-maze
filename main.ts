// Paperfold hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output
// directory and writes dossier.json with the vendored make.fun library,
// exactly the layout the kit starter demonstrates.
// Local check:  MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

// Fail early with a readable reason instead of letting the dossier
// describe an empty or half-copied game: a missing game/ means this
// checkout is incomplete, and no output we could write would fix that.
if (!existsSync(join(gameDir, 'index.html'))) {
  throw new Error(
    `Paperfold: game/index.html not found next to main.ts (looked in ${gameDir}) — run from a complete checkout.`,
  );
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });
} else {
  // Screenshots are expected by the dossier caps, so say so loudly
  // rather than silently shipping an entry with none.
  console.warn('Paperfold: warning — screenshots/ is missing, dossier will list none.');
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

// Verify the hand-in actually landed before claiming success: the
// grader reads exactly these paths, so a silent partial copy here
// would otherwise surface only as a failed check much later.
for (const required of ['game/index.html', 'dossier.json']) {
  if (!existsSync(join(out, required))) {
    throw new Error(`Paperfold: expected ${required} in the output directory, but it is missing.`);
  }
}
console.log('Paperfold: game/, screenshots/ and dossier.json written to', out);
