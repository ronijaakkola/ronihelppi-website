// Builds design-assets/logo/round-colour-explorations.pen: colour pairs for the joined round r/h.
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-round-colour-board.mjs | pen interactive --out design-assets/logo/round-colour-explorations.pen
//
// Each scheme gives the r and the rest of the h a colour on the light and on the dark
// background. The contrast ratios printed under each tile are WCAG ratios computed here.

const INK = '#1c1b18';
const MUTED = '#625e56';
const BG = { light: '#f7f3eb', dark: '#161616' };

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [r colour, colour of what the h adds]
const schemes = [
  { name: '00  Before', note: 'What the last board had. On dark the green r and the white h are nearly the same brightness, so the r disappears into the h.', light: ['#1c1b18', '#23802d'], dark: ['#86e57f', '#f5f4f0'] },
  { name: '01  Neutral r, green h', note: 'The r takes the text colour, the h a mid green. One green, tuned per mode, sits between the r and the background on both.', light: ['#1c1b18', '#2f9440'], dark: ['#f5f4f0', '#35a046'] },
  { name: '02  Green r, quiet h', note: 'The r carries the accent and the h steps back to a grey. Closest to the hover idea: the h is there but waiting.', light: ['#23802d', '#b9b3a8'], dark: ['#86e57f', '#5c5b58'] },
  { name: '03  Green r, neutral h', note: 'The accent on the r against a full-strength h. Fixes dark by dimming the white rather than changing the green.', light: ['#23802d', '#1c1b18'], dark: ['#86e57f', '#8b8a86'] },
  { name: '04  Tonal green', note: 'Two greens, no neutral. Light: deep r on a pale h. Dark: the site accent on a deep green h.', light: ['#1d6e27', '#a5d6a0'], dark: ['#86e57f', '#2c7a37'] },
  { name: '05  Tonal green, flipped', note: 'Same two greens with the roles swapped, so the r is the quiet part and the growth is the bright part.', light: ['#a5d6a0', '#1d6e27'], dark: ['#2c7a37', '#86e57f'] },
  { name: '06  Mono', note: 'No accent at all: text colour and a grey. The safest, and it leaves green free for links and buttons.', light: ['#1c1b18', '#b3aea4'], dark: ['#f5f4f0', '#6a6966'] },
  { name: '07  Mixed', note: 'Different logic per mode: ink and green on light, accent green and deep green on dark. Each mode gets its strongest pair.', light: ['#1c1b18', '#2f9440'], dark: ['#86e57f', '#2c7a37'] },
  { name: '08  Wildcard, red', note: 'A mid-tone accent outside the site palette. Mid tones are the only colours that hold against both white and black.', light: ['#1c1b18', '#e5484d'], dark: ['#f5f4f0', '#e5484d'] },
];

const n = (v) => Math.round(v * 100) / 100;
const pt = (deg) => `${n(50 + 18 * Math.cos((deg * Math.PI) / 180))} ${n(62 - 18 * Math.sin((deg * Math.PI) / 180))}`;
const H_PARTS = `M32 12 L32 44 M${pt(50)} A18 18 0 0 1 ${pt(0)} L68 84`;
const R_PARTS = `M32 44 L32 84 M${pt(180)} A18 18 0 0 1 ${pt(50)}`;

const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);
const js = (v) => JSON.stringify(v);

function mark(parent, size, x, y, rColour, hColour) {
  const stroke = { type: 'path', x: 0, y: 0, width: size, height: size, viewBox: [0, 0, 100, 100], strokeWidth: n(size / 10), strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    `m=Insert(${parent},${js({ type: 'frame', name: `Mark ${size}`, layout: 'none', x, y, width: size, height: size })})\n` +
    `Insert(m,${js({ ...stroke, name: 'h parts', geometry: H_PARTS, stroke: hColour })})\n` +
    `Insert(m,${js({ ...stroke, name: 'r parts', geometry: R_PARTS, stroke: rColour })})\n`
  );
}

const text = (parent, content, x, y, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, x, y, fontFamily: 'Inter', fontSize: 11, fill: MUTED, ...extra })})\n`;

const PAD = 64;
const COLS = 3;
const CARD_W = 536;
const CARD_H = 372;
const GAP = 32;
const TOP = 190;
const TILE_W = 244;
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const BOARD_H = TOP + Math.ceil(schemes.length / COLS) * (CARD_H + GAP) + PAD - GAP;

run(
  `board=Insert("page",${js({ type: 'frame', name: 'Round, colour', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    text('board', 'Round, colour', PAD, 56, { name: 'Board title', fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: INK }) +
    text('board', 'Colour pairs for the joined mark on the site’s light and dark backgrounds. In each tile: the mark, then the hover (the h filled with the r’s colour) and the mark at 32 and 16 px. The three numbers are contrast ratios: r against the background, h against the background, and r against h. The last one is what makes the two letters separable; under 2 it is marked low.', PAD, 104, { name: 'Board intro', fontSize: 14, textGrowth: 'fixed-width', width: 1040, lineHeight: 1.5 }),
);

schemes.forEach((s, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = TOP + Math.floor(i / COLS) * (CARD_H + GAP);
  let code = `card=Insert(board,${js({ type: 'frame', name: s.name.replace(/\s+/g, ' '), layout: 'none', x, y, width: CARD_W, height: CARD_H, fill: '#f7f3eb', cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
  code += text('card', s.name, 18, 18, { name: 'Scheme name', fontSize: 14, fontWeight: '600', fill: INK });
  code += text('card', s.note, 18, 42, { name: 'Scheme note', fontSize: 11.5, textGrowth: 'fixed-width', width: 500, lineHeight: 1.45 });
  ['light', 'dark'].forEach((mode, j) => {
    const [r, h] = s[mode];
    const tx = 18 + j * (TILE_W + 12);
    const between = ratio(r, h);
    code += `t=Insert(card,${js({ type: 'frame', name: `Tile ${mode}`, layout: 'none', x: tx, y: 92, width: TILE_W, height: 188, fill: BG[mode], cornerRadius: 14, ...(mode === 'light' ? { stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' } : {}) })})\n`;
    code += mark('t', 132, 14, 28, r, h) + mark('t', 56, 160, 26, r, r) + mark('t', 32, 160, 100, r, h) + mark('t', 16, 204, 108, r, h);
    code += text('t', 'hover', 174, 82, { fontSize: 9.5, fill: mode === 'light' ? '#8d897f' : '#77756f' });
    code += text('card', `r ${ratio(r, BG[mode]).toFixed(1)}   h ${ratio(h, BG[mode]).toFixed(1)}`, tx, 290, { fontFamily: 'JetBrains Mono', fontSize: 11 });
    code += text('card', `r : h ${between.toFixed(1)}${between < 2 ? '  low' : ''}`, tx + 138, 290, { fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: '700', fill: between < 2 ? '#c2341d' : INK });
    code += `sw=Insert(card,${js({ type: 'frame', name: `Swatches ${mode}`, x: tx, y: 316, gap: 14, alignItems: 'center' })})\n`;
    for (const [label, colour] of [['r', r], ['h', h]]) {
      code += `Insert(sw,${js({ type: 'ellipse', name: `Swatch ${label}`, width: 14, height: 14, fill: colour, stroke: '#1c1b1833', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
      code += `Insert(sw,${js({ type: 'text', name: 'Hex', content: colour, fontFamily: 'JetBrains Mono', fontSize: 11, fill: MUTED })})\n`;
    }
  });
  run(code);
});

run('Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)');
console.log(calls.join('\n'));
console.log('save()\nexit()');
