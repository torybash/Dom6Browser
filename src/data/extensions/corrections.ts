// New in this app: what the game changed after the dom6inspector data was made, for the files that still
// come from dom6inspector. The list is a copy from a repo with the shared game data, which checks it
// against the game (see README, "Corrections").
//
// Every correction says what it replaces and is skipped when the data says something else. So when
// dom6inspector catches up, its data wins and the correction does nothing.
import correctionsJson from '../corrections/gamedata.json';
import type { Row } from '../tsv';

interface Cell {
  file: string;
  id: number;
  column: string;
  /** '' for an empty cell */
  from: string;
  to: string;
  note?: string;
}

export interface Corrections {
  /** the game version the corrected data is right for */
  gameVersion: string;
  /** the game version of the dom6inspector data they were made for */
  dataVersion: string;
  cells: Cell[];
  /** whole rows; `replaces` is the name the row has now, null when there is none yet */
  rows: { file: string; id: number; replaces: string | null; values: Row; note?: string }[];
  /** lines added to one of the attributes_by_* files */
  attributes: { file: string; id: number; attribute: number; value: number; note?: string }[];
  /** names for flags that are new */
  labels: { file: string; id: number; name: string }[];
  /** unit id -> the unit id whose picture dom6inspector has for it, or null when it has none */
  sprites: Record<string, number | null>;
}

export const CORRECTIONS = correctionsJson as unknown as Corrections;

const ID_COLUMN: Record<string, string> = {
  'effects_spells.csv': 'record_id',
  'effects_weapons.csv': 'record_id',
  'attributes_by_spell.csv': 'spell_number',
  'attributes_by_weapon.csv': 'weapon_number',
  'attributes_by_armor.csv': 'armor_number',
  'attributes_by_nation.csv': 'nation_number',
  'site_terrain_types.csv': 'bit_value',
};
const NAME_COLUMN: Record<string, string> = { 'site_terrain_types.csv': 'bit_name' };

const idColumn = (file: string) => ID_COLUMN[file] ?? 'id';

/** Corrects freshly parsed tables in place. Call it before the lookups are built. */
export function applyCorrections(table: (file: string) => Row[], c: Corrections = CORRECTIONS): void {
  const indexes = new Map<string, Map<string, Row>>();
  const index = (file: string) => {
    let m = indexes.get(file);
    if (!m) indexes.set(file, (m = new Map(table(file).map((r) => [String(r[idColumn(file)]), r]))));
    return m;
  };

  for (const { file, id, column, from, to } of c.cells) {
    const row = index(file).get(String(id));
    if (!row || (row[column] ?? '') !== from) continue;
    if (to === '') delete row[column];
    else row[column] = to;
  }

  for (const { file, id, replaces, values } of c.rows) {
    const old = index(file).get(String(id));
    if ((old?.name ?? null) !== replaces || (old && replaces === null)) continue;
    const row = { ...values };
    if (old) table(file).splice(table(file).indexOf(old), 1, row);
    else table(file).push(row);
    index(file).set(String(id), row);
  }

  for (const { file, id, attribute, value } of c.attributes) {
    const key = idColumn(file);
    const [i, a, v] = [String(id), String(attribute), String(value)];
    if (table(file).some((r) => r[key] === i && r.attribute === a && r.raw_value === v)) continue;
    table(file).push({ [key]: i, attribute: a, raw_value: v });
  }

  for (const { file, id, name } of c.labels) {
    if (!index(file).has(String(id))) table(file).push({ [idColumn(file)]: String(id), [NAME_COLUMN[file] ?? 'name']: name });
  }
}

/** Drops labels that say only "<Unknown>", which a browser takes for a tag. Such a weapon then shows "Special". */
export function dropUnknownLabels(labels: Row[]): void {
  labels.splice(0, labels.length, ...labels.filter((r) => r.bit_name?.trim() !== '<Unknown>'));
}

/**
 * dom6inspector's pictures are named by the unit ids of its game version. An id that means another unit now
 * needs another picture.
 * `units` are the rows after the legacy PreMod step, which gives each its sprite object.
 */
export function correctSprites(units: Row[], c: Corrections = CORRECTIONS): void {
  for (const u of units) {
    const id = String(u.id);
    // dom6inspector has no picture 0, so the missing-image placeholder shows
    if (id in c.sprites) u.sprite.unitid = c.sprites[id] ?? 0;
  }
}
