// Builds design-assets/logo/curved-r-explorations.pen: the r drawn as a curve instead of stem plus arch.
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-curved-r-board.mjs | pen interactive --out design-assets/logo/curved-r-explorations.pen
//
// Skeleton (100 x 100 box): stem at x 32, arch centre (50, 62) radius 18, leg at x 68,
// baseline 84, ascender top 12. A variant is a list of layers drawn in order, each
// either part of the r or one of the quiet ends of the h.

const INK = '#1c1b18';
const LIGHT = { page: '#f7f3eb', tile: '#e5dfd2', r: '#23802d', ends: '#b9b3a8', text: '#1c1b18' };
const DARK = { page: '#161616', tile: '#2a2a2a', r: '#86e57f', ends: '#6e6d6a', text: '#f5f4f0' };

const n = (v) => Math.round(v * 100) / 100;
const P = ([x, y]) => `${n(x)} ${n(y)}`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// De Casteljau: the two halves of a Bezier curve of any degree, cut at t
function split(points, t) {
  const left = [points[0]];
  const right = [points[points.length - 1]];
  let row = points;
  while (row.length > 1) {
    row = row.slice(1).map((p, i) => lerp(row[i], p, t));
    left.push(row[0]);
    right.unshift(row[row.length - 1]);
  }
  return [left, right];
}
const seg = (c, map = (p) => p) => `${c.length === 3 ? 'Q' : 'C'}${c.slice(1).map((p) => P(map(p))).join(' ')}`;
const from = (c, map = (p) => p) => `M${P(map(c[0]))} ${seg(c, map)}`;

const BREAK = '61.57 48.21';
const LEG = `M${BREAK} A18 18 0 0 1 68 62 L68 84`;
const SHOULDER = `A18 18 0 0 1 ${BREAK}`;

// A gently bowed left stroke, cut where the r's stem tops out (y 44) and where the shoulder leaves it (y 62)
const BOW = [[35, 12], [28, 50], [33, 84]];
const [bowAsc, bowStem] = split(BOW, 0.431);
const [bowUpper, bowFoot] = split(BOW, 0.682);
const bowShoulder = (start) => `C${n(start[0])} 52 39 44 50 44 A18 18 0 0 1 ${BREAK}`;
const BOW_LEG = `M${BREAK} A18 18 0 0 1 68 62 Q68.6 74 67 84`;

// The arch as cubics, so the whole letter can lean
const lean = ([x, y]) => [x + (50 - y) * Math.tan((9 * Math.PI) / 180) - 2, y];
const Q1 = [[32, 62], [32, 52.06], [40.06, 44], [50, 44]];
const [Q2A, Q2B] = split([[50, 44], [59.94, 44], [68, 52.06], [68, 62]], 0.48);
const line = (a, b) => `M${P(lean(a))} L${P(lean(b))}`;

const variants = [
  {
    name: '01  As it is', note: 'A straight stem with the shoulder branching off it. Two strokes, the way a typeface builds an r.',
    layers: [['ends', `M32 44 L32 12 ${LEG}`], ['r', `M32 44 L32 84 M32 62 ${SHOULDER}`]],
  },
  {
    name: '02  Hook', note: 'The stem stops where the curve begins, so the r is one stroke: up and over. The ascender takes over the top of the stem.',
    layers: [['ends', `M32 62 L32 12 ${LEG}`], ['r', `M32 84 L32 62 ${SHOULDER}`]],
  },
  {
    name: '03  Curve only', note: 'No stem in the r at all. The whole upright is quiet and only the shoulder is green.',
    layers: [['r', `M32 62 ${SHOULDER}`], ['ends', `M32 12 L32 84 ${LEG}`]],
  },
  {
    name: '04  Bowed', note: 'Nothing is ruler-straight: the upright bows slightly and the leg kicks in at the foot, like a letter written quickly.',
    layers: [['ends', `${from(bowAsc)} ${BOW_LEG}`], ['r', `${from(bowStem)} M${P(bowUpper[2])} ${bowShoulder(bowUpper[2])}`]],
  },
  {
    name: '05  Bowed hook', note: 'Both ideas together: a bowed upright, and the r as a single hooked stroke.',
    layers: [['ends', `${from(bowUpper)} ${BOW_LEG}`], ['r', `${from([...bowFoot].reverse())} ${bowShoulder(bowUpper[2])}`]],
  },
  {
    name: '06  Leaning hook', note: 'The hook with a 9° lean. The slant alone makes it read as handwriting.',
    layers: [
      ['ends', `${line([32, 62], [32, 12])} ${from(Q2B, lean)} L${P(lean([68, 84]))}`],
      ['r', `${line([32, 84], [32, 62]).replace(/ L.*/, '')} L${P(lean([32, 62]))} ${seg(Q1, lean)} ${seg(Q2A, lean)}`],
    ],
  },
];

