#!/usr/bin/env node
// Copies the game data (data/gamedata/ and data/images/, read from the game) into public/, where the site and the tests
// read it. Usage: npm run sync
import { cpSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const dir of ['gamedata', 'images']) {
  const dest = join(root, 'public', dir);
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(root, 'data', dir), dest, { recursive: true });
  console.log(`Copied data/${dir}/ -> public/${dir}/`);
}
