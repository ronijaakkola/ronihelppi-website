// Builds design-assets/logo/logo-explorations.pen: a board of R/H mark variations.
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-board.mjs | pen interactive --out design-assets/logo/logo-explorations.pen
//
// Every mark is drawn in a 100 x 100 box from stroked lines and arcs. A stroke is
// { d, in, w?, cap? } where `in` says which letters it belongs to ("R", "H", "RH").
// Strokes outside the shown letter are drawn first in the ghost colour.

const LIGHT = { bg: '#f7f3eb', lit: '#1c1b18', ghost: '#d4d0c9' };
const DARK = { bg: '#161616', lit: '#86e57f', ghost: '#3b3b3b' };

const n = (v) => Math.round(v * 100) / 100;
const line = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join(' ');
const dot = (x, y) => `M${x} ${y} L${x + 0.01} ${y}`;
const skew = (deg) => ([x, y]) => [x + (50 - y) * Math.tan((deg * Math.PI) / 180), y];
const polar = (r, deg) => [50 + r * Math.cos((deg * Math.PI) / 180), 50 - r * Math.sin((deg * Math.PI) / 180)];

// Segment letterform shared by the post-it concepts: gaps between every stroke.
const segments = (map = (p) => p) =>
  [
    ['RH', [[28, 16], [28, 46]]],
    ['RH', [[28, 54], [28, 84]]],
    ['R', [[36, 14], [64, 14]]],
    ['RH', [[72, 20], [72, 46]]],
    ['RH', [[36, 50], [64, 50]]],
    ['H', [[72, 54], [72, 84]]],
    ['R', [[50, 57], [64, 84]]],
  ].map(([tag, pts]) => ({ in: tag, d: line(pts.map(map)) }));

const byHand = [
  ['RH', [[28, 17], [27, 45]]],
  ['RH', [[27.5, 55], [28.5, 85]]],
  ['R', [[37, 14.5], [63, 13]]],
  ['RH', [[72.5, 19], [71.5, 45]]],
  ['RH', [[37, 50.5], [62, 49.5]]],
  ['H', [[71, 56], [72.5, 84]]],
  ['R', [[52, 57], [64.5, 83]]],
].map(([tag, pts]) => ({ in: tag, d: line(pts) }));

const lattice = () => {
  const xs = [26, 50, 74];
  const ys = [14, 50, 86];
  const g = 6;
  const out = [];
  const lit = {
    R: ['v00', 'v01', 'h00', 'h10', 'v20', 'h01', 'h11', 'd11a'],
    H: ['v00', 'v01', 'v20', 'v21', 'h01', 'h11'],
  };
  const tag = (id) => (lit.R.includes(id) ? 'R' : '') + (lit.H.includes(id) ? 'H' : '');
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      out.push({ in: tag(`v${i}${j}`), d: line([[xs[i], ys[j] + g], [xs[i], ys[j + 1] - g]]) });
      out.push({ in: tag(`h${j}${i}`), d: line([[xs[j] + g, ys[i]], [xs[j + 1] - g, ys[i]]]) });
    }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const [x0, x1, y0, y1] = [xs[i] + g, xs[i + 1] - g, ys[j] + g * 1.5, ys[j + 1] - g * 1.5];
      out.push({ in: tag(`d${i}${j}a`), d: line([[x0, y0], [x1, y1]]) });
      out.push({ in: tag(`d${i}${j}b`), d: line([[x1, y0], [x0, y1]]) });
    }
  return out;
};

const ray = (deg, r0, r1 = 38) => line([polar(r0, deg), polar(r1, deg)]);
const ARC = 'M50 12 A38 38 0 0 1 88 50';
const burst = (r0) => ({
  strokes: [
    ...[45, 135, 180, 225].map((a) => ({ in: '', d: ray(a, r0) })),
    ...[90, 270, 0, 315].map((a) => ({ in: 'R', d: ray(a, r0) })),
    { in: 'R', d: ARC },
  ],
  hover: [
    ...[90, 270].map((a) => ({ in: '', d: ray(a, r0) })),
    { in: '', d: ARC },
    ...[24, 76].flatMap((x) => [{ in: 'H', d: `M${x} 12 L${x} ${50 - r0}` }, { in: 'H', d: `M${x} ${50 + r0} L${x} 88` }]),
    { in: 'H', d: 'M32 50 L43 50' },
    { in: 'H', d: 'M57 50 L68 50' },
  ],
});