const js = (v) => JSON.stringify(v);
const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);

// The mark in a frame h tall. only: draw just the r.
function mark(parent, v, h, p, only) {
  const w = (h * 52) / 84;
  let code = `m=Insert(${parent},${js({ type: 'frame', name: 'Mark', layout: 'none', width: n(w), height: n(h) })})\n`;
  for (const [role, d] of v.layers) {
    if (only && role !== 'r') continue;
    code += `Insert(m,${js({ type: 'path', name: role === 'r' ? 'r' : 'h ends', x: 0, y: 0, width: n(w), height: n(h), viewBox: [24, 6, 52, 84], geometry: d, stroke: p[role], strokeWidth: n((h / 84) * 10), strokeLinecap: 'round', strokeLinejoin: 'round' })})\n`;
  }
  return code;
}
const tile = (parent, v, size, p, only) =>
  `c=Insert(${parent},${js({ type: 'frame', name: only ? 'Tile, r alone' : 'Tile', width: size, height: size, cornerRadius: n(size * 0.29), fill: p.tile, alignItems: 'center', justifyContent: 'center' })})\n` +
  mark('c', v, size * 0.58, p, only);
const text = (parent, content, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, fontFamily: 'Inter', fontSize: 11, fill: '#625e56', ...extra })})\n`;

const PAD = 64;
const COLS = 3;
const CARD_W = 536;
const CARD_H = 392;
const GAP = 32;
const TOP = 170;
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const BOARD_H = TOP + Math.ceil(variants.length / COLS) * (CARD_H + GAP) + PAD - GAP;

run(
  `board=Insert("page",${js({ type: 'frame', name: 'Curved r', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    text('board', 'The r as a curve', { name: 'Board title', x: PAD, y: 56, fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: INK }) +
    text('board', 'What happens when the r loses its straight upright. Each card: the mark on its tile in light and dark, the green part on its own (does it still say r?), and the logo at header size.', { name: 'Board intro', x: PAD, y: 104, textGrowth: 'fixed-width', width: 1000, fontSize: 14, lineHeight: 1.5 }),
);

variants.forEach((v, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = TOP + Math.floor(i / COLS) * (CARD_H + GAP);
  let code = `card=Insert(board,${js({ type: 'frame', name: v.name.replace(/\s+/g, ' '), layout: 'vertical', gap: 16, padding: 18, x, y, width: CARD_W, height: CARD_H, fill: '#f7f3eb', cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
  code += `h=Insert(card,${js({ type: 'frame', name: 'Heading', layout: 'vertical', gap: 6, width: 'fill_container', height: 58 })})\n`;
  code += text('h', v.name, { name: 'Variant name', fontSize: 14, fontWeight: '600', fill: INK });
  code += text('h', v.note, { name: 'Variant note', fontSize: 11.5, textGrowth: 'fixed-width', width: 'fill_container', lineHeight: 1.45 });
  code += `row=Insert(card,${js({ type: 'frame', name: 'Large tiles', width: 'fill_container', gap: 12 })})\n`;
  for (const [p, only] of [[LIGHT, false], [DARK, false], [LIGHT, true]]) {
    code += `bg=Insert(row,${js({ type: 'frame', name: only ? 'r alone' : 'On page', width: 'fill_container', height: 168, fill: p.page, cornerRadius: 14, alignItems: 'center', justifyContent: 'center', ...(p === LIGHT ? { stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' } : {}) })})\n`;
    code += tile('bg', v, 116, p, only);
  }
  code += `caps=Insert(card,${js({ type: 'frame', name: 'Captions', width: 'fill_container', gap: 12 })})\n`;
  for (const label of ['light', 'dark', 'the r on its own']) code += text('caps', label, { textGrowth: 'fixed-width', width: 'fill_container' });
  code += `row=Insert(card,${js({ type: 'frame', name: 'Header size', width: 'fill_container', gap: 12 })})\n`;
  for (const p of [LIGHT, DARK]) {
    code += `bg=Insert(row,${js({ type: 'frame', name: 'Header logo', width: 'fill_container', height: 62, fill: p.page, cornerRadius: 14, gap: 12, alignItems: 'center', justifyContent: 'center', ...(p === LIGHT ? { stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' } : {}) })})\n`;
    code += tile('bg', v, 38, p, false);
    code += text('bg', 'Roni Helppi', { name: 'Name', fontSize: 20, fontWeight: '500', letterSpacing: -0.3, fill: p.text });
  }
  run(code);
});

run('Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)');
console.log(calls.join('\n'));
console.log('save()\nexit()');
