import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { vanilla } from './helpers';

const DATA = join(__dirname, '..', 'data');
const missing = (list: any[], url: (o: any) => string | undefined) =>
  list.filter((o) => { const u = url(o); return u && !existsSync(join(DATA, u)); }).map((o) => `${o.id} ${o.name}`);

describe('pictures from the game', () => {
  let ctx: any;
  const pictures = new Map<any, any>();
  beforeAll(async () => {
    const DMI = await vanilla();
    ctx = DMI.modctx;
    for (const u of ctx.unitdata) {
      DMI.MUnit.prepareForRender(u);
      pictures.set(u, { ...u.sprite }); // a glamour copy shares the object with its unit, and spoils the rider's address
    }
  });

  it('are there for every unit, in both poses, and for every rider', () => {
    const units = ctx.unitdata.filter((u: any) => Number.isInteger(Number(u.id)));
    const riders = units.filter((u: any) => u.unmountedspr);
    expect(riders.length).toBeGreaterThan(200);
    for (const pose of ['url1', 'url2']) expect(missing(units, (u) => pictures.get(u)[pose])).toEqual(['1080 XXX - Archerless Chariot']);
    for (const pose of ['unmountedspr1', 'unmountedspr2']) expect(missing(riders, (u) => pictures.get(u)[pose])).toEqual([]);
  });

  it('are there for every item and every site', () => {
    expect(missing(ctx.itemdata, (i) => i.sprite)).toEqual([]);
    expect(ctx.sitedata.filter((s: any) => !s.url)).toEqual([]);
    expect(missing(ctx.sitedata, (s) => s.url)).toEqual([]);
  });

  it('are there for every icon in the style sheet', () => {
    const css = readFileSync(join(__dirname, '..', 'src', 'styles', 'index.css'), 'utf8');
    const urls = [...css.matchAll(/url\('\/(images\/[^']+)'\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(20);
    expect(urls.filter((u) => !existsSync(join(DATA, u)))).toEqual([]);
  });

  it('start with the first Fire picture, which has number 0', () => {
    expect(ctx.sitelookup['the smouldercone']?.url ?? ctx.sitedata.find((s: any) => s.name === 'The Smouldercone').url)
      .toBe('images/sites/sites_0000.png');
  });

  it('have no file that nothing shows', () => {
    const shown = new Set([...pictures.values()].flatMap((s) => [s.url1, s.url2, s.unmountedspr1, s.unmountedspr2]));
    expect(readdirSync(join(DATA, 'images', 'sprites')).filter((f) => !shown.has(`images/sprites/${f}`))).toEqual([]);
  });
});
