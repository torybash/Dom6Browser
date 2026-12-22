#!/usr/bin/env node
// Writes public/data/independents.json, the data file other tools read. Part of `npm run build`.
// Needs public/gamedata (`npm run sync`). Loads the app's own data layer through Vite.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { sha } = JSON.parse(readFileSync(join(root, 'upstream.json'), 'utf8'));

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
  const file = independentsFile(DMI.Independents, sha);
  mkdirSync(join(root, 'public', 'data'), { recursive: true });
  writeFileSync(join(root, 'public', 'data', 'independents.json'), JSON.stringify(file));
  console.log(`public/data/independents.json: ${file.types.length} independent types`);
} finally {
  await vite.close();
}
