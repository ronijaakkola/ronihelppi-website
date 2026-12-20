// Builds design-assets/logo/container-explorations.pen: the header logo with the mark in a container.
// Prints pen.dev interactive-shell commands; run from the repo root:
//   node design-assets/logo/build-container-board.mjs | pen interactive --out design-assets/logo/container-explorations.pen
//
// Each card shows the logo at 1.25x on the light and dark page colours, then at real
// size as the phone header: the mark's container alone, opposite the menu button.
// The name is set in Inter here; the site sets it in Allo, which pen.dev cannot load.

const THEME = {
  light: { bg: '#f7f3eb', text: '#1c1b18', raised: '#e5dfd2', line: '#1c1b1838', r: '#23802d', ends: '#b9b3a8', endsOnRaised: '#a39c90', muted: '#625e56' },
  dark: { bg: '#161616', text: '#f5f4f0', raised: '#2a2a2a', line: '#ffffff33', r: '#86e57f', ends: '#5c5b58', endsOnRaised: '#6e6d6a', muted: '#a3a3a3' },
};
const other = (p) => (p === THEME.light ? THEME.dark : THEME.light);
const plain = (p) => ({ r: p.r, ends: p.ends });
const onRaised = (p) => ({ r: p.r, ends: p.endsOnRaised });

// chip: a container around the mark. wrap: a container around mark and name.
const variants = [
  { name: '00  No container', note: 'Where the header is now, for reference.', gap: 14, markH: 27, ink: plain },
  { name: '01  Circle, filled', note: 'The mark on a quiet disc in the colour of your buttons. Reads as an avatar.', gap: 12, markH: 22, chip: { size: 40, fill: (p) => p.raised }, ink: onRaised },
  { name: '02  Rounded square, filled', note: 'Same fill, app-icon shape. Matches the favicon tile and the corner radius of your cards.', gap: 12, markH: 22, chip: { size: 38, radius: 11, fill: (p) => p.raised }, ink: onRaised },
  { name: '03  Circle, outlined', note: 'Only a hairline ring. Lightest of the containers; the mark keeps the page colour behind it.', gap: 12, markH: 22, chip: { size: 40, stroke: (p) => p.line }, ink: plain },
  { name: '04  Rounded square, outlined', note: 'A hairline frame. More technical, close to a keyboard key.', gap: 12, markH: 22, chip: { size: 38, radius: 11, stroke: (p) => p.line }, ink: plain },
  { name: '05  Accent tile', note: 'The mark in dark green on your accent green, the same in both themes. The loudest option: it competes with the green buttons.', gap: 12, markH: 22, chip: { size: 38, radius: 11, fill: () => '#86e57f' }, ink: () => ({ r: '#0b1f0a', ends: '#4aa845' }) },
  { name: '06  Inverted tile', note: 'A tile in the text colour holding the other theme’s mark. Strong contrast without adding green.', gap: 12, markH: 22, chip: { size: 38, radius: 11, fill: (p) => p.text }, ink: (p) => ({ r: other(p).r, ends: p === THEME.light ? '#6e6d6a' : '#a39c90' }) },
  { name: '07  Button-sized disc', note: 'A 48 px disc, the size and fill of the menu and theme buttons, so the header has matching ends.', gap: 14, markH: 26, chip: { size: 48, fill: (p) => p.raised }, ink: onRaised },
  { name: '08  Pill around both', note: 'Mark and name together in one pill, like the Contact button. One object instead of two.', gap: 10, markH: 22, wrap: { h: 48, padL: 16, padR: 20, fill: (p) => p.raised }, ink: onRaised },
  { name: '09  Outlined pill around both', note: 'The same pill as a hairline outline. Quieter, but another outline beside the nav pills.', gap: 10, markH: 22, wrap: { h: 48, padL: 16, padR: 20, stroke: (p) => p.line }, ink: plain },
  { name: '10  Chip in a pill', note: 'A pill with the mark on its own disc inside it, the way a profile chip holds an avatar.', gap: 10, markH: 19, wrap: { h: 48, padL: 6, padR: 20, fill: (p) => p.raised }, chip: { size: 36, fill: (p) => p.bg }, ink: plain },
  { name: '11  Divider', note: 'No container, only a hairline between mark and name. Separates them without boxing either.', gap: 14, markH: 27, divider: true, ink: plain },
];

const n = (v) => Math.round(v * 100) / 100;
const js = (v) => JSON.stringify(v);
const calls = [];
const run = (code) => calls.push(`execute(${JSON.stringify({ input: code })})`);

const ENDS = 'M32 44 L32 12 M61.57 48.21 A18 18 0 0 1 68 62 L68 84';
const R = 'M32 44 L32 84 M32 62 A18 18 0 0 1 61.57 48.21';

function mark(parent, h, ink) {
  const w = (h * 48) / 84;
  const path = { type: 'path', x: 0, y: 0, width: n(w), height: n(h), viewBox: [26, 6, 48, 84], strokeWidth: n((h / 84) * 10), strokeLinecap: 'round' };
  return (
    `m=Insert(${parent},${js({ type: 'frame', name: 'Mark', layout: 'none', width: n(w), height: n(h) })})\n` +
    `Insert(m,${js({ ...path, name: 'h ends', geometry: ENDS, stroke: ink.ends })})\n` +
    `Insert(m,${js({ ...path, name: 'r', geometry: R, stroke: ink.r })})\n`
  );
}

const box = (c, p, s, size) => ({
  ...(c.fill ? { fill: c.fill(p) } : {}),
  ...(c.stroke ? { stroke: c.stroke(p), strokeWidth: n(1.25 * s), strokeAlignment: 'inner' } : {}),
  cornerRadius: n((c.radius ?? size / 2) * s),
});