const concepts = [
  {
    name: '01  Post-it segments',
    note: 'Your second sketch, cleaned up. Seven loose strokes; the top bar and the leg make it R, the lower right stroke makes it H.',
    w: 5.5, cap: 'round', strokes: segments(),
  },
  {
    name: '02  Post-it, by hand',
    note: 'The sketch with its wobble kept: thinner line, strokes slightly off length and off square.',
    w: 4, cap: 'round', strokes: byHand,
  },
  {
    name: '03  Segments, slanted',
    note: 'Same seven strokes leaning 10° with cut ends. More motion, less calculator display.',
    w: 6, cap: 'butt', strokes: segments(skew(10)),
  },
  {
    name: '04  Joined block',
    note: 'The segments closed up into one heavy line. R’s leg lands exactly where H’s right stem ends.',
    w: 11, cap: 'square',
    strokes: [
      { in: 'RH', d: 'M27 16 L27 84' },
      { in: 'R', d: 'M27 16 L73 16' },
      { in: 'RH', d: 'M73 16 L73 50' },
      { in: 'RH', d: 'M27 50 L73 50' },
      { in: 'H', d: 'M73 50 L73 84' },
      { in: 'R', d: 'M50 50 L73 84', cap: 'butt' },
    ],
  },
  {
    name: '05  Constellation',
    note: 'Nine dots stay put, the line between them changes. Nothing of the H shows until hover.',
    w: 3, cap: 'round', hideGhost: true,
    strokes: [
      ...[26, 50, 74].flatMap((x) => [14, 50, 86].map((y) => ({ in: 'RH', w: 8, d: dot(x, y) }))),
      { in: 'RH', d: 'M26 86 L26 14' },
      { in: 'R', d: 'M26 14 L74 14' },
      { in: 'RH', d: 'M74 14 L74 50' },
      { in: 'RH', d: 'M74 50 L26 50' },
      { in: 'R', d: 'M50 50 L74 86' },
      { in: 'H', d: 'M74 50 L74 86' },
    ],
  },
  {
    name: '06  Lattice',
    note: 'Segments and burst merged: a 3 × 3 grid with every edge and diagonal. It can light up any letter, which is its weakness too.',
    w: 4, cap: 'round', strokes: lattice(),
  },
  {
    name: '07  Burst',
    note: 'Your first sketch. The burst only holds an R, so the H has to be a move: the four diagonal rays swing upright on hover.',
    w: 6, cap: 'round', ...burst(11),
  },
  {
    name: '08  Burst, heavy',
    note: 'Fewer, fatter cuts. Holds up better small, and the open centre becomes the thing you remember.',
    w: 10, cap: 'butt', ...burst(15),
  },
  {
    name: '09  Coin',
    note: 'Two chords and a bar inside a circle. The circle’s top arc becomes the bowl of the R.',
    w: 5, cap: 'round',
    strokes: [
      { in: '', d: 'M66 15.53 A38 38 0 1 1 34 15.53' },
      { in: 'R', d: 'M34 15.53 A38 38 0 0 1 66 15.53' },
      { in: 'RH', d: 'M34 15.53 L34 84.47' },
      { in: 'RH', d: 'M66 15.53 L66 50' },
      { in: 'H', d: 'M66 50 L66 84.47' },
      { in: 'RH', d: 'M34 50 L66 50' },
      { in: 'R', d: 'M50 50 L66 84.47' },
    ],
  },
  {
    name: '10  Monogram, hairline',
    note: 'An H with a bowl and a leg drawn into it. The bowl touches the right stem, the leg ends at its foot.',
    w: 4, cap: 'square',
    strokes: [
      { in: 'RH', d: 'M29 15 L29 85' },
      { in: 'H', d: 'M71 15 L71 85' },
      { in: 'H', d: 'M29 50 L71 50' },
      { in: 'R', d: 'M29 15 L53.5 15 A17.5 17.5 0 0 1 53.5 50 L29 50' },
      { in: 'R', d: 'M53.5 50 L71 85', cap: 'butt' },
    ],
  },
  {
    name: '11  Monogram, soft',
    note: 'Same construction, heavy line, round ends and a leg that curves down into the H stem.',
    w: 10, cap: 'round',
    strokes: [
      { in: 'RH', d: 'M29 15 L29 85' },
      { in: 'H', d: 'M71 15 L71 85' },
      { in: 'H', d: 'M29 50 L71 50' },
      { in: 'R', d: 'M29 15 L53.5 15 A17.5 17.5 0 0 1 53.5 50 L29 50' },
      { in: 'R', d: 'M53.5 50 Q71 57 71 85' },
    ],
  },
  {
    name: '12  Monogram, two-tone',
    note: 'No hover: both letters are always there, one over the other in two colours.',
    w: 10, cap: 'round', ghost: { light: '#23802d', dark: '#f5f4f0' },
    strokes: [
      { in: 'RH', d: 'M29 15 L29 85' },
      { in: 'H', d: 'M71 15 L71 85' },
      { in: 'H', d: 'M29 50 L71 50' },
      { in: 'R', d: 'M29 15 L53.5 15 A17.5 17.5 0 0 1 53.5 50 L29 50' },
      { in: 'R', d: 'M53.5 50 Q71 57 71 85' },
    ],
  },
  {
    name: '13  Ligature',
    note: 'R and H side by side sharing the middle stem. No hover needed; colour can split the two letters instead.',
    w: 6, cap: 'round',
    strokes: [
      { in: 'R', d: 'M16 15 L16 85' },
      { in: 'R', d: 'M16 15 L32.5 15 A17.5 17.5 0 0 1 32.5 50 L16 50' },
      { in: 'R', d: 'M32.5 50 L50 85' },
      { in: 'H', d: 'M50 15 L50 85' },
      { in: 'H', d: 'M50 50 L84 50' },
      { in: 'H', d: 'M84 15 L84 85' },
    ],
  },
  {
    name: '14  r grows into h',
    note: 'Lowercase, one line. The r is the first part of an h; on hover the line keeps going up and over.',
    w: 10, cap: 'round',
    strokes: [
      { in: 'H', d: 'M32 12 L32 44' },
      { in: 'H', d: 'M61.57 48.21 A18 18 0 0 1 68 62 L68 84' },
      { in: 'RH', d: 'M32 44 L32 84' },
      { in: 'RH', d: 'M32 62 A18 18 0 0 1 61.57 48.21' },
    ],
  },
  {
    name: '15  r grows into h, cut',
    note: 'The same idea as a stencil: heavier, square ends, and the h parts sit apart from the r.',
    w: 14, cap: 'butt',
    strokes: [
      { in: 'H', d: 'M30 10 L30 37' },
      { in: 'H', d: 'M63.97 50.3 A19 19 0 0 1 68 62 L68 86' },
      { in: 'RH', d: 'M30 42 L30 86' },
      { in: 'RH', d: 'M30 62 A19 19 0 0 1 61.21 47.45' },
    ],
  },
];

