// Makes start.ico and stop.ico: the final app icon with a play or stop badge. Run only when the logo changes.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const logo = readFileSync(new URL('../assets/logo/excalibur-bcr-app-icon.svg', import.meta.url), 'utf8');
const badge = (fill, shape) =>
  `<circle cx="388" cy="388" r="116" fill="${fill}" stroke="#fff" stroke-width="16"/><path d="${shape}" fill="#fff"/></svg>`;
const icons = {
  start: badge('#1e8e4e', 'M352 324 L458 388 L352 452 Z'),
  stop: badge('#c0392b', 'M342 342 H434 V434 H342 Z'),
};
for (const [name, extra] of Object.entries(icons)) {
  const svg = Buffer.from(logo.replace('</svg>', extra));
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngs = await Promise.all(sizes.map((s) => sharp(svg).resize(s, s).png().toBuffer()));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  pngs.forEach((png, i) => {
    const p = 6 + 16 * i;
    head[p] = head[p + 1] = sizes[i] % 256; // 0 means 256
    head.writeUInt16LE(1, p + 4);
    head.writeUInt16LE(32, p + 6);
    head.writeUInt32LE(png.length, p + 8);
    head.writeUInt32LE(offset, p + 12);
    offset += png.length;
  });
  writeFileSync(new URL(`${name}.ico`, import.meta.url), Buffer.concat([head, ...pngs]));
}
