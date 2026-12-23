import { describe, expect, it } from 'vitest';
import { vanilla } from './helpers';

describe('nation lists from the game', () => {
  const nation = async (id: number) => (await vanilla()).modctx.nationdata.find((n: any) => n.id === id);
  const ids = (list: any[]) => list.map((x) => Number(x?.id ?? x));

  it('offer the bodies of a realm, but not the other forms of a goddess', async () => {
    const pretenders = ids((await nation(13)).pretenders); // EA Ulm
    expect(pretenders).toEqual(expect.arrayContaining([2194, 4107, 4108])); // Draugadrott, Great and Ghost Moose
    expect(pretenders).not.toContain(3077); // a form of the Morrigna, without a starting dominion
  });

  it('leave out a body the nation is denied, and the Royal Guard', async () => {
    expect(ids((await nation(6)).pretenders)).not.toContain(602); // Mekone does not get the Titan of Heaven
    expect(ids((await nation(9)).pretenders)).not.toContain(134);
  });

  it('give MA Oceania its own coastal troops', async () => {
    expect(ids((await nation(87)).coastrec)).toEqual(expect.arrayContaining([2407, 2409]));
    expect(ids((await nation(87)).coastrec)).not.toContain(2377); // of EA Oceania
  });
});
