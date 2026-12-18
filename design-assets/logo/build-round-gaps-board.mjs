// Builds design-assets/logo/round-gaps-explorations.pen: the round r/h with gaps.
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-round-gaps-board.mjs | pen interactive --out design-assets/logo/round-gaps-explorations.pen
//
// Skeleton (100 x 100 box): stem at x 32, arch centre (50, 62) radius 18, leg at x 68,
// baseline 84, ascender top 12. Strokes are tagged "RH" (the r) or "H" (what the h adds).

const INK = '#1c1b18';
const MUTED = '#625e56';
const GREEN = '#23802d';
const C = [50, 62];
const RAD = 18;

const n = (v) => Math.round(v * 100) / 100;
const pt = (deg) => [C[0] + RAD * Math.cos((deg * Math.PI) / 180), C[1] - RAD * Math.sin((deg * Math.PI) / 180)];
const P = ([x, y]) => `${n(x)} ${n(y)}`;
const arc = (from, to) => `M${P(pt(from))} A${RAD} ${RAD} 0 0 1 ${P(pt(to))}`;
const dot = (x, y) => `M${x} ${y} L${x + 0.01} ${y}`;
const deg = (len) => (len / RAD) * (180 / Math.PI);

// g: visible gap. cut: "round" ends or "flat" cuts. asc / arch: which joins open up.
// joint: also lift the shoulder off the stem. a1: where the r's shoulder stops (degrees from east).
function form({ g = 0, cut = 'round', asc = true, arch = true, joint = false, a1 = 50, w = 10 } = {}) {
  const flat = cut === 'flat';
  const sep = flat ? g : w + g;
  const stemTop = flat && asc ? 42 : 44;
  const ascEnd = asc ? stemTop - sep : 44;
  const a2 = arch ? a1 - deg(sep) : a1;
  const a0 = joint ? 180 - deg(flat ? w / 2 + g + 1 : w + g + 2.5) : 180;
  const cap = flat ? 'butt' : 'round';
  const out = [
    { in: 'H', cap, d: `M32 12 L32 ${n(ascEnd)}` },
    { in: 'H', cap, d: `${arc(a2, 0)} L68 84` },
    { in: 'RH', cap, d: `M32 ${stemTop} L32 84` },
    { in: 'RH', cap, d: arc(a0, a1) },
  ];
  if (flat) {
    out.push({ in: 'H', cap: 'round', d: `${dot(32, 12)} ${dot(68, 84)}` });
    out.push({ in: 'RH', cap: 'round', d: dot(32, 84) });
  }
  return out;
}

const variants = [
  { name: '01  Joined', note: 'The round form as it was, for reference. Only colour separates the r from the h.', strokes: form({ asc: false, arch: false }) },
  { name: '02  Hair gap', note: 'Round ends, 2 units of air. Just enough to see four pieces; closes up below 32 px.', strokes: form({ g: 2 }) },
  { name: '03  Gap', note: 'Round ends, 5 units. The pieces read as pills laid end to end.', strokes: form({ g: 5 }) },
  { name: '04  Wide gap', note: 'Round ends, 10 units. Survives at 16 px, but the h starts to fall apart into dashes.', strokes: form({ g: 10 }) },
  { name: '05  Slit', note: 'Flat cuts 2.5 units wide, outer ends still round. Reads as one line that has been sliced.', strokes: form({ g: 2.5, cut: 'flat' }) },
  { name: '06  Cut', note: 'Flat cuts 6 units wide. The stencil idea from before on the round skeleton.', strokes: form({ g: 6, cut: 'flat' }) },
  { name: '07  Ascender only', note: 'One gap, above the r. The arch stays whole, so the h is calmer.', strokes: form({ g: 5, arch: false }) },
  { name: '08  Arch only', note: 'One gap, where the shoulder stops. The stem runs unbroken to the top.', strokes: form({ g: 5, asc: false }) },
  { name: '09  All apart', note: 'The shoulder lifts off the stem too: four loose strokes, closest to the post-it.', strokes: form({ g: 5, joint: true }) },
  { name: '10  Short r', note: 'The break moved back toward the top of the arch. A clearer r, a longer piece to grow.', strokes: form({ g: 5, a1: 72 }) },
  { name: '11  Long r', note: 'The break moved down the far side. Balanced as an h, but the r starts to look like an n.', strokes: form({ g: 5, a1: 28 }) },
  { name: '12  Heavy gap', note: 'Line weight up from 10 to 14 with the same 5-unit gap. Built for the favicon.', w: 14, strokes: form({ g: 5, w: 14 }) },
];

const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);
const js = (v) => JSON.stringify(v);

