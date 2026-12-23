import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fetchText, vanilla } from './helpers';

const names = (folder: string) => new Set(readdirSync(join(__dirname, '..', 'data', 'gamedata', folder)));

describe('descriptions from the game', () => {
  it('have the file names that the cards ask for', async () => {
    const DMI = await vanilla();
    const files = { unitdescr: names('unitdescr'), itemdescr: names('itemdescr'), spelldescr: names('spelldescr') };
    const missing = (list: any[], folder: keyof typeof files) =>
      list.filter((o) => {
        DMI.takeContentJobs();
        o.renderOverlay(o);
        const urls: string[] = DMI.takeContentJobs().map((j: any) => j.url).filter(Boolean);
        return !urls.some((u) => files[folder].has(u.split('/').pop()!));
      });
    const { unitdata, itemdata, spelldata } = DMI.modctx;
    expect(missing(unitdata, 'unitdescr').length).toBe(32); // unused units, and Draugherse
    expect(missing(itemdata, 'itemdescr').map((i: any) => i.name)).toEqual(['Armor of Twisted Thorns']);
    // only spells that a mage can research; the others are parts of spells
    expect(missing(spelldata.filter((s: any) => Number(s.school) >= 0), 'spelldescr').map((s: any) => s.name)).toEqual(['Cave Collapse']);
  });

  it('have no two names that differ only in case, which Windows cannot hold', () => {
    for (const folder of ['unitdescr', 'itemdescr', 'spelldescr'])
      expect(new Set([...names(folder)].map((n) => n.toLowerCase())).size).toBe(names(folder).size);
  });

  it('are those of the right thing', async () => {
    expect(await fetchText('gamedata/unitdescr/0007.txt')).toMatch(/^The Emerald Guards are/);
    expect(await fetchText('gamedata/spelldescr/detailsDomeofArcaneWarding.txt')).toMatch(/^Dome Protection/);
    expect(await fetchText('gamedata/spelldescr/EarthGrip.txt')).toContain('swallow a single target');
  });
});
