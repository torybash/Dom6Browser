import { describe, expect, it } from 'vitest';
import { independentsFile } from '../src/data/extensions/independentsFile';
import { vanilla } from './helpers';

const file = async () => independentsFile((await vanilla()).Independents, 'abc123');

describe('independents.json, the published data file', () => {
  it('has every vanilla type with its local recruits', async () => {
    const f = await file();
    expect(f.format).toBe(1);
    expect(f.source.dom6inspector).toBe('abc123');
    expect(f.types).toHaveLength(82);
    expect(f.types[0]).toEqual({
      id: 25, name: 'Barbarians', eras: expect.any(Array), troops: [139, 140], commanders: [141],
    });
  });

  it('names only units that exist', async () => {
    const f = await file();
    const lookup = (await vanilla()).modctx.unitlookup;
    const seen = [f.seen.garrison, f.seen.throneGuardians].flatMap((s) => [s.troops, s.commanders]);
    const ids = [
      ...f.types.flatMap((t) => [...t.troops, ...t.commanders]),
      ...seen.flatMap((byEra) => Object.values(byEra).flat()),
    ];
    expect(ids.filter((id) => !lookup[id])).toEqual([]);
  });

  it('only lists seen units for eras that have rolls', async () => {
    const { seen } = await file();
    for (const era of ['EA', 'MA', 'LA'] as const) {
      const n = seen.garrison.troops[era].length;
      expect(n > 0, era).toBe(seen.rolls[era] > 0);
    }
  });
});