// The logo inside `parent`, at scale s. withName false gives the phone version.
function logo(parent, v, p, s, withName) {
  const ink = v.ink(p);
  let code = '';
  let host = parent;
  if (v.wrap) {
    const pad = withName ? [0, v.wrap.padR * s, 0, v.wrap.padL * s] : v.chip ? [0, v.wrap.padL * s] : [0, 0];
    code += `w=Insert(${parent},${js({ type: 'frame', name: 'Logo pill', height: n(v.wrap.h * s), ...(withName || v.chip ? {} : { width: n(v.wrap.h * s) }), padding: pad.map(n), gap: n(v.gap * s), alignItems: 'center', justifyContent: 'center', ...box(v.wrap, p, s, v.wrap.h) })})\n`;
    host = 'w';
  } else {
    code += `w=Insert(${parent},${js({ type: 'frame', name: 'Logo', gap: n(v.gap * s), alignItems: 'center' })})\n`;
    host = 'w';
  }
  if (v.chip) {
    code += `c=Insert(${host},${js({ type: 'frame', name: 'Mark container', width: n(v.chip.size * s), height: n(v.chip.size * s), alignItems: 'center', justifyContent: 'center', ...box(v.chip, p, s, v.chip.size) })})\n`;
    code += mark('c', v.markH * s, ink);
  } else {
    code += mark(host, v.markH * s, ink);
  }
  if (withName) {
    if (v.divider) code += `Insert(${host},${js({ type: 'rectangle', name: 'Divider', width: n(1.25 * s), height: n(24 * s), fill: p.line })})\n`;
    code += `Insert(${host},${js({ type: 'text', name: 'Name', content: 'Roni Helppi', fontFamily: 'Inter', fontSize: n(20 * s), fontWeight: '500', letterSpacing: n(-0.3 * s), fill: p.text })})\n`;
  }
  return code;
}

const text = (parent, content, x, y, extra = {}) =>
  `Insert(${parent},${js({ type: 'text', name: 'Label', content, x, y, fontFamily: 'Inter', fontSize: 11, fill: '#625e56', ...extra })})\n`;

const PAD = 64;
const COLS = 3;
const CARD_W = 536;
const CARD_H = 348;
const GAP = 32;
const TOP = 170;
const TILE_W = 244;
const BOARD_W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const BOARD_H = TOP + Math.ceil(variants.length / COLS) * (CARD_H + GAP) + PAD - GAP;

run(
  `board=Insert("page",${js({ type: 'frame', name: 'Logo containers', x: 0, y: 0, width: BOARD_W, height: BOARD_H, layout: 'none', fill: '#efeae0', placeholder: true })})\n` +
    text('board', 'Logo containers', PAD, 56, { name: 'Board title', fontSize: 34, fontWeight: '600', letterSpacing: -0.6, fill: '#1c1b18' }) +
    text('board', 'Ways to hold the mark so it reads as a logo beside the name. Top row: the logo enlarged on the light and dark page colours. Bottom row: the phone header at real size, where the mark stands in for the name, opposite the menu button.', PAD, 104, { name: 'Board intro', fontSize: 14, textGrowth: 'fixed-width', width: 1000, lineHeight: 1.5 }),
);

variants.forEach((v, i) => {
  const x = PAD + (i % COLS) * (CARD_W + GAP);
  const y = TOP + Math.floor(i / COLS) * (CARD_H + GAP);
  let code = `card=Insert(board,${js({ type: 'frame', name: v.name.replace(/\s+/g, ' '), layout: 'none', x, y, width: CARD_W, height: CARD_H, fill: '#f7f3eb', cornerRadius: 20, stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' })})\n`;
  code += text('card', v.name, 18, 18, { name: 'Variant name', fontSize: 14, fontWeight: '600', fill: '#1c1b18' });
  code += text('card', v.note, 18, 42, { name: 'Variant note', fontSize: 11.5, textGrowth: 'fixed-width', width: 500, lineHeight: 1.45 });
  Object.entries(THEME).forEach(([mode, p], j) => {
    const tx = 18 + j * (TILE_W + 12);
    const edge = mode === 'light' ? { stroke: '#1c1b181f', strokeWidth: 1, strokeAlignment: 'inner' } : {};
    code += `t=Insert(card,${js({ type: 'frame', name: `Large ${mode}`, x: tx, y: 90, width: TILE_W, height: 130, fill: p.bg, cornerRadius: 14, alignItems: 'center', justifyContent: 'center', ...edge })})\n`;
    code += logo('t', v, p, 1.25, true);
    code += `t=Insert(card,${js({ type: 'frame', name: `Phone ${mode}`, x: tx, y: 232, width: TILE_W, height: 72, fill: p.bg, cornerRadius: 14, padding: [0, 14], alignItems: 'center', justifyContent: 'space_between', ...edge })})\n`;
    code += logo('t', v, p, 1, false);
    code += `b=Insert(t,${js({ type: 'frame', name: 'Menu button', width: 44, height: 44, cornerRadius: 22, fill: p.raised, alignItems: 'center', justifyContent: 'center' })})\n`;
    code += `Insert(b,${js({ type: 'path', name: 'Menu icon', width: 20, height: 20, viewBox: [0, 0, 20, 20], geometry: 'M4 7 L16 7 M8 13 L16 13', stroke: p.text, strokeWidth: 1.6, strokeLinecap: 'round' })})\n`;
  });
  code += text('card', 'phone header, real size', 18, 314);
  run(code);
});

run('Update(board,{placeholder:false})\nExport([board],"png","./exports",{scale:1})\nPrint("BOARD",board)');
console.log(calls.join('\n'));
console.log('save()\nexit()');
