// Builds design-assets/logo/rh-explorations.pen: variations on "r grows into h".
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-rh-board.mjs | pen interactive --out design-assets/logo/rh-explorations.pen
//
// Drawn marks live in a 100 x 100 box. A stroke is { d, in, w?, cap?, dash? };
// `in` is "RH" for the parts of the r and "H" for what the h adds.

const INK = '#1c1b18';
const MUTED = '#625e56';
const LIGHT = { bg: '#efeae0', lit: INK, ghost: '#d4d0c9' };
const DARK = { bg: '#161616', lit: '#86e57f', ghost: '#3b3b3b' };
const FONTS = [
  'Inter', 'Space Grotesk', 'Outfit', 'Syne', 'Bricolage Grotesque', 'Unbounded',
  'Manrope', 'Sora', 'Figtree', 'Lexend', 'Rubik', 'Work Sans',
  'Josefin Sans', 'Quicksand', 'Comfortaa', 'Fredoka', 'Archivo Black', 'Red Hat Display',
  'Fraunces', 'Instrument Serif', 'Playfair Display', 'Newsreader', 'DM Serif Display', 'Roboto Slab',
  'Bodoni Moda', 'Cormorant Garamond', 'Zilla Slab', 'Young Serif', 'Gloock', 'Bitter',
];

const n = (v) => Math.round(v * 100) / 100;
const P = ([x, y]) => `${n(x)} ${n(y)}`;
const id = (p) => p;
const skew = (deg) => ([x, y]) => [x + (50 - y) * Math.tan((deg * Math.PI) / 180) - 3, y];
const shift = (dx, dy) => ([x, y]) => [x + dx, y + dy];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const poly = (pts, map = id) => pts.map((p, i) => `${i ? 'L' : 'M'}${P(map(p))}`).join(' ');
const curve = (c, map = id, move = true) => `${move ? `M${P(map(c[0]))} ` : ''}C${P(map(c[1]))} ${P(map(c[2]))} ${P(map(c[3]))}`;
const dot = ([x, y]) => `M${n(x)} ${n(y)} L${n(x + 0.01)} ${n(y)}`;

function split(c, t) {
  const ab = lerp(c[0], c[1], t), bc = lerp(c[1], c[2], t), cd = lerp(c[2], c[3], t);
  const abc = lerp(ab, bc, t), bcd = lerp(bc, cd, t);
  const m = lerp(abc, bcd, t);
  return [[c[0], ab, abc, m], [m, bcd, cd, c[3]]];
}

// The arch as two quarter curves: stem side up to the apex, apex down to the leg.
function arch({ x0 = 32, x1 = 68, top = 44, ry, k = 0.5523, apex = 0.5 }) {
  const r = ry ?? (x1 - x0) / 2;
  const yc = top + r;
  const cx = x0 + apex * (x1 - x0);
  return {
    yc,
    q1: [[x0, yc], [x0, yc - k * r], [cx - k * (cx - x0), top], [cx, top]],
    q2: [[cx, top], [cx + k * (x1 - cx), top], [x1, yc - k * r], [x1, yc]],
  };
}

// r = stem + shoulder (the arch up to `t` of its second quarter); h adds the ascender,
// the rest of the arch (from `t2`) and the right leg.
function rh(o = {}) {
  const { x0 = 32, x1 = 68, base = 84, top = 44, asc = 12, t = 0.45, t2 = t, map = id, mapAsc = map, mapRest = map } = o;
  const stemTop = o.stemTop ?? top;
  const ascEnd = o.ascEnd ?? stemTop;
  const { yc, q1, q2 } = arch(o);
  const [q2a] = split(q2, t);
  const [, q2b] = split(q2, t2);
  const out = [
    { in: 'H', d: poly([[x0, asc], [x0, ascEnd]], mapAsc) },
    { in: 'H', d: `${curve(q2b, mapRest)}${o.archW ? '' : ` L${P(mapRest([x1, base]))}`}`, w: o.archW },
    { in: 'RH', d: poly([[x0, stemTop], [x0, base]], map) },
    { in: 'RH', d: `${curve(q1, map)} ${curve(q2a, map, false)}`, w: o.archW },
  ];
  if (o.archW) out.splice(2, 0, { in: 'H', d: poly([[x1, yc], [x1, base]], mapRest) });
  return { strokes: out, end: map(q2a[3]), q2, yc };
}