function mark(parent, c, state, size, x, y, pal, hideGhost) {
  const k = size / 100;
  const w = c.w ?? 10;
  const groups = new Map();
  for (const s of c.strokes) {
    const lit = s.in.includes(state);
    if (!lit && hideGhost) continue;
    const key = `${lit ? 1 : 0}|${s.cap}`;
    if (!groups.has(key)) groups.set(key, { lit, cap: s.cap, d: [] });
    groups.get(key).d.push(s.d);
  }
  let out = `m=Insert(${parent},${js({ type: 'frame', name: `Mark ${size}`, layout: 'none', x, y, width: size, height: size })})\n`;
  for (const g of [...groups.values()].sort((a, b) => a.lit - b.lit)) {
    out += `Insert(m,${js({
      type: 'path', name: g.lit ? 'Lit strokes' : 'Quiet strokes', x: 0, y: 0, width: size, height: size,
      viewBox: [0, 0, 100, 100], geometry: g.d.join(' '), stroke: g.lit ? pal.lit : pal.ghost,
      strokeWidth: n(w * k), strokeLinecap: g.cap, strokeLinejoin: 'round',
    })})\n`;
  }
  return out;
}

const text = (parent, content, x, y, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, x, y, fontFamily: 'Inter', fontSize: 11, fill: MUTED, ...extra })})\n`;

const PAD = 64;
const COLS = 3;
const CARD_W = 536;
const CARD_H = 330;
const GAP = 32;
const TOP = 170;
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const BOARD_H = TOP + Math.ceil(variants.length / COLS) * (CARD_H + GAP) + PAD - GAP;

const tiles = [
  ['Rest', 'R', { bg: '#efeae0', lit: INK, ghost: '#d4d0c9' }],
  ['Hover', 'H', { bg: '#efeae0', lit: INK, ghost: '#d4d0c9' }],
  ['Two-colour', 'R', { bg: '#efeae0', lit: INK, ghost: GREEN }],
  ['Two-colour, dark', 'R', { bg: '#161616', lit: '#86e57f', ghost: '#f5f4f0' }],
];
const PLAIN = { lit: INK, ghost: '#d4d0c9' };

run(
  `board=Insert("page",${js({ type: 'frame', name: 'Round, with gaps', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    text('board', 'Round, with gaps', PAD, 56, { name: 'Board title', fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: INK }) +
    text('board', 'The round r / h with the line broken where the r stops and the h carries on. Each card: rest, hover with the gaps kept, and the two-colour version that needs no hover. Small row: the full h at 48 / 32 / 16 px, then the resting r with and without its ghost.', PAD, 104, { name: 'Board intro', fontSize: 14, textGrowth: 'fixed-width', width: 980, lineHeight: 1.5 }),
);

variants.forEach((c, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = TOP + Math.floor(i / COLS) * (CARD_H + GAP);
  let code = `card=Insert(board,${js({ type: 'frame', name: c.name.replace(/\s+/g, ' '), layout: 'none', x, y, width: CARD_W, height: CARD_H, fill: '#f7f3eb', cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
  code += text('card', c.name, 18, 18, { name: 'Variant name', fontSize: 14, fontWeight: '600', fill: INK });
  code += text('card', c.note, 18, 42, { name: 'Variant note', fontSize: 11.5, textGrowth: 'fixed-width', width: 500, lineHeight: 1.45 });
  tiles.forEach(([label, state, pal], j) => {
    const tx = 18 + j * 128;
    code += `t=Insert(card,${js({ type: 'frame', name: `Tile ${label}`, layout: 'none', x: tx, y: 76, width: 116, height: 116, fill: pal.bg, cornerRadius: 14 })})\n`;
    code += mark('t', c, state, 96, 10, 10, pal);
    code += text('card', label, tx, 200);
  });
  code += mark('card', c, 'H', 48, 18, 236, PLAIN) + mark('card', c, 'H', 32, 74, 244, PLAIN) + mark('card', c, 'H', 16, 114, 252, PLAIN);
  code += mark('card', c, 'R', 32, 162, 244, PLAIN) + mark('card', c, 'R', 16, 202, 252, PLAIN);
  code += mark('card', c, 'R', 32, 250, 244, PLAIN, true) + mark('card', c, 'R', 16, 290, 252, PLAIN, true);
  code += text('card', 'h  48 / 32 / 16', 18, 296) + text('card', 'r + ghost', 162, 296) + text('card', 'r only', 250, 296);
  code += `ic=Insert(card,${js({ type: 'frame', name: 'Favicon r', layout: 'none', x: 386, y: 232, width: 56, height: 56, fill: '#161616', cornerRadius: 13 })})\n` + mark('ic', c, 'R', 44, 6, 6, { lit: '#86e57f', ghost: '#3b3b3b' }, true);
  code += `ic=Insert(card,${js({ type: 'frame', name: 'Favicon h', layout: 'none', x: 454, y: 232, width: 56, height: 56, fill: '#161616', cornerRadius: 13 })})\n` + mark('ic', c, 'R', 44, 6, 6, { lit: '#86e57f', ghost: '#f5f4f0' });
  code += text('card', 'favicon', 386, 296);
  run(code);
});

run('Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)');
console.log(calls.join('\n'));
console.log('save()\nexit()');
