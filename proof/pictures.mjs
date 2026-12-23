import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
mkdirSync('proof/pictures', { recursive: true });
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]), head = Buffer.alloc(4), tail = Buffer.alloc(4);
  head.writeUInt32BE(data.length); tail.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([head, body, tail]);
};
const colours = [[180,60,60],[60,140,90],[70,90,180],[200,150,50],[130,70,160],[50,150,160],[190,100,70],[90,90,100],[160,160,60],[60,60,140]];
colours.forEach(([r, g, b], n) => {
  const w = 1200, h = 900, row = Buffer.alloc(1 + w * 3);
  for (let x = 0; x < w; x++) row.set(x % (n + 2) === 0 ? [255, 255, 255] : [r, g, b], 1 + x * 3);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 2, 0, 0, 0], 8);
  writeFileSync(`proof/pictures/damage-${n}.png`, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.concat(Array(h).fill(row)))), chunk('IEND', Buffer.alloc(0))]));
});
