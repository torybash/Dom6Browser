import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyCorrections, CORRECTIONS, type Corrections } from '../src/data/extensions/corrections';
import type { Row } from '../src/data/tsv';
import { vanilla } from './helpers';

const EMPTY: Corrections = {
  gameVersion: '2', dataVersion: '1', cells: [], rows: [], attributes: [], labels: [], sprites: {},
};
const cell = { file: 'BaseU.csv', id: 7, column: 'size', from: '8', to: '9' };

/** Runs corrections over small tables and returns the tables. */
function correct(tables: Record<string, Row[]>, c: Partial<Corrections>) {
  applyCorrections((file) => tables[file], { ...EMPTY, ...c });
  return tables;
}

describe('corrections', () => {
  it('changes a cell only while it holds the old value', () => {
    expect(correct({ 'BaseU.csv': [{ id: '7', size: '8' }] }, { cells: [cell] })['BaseU.csv'][0].size).toBe('9');
    expect(correct({ 'BaseU.csv': [{ id: '7', size: '10' }] }, { cells: [cell] })['BaseU.csv'][0].size).toBe('10');
  });

  it('treats an empty cell as "" and can empty one', () => {
    const cells = [{ ...cell, from: '', to: '2' }, { ...cell, column: 'hp', from: '5', to: '' }];
    expect(correct({ 'BaseU.csv': [{ id: '7', hp: '5' }] }, { cells })['BaseU.csv']).toEqual([{ id: '7', size: '2' }]);
  });

  it('replaces and adds rows, and leaves them alone once dom6inspector has them', () => {
    const rows = [
      { file: 'BaseU.csv', id: 7, replaces: 'Old', values: { id: '7', name: 'New' } },
      { file: 'BaseU.csv', id: 8, replaces: null, values: { id: '8', name: 'Old' } },
    ];
    expect(correct({ 'BaseU.csv': [{ id: '7', name: 'Old' }] }, { rows })['BaseU.csv'].map((r) => r.name)).toEqual(['New', 'Old']);
    const caughtUp = [{ id: '7', name: 'New', hp: '1' }, { id: '8', name: 'Old', hp: '1' }];
    expect(correct({ 'BaseU.csv': structuredClone(caughtUp) }, { rows })['BaseU.csv']).toEqual(caughtUp);
  });

  it('adds an attribute once', () => {
    const attributes = [{ file: 'attributes_by_spell.csv', id: 3, attribute: 708, value: 1 }];
    const row = { spell_number: '3', attribute: '708', raw_value: '1' };
    expect(correct({ 'attributes_by_spell.csv': [] }, { attributes })['attributes_by_spell.csv']).toEqual([row]);
    expect(correct({ 'attributes_by_spell.csv': [row] }, { attributes })['attributes_by_spell.csv']).toEqual([row]);
  });
});

describe(`the corrections for Dominions ${CORRECTIONS.gameVersion}`, () => {
  it('name no table that is read from the game itself', () => {
    const own = readdirSync(join(__dirname, '..', 'data', 'gamedata'));
    const corrected = [...CORRECTIONS.cells, ...CORRECTIONS.rows, ...CORRECTIONS.attributes].map((c) => c.file);
    expect(corrected.filter((f) => own.includes(f))).toEqual([]);
  });

  it('Summon Brine Bulls summons the Brine Bull', async () => {
    const DMI = await vanilla();
    const { unitlookup, spelllookup } = DMI.modctx;
    const bull = unitlookup['brine bull'];
    expect(bull.id).toBe(4135);
    expect(unitlookup['debug senpai'].id).toBe(4136);
    const html = spelllookup['summon brine bulls'].renderOverlay(spelllookup['summon brine bulls']);
    expect(html).toContain('Brine Bull');
    expect(bull.renderOverlay(bull)).toContain('0000_1.png'); // not the picture of the unit that had its id
    expect(unitlookup['debug senpai'].sprite.unitid).toBe(4135);
  });

  it('shows the new flags', async () => {
    const DMI = await vanilla();
    const { sitelookup, spelllookup } = DMI.modctx;
    expect(sitelookup[532].renderOverlay(sitelookup[532])).toContain('Not in Flooded Caves');
    expect(spelllookup[1330].renderOverlay(spelllookup[1330])).toContain('Hidden Enchantment');
  });

  it('names what a weapon does where that is known, and says Special where it is not', async () => {
    const { wpnlookup } = (await vanilla()).modctx;
    const card = (id: number) => wpnlookup[id].renderOverlay(wpnlookup[id]);
    expect(card(150)).toContain('Wound Chest');
    expect(card(263)).toContain('Special');
    expect(card(263)).not.toContain('Unknown');
  });
});
