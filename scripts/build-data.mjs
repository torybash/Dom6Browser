#!/usr/bin/env node
// Writes the two data files other tools read to public/data/: independents.json, and gamedata.zip with the tables and
// pictures. Part of `npm run build`. Needs public/gamedata (`npm run sync`). Loads the app's own data layer through Vite.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { zip } from './zip.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'data');
const gamedata = join(root, 'data', 'gamedata');
const { gameVersion } = JSON.parse(readFileSync(join(gamedata, 'version.json'), 'utf8'));
mkdirSync(out, { recursive: true });

const vite = await createServer({
  root,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { loadData } = await vite.ssrLoadModule('/src/data/load.ts');
  const { independentsFile } = await vite.ssrLoadModule('/src/data/extensions/independentsFile.ts');
  const DMI = await loadData({ fetchText: async (path) => readFileSync(join(root, 'public', path), 'utf8') });
  const file = independentsFile(DMI.Independents, gameVersion);
  writeFileSync(join(out, 'independents.json'), JSON.stringify(file));
  console.log(`public/data/independents.json: ${file.types.length} independent types`);
} finally {
  await vite.close();
}

// One folder, so that unpacking it by hand makes one too. The descriptions are left out: no reader uses them.
const FOLDER = 'dom6-data';
const README = `Tables and pictures of Dominions ${gameVersion}, from Dom6Browser: https://github.com/torybash/Dom6Browser

They are read from the game, and are copyrighted by Illwinter Game Design. The names of effects and flags began as a
copy of the lookup tables of dom6inspector (https://github.com/larzm42/dom6inspector), which is licensed under GPLv3.
`;
const tables = readdirSync(gamedata, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => `gamedata/${e.name}`);
const images = join(root, 'data', 'images');
const pictures = readdirSync(images).flatMap((d) => readdirSync(join(images, d)).map((f) => `images/${d}/${f}`));
const archive = zip([
  [`${FOLDER}/README.txt`, Buffer.from(README)],
  ...[...tables, ...pictures].sort().map((f) => [`${FOLDER}/${f}`, readFileSync(join(root, 'data', f))]),
]);
writeFileSync(join(out, 'gamedata.zip'), archive);
console.log(`public/data/gamedata.zip: ${tables.length} files of tables, ${pictures.length} pictures, ${(archive.length / 2 ** 20).toFixed(1)} MB`);