const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);
const js = (v) => JSON.stringify(v);

function mark(parent, c, state, size, x, y, pal, opts = {}) {
  const strokes = state === 'H' && c.hover ? c.hover : c.strokes;
  const k = size / 100;
  const groups = new Map();
  for (const s of strokes) {
    const lit = s.in.includes(state);
    if (!lit && (opts.hideGhost || c.hideGhost)) continue;
    const w = s.w ?? c.w;
    const cap = s.cap ?? c.cap;
    const key = `${lit ? 1 : 0}|${w}|${cap}`;
    if (!groups.has(key)) groups.set(key, { lit, w, cap, d: [] });
    groups.get(key).d.push(s.d);
  }
  const ordered = [...groups.values()].sort((a, b) => a.lit - b.lit);
  let out = `m=Insert(${parent},${js({ type: 'frame', name: `Mark ${state} ${size}`, layout: 'none', x, y, width: size, height: size })})\n`;
  for (const g of ordered) {
    out += `Insert(m,${js({
      type: 'path', name: g.lit ? `${state} strokes` : 'Ghost strokes', x: 0, y: 0, width: size, height: size,
      viewBox: [0, 0, 100, 100], geometry: g.d.join(' '),
      stroke: g.lit ? pal.lit : (c.ghost && !opts.plainGhost ? c.ghost[pal.bg === DARK.bg ? 'dark' : 'light'] : pal.ghost), strokeWidth: n(g.w * k),
      strokeLinecap: g.cap, strokeLinejoin: g.cap === 'round' ? 'round' : 'miter',
    })})\n`;
  }
  return out;
}

function tile(parent, c, state, tileSize, markSize, x, y, pal, radius, opts) {
  const pad = (tileSize - markSize) / 2;
  return (
    `t=Insert(${parent},${js({ type: 'frame', name: `Tile ${state}`, layout: 'none', x, y, width: tileSize, height: tileSize, fill: pal.bg, cornerRadius: radius })})\n` +
    mark('t', c, state, markSize, pad, pad, pal, opts)
  );
}

