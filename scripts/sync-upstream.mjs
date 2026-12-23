#!/usr/bin/env node
// Fetches the upstream dom6inspector repo at the pinned SHA and copies its game data into public/, then puts our own
// tables and descriptions (data/gamedata/, read from the game) over the ones they replace. The pictures (data/images/) are all our own.
// Usage: npm run sync [-- --force]
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { repo, sha } = JSON.parse(readFileSync(join(root, 'upstream.json'), 'utf8'));
const vendor = join(root, 'vendor', 'dom6inspector');
const force = process.argv.includes('--force');

const git = (...args) => execFileSync('git', args, { cwd: vendor, stdio: 'inherit' });

function currentSha() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: vendor }).toString().trim();
  } catch {
    return null;
  }
}

if (force || currentSha() !== sha) {
  rmSync(vendor, { recursive: true, force: true });
  mkdirSync(vendor, { recursive: true });
  git('init', '-q');
  git('remote', 'add', 'origin', repo);
  git('fetch', '-q', '--depth', '1', 'origin', sha);
  git('checkout', '-q', 'FETCH_HEAD');
  console.log(`Fetched ${repo} @ ${sha}`);
} else {
  console.log(`vendor already at ${sha}`);
}

for (const [from, dir] of [[vendor, 'gamedata'], [join(root, 'data'), 'images']]) {
  const dest = join(root, 'public', dir);
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(from, dir), dest, { recursive: true });
  console.log(`Copied ${relative(root, join(from, dir))} -> public/${dir}/`);
}

const own = join(root, 'data', 'gamedata');
const served = join(root, 'public', 'gamedata');
const entries = readdirSync(own, { withFileTypes: true });
// a folder of ours replaces the whole folder, so no text of dom6inspector's stays behind
for (const e of entries) if (e.isDirectory()) rmSync(join(served, e.name), { recursive: true, force: true });
cpSync(own, served, { recursive: true });
const tables = entries.filter((e) => !e.isDirectory()).length;
console.log(`Copied data/gamedata/ -> public/gamedata/ (${tables} tables and ${entries.length - tables} folders of descriptions of our own)`);

if (!existsSync(join(root, 'public'))) mkdirSync(join(root, 'public'));
writeFileSync(
  join(root, 'public', 'gamedata', 'VERSION.json'),
  JSON.stringify({ upstream: repo, sha, synced: new Date().toISOString() }, null, 2),
);
console.log('Done.');
