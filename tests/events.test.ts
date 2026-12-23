import { describe, expect, it } from 'vitest';
import { eventTitle } from '../src/data/extensions/events';
import { vanilla, withMods } from './helpers';

const ev = async (id: number) => (await vanilla()).modctx.eventlookup[id].ev;

describe('event model', () => {
  it('reads the chance and gives uncertain opcodes their likely name', async () => {
    const DMI = await vanilla();
    const withRare = DMI.modctx.eventdata.find((o: any) => o.req_rare !== undefined);
    expect(withRare.ev.chance).toBe(parseInt(withRare.req_rare, 10));
    const guessed = DMI.modctx.eventdata.find((o: any) => o.req_6300 !== undefined);
    expect(guessed.ev.reqs.cataclysmturn).toEqual([guessed.req_6300]);
    expect(guessed.ev.reqs['6300']).toBeUndefined();
  });

  it('has the values and names of the game', async () => {
    // four different units, not the first one four times
    expect(new Set((await ev(1440)).reqs.nomnr)).toEqual(new Set(['3046', '3047', '3048', '3049']));
    expect((await ev(5)).effs['24d6units']).toEqual(['30']);
    expect((await ev(3227)).reqs.mnr).toBeUndefined();
    // a text with line breaks keeps its end and its effects
    const letter = (await vanilla()).modctx.eventlookup[3229];
    expect(letter.description).toContain('Remember your end');
    expect(letter.effects).toContain('com 3287');
  });

  it('builds readable titles', () => {
    expect(eventTitle('A festival was held in the honor of ##godname##. Everyone was celebrating.')).toBe(
      'A festival was held in the honor of the God',
    );
    expect(eventTitle('Strange lights were seen. [Volcano]')).toBe('Strange lights were seen');
  });

  it('classifies rarity', async () => {
    expect((await ev(0)).kind).toBe('good');
    expect((await ev(3200)).kind).toBe('global');
  });

  it('links a chain and gives roles', async () => {
    const start = await ev(1772);
    expect(start.role).toBe('start');
    expect(start.next.map((l: any) => l.id)).toContain(1773);
    const mid = await ev(1773);
    expect(mid.prev.map((l: any) => l.id)).toContain(1772);
    expect(mid.storyline).toBe(start.storyline);
  });

  it('follows delays to the next event id', async () => {
    expect((await ev(3200)).next).toContainEqual({ id: 3201, via: 'delay', turns: 1 });
  });

  it('inherits story level through a chain', async () => {
    const start = await ev(1772);
    expect(start.storyEffective).toBeGreaterThan(0);
    expect((await ev(1773)).story).toBe(0);
    expect((await ev(1773)).storyEffective).toBe(start.storyEffective);
    expect((await ev(0)).storyEffective).toBe(0);
  });

  it('keeps shared world-state codes out of storylines', async () => {
    const DMI = await vanilla();
    expect(DMI.eventWorldFlags.has(-44)).toBe(true);
    const sizes = DMI.eventStorylines.map((s: any) => s.events.length);
    expect(Math.max(...sizes)).toBeLessThan(100);
  });

  it('is not an enumerable field (golden parity)', async () => {
    const DMI = await vanilla();
    expect(Object.keys(DMI.modctx.eventlookup[0])).not.toContain('ev');
  });

  it('handles modded events', async () => {
    const DMI = await withMods([
      {
        name: 'ev.dm',
        text: '#newevent\n#rarity -1\n#req_rare 25\n#req_story 2\n#msg "A modded wonder. [Nowhere]"\n#code -900\n#end\n',
      },
    ]);
    const o = DMI.modctx.eventdata.find((e: any) => e.ev?.title === 'A modded wonder');
    expect(o.ev.chance).toBe(25);
    expect(o.ev.story).toBe(2);
  });
});
