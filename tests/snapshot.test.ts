// What the site shows, pinned: the html and the fields of every entity. A few cards are kept whole, to read what
// changed. For all of them there is a fingerprint per hundred ids, to find where something changed.
//
// After an intended change, or new game data: `npx vitest run tests/snapshot.test.ts -u`, then read the diff of
// tests/snapshots/. Changed fingerprints need a reason: only the cards that you meant to change should be among them.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { KINDS, normalizeHtml, serializeEntity } from './entities';
import { vanilla, withMods } from './helpers';

/** Different kinds of cards: a net, a mounted unit, a mage with random paths, a summoning, a throne, ... */
const VANILLA = [
  'wpn 263', 'armor 21', 'item 1', 'unit 21', 'unit 1032', 'unit 1293', 'spell 1474', 'spell 636', 'site 532', 'merc 1',
  'event 1', 'nation 5',
];
/** Everything that test-mod.dm changes or adds, except the nation: its card is long, and one line of it changes. */
const MODDED = [
  'wpn 8', 'wpn 9', 'wpn 2001', 'armor 21', 'item 530', 'unit 89', 'unit 90', 'unit 92', 'unit 5000', 'spell 636', 'site 1',
];

const file = (name: string) => join(__dirname, 'snapshots', name);

/** [ref, html, fields as json] of every entity. All cards are rendered first, because rendering changes fields. */
function render(DMI: any): [string, string, string][] {
  const all = KINDS.flatMap(([key, kind]) =>
    DMI.modctx[key].map((o: any) => ({ o, ref: `${kind} ${o.id}`, html: normalizeHtml(o.renderOverlay(o)) })),
  );
  return all.map(({ o, ref, html }) => [ref, html, JSON.stringify(serializeEntity(o))]);
}

function cards(entities: [string, string, string][], refs: string[]): string {
  const byRef = new Map(entities.map(([ref, html]) => [ref, html]));
  return refs.map((ref) => `=== ${ref}\n${byRef.get(ref)?.replace(/> ?</g, '>\n<')}\n`).join('\n');
}

function fingerprints(entities: [string, string, string][]): string {
  const hashes = new Map<string, ReturnType<typeof createHash>>();
  for (const [ref, html, fields] of entities) {
    const [kind, id] = ref.split(' ');
    const from = Math.floor(Number(id) / 100) * 100;
    const key = `${kind} ${from}-${from + 99}`;
    if (!hashes.has(key)) hashes.set(key, createHash('sha256'));
    hashes.get(key)!.update(`${ref}\n${html}\n${fields}\n`);
  }
  return [...hashes].map(([key, h]) => `${key}: ${h.digest('hex').slice(0, 12)}\n`).join('');
}

describe('snapshot', () => {
  let plain: [string, string, string][];
  let modded: [string, string, string][];
  beforeAll(async () => {
    plain = render(await vanilla());
    const text = readFileSync(join(__dirname, 'fixtures', 'test-mod.dm'), 'utf8');
    modded = render(await withMods([{ name: 'test-mod.dm', text }]));
  });

  it('cards of the game', () => expect(cards(plain, VANILLA)).toMatchFileSnapshot(file('vanilla.html')));

  it('cards of the test mod', () => expect(cards(modded, MODDED)).toMatchFileSnapshot(file('modded.html')));

  it('every entity', () => expect(fingerprints(plain)).toMatchFileSnapshot(file('fingerprints.txt')));

  it('the test mod changes only what it names', () => {
    const before = new Map(plain.map(([ref, ...rest]) => [ref, rest.join()]));
    const changed = modded.filter(([ref, ...rest]) => before.get(ref) !== rest.join()).map(([ref]) => ref);
    expect(changed).toEqual([...MODDED, 'nation 63']);
  });
});