const serifs = ({ x0, x1, base, top, asc, s, w, butt }) => {
  const h = butt ? w / 2 : 0;
  return [
    { in: 'R', d: poly([[x0 - s, top + h], [x0, top + h]]) },
    { in: 'H', d: poly([[x0 - s, asc + h], [x0, asc + h]]) },
    { in: 'RH', d: poly([[x0 - s, base - h], [x0 + s, base - h]]) },
    { in: 'H', d: poly([[x1 - s, base - h], [x1 + s, base - h]]) },
  ];
};

const ball = rh({ t: 0.2 });
const slab = { x0: 34, x1: 68, base: 84, top: 40, asc: 12, s: 10, w: 9, butt: true };
const type = { x0: 34, x1: 68, base: 84, top: 44, asc: 14, s: 10, w: 5.5 };

const concepts = [
  { name: '01  Round', note: 'The starting point: one even line, round ends, a half-circle arch.', w: 10, cap: 'round', strokes: rh().strokes },
  { name: '02  Hairline', note: 'Same skeleton at a pen-line weight. Elegant large, gone at 16 px.', w: 3.5, cap: 'round', strokes: rh().strokes },
  { name: '03  Black', note: 'As heavy as the counter allows. The strongest favicon of the round ones.', w: 19, cap: 'round', strokes: rh({ x0: 30, x1: 70, top: 46, asc: 16, base: 80 }).strokes },
  { name: '04  Condensed', note: 'Narrow and tall. The long ascender makes the growth more dramatic.', w: 9, cap: 'round', strokes: rh({ x0: 39, x1: 61, top: 48, asc: 8, base: 88 }).strokes },
  { name: '05  Wide', note: 'A low, stretched arch. Reads calmer, closer to a bridge than a letter.', w: 10, cap: 'round', strokes: rh({ x0: 22, x1: 78, top: 46, ry: 20, asc: 16, base: 82, t: 0.4 }).strokes },
  { name: '06  Square shoulder', note: 'The arch flattened toward a rounded corner, like a DIN or Eurostile letter.', w: 10, cap: 'butt', strokes: rh({ k: 0.92, ry: 13, top: 43, stemTop: 38, x0: 33, x1: 67, t: 0.5 }).strokes },
  {
    name: '07  Angular', note: 'Straight lines only, back to the post-it. The r is a stem and an arm; the h turns the corner.',
    w: 10, cap: 'butt',
    strokes: [
      { in: 'H', d: 'M32 12 L32 39' },
      { in: 'H', d: 'M57 44 L68 44 L68 84' },
      { in: 'RH', d: 'M32 84 L32 44 L57 44' },
    ],
  },
  { name: '08  Humanist', note: 'The arch branches from low on the stem and leans right, the way a pen would draw it.', w: 9, cap: 'round', strokes: rh({ x0: 33, x1: 67, top: 43, ry: 26, apex: 0.64, k: 0.6, t: 0.3 }).strokes },
  { name: '09  Italic', note: 'The round form leaning 12°. Adds direction: the line is going somewhere.', w: 10, cap: 'round', strokes: rh({ map: skew(12) }).strokes },
  {
    name: '10  Slab', note: 'Monoline with slab serifs. The r keeps its own head serif, which the h swallows.',
    w: 9, cap: 'butt',
    strokes: [...rh({ ...slab, stemTop: 40, top: 44.5, t: 0.4 }).strokes, ...serifs(slab)],
  },
  {
    name: '11  Typewriter', note: 'Thin line, wide feet, round ends. Friendlier and a bit nerdier.',
    w: 5.5, cap: 'round',
    strokes: [...rh({ ...type, t: 0.4 }).strokes, ...serifs(type)],
  },
  { name: '12  Contrast', note: 'Thick stems, thin arch: the logic of a Didone in three strokes.', w: 13, cap: 'butt', strokes: rh({ archW: 4, top: 44, stemTop: 42, x0: 33, x1: 67, t: 0.55 }).strokes },
  {
    name: '13  Ball terminal', note: 'The r ends in a dot. On hover the dot is the pen tip that draws the rest.',
    w: 8, cap: 'round',
    strokes: [...ball.strokes, { in: 'R', w: 17, d: dot(ball.end) }],
    hover: ball.strokes,
  },
  { name: '14  Dotted', note: 'The whole h is a dotted path and the r is the part that is filled in.', w: 7, cap: 'round', dash: [0.01, 10.5], strokes: rh().strokes },
  { name: '15  Cut', note: 'Stencil version: heavy, square ends, the h parts held apart by a gap.', w: 14, cap: 'butt', strokes: rh({ x0: 30, x1: 68, top: 43, stemTop: 42, ascEnd: 37, asc: 10, base: 86, t: 0.4, t2: 0.62 }).strokes },
  {
    name: '16  Offset', note: 'The h parts sit knocked out of place and slide home on hover.',
    w: 10, cap: 'round',
    strokes: rh({ mapAsc: shift(-10, -3), mapRest: shift(8, 7) }).strokes,
    hover: rh().strokes,
  },
];

