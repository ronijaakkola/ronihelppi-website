// Builds design-assets/logo/tile-contrast-explorations.pen: light-theme colours for the mark on its tile.
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-tile-contrast-board.mjs | pen interactive --out design-assets/logo/tile-contrast-explorations.pen
//
// The quiet ends of the h sit between the r and the tile in brightness, so they can
// only separate from both when the r is darker or the tile lighter. The ratios under
// each option are WCAG contrast ratios computed here.

const PAGE = '#f7f3eb';
const INK = '#1c1b18';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const options = [
  { name: 'A  As on the last board', note: 'Button-colour tile, site green, ends darkened to show on the tile. The ends ended up close to the r.', tile: '#e5dfd2', r: '#23802d', ends: '#a39c90' },
  { name: 'B  Lighter ends', note: 'The original pale grey. Further from the r, but now fading into the tile.', tile: '#e5dfd2', r: '#23802d', ends: '#b9b3a8' },
  { name: 'C  Deeper green', note: 'Same tile, the r in your darker text green. Buys a little room on the r side.', tile: '#e5dfd2', r: '#1d6e27', ends: '#aaa499' },
  { name: 'D  Darkest green', note: 'The r pushed to a forest green. Clear separation, but it stops looking like your accent.', tile: '#e5dfd2', r: '#14531c', ends: '#a09a8e' },
  { name: 'E  Lighter tile', note: 'The tile in your surface colour, one step lighter, with the deeper green.', tile: '#efeae0', r: '#1d6e27', ends: '#b1ab9f' },
  { name: 'F  Paper tile', note: 'A tile lighter than the page, held by a hairline. The site green stays as it is.', tile: '#fdfbf6', r: '#23802d', ends: '#b9b3a8', edge: true },
  { name: 'G  Paper tile, deeper green', note: 'Both moves at once: the most room on either side of the ends.', tile: '#fdfbf6', r: '#1d6e27', ends: '#b3ada2', edge: true },
  { name: 'H  Ink ends', note: 'Gives up the quiet h: the ends in the text colour, the r in green. Hue does the separating.', tile: '#e5dfd2', r: '#23802d', ends: '#1c1b18' },
];

const n = (v) => Math.round(v * 100) / 100;
const js = (v) => JSON.stringify(v);
const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);

function tile(parent, o, size, markH) {
  const w = (markH * 48) / 84;
  const path = { type: 'path', x: 0, y: 0, width: n(w), height: n(markH), viewBox: [26, 6, 48, 84], strokeWidth: n((markH / 84) * 10), strokeLinecap: 'round' };
  return (
    `c=Insert(${parent},${js({ type: 'frame', name: 'Tile', width: size, height: size, cornerRadius: n(size * 0.29), fill: o.tile, alignItems: 'center', justifyContent: 'center', ...(o.edge ? { stroke: '#1c1b1830', strokeWidth: n(Math.max(1, size / 38)), strokeAlignment: 'inner' } : {}) })})\n` +
    `m=Insert(c,${js({ type: 'frame', name: 'Mark', layout: 'none', width: n(w), height: n(markH) })})\n` +
    `Insert(m,${js({ ...path, name: 'h ends', geometry: 'M32 44 L32 12 M61.57 48.21 A18 18 0 0 1 68 62 L68 84', stroke: o.ends })})\n` +
    `Insert(m,${js({ ...path, name: 'r', geometry: 'M32 44 L32 84 M32 62 A18 18 0 0 1 61.57 48.21', stroke: o.r })})\n`
  );
}
const text = (parent, content, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, fontFamily: 'Inter', fontSize: 11, fill: '#625e56', ...extra })})\n`;

const PAD = 64;
const COLS = 4;
const CARD_W = 400;
const CARD_H = 330;
const GAP = 32;
const TOP = 170;
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const BOARD_H = TOP + Math.ceil(options.length / COLS) * (CARD_H + GAP) + PAD - GAP;

run(
  `board=Insert("page",${js({ type: 'frame', name: 'Tile contrast, light', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    text('board', 'Tile contrast, light theme', { name: 'Board title', x: PAD, y: 56, fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: INK }) +
    text('board', 'Colours for the mark on its rounded tile, on the light page. Each shows the tile enlarged, then at header size beside the name and alone at phone size. Two numbers matter: r against the ends (can you tell the letters apart) and ends against the tile (can you see the h at all).', { name: 'Board intro', x: PAD, y: 104, textGrowth: 'fixed-width', width: 1040, fontSize: 14, lineHeight: 1.5 }),
);

options.forEach((o, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = TOP + Math.floor(i / COLS) * (CARD_H + GAP);
  const rh = ratio(o.r, o.ends);
  const ht = ratio(o.ends, o.tile);
  let code = `card=Insert(board,${js({ type: 'frame', name: o.name.replace(/\s+/g, ' '), layout: 'vertical', gap: 14, padding: 18, x, y, width: CARD_W, height: CARD_H, fill: PAGE, cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
  code += `h=Insert(card,${js({ type: 'frame', name: 'Heading', layout: 'vertical', gap: 6, width: 'fill_container', height: 62 })})\n`;
  code += text('h', o.name, { name: 'Option name', fontSize: 14, fontWeight: '600', fill: INK });
  code += text('h', o.note, { name: 'Option note', fontSize: 11.5, textGrowth: 'fixed-width', width: 'fill_container', lineHeight: 1.45 });
  code += `row=Insert(card,${js({ type: 'frame', name: 'Sizes', width: 'fill_container', height: 132, gap: 28, alignItems: 'center' })})\n`;
  code += tile('row', o, 132, 76);
  code += `side=Insert(row,${js({ type: 'frame', name: 'Real sizes', layout: 'vertical', gap: 18 })})\n`;
  code += `lock=Insert(side,${js({ type: 'frame', name: 'Header logo', gap: 12, alignItems: 'center' })})\n`;
  code += tile('lock', o, 38, 22);
  code += text('lock', 'Roni Helppi', { name: 'Name', fontSize: 20, fontWeight: '500', letterSpacing: -0.3, fill: INK });
  code += tile('side', o, 34, 20);
  code += `nums=Insert(card,${js({ type: 'frame', name: 'Contrast', gap: 20 })})\n`;
  const num = (label, v) => text('nums', `${label} ${v.toFixed(1)}`, { fontFamily: 'JetBrains Mono', fontWeight: '700', fill: v < 1.8 ? '#c2341d' : INK });
  code += num('r : ends', rh) + num('ends : tile', ht);
  code += `sw=Insert(card,${js({ type: 'frame', name: 'Swatches', gap: 10, alignItems: 'center' })})\n`;
  for (const colour of [o.r, o.ends, o.tile]) {
    code += `Insert(sw,${js({ type: 'ellipse', name: 'Swatch', width: 12, height: 12, fill: colour, stroke: '#1c1b1833', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
    code += text('sw', colour, { fontFamily: 'JetBrains Mono' });
  }
  run(code);
});

run('Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)');
console.log(calls.join('\n'));
console.log('save()\nexit()');
