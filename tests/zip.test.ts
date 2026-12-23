import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { zip } from '../scripts/zip.mjs';

describe('the zip writer', () => {
  const text = Buffer.from('a line that repeats\n'.repeat(50));
  const noise = Buffer.from([137, 80, 78, 71, 1, 2, 3]);
  const archive: Buffer = zip([['d/a.csv', text], ['d/é.png', noise]]);

  it('lists every file at the place where it starts', () => {
    const end = archive.subarray(-22);
    expect(end.readUInt32LE(0)).toBe(0x06054b50);
    expect(end.readUInt16LE(10)).toBe(2);
    let at = end.readUInt32LE(16);
    const read = [0, 1].map(() => {
      expect(archive.readUInt32LE(at)).toBe(0x02014b50);
      const [method, packed, size, length] = [archive.readUInt16LE(at + 10), archive.readUInt32LE(at + 20), archive.readUInt32LE(at + 24), archive.readUInt16LE(at + 28)];
      const start = archive.readUInt32LE(at + 42);
      expect(archive.readUInt32LE(start)).toBe(0x04034b50);
      const body = archive.subarray(start + 30 + length, start + 30 + length + packed);
      const name = archive.subarray(at + 46, at + 46 + length).toString();
      at += 46 + length;
      const data = method === 8 ? inflateRawSync(body) : body;
      expect(data.length).toBe(size);
      return [name, method, data.toString('hex')];
    });
    expect(read).toEqual([['d/a.csv', 8, text.toString('hex')], ['d/é.png', 0, noise.toString('hex')]]);
  });

  it('makes the same archive from the same files', () => {
    expect(zip([['d/a.csv', text], ['d/é.png', noise]]).equals(archive)).toBe(true);
  });
});
