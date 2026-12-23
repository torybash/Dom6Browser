import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadData, type ModFile } from '../src/data/load';

const PUBLIC = join(__dirname, '..', 'public');
const UPSTREAM = join(__dirname, '..', 'vendor', 'dom6inspector');

export const fetchText = (path: string) => readFile(join(PUBLIC, path), 'utf8');

let cached: Promise<any> | null = null;
/** Vanilla data, loaded once per test file. */
export function vanilla() {
  return (cached ??= loadData({ fetchText }));
}

export function withMods(mods: ModFile[]) {
  return loadData({ fetchText, mods });
}

/** dom6inspector's own data, without this app's tables and corrections: what the golden fixtures were made from. */
export function uncorrected(mods: ModFile[] = []) {
  return loadData({ fetchText: (path) => readFile(join(UPSTREAM, path), 'utf8'), mods, corrections: false });
}