const label = (parent, content, x, y, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, x, y, fontFamily: 'Inter', fontSize: 11, fill: '#625e56', ...extra })})\n`;

const CARD_W = 520;
const CARD_H = 500;
const GAP = 40;
const PAD = 64;
const COLS = 3;
const HEAD = 150;
const rows = Math.ceil(concepts.length / COLS);
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const TREAT_Y = HEAD + rows * (CARD_H + GAP) + 40;
const BOARD_H = TREAT_Y + 44 + 2 * 214 + 70;

run(
  `board=Insert("page",${js({ type: 'frame', name: 'Logo explorations', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    `Insert(board,${js({ type: 'text', name: 'Board title', content: 'R / H mark explorations', x: PAD, y: 56, fontFamily: 'Inter', fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: '#1c1b18' })})\n` +
    `Insert(board,${js({ type: 'text', name: 'Board intro', content: 'Lines and curves where colour picks out the letter. Left tile is the resting state (R), right tile is hover (H). Dark tiles and the 48 / 32 / 16 px row show how each survives as a favicon.', x: PAD, y: 104, textGrowth: 'fixed-width', width: 900, fontFamily: 'Inter', fontSize: 14, lineHeight: 1.5, fill: '#625e56' })})`,
);

concepts.forEach((c, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = HEAD + Math.floor(i / COLS) * (CARD_H + GAP);
  let code = `card=Insert(board,${js({ type: 'frame', name: c.name.replace(/\s+/g, ' '), layout: 'none', x, y, width: CARD_W, height: CARD_H, fill: '#f7f3eb', cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
  code += `Insert(card,${js({ type: 'text', name: 'Concept name', content: c.name, x: 24, y: 22, fontFamily: 'Inter', fontSize: 15, fontWeight: '600', fill: '#1c1b18' })})\n`;
  code += `Insert(card,${js({ type: 'text', name: 'Concept note', content: c.note, x: 24, y: 48, textGrowth: 'fixed-width', width: 472, fontFamily: 'Inter', fontSize: 12, lineHeight: 1.45, fill: '#625e56' })})\n`;
  code += tile('card', c, 'R', 228, 168, 24, 104, { ...LIGHT, bg: '#efeae0' }, 14);
  code += tile('card', c, 'H', 228, 168, 268, 104, { ...LIGHT, bg: '#efeae0' }, 14);
  code += label('card', 'Rest', 24, 340) + label('card', 'Hover', 268, 340);
  code += tile('card', c, 'R', 96, 64, 24, 372, DARK, 22);
  code += tile('card', c, 'H', 96, 64, 132, 372, DARK, 22);
  code += mark('card', c, 'R', 48, 268, 396, LIGHT);
  code += mark('card', c, 'R', 32, 340, 404, LIGHT);
  code += mark('card', c, 'R', 16, 396, 412, LIGHT);
  code += mark('card', c, 'R', 32, 436, 404, LIGHT, { hideGhost: true });
  code += mark('card', c, 'R', 16, 480, 412, LIGHT, { hideGhost: true });
  code += label('card', '48', 268, 452) + label('card', '32', 340, 452) + label('card', '16', 396, 452) + label('card', 'no ghost', 436, 452);
  run(code);
});

// Colour treatments, shown on the two sketches.
const treatments = [
  ['Ink on ghost', { bg: '#f7f3eb', lit: '#1c1b18', ghost: '#d4d0c9' }],
  ['Green on ink', { bg: '#f7f3eb', lit: '#23802d', ghost: '#1c1b18' }],
  ['Letter only', { bg: '#f7f3eb', lit: '#1c1b18', ghost: '#d4d0c9' }, { hideGhost: true }],
  ['Green on dark ghost', { bg: '#161616', lit: '#86e57f', ghost: '#3b3b3b' }],
  ['Green on white', { bg: '#161616', lit: '#86e57f', ghost: '#f5f4f0' }],
  ['Ink on accent', { bg: '#86e57f', lit: '#0b1f0a', ghost: '#62c45a' }],
];
const TW = (BOARD_W - PAD * 2 - 5 * 24) / 6;
let tcode = `Insert(board,${js({ type: 'text', name: 'Treatments title', content: 'Colour treatments', x: PAD, y: TREAT_Y, fontFamily: 'Inter', fontSize: 20, fontWeight: '600', fill: '#1c1b18' })})\n`;
[concepts[0], concepts[6]].forEach((T, r) => {
  treatments.forEach(([name, pal, opts], i) => {
    const x = n(PAD + i * (TW + 24));
    const y = TREAT_Y + 44 + r * 214;
    tcode += `tr=Insert(board,${js({ type: 'frame', name: `Treatment ${name}`, layout: 'none', x, y, width: n(TW), height: 190, fill: pal.bg, cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
    const ms = 104;
    const gx = (TW - ms * 2) / 3;
    tcode += mark('tr', T, 'R', ms, n(gx), 43, pal, opts) + mark('tr', T, 'H', ms, n(gx * 2 + ms), 43, pal, opts);
    if (r === 1) tcode += label('board', name, x, y + 202, { fontSize: 12 });
  });
});
tcode += 'Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)\nGet(board,(n,c)=>{if(c.depth===1&&n.type==="frame")Print("CARD",n.id,n.name);if(c.depth>=1)c.skipChildren()})';
run(tcode);

console.log(calls.join('\n'));
console.log('save()\nexit()');
