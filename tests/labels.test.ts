import { beforeAll, describe, expect, it } from 'vitest';
import { vanilla } from './helpers';

describe('the names of effects, flags and enchantments', () => {
  let modctx: any;
  beforeAll(async () => {
    modctx = (await vanilla()).modctx;
  });
  const card = (o: any) => o.renderOverlay(o).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  const spell = (id: number) => card(modctx.spelllookup[id]);

  it('are those of the spells that make them', () => {
    expect(spell(1214)).toContain('Gem Duration: Dome of Misdirection');
    expect(spell(1432)).toContain('Gem Duration: Dome of Corruption');
    expect(spell(870)).toContain('Bless/Buff: Invisibility');
    expect(spell(1141)).toContain('Bless/Buff: Spirit Sight');
  });

  it('are those of the modding manual', () => {
    expect(card(modctx.wpnlookup[185])).toContain('Hits both rider and mount'); // Lightning Swarm
    expect(card(modctx.wpnlookup[289])).toContain('AN damage that only affects magic beings'); // Moon Blade
    expect(spell(755)).toMatch(/Cannot target terrain : \(Mountains, Border Mountains\)/); // Lost Land
  });

  it('are there for the newer flags', () => {
    expect(card(modctx.sitelookup[532])).toContain('Not in Flooded Caves');
    expect(spell(1330)).toContain('Hidden Enchantment');
  });

  it('say what a weapon does', () => {
    expect(card(modctx.wpnlookup[150])).toContain('Wound Chest');
    expect(card(modctx.wpnlookup[263])).toContain('Catch in Net');
    expect(card(modctx.wpnlookup[263])).not.toContain('Unknown');
  });

  it('are there for every key of a spell, weapon or armor', () => {
    const rows = ['spell', 'weapon', 'armor'].flatMap((t) => modctx['attributes_by_' + t]);
    expect(rows.length).toBeGreaterThan(1000);
    expect(rows.filter((r: any) => !modctx.attribute_keys_lookup[r.attribute])).toEqual([]);
  });
});
