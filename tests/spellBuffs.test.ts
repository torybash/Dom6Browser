import { describe, expect, it } from 'vitest';
import { vanilla } from './helpers';
import { buffOptions } from '../src/data/extensions/spellBuffs';

const run = (DMI: any, f: Record<string, any>) => {
  const grid = DMI.MSpell.grid;
  const args = grid.getSearchArgs(f);
  return grid.data().filter((o: any) => grid.searchFilter(o, args)).map((o: any) => o.name);
};
const valueOf = (DMI: any, label: string) => buffOptions(DMI).find((o) => o.label === label)?.value;

describe('Spell buff filter', () => {
  it('names the buffs of both tables', async () => {
    const DMI = await vanilla();
    expect(valueOf(DMI, 'Barkskin')).toBe('10.4');
    expect(valueOf(DMI, 'Mistform')).toBe('23.16');
    // a bit far above 32
    expect(valueOf(DMI, 'Mind Blank')).toBe('10.47');
  });

  it('starts with "no filter" and leaves out bits without a real name', async () => {
    const DMI = await vanilla();
    const options = buffOptions(DMI);
    expect(options[0]).toEqual({ value: '', label: 'Any spell' });
    expect(options.length).toBeGreaterThan(40);
    expect(options.filter((o) => /^[?<]/.test(o.label))).toEqual([]);
  });

  it('finds spells that give a buff under another name', async () => {
    const DMI = await vanilla();
    const names = run(DMI, { buff: '10.4' });
    expect(names).toEqual(expect.arrayContaining(['Barkskin', 'Personal Barkskin', 'Group Barkskin', 'Wooden Warriors', 'Oaken Army']));
    expect(names).not.toContain('Stoneskin');
  });

  it('finds a buff that an attached effect gives', async () => {
    const DMI = await vanilla();
    expect(run(DMI, { buff: '10.4' })).toContain('Strength of Gaia');
  });

  it('works with the other filters', async () => {
    const DMI = await vanilla();
    expect(run(DMI, { buff: '10.4', str: 'army' })).toEqual(['Oaken Army']);
    expect(run(DMI, { buff: '23.16' })).toContain('Mistform');
  });
});
