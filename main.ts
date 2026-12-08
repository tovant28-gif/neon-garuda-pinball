// Neon Garuda Pinball — the dossier builder.
// Copies game/ and screenshots/ beside this file into the output
// directory (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json
// with the vendored make.fun library, enforcing the scorer's caps.

import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

await mkdir(out, { recursive: true });
await cp(join(here, 'game'), join(out, 'game'), { recursive: true });
await cp(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, caps);
await writeFile(join(out, 'dossier.json'), dossier);

const cover = await readFile(join(out, 'dossier.json'), 'utf8');
const parsed = JSON.parse(cover);
console.log(`dossier written: ${dossier.length} bytes, ${parsed.images.length} screenshots`);
console.log(`cover: ${parsed.images[0]?.name}`);
