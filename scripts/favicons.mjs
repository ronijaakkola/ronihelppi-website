#!/usr/bin/env node
// Write the site's icons into public/ from the r/h mark:
//
//   npm run favicons
//
//   favicon.svg           the mark with no tile, coloured for the light scheme and
//                         recoloured by a prefers-color-scheme rule inside the file
//   favicon.ico           16, 32 and 48 px on the dark tile, for browsers that
//                         take no SVG icon and so cannot follow the scheme
//   apple-touch-icon.png  180 px, dark tile to the edge (iOS rounds it itself)
//   favicon-512.png       512 px, dark rounded tile
//
// The mark is the header's, drawn heavier (14 instead of 10) so it survives at
// 16 px. The light scheme uses the header's colours; the dark scheme's quiet
// ends are lighter than the header's, which would vanish on a dark tab bar. Stem at x 32, arch centre (50, 62)
// radius 18, leg at x 68.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const LIGHT = { r: '#23802d', ends: '#b9b3a8' };
const DARK = { r: '#86e57f', ends: '#8b8a86', tile: '#161616' };

const BREAK = '61.57 48.21';
const ENDS = `M32 62 L32 12 M${BREAK} A18 18 0 0 1 68 62 L68 84`;
const R = `M32 84 L32 62 A18 18 0 0 1 ${BREAK}`;
// The mark's box with a 14 wide line is 50 x 86, centred on (50, 48)
const placed = (scale) => `translate(50 50) scale(${scale}) translate(-50 -48)`;
const open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="14">';

const adaptive = `${open}
<style>
  .ends { stroke: ${LIGHT.ends}; }
  .r { stroke: ${LIGHT.r}; }
  @media (prefers-color-scheme: dark) {
    .ends { stroke: ${DARK.ends}; }
    .r { stroke: ${DARK.r}; }
  }
</style>
<g transform="${placed(1.08)}">
  <path class="ends" d="${ENDS}"/>
  <path class="r" d="${R}"/>
</g>
</svg>
`;

const tile = (radius, scale) =>
  `${open}<rect width="100" height="100" rx="${radius}" fill="${DARK.tile}"/><g transform="${placed(scale)}"><path d="${ENDS}" stroke="${DARK.ends}"/><path d="${R}" stroke="${DARK.r}"/></g></svg>`;

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * (size / 100) * 4 }).resize(size, size).png().toBuffer();

// An .ico is a directory of entries followed by the images, here stored as PNG
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const out = (name) => join('public', name);
writeFileSync(out('favicon.svg'), adaptive);
writeFileSync(out('favicon.ico'), ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tile(22, 0.86), size) })))));
writeFileSync(out('apple-touch-icon.png'), await png(tile(0, 0.72), 180));
writeFileSync(out('favicon-512.png'), await png(tile(22, 0.8), 512));
console.log('Wrote favicon.svg, favicon.ico, apple-touch-icon.png and favicon-512.png to public/');
