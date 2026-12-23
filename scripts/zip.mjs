// Writes a zip archive with Node alone. Enough for gamedata.zip: fewer than 65,536 files, less than 4 GB.
import { crc32, deflateRawSync } from 'node:zlib';

const DATE = (1 << 5) | 1; // 1 January 1980: the same files always make the same archive
const UTF8 = 0x0800;

/** @param {[name: string, data: Buffer][]} files names with forward slashes */
export function zip(files) {
  if (files.length > 0xffff) throw new Error(`${files.length} files are too many for this zip writer`);
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [name, data] of files) {
    const path = Buffer.from(name);
    const deflated = deflateRawSync(data, { level: 9 });
    const stored = deflated.length >= data.length; // a PNG is compressed already
    const body = stored ? data : deflated;

    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); // version needed
    common.writeUInt16LE(UTF8, 2);
    common.writeUInt16LE(stored ? 0 : 8, 4);
    common.writeUInt16LE(DATE, 8);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(body.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(path.length, 22);

    parts.push(Buffer.from('PK\x03\x04'), common, path, body);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(offset, 10);
    directory.push(Buffer.from('PK\x01\x02'), Buffer.from([20, 0]), common, place, path);
    offset += 4 + common.length + path.length + body.length;
  }
  const size = directory.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...directory, end]);
}