const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);
const js = (v) => JSON.stringify(v);

function mark(parent, c, state, size, x, y, pal, opts = {}) {
  const strokes = opts.strokes ?? (state === 'H' && c.hover ? c.hover : c.strokes);
  const k = size / 100;
  const groups = new Map();
  for (const s of strokes) {
    const lit = s.in.includes(state);
    if (!lit && opts.hideGhost) continue;
    const g = lit ? {} : opts.ghost ?? {};
    const w = g.w ?? s.w ?? c.w;
    const cap = s.cap ?? c.cap;
    const dash = g.dash ?? (s.w && s.w > c.w ? undefined : c.dash);
    const key = `${lit ? 1 : 0}|${w}|${cap}|${dash}`;
    if (!groups.has(key)) groups.set(key, { lit, w, cap, dash, d: [] });
    groups.get(key).d.push(s.d);
  }
  const ordered = [...groups.values()].sort((a, b) => a.lit - b.lit);
  let out = `m=Insert(${parent},${js({ type: 'frame', name: `Mark ${state} ${size}`, layout: 'none', x, y, width: size, height: size })})\n`;
  for (const g of ordered) {
    out += `Insert(m,${js({
      type: 'path', name: g.lit ? `${state} strokes` : 'Ghost strokes', x: 0, y: 0, width: size, height: size,
      viewBox: [0, 0, 100, 100], geometry: g.d.join(' '),
      stroke: g.lit ? pal.lit : pal.ghost, strokeWidth: n(g.w * k),
      strokeLinecap: g.cap, strokeLinejoin: g.cap === 'round' ? 'round' : 'miter',
      ...(g.dash ? { strokeDash: g.dash.map((v) => n(v * k)) } : {}),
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

const text = (parent, content, x, y, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, x, y, fontFamily: 'Inter', fontSize: 11, fill: MUTED, ...extra })})\n`;
const heading = (content, y, sub) =>
  text('board', content, PAD, y, { name: 'Section title', fontSize: 22, fontWeight: '600', letterSpacing: -0.3, fill: INK }) +
  text('board', sub, PAD, y + 34, { name: 'Section note', fontSize: 13, textGrowth: 'fixed-width', width: 900, lineHeight: 1.5 });
const panel = (v, name, x, y, w, h, fill = '#f7f3eb', extra = {}) =>
  `${v}=Insert(board,${js({ type: 'frame', name, layout: 'none', x: n(x), y, width: n(w), height: h, fill, cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner', ...extra })})\n`;

const PAD = 64;
const COLS = 4;
const CARD_W = 400;
const CARD_H = 404;
const GAP = 32;
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const INNER = BOARD_W - PAD * 2;
const cell = (cols, gap, i) => ({ w: (INNER - (cols - 1) * gap) / cols, x: PAD + i * ((INNER - (cols - 1) * gap) / cols + gap) });

const Y_DRAWN = 170;
const Y_CARDS = Y_DRAWN + 84;
const Y_FONTS = Y_CARDS + Math.ceil(concepts.length / COLS) * (CARD_H + GAP) + 48;
const FONT_COLS = 6;
const FONT_H = 208;
const Y_REST = Y_FONTS + 84 + Math.ceil(FONTS.length / FONT_COLS) * (FONT_H + 24) + 48;
const Y_GROW = Y_REST + 84 + 236 + 48;
const Y_LOCK = Y_GROW + 84 + 200 + 48;
const BOARD_H = Y_LOCK + 84 + 2 * 164 + 64;

run(
  `board=Insert("page",${js({ type: 'frame', name: 'r grows into h', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    text('board', 'r grows into h', PAD, 56, { name: 'Board title', fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: INK }) +
    text('board', 'The r is the first part of an h. At rest the mark reads r; on hover the line carries on up the ascender and over the arch.', PAD, 104, { name: 'Board intro', fontSize: 14, textGrowth: 'fixed-width', width: 900, lineHeight: 1.5 }) +
    heading('Drawn', Y_DRAWN, 'Sixteen ways to draw the same two letters from lines and curves. Left is rest, right is hover; below, the favicon on dark and the r at 32 and 16 px with and without the ghost.'),
);

concepts.forEach((c, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = Y_CARDS + Math.floor(i / COLS) * (CARD_H + GAP);
  let code = panel('card', c.name.replace(/\s+/g, ' '), x, y, CARD_W, CARD_H);
  code += text('card', c.name, 20, 18, { name: 'Concept name', fontSize: 14, fontWeight: '600', fill: INK });
  code += text('card', c.note, 20, 42, { name: 'Concept note', fontSize: 11.5, textGrowth: 'fixed-width', width: 360, lineHeight: 1.45 });
  code += tile('card', c, 'R', 172, 132, 20, 92, LIGHT, 14);
  code += tile('card', c, 'H', 172, 132, 208, 92, LIGHT, 14);
  code += tile('card', c, 'R', 76, 52, 20, 284, DARK, 18);
  code += tile('card', c, 'H', 76, 52, 108, 284, DARK, 18);
  code += mark('card', c, 'R', 48, 208, 298, LIGHT);
  code += mark('card', c, 'R', 32, 264, 306, LIGHT);
  code += mark('card', c, 'R', 16, 304, 314, LIGHT);
  code += mark('card', c, 'R', 32, 332, 306, LIGHT, { hideGhost: true });
  code += mark('card', c, 'R', 16, 366, 314, LIGHT, { hideGhost: true });
  code += text('card', '48', 208, 372) + text('card', '32', 264, 372) + text('card', '16', 304, 372) + text('card', 'no ghost', 332, 372);
  run(code);
});

// Real typefaces: each font's own r laid over its own h.
let fcode = heading('Typefaces', Y_FONTS, 'Not drawn: each font’s real r set on top of its real h at the same origin. Where the r’s stem and shoulder sit inside the h, the trick works with no redrawing at all.');
FONTS.forEach((font, i) => {
  const { w, x } = cell(FONT_COLS, 24, i % FONT_COLS);
  const y = Y_FONTS + 84 + Math.floor(i / FONT_COLS) * (FONT_H + 24);
  const glyph = { type: 'text', fontFamily: font, fontSize: 104, fontWeight: '500', lineHeight: 1 };
  fcode += panel('fc', `Typeface ${font}`, x, y, w, FONT_H);
  fcode += `row=Insert(fc,${js({ type: 'frame', name: 'Glyph row', x: 0, y: 12, width: n(w), height: 150, gap: 36, justifyContent: 'center', alignItems: 'center' })})\n`;
  fcode += `g=Insert(row,${js({ type: 'group', name: 'Rest glyphs' })})\n`;
  fcode += `Insert(g,${js({ ...glyph, name: 'Ghost h', content: 'h', x: 0, y: 0, fill: '#d4d0c9' })})\n`;
  fcode += `Insert(g,${js({ ...glyph, name: 'r', content: 'r', x: 0, y: 0, fill: INK })})\n`;
  fcode += `Insert(row,${js({ ...glyph, name: 'Hover h', content: 'h', fill: INK })})\n`;
  fcode += text('fc', font, 18, FONT_H - 32, { fontSize: 12 });
});
run(fcode);

// How the h shows at rest, on the round form.
const R = concepts[0];
const rests = [
  ['Ghost', { bg: '#f7f3eb', lit: INK, ghost: '#d4d0c9' }],
  ['Nothing', { bg: '#f7f3eb', lit: INK, ghost: '#d4d0c9' }, { hideGhost: true }],
  ['Dotted guide', { bg: '#f7f3eb', lit: INK, ghost: '#8d897f' }, { ghost: { w: 2.2, dash: [0.01, 6] } }],
  ['Hairline guide', { bg: '#f7f3eb', lit: INK, ghost: INK }, { ghost: { w: 1.6 } }],
  ['Green h, ink r', { bg: '#f7f3eb', lit: INK, ghost: '#23802d' }],
  ['Ink h, green r', { bg: '#f7f3eb', lit: '#23802d', ghost: INK }],
  ['White h, green r', { bg: '#161616', lit: '#86e57f', ghost: '#f5f4f0' }],
  ['On accent', { bg: '#86e57f', lit: '#0b1f0a', ghost: '#62c45a' }],
];
let rcode = heading('The h at rest', Y_REST, 'How much of the h shows before hover. The two-colour ones need no hover at all: the mark is an h, and colour picks the r out of it.');
rests.forEach(([name, pal, opts], i) => {
  const { w, x } = cell(rests.length, 20, i);
  rcode += panel('rt', `Rest ${name}`, x, Y_REST + 84, w, 200, pal.bg);
  rcode += mark('rt', R, 'R', 140, n((w - 140) / 2), 30, pal, opts);
  rcode += text('board', name, n(x), Y_REST + 84 + 212, { fontSize: 12 });
});
run(rcode);

// The hover as a sequence: ascender and arch grow together.
const base = rh();
const [, tail] = split(base.q2, 0.45);
const ARC_LEN = 15.5;
const LEG_LEN = 84 - base.yc;
const frames = [0, 0.2, 0.4, 0.6, 0.8, 1];
let gcode = heading('Growth', Y_GROW, 'The hover, frame by frame. Both ends of the r keep drawing at once: the stem climbs while the shoulder runs over and down.');
frames.forEach((p, i) => {
  const { w, x } = cell(frames.length, 20, i);
  const d = p * (ARC_LEN + LEG_LEN);
  const grown = [];
  if (p > 0) {
    grown.push({ in: 'RH', d: poly([[32, 44], [32, 44 - 32 * p]]) });
    const [part] = split(tail, Math.min(1, d / ARC_LEN));
    grown.push({ in: 'RH', d: `${curve(part)}${d > ARC_LEN ? ` L68 ${n(base.yc + d - ARC_LEN)}` : ''}` });
  }
  gcode += panel('gf', `Frame ${i + 1}`, x, Y_GROW + 84, w, 200);
  gcode += mark('gf', R, 'R', 140, n((w - 140) / 2), 30, { bg: '#f7f3eb', lit: INK, ghost: '#e4dfd6' }, { strokes: [...base.strokes, ...grown] });
  gcode += text('gf', `${Math.round(p * 100)}%`, 16, 14);
});
run(gcode);

// Lockups with the name.
const lock = (i, c, pal, name, font = {}) => {
  const { w, x } = cell(3, 24, i % 3);
  const y = Y_LOCK + 84 + Math.floor(i / 3) * 164;
  return (
    panel('lk', `Lockup ${i + 1}`, x, y, w, 140, pal.bg, { layout: 'horizontal', gap: 14, justifyContent: 'center', alignItems: 'center' }) +
    mark('lk', c, 'R', 64, 0, 0, pal).replace('"layout":"none","x":0,"y":0,', '"layout":"none",') +
    `Insert(lk,${js({ type: 'text', name: 'Wordmark', content: name, fontFamily: 'Inter', fontSize: 30, fontWeight: '600', letterSpacing: -0.6, fill: pal.lit === INK ? INK : '#f5f4f0', ...font })})\n`
  );
};
const word = (i, font, weight, pal) => {
  const { w, x } = cell(3, 24, i % 3);
  const y = Y_LOCK + 84 + Math.floor(i / 3) * 164;
  const part = (content, lit) => `Insert(lk,${js({ type: 'text', name: lit ? 'Lit letter' : 'Quiet letters', content, fontFamily: font, fontSize: 44, fontWeight: weight, fill: lit ? pal.lit : pal.ghost })})\n`;
  return (
    panel('lk', `Wordmark ${font}`, x, y, w, 140, pal.bg, { layout: 'horizontal', justifyContent: 'center', alignItems: 'center' }) +
    part('r', true) + part('oni', false) +
    `Insert(lk,${js({ type: 'frame', name: 'Word space', width: 12, height: 4 })})\n` +
    part('h', true) + part('elppi', false)
  );
};
const L = { bg: '#f7f3eb', lit: INK, ghost: '#d4d0c9' };
const D = { bg: '#161616', lit: '#86e57f', ghost: '#3b3b3b' };
run(
  heading('With the name', Y_LOCK, 'Top: the mark beside the name. Bottom: no mark at all, the same idea inside the wordmark, with r and h picked out of the name.') +
    lock(0, concepts[0], L, 'Roni Helppi') +
    lock(1, concepts[14], D, 'Roni Helppi') +
    lock(2, concepts[9], L, 'Roni Helppi', { fontFamily: 'Roboto Slab', fontWeight: '500', letterSpacing: -0.3 }) +
    word(3, 'Outfit', '500', { bg: '#f7f3eb', lit: INK, ghost: '#a8a39a' }) +
    word(4, 'Fraunces', '500', { bg: '#161616', lit: '#86e57f', ghost: '#8a8a86' }) +
    word(5, 'Instrument Serif', '400', { bg: '#f7f3eb', lit: '#23802d', ghost: INK }) +
    'Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)',
);

console.log(calls.join('\n'));
console.log('save()\nexit()');
