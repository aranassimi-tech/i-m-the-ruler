var R = globalThis.R = globalThis.R || {};
(() => {
// The shields. R.emblem.draw(id, w, h) -> canvas, w x h css px, sharp on the phone it runs on. Don't change it, it is kept and reused.
// An emblem shows when it has started (since) and names a drawing. Until somebody has checked its record it is a draft: drawn, with the
// red stamp on it (the Director, 29 Dec 2026), and only with a quote and an address. Nothing drawn and nothing checked: an empty shield, stamped. No guesses.
//   R.emblem.art[name] = g => {...}    draws in cells on a 64 x 76 grid, already cut to the shield; the edge and shade come after.
//   R.emblem.state(id) -> 'art' | 'draft' (drawn, not checked: stamped) | 'empty' (checked, but none or not yet) | 'open' (not checked, nothing to show: stamped)
//   R.emblem.now(id)   -> the pack's entry as it is this month: `later: [{ since, art, blazon ... }]` takes over when its date comes
const GW = 64, GH = 76, INK = '#33261f', CREAM = '#f3e8d0', RED = '#a63a2b';
const STAMP = ['.rrrrrrrrrrr.', 'rrcccccccccrr', 'rcccrrrrrcccr', 'rccrrcccrrccr', 'rcccccccrrccr', 'rcccccrrrcccr', 'rcccccrrccccr', 'rcccccccccccr', 'rcccccrrccccr', 'rcccccrrccccr', 'rrcccccccccrr', '.rrrrrrrrrrr.'];
const cache = {}, can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Half the shield's width at a row: straight sides, then two arcs down to the point
const half = y => { const top = 2, turn = 36, end = GH - 3; if (y < top || y > end) return 0; if (y <= turn) return 29; const t = (y - turn) / (end - turn); return Math.max(1, Math.round(29 * Math.pow(1 - Math.pow(t, 2.1), 0.72))); };
const inside = (x, y) => { const h = half(y); return h > 0 && x >= GW / 2 - h && x < GW / 2 + h; };
const depth = (x, y) => { if (!inside(x, y)) return 0; for (let d = 1; d < 4; d++) if (!inside(x - d, y) || !inside(x + d, y) || !inside(x, y - d) || !inside(x, y + d)) return d; return 4; };

const entry = id => { for (const p of Object.values(R.packs || {})) for (const e of Object.values(p.eras)) { const a = e.areas.find(a => a.id === id); if (a) return a.emblem || null; } return null; };
function begun(since) { // '1953' or '1953-07-01' against the game's month
  const S = R.game && R.game.S; if (!since || !S) return true;
  const [y, m] = String(since).split('-').map(Number); return S.year * 12 + S.month >= y * 12 + (m || 1);
}
const record = id => { const e = entry(id), l = e && (e.later || []).filter(q => R.game && R.game.S && begun(q.since)).pop(); return l ? { ...e, ...l } : e; };
const quoted = id => { const f = R.fact && R.fact(id); return !!f && (f.sources || []).some(q => q.url && q.quote); };
function state(id) {
  if (!id) return 'empty'; // a bare shield, for a caller that puts its own stamp on
  const e = record(id); if (!e || !e.fact) return 'open';
  const drawn = !e.none && e.art && Object.hasOwn(R.emblem.art, e.art) && begun(e.since);
  return R.isChecked(e.fact) ? drawn ? 'art' : 'empty' : drawn && quoted(e.fact) ? 'draft' : 'open';
}
function cells(st, art) {
  const live = st === 'art' || st === 'draft', k = st + (live ? art : ''); if (cache[k]) return cache[k];
  const c = can(GW, GH), g = c.getContext('2d'), px = (col, x, y) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  g.fillStyle = CREAM; g.fillRect(0, 0, GW, GH);
  if (live) { g.save(); R.emblem.art[art](g, GW, GH); g.restore(); }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const d = depth(x, y); if (!d) { g.clearRect(x, y, 1, 1); continue; }
    if (d === 1) px(INK, x, y);
    else if (d === 2) px(!inside(x + 2, y) || !inside(x + 1, y + 2) || !inside(x, y + 2) ? 'rgba(74,48,34,.42)' : 'rgba(255,253,244,.75)', x, y); // lit from the upper left
    else if (d === 3 && (!inside(x + 3, y) || !inside(x, y + 3))) px('rgba(74,48,34,.16)', x, y);
  }
  if (st === 'open' || st === 'draft') STAMP.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.') px(q === 'r' ? RED : CREAM, 46 + x, 58 + y); }));
  return cache[k] = c;
}
// ---- the drawings. Our own, after the words of each blazon (docs/research-emblems.md); höger there is the viewer's left ----
// A figure is made of parts: round limbs [x, y, r] joined to each other, and polygons, cut into whole cells. Every part gets a dark line round it.
const TONE = { gold: ['#e3b341', '#b9852a', '#f6d982'], silver: ['#f7f0e0', '#c3b697', '#ffffff'], red: ['#a63a2b', '#7a271c', '#c65a45'], blue: ['#3f7396', '#2b5270', '#5f94b5'], black: ['#33261f', '#241812', '#5d4b3f'], green: ['#4f7f4a', '#38603a', '#75a266'] };
const FIELD = { ...Object.fromEntries(Object.keys(TONE).map(k => [k, TONE[k][0]])), silver: CREAM };
function kit(g, at = [0, 0, 1]) {
  const done = new Set(), [ox, oy, s, flip] = at, key = (x, y) => y * 256 + x;
  const px = (x, y, c) => { if (x < 0 || y < 0 || x >= GW || y >= GH) return; g.fillStyle = TONE[c] ? TONE[c][0] : c; g.fillRect(x, y, 1, 1); };
  const X = x => (flip ? 63 - x : x) * s + ox, Y = y => y * s + oy;
  const limb = (...p) => { const out = new Set(); p.forEach(([x1, y1, r1], i) => { const [x0, y0, r0] = p[i - 1] || p[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * s * 1.5)); for (let q = 0; q <= n; q++) { const f = q / n, cx = X(x0 + (x1 - x0) * f), cy = Y(y0 + (y1 - y0) * f), r = Math.max(0.5, (r0 + (r1 - r0) * f) * s); for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) out.add(key(x + 40, y + 40)); } }); return out; };
  const poly = (...p) => { const q = p.map(([x, y]) => [X(x), Y(y)]), out = new Set(), ys = q.map(v => v[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) { const h = []; q.forEach(([x0, y0], i) => { const [x1, y1] = q[(i + 1) % q.length], c = y + 0.5; if (y0 <= c !== y1 <= c) h.push(x0 + (c - y0) / (y1 - y0) * (x1 - x0)); }); h.sort((a, b) => a - b); for (let i = 0; i + 1 < h.length; i += 2) for (let x = Math.round(h[i]); x < Math.round(h[i + 1]); x++) out.add(key(x + 40, y + 40)); } return out; };
  const each = (u, f) => { for (const v of u) f(v % 256 - 40, Math.floor(v / 256) - 40, v); };
  const part = (col, ...shapes) => { // one colour, one line round it all
    const u = new Set(); for (const q of shapes) for (const v of q) u.add(v); const [a, b, c] = TONE[col];
    each(u, (x, y, v) => { for (const d of [1, -1, 256, -256]) if (!u.has(v + d)) { const w = v + d; px(w % 256 - 40, Math.floor(w / 256) - 40, col === 'black' && done.has(w) ? '#8d7c69' : INK); } });
    each(u, (x, y, v) => px(x, y, !u.has(v + 256) || !u.has(v + 1) ? b : !u.has(v - 256) && u.has(v + 256) ? c : a)); for (const v of u) done.add(v); return u;
  };
  const dot = (c, ...p) => { for (const [x, y, w = 1, h = 1] of p) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(Math.round(X(x)) + (flip ? -i : i), Math.round(Y(y)) + j, c); };
  const line = (c, ...p) => p.forEach(([x1, y1], i) => { if (!i) return; const [x0, y0] = p[i - 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * s * 1.5); for (let q = 0; q <= n; q++) px(Math.floor(X(x0 + (x1 - x0) * q / n)), Math.floor(Y(y0 + (y1 - y0) * q / n)), TONE[c] ? TONE[c][0] : c); });
  return { px, limb, poly, part, dot, line };
}
const field = (g, c) => { g.fillStyle = FIELD[c]; g.fillRect(0, 0, GW, GH); };
const star = (k, col, x, y, r, n) => k.part(col, k.poly(...Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, q = i & 1 ? r * (n > 5 ? 0.5 : 0.42) : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; })));
const rose = (k, x, y) => { for (let i = 0; i < 5; i++) { const a = Math.PI * 2 * i / 5 - Math.PI / 2; k.part('silver', k.limb([x + Math.cos(a) * 3.1, y + Math.sin(a) * 3.1, 2.3])); } k.part('silver', k.limb([x, y, 1.5])); }; // five petals; silver through and through
const crown = (k, col, x, y, w) => { const h = w / 2; k.part(col, k.poly([x - h, y - h * 0.7], [x - h * 0.55, y - h * 0.05], [x - h * 0.3, y - h * 0.75], [x, y - h * 0.15 - 1], [x + h * 0.3, y - h * 0.75], [x + h * 0.55, y - h * 0.05], [x + h, y - h * 0.7], [x + h * 0.8, y + h * 0.65], [x - h * 0.8, y + h * 0.65])); };
// A lion on its hind legs, facing the viewer's left. arm: tongue and claws, or null
function lion(k, col, arm, o = {}) {
  k.part(col, k.limb([41, 48, 3], [49, 50, 1.7], [54, 44, 1.5], [51, 36, 1.4], [47, 30, 1.4], [51, 23, 1.6]), k.limb([51, 23, 2], [55, 18, 2.6], [54, 14, 1.2]), k.limb([52, 21, 1.6], [48, 17, 1])); // tail with its tuft
  k.part(col, k.limb([40, 46, 5.5], [45, 54, 3.4], [40, 60, 2.4], [40, 65, 2.2], [35, 66, 1.8])); // far hind leg
  if (!o.arms) k.part(col, k.limb([30, 32, 4], [21, 32, 2.8], [14, 28, 2.4], [9, 29, 2])); // upper front leg
  k.part(col, k.limb([29, 25, 8], [32, 33, 7.2], [36, 41, 5.6], [39, 47, 7]), k.limb([37, 48, 6], [28, 51, 3.8], [25, 57, 2.6], [19, 59, 2]), k.limb([32, 38, 5], [24, 43, 3], [18, 40, 2.4], [12, 42, 2])); // body, near hind leg, lower front leg
  k.part(col, k.limb([29, 17, 8], [31, 25, 7]), k.poly([33, 9], [40, 9], [37, 15], [42, 17], [38, 21], [42, 26], [37, 28], [38, 34], [32, 32], [28, 36], [26, 30], [20, 32], [22, 25])); // mane
  k.part(col, k.limb([25, 14, 5], [18, 15, 2.8]), k.limb([23, 20, 2.4], [18, 22, 1.4]), k.limb([29, 9.5, 1.7])); // face, jaw, ear
  const dark = col === 'black' ? '#c9b99a' : INK; k.dot(dark, [22, 12, 2, 1], [22, 13], [15, 13, 2, 1]); k.line(TONE[col][col === 'black' ? 2 : 1], [31, 12], [34, 17], [33, 23]); k.line(TONE[col][col === 'black' ? 2 : 1], [29, 21], [31, 26], [29, 30]);
  if (arm) { k.dot(arm, [17, 18, 4, 1], [15, 19, 4, 1], [13, 20, 3, 1], [12, 19, 1, 1]); for (const [x, y] of [...(o.arms ? [] : [[6, 27], [5, 29], [6, 31]]), [9, 40], [8, 42], [9, 44], [16, 57], [15, 59], [16, 61], [32, 64], [31, 66], [32, 68]]) k.dot(arm, [x, y, 2, 1]); }
}
// A griffin on its hind legs: eagle before, lion behind. dragon: wing and tail of a dragon
function griffin(k, col, arm, dragon) {
  if (dragon) k.part(col, k.limb([41, 48, 3.4], [50, 51, 2.4], [54, 45, 1.9], [50, 39, 1.7], [47, 34, 1.4]), k.poly([44, 36], [47, 28], [51, 35]));
  else k.part(col, k.limb([41, 48, 3], [49, 50, 1.7], [54, 44, 1.5], [51, 38, 1.4]), k.limb([51, 38, 1.8], [55, 34, 2.2], [53, 30, 1]));
  k.part(col, k.limb([40, 46, 5.5], [45, 54, 3.4], [40, 60, 2.4], [40, 65, 2.2], [35, 66, 1.8]));
  if (dragon) { k.part(col, k.poly([33, 35], [30, 20], [37, 4], [40, 14], [48, 5], [48, 16], [57, 11], [53, 22], [60, 25], [50, 30], [45, 37])); for (const p of [[37, 6], [47, 8], [55, 13], [57, 25]]) k.line(TONE[col][1], [34, 31], p); }
  else { k.part(col, k.poly([31, 34], [32, 20], [37, 9], [42, 6], [43, 12], [47, 10], [47, 16], [52, 15], [50, 21], [54, 22], [50, 27], [51, 30], [44, 36])); const c = col === 'black' ? '#8d7c69' : TONE[col][1]; k.line(c, [35, 28], [42, 10]); k.line(c, [38, 30], [47, 14]); k.line(c, [40, 32], [51, 19]); k.line(c, [42, 33], [51, 26]); }
  k.part(col, k.limb([30, 32, 4], [21, 32, 2.1], [14, 28, 1.6])); if (!arm) k.part(col, k.limb([14, 28, 1.3], [9, 26, 0.8]), k.limb([14, 28, 1.3], [9, 30, 0.8]));
  k.part(col, k.limb([28, 22, 6], [31, 31, 7.2], [36, 41, 5.6], [39, 47, 7]), k.limb([37, 48, 6], [28, 51, 3.8], [25, 57, 2.6], [19, 59, 2]), k.limb([31, 37, 4], [22, 43, 2.1], [15, 40, 1.6])); if (!arm) k.part(col, k.limb([15, 40, 1.3], [10, 38, 0.8]), k.limb([15, 40, 1.3], [10, 42, 0.8]));
  k.part(col, k.limb([25, 14, 5.2], [29, 21, 5]), k.poly([22, 9], [14, 11], [11, 15], [12, 19], [15, 16], [21, 18]), k.poly([25, 11], [28, 3], [30, 11])); // eagle's head, beak, ear
  const dark = col === 'black' ? '#c9b99a' : INK; k.dot(dark, [22, 12, 2, 2]); k.line(TONE[col][col === 'black' ? 2 : 1], [27, 24], [29, 27], [32, 25]); k.line(TONE[col][col === 'black' ? 2 : 1], [28, 30], [31, 33], [34, 30]);
  if (arm) { const a = arm; for (const [x, y] of [[14, 28], [15, 40]]) { k.line(a, [x, y], [x - 5, y - 3]); k.line(a, [x, y], [x - 6, y]); k.line(a, [x, y], [x - 5, y + 3]); k.dot(a, [x - 1, y - 1, 2, 2]); } for (const [x, y] of [[16, 57], [15, 59], [16, 61], [32, 64], [31, 66], [32, 68]]) k.dot(a, [x, y, 2, 1]); if (dragon) { k.line(a, [15, 17], [10, 21], [8, 20]); k.line(a, [10, 21], [10, 23]); } else { k.line(a, [15, 17], [11, 21], [9, 21]); } }
}
// A beast with hooves, walking to the viewer's left. o: its own neck, head, horns
function beast(k, col, arm, o) {
  const b = o.body || [[45, 36, 7], [33, 36, 6.6], [23, 35, 7.6]], L = o.legs || { ff: [[25, 40, 4], [24, 48, 2], [26, 57, 1.5]], hf: [[42, 40, 5], [44, 48, 2.3], [40, 57, 1.5]], fn: [[21, 40, 4], [14, 45, 2.1], [15, 52, 1.5]], hn: [[46, 40, 5.5], [49, 48, 2.4], [48, 57, 1.5]] };
  const hoof = p => { const [x, y] = p[p.length - 1], q = p[p.length - 2], back = o.run ? Math.sign(x - q[0]) * 1.5 : 0; k.part(arm || col, k.poly([x - 2.2 + back, y], [x + 1.8 + back, y], [x + 2.2 + back, y + 3], [x - 3 + back, y + 3])); };
  for (const l of [L.ff, L.hf]) { hoof(l); k.part(col, k.limb(...l)); }
  if (o.behind) o.behind(k); if (o.tail) k.part(col, k.limb(...o.tail)); hoof(L.fn); hoof(L.hn);
  k.part(col, k.limb(...b), k.limb(...L.fn), k.limb(...L.hn), k.limb(...(o.neck || [[21, 33, 6], [17, 25, 4.6], [16, 20, 4]])), k.limb(...(o.head || [[15, 19, 4], [8, 23, 2.3]])), ...(o.more ? o.more(k) : []));
  const [ex, ey] = o.eye || [14, 18]; k.dot(o.dark || INK, [ex, ey, 1, 2]);
}
const ELK = { body: [[45, 35, 6.6], [34, 34, 6.6], [24, 32, 8]], neck: [[23, 29, 7], [18, 24, 5], [15, 22, 4]], head: [[15, 21, 4], [8, 27, 2.9], [6, 29, 2.6]], eye: [13, 21], tail: [[51, 32, 1.6], [54, 35, 1.2]], more: k => [k.limb([16, 28, 1.6], [15, 33, 1]), k.poly([17, 18], [23, 14], [21, 20])] }; // hump, long nose, beard
const elkHorns = (k, c) => { k.part(c, k.poly([15, 17], [14, 12], [6, 13], [3, 9], [8, 9], [7, 4], [12, 8], [13, 3], [17, 8], [18, 16])); k.part(c, k.poly([17, 17], [19, 11], [21, 4], [24, 8], [27, 3], [28, 8], [33, 6], [30, 12], [22, 15], [20, 18])); };
const arrow = (k, x0, y0, x1, y1, o = {}) => { // from the feathers to the point
  const l = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / l, v = (y1 - y0) / l, P = (d, w) => [x0 + u * d - v * w, y0 + v * d + u * w];
  k.part('gold', k.limb([...P(3, 0), 1.3], [...P(l - 8, 0), 1.3])); k.part('gold', k.poly(P(0, -4), P(3, 0), P(0, 4), P(9, 4), P(13, 0), P(9, -4))); for (const d of [4, 7, 10]) { k.line(TONE.gold[1], P(d, 0), P(d - 2.5, 3)); k.line(TONE.gold[1], P(d, 0), P(d - 2.5, -3)); }
  k.part('silver', o.wide ? k.poly(P(l - 12, -5.5), P(l - 9, 0), P(l - 12, 5.5), P(l, 0)) : k.poly(P(l - 11, 0), P(l - 8, -4), P(l, 0), P(l - 8, 4)));
};
const hammer = (k, x, y, up) => { const d = up ? 1 : -1; k.part('red', k.limb([x, y, 1.3], [x, y + 16 * d, 1.3])); k.part('black', k.poly([x - 6, y - 3], [x + 2, y - 3], [x + 7, y - 1], [x + 7, y + 1], [x + 2, y + 3], [x - 6, y + 3])); };
const SMALL_LION = [ // beside the fortress there is no room for the big one
  '...kkkk.......', '.kkbbbbkk.....', 'kbbkbbbbbk..kk', 'kbbbbbddbbkkbk', 'kykybbdbbbkkbk', '.yyybbdbbk.kbk', '.kykbbbdbbkkbk', 'ykkkkbbbdbkbbk', 'kybbbkbbbbkbk.', '.kbbbbbbbbkbk.', '..kkkbbbbbkkbk', 'ykkkbbbbbbkkbk', 'kybbbbkbbbbkbk', '.kbbbk.kbbbkbk', '..kkk..kbbbbbk', '.....kkbbbbbk.', '....kbbbbbbbk.', '...kbbbbkbbbk.', '..kbbbkkkbbbk.', '.kbbkk..kbbk..', 'ykbbk...kbbk..', 'kybbk...kbbk..', '.ykk...kkbbk..', '.....ykbbbbk..', '.....kybbbk...', '......ykkk....'];
const SIX = (k, x, y) => { const u = k.limb([x, y, 0.1]); ['...x...', '...x...', 'xxxxxxx', '.xxxxx.', '.xxxxx.', 'xxxxxxx', '...x...', '...x...'].forEach((r, j) => [...r].forEach((c, i) => { if (c === 'x') u.add((y - 4 + j + 40) * 256 + x - 3 + i + 40); })); return u; }; // a star with six points
const wave = (g, cols) => { const h = GH / cols.length * 0.93; for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) { const w = y - Math.round(Math.sin(x / 64 * Math.PI * 2 * 3) * 2.4) - 2, i = Math.max(0, Math.min(cols.length - 1, Math.floor(w / h))), top = w - i * h < 1 && i > 0; g.fillStyle = top ? INK : FIELD[cols[i]]; g.fillRect(x, y, 1, 1); } };
const salmon = (g, y, flip) => { const k = kit(g, [0.5, y, 1, flip]); k.part('silver', k.poly([47, 0], [56, -6], [54, 0], [56, 6])); k.part('silver', k.poly([28, -4], [33, -8], [37, -4])); k.part('silver', k.poly([24, 4], [29, 8], [31, 4]), k.poly([39, 3], [44, 7], [45, 2])); k.part('silver', k.limb([13, 0, 2.6], [22, 0, 5], [32, 0, 5], [42, 0, 3.4], [49, 0, 2])); k.dot(INK, [14, -1, 2, 1]); k.line(TONE.silver[1], [20, -4], [21, 0], [20, 4]); k.line(INK, [9, 1], [13, 1]); for (const [x, q] of [[26, -2], [31, -1], [36, -2], [41, 0], [28, 1], [34, 1]]) k.dot(TONE.silver[1], [x, q, 2, 1]); };

const ART = {
  skane(g) { field(g, 'gold'); const k = kit(g);
    k.part('red', k.limb([31, 27, 10], [36, 38, 10.5], [38, 46, 11]), k.poly([27, 44], [24, 62], [30, 56], [33, 68], [38, 58], [43, 66], [45, 56], [52, 60], [49, 44]), k.poly([33, 20], [44, 9], [43, 26])); // head, neck torn off, ear
    k.part('blue', k.poly([25, 19], [15, 20], [9, 25], [8, 33], [13, 30], [22, 30], [25, 28])); k.part('blue', k.poly([24, 31], [16, 32], [15, 36], [23, 36])); k.part('blue', k.limb([17, 32, 1], [11, 36, 0.9], [8, 35, 0.7]));
    k.dot('#fffaf0', [26, 23, 4, 2]); k.dot(INK, [27, 23, 2, 2], [25, 22, 6, 1]); for (const p of [[33, 33], [39, 34], [36, 40], [42, 41], [32, 44], [39, 47], [45, 48], [35, 51], [42, 54]]) k.line(TONE.red[1], [p[0] - 2, p[1] - 1], [p[0], p[1] + 2], [p[0] + 3, p[1] - 1]); crown(k, 'blue', 30, 13, 19); },
  blekinge(g) { field(g, 'blue'); const k = kit(g), leaf = (x, y, a) => { const u = Math.cos(a), v = Math.sin(a), P = (d, w) => [x + u * d - v * w, y + v * d + u * w]; k.part('gold', k.limb([...P(-5, 0), 1], [...P(5.5, 0), 1.9]), ...[[-2.5, 2.6], [1.5, 3.4], [4.5, 2.4]].flatMap(([d, w]) => [k.limb([...P(d, w), 1.6]), k.limb([...P(d, -w), 1.6])])); k.line(TONE.gold[1], P(-5, 0), P(5, 0)); };
    k.part('gold', k.limb([32, 64, 3.2], [32, 18, 2.6]), k.poly([29, 60], [21, 68], [29, 66], [32, 70], [35, 66], [43, 68], [35, 60])); for (const [x, y] of [[17, 22], [47, 22], [22, 13], [42, 13]]) k.part('gold', k.limb([32, 26, 1.1], [x, y, 1.1]));
    leaf(12, 23, 2.7); leaf(52, 23, 0.44); leaf(17, 12, -2.5); leaf(47, 12, -0.64); leaf(26, 9, -1.95); leaf(38, 9, -1.19); leaf(32, 16, -1.57); for (const x of [20, 44]) { k.part('gold', k.limb([x, 27, 2], [x, 29.5, 1.4])); k.line(TONE.gold[1], [x - 2, 27], [x + 2, 27]); }
    for (const y of [34, 45, 56]) crown(k, 'gold', 32, y, 14); },
  halland(g) { field(g, 'blue'); lion(kit(g), 'silver', 'red'); },
  smaland(g) { field(g, 'gold'); const k = kit(g, [10, 3, 0.9]), q = kit(g); lion(k, 'red', 'blue', { arms: true });
    q.part('red', q.limb([14, 45, 1.9], [14, 18, 1.9])); q.part('silver', q.poly([14, 5], [10, 14], [13, 13], [13, 17], [15, 17], [15, 13], [18, 14])); q.line('black', [4, 29], [14, 38], [24, 29]); q.part('black', q.limb([4, 29, 1], [6, 24, 1.4], [14, 20, 1.6], [22, 24, 1.4], [24, 29, 1]));
    q.part('red', q.limb([35, 31, 3.6], [26, 33, 2.6], [16, 32, 2])); q.part('red', q.limb([37, 38, 3.8], [28, 43, 2.6], [17, 41, 2])); for (const y of [30, 32, 34, 39, 41, 43]) q.dot('blue', [12, y, 2, 1]); },
  oland(g) { field(g, 'blue'); const k = kit(g, [1, 4, 1]); beast(k, 'gold', 'red', { neck: [[22, 33, 6.5], [18, 25, 4.4], [16, 19, 3.6]], tail: [[51, 32, 2], [54, 36, 1.3]], more: k => [k.poly([18, 16], [24, 14], [20, 20])], behind: k => {
      k.part('red', k.limb([18, 16, 1.2], [23, 12, 1.2], [29, 10, 1.2], [32, 4, 1]), k.limb([23, 12, 1.1], [22, 5, 0.9]), k.limb([28, 10, 1.1], [27, 4, 0.9]), k.limb([29, 9, 1.1], [35, 8, 0.9])); k.part('red', k.limb([15, 15, 1.2], [11, 11, 1.2], [7, 9, 1.2], [6, 3, 1]), k.limb([11, 11, 1.1], [14, 4, 0.9]), k.limb([7, 9, 1.1], [3, 9, 0.9])); } });
    k.part('red', k.poly([12, 25], [14, 28.5], [24, 26], [22.5, 22.5])); k.dot('red', [6, 26, 2, 1]); },
  gotland(g) { field(g, 'blue'); const k = kit(g, [1, 4, 1]);
    k.part('gold', k.limb([29, 60, 1.2], [29, 1, 1.2]), k.limb([25, 3, 1.2], [33, 3, 1.2]));
    k.part('gold', k.poly([31, 6], [53, 6], [53, 9], [57, 9], [57, 12], [53, 12], [53, 13], [57, 13], [57, 16], [53, 16], [53, 17], [57, 17], [57, 20], [53, 20], [53, 21], [57, 21], [57, 24], [53, 24], [53, 25], [57, 25], [57, 28], [31, 28])); k.part('red', k.poly([33, 9], [51, 9], [51, 25], [33, 25]));
    beast(k, 'silver', 'gold', { body: [[45, 40, 7.4], [33, 40, 7.6], [23, 38, 7.8]], legs: { ff: [[25, 44, 4], [25, 50, 2.2], [26, 57, 1.6]], hf: [[41, 44, 5], [41, 50, 2.4], [40, 57, 1.6]], fn: [[20, 44, 4], [19, 50, 2.3], [19, 57, 1.7]], hn: [[47, 44, 5.5], [49, 50, 2.5], [48, 57, 1.7]] }, neck: [[21, 35, 6.5], [17, 28, 5]], head: [[15, 26, 4.4], [8, 30, 2.6]], eye: [12, 25], tail: [[52, 38, 2.2], [54, 45, 1.6]] });
    k.part('gold', k.limb([17, 21, 2.4], [22, 21, 2.6], [25, 26, 2.4], [22, 31, 2], [17, 31, 1.6], [16, 28, 1])); for (const [x, y] of [[28, 41], [34, 39], [40, 41], [31, 45], [37, 45], [46, 40], [24, 43]]) k.line(TONE.silver[1], [x - 2, y], [x, y + 1.5], [x + 2, y]); k.part('gold', k.limb([29, 33, 1.2], [29, 31, 1.2])); },
  vastergotland(g) { // black above, gold below, cut from the viewer's upper right to the lower left; the lion the other way round
    const cut = (x, y) => (GW - 1 - x) / GW > (y - 2) / (GH - 8), c = {}, rec = who => { const o = new Map(); const q = { set fillStyle(v) { this.c = v; }, fillRect(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.set((y + j) * GW + x + i, this.c); } }; lion(kit(q, [6, 5, 0.88]), who, 'red'); return o; };
    const A = rec('gold'), B = rec('black'); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const up = cut(x, y), v = (up ? A : B).get(y * GW + x); g.fillStyle = v || FIELD[up ? 'black' : 'gold']; g.fillRect(x, y, 1, 1); }
    const k = kit(g); star(k, 'silver', 47, 9, 5.4, 5); star(k, 'silver', 12, 51, 5, 5); },
  ostergotland: g => eastGriffin(g, null), ostergotland72: g => eastGriffin(g, 'blue'),
  bohuslan(g) { field(g, 'silver'); const k = kit(g);
    k.part('red', k.poly([20, 18], [20, 12], [24, 12], [24, 15], [26, 15], [26, 12], [30, 12], [30, 15], [32, 15], [32, 12], [36, 12], [36, 18], [34, 20], [34, 36], [22, 36], [22, 20])); k.dot(INK, [27, 23, 2, 5]);
    k.part('red', k.poly([14, 60], [14, 33], [18, 33], [18, 37], [20, 37], [20, 33], [24, 33], [24, 37], [26, 37], [26, 33], [30, 33], [30, 37], [32, 37], [32, 33], [36, 33], [36, 37], [38, 37], [38, 33], [42, 33], [42, 60]));
    for (const x of [21, 35]) { k.part('gold', k.limb([x, 47, 4.6]), k.poly([x - 4.6, 47], [x + 4.6, 47], [x + 4.6, 60], [x - 4.6, 60])); k.dot(INK, [x - 4, 48, 6, 1], [x - 4, 55, 6, 1], [x + 2, 51, 2, 2]); } for (const [x, y] of [[16, 41], [27, 41], [39, 41], [27, 50], [27, 57]]) k.dot(TONE.red[1], [x, y, 2, 1]);
    k.part('blue', k.poly([8, 12], [10, 16], [10, 37], [6, 37], [6, 16])); k.line(TONE.blue[2], [8, 17], [8, 35]); k.part('blue', k.poly([4, 37], [12, 37], [12, 40], [4, 40])); k.part('blue', k.limb([8, 41, 1.1], [8, 45, 1.1])); k.part('blue', k.limb([8, 47, 2]));
    SMALL_LION.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') k.px(43 + x, 22 + y, { k: INK, b: 'blue', d: TONE.blue[1], y: 'gold' }[c]); })); },
  dalsland(g) { field(g, 'silver'); beast(kit(g, [1, 3, 1]), 'red', 'gold', { body: [[45, 35, 8], [33, 36, 8], [22, 34, 9.5]], neck: [[20, 31, 8], [15, 27, 6]], head: [[14, 25, 5], [8, 32, 3.6]], eye: [10, 25], tail: [[52, 31, 1.4], [56, 36, 1.2], [55, 46, 1.2], [55, 49, 2]], more: k => [k.poly([18, 20], [25, 19], [20, 25])], behind: k => {} }); const k = kit(g, [1, 3, 1]); k.part('gold', k.limb([17, 20, 1.8], [21, 16, 1.6], [20, 11, 1])); k.part('gold', k.limb([12, 20, 1.8], [7, 17, 1.6], [6, 11, 1])); k.dot(TONE.red[1], [5, 32]); },
  sodermanland(g) { field(g, 'gold'); griffin(kit(g), 'black', 'red'); },
  narke(g) { field(g, 'red'); const k = kit(g); arrow(k, 48, 60, 14, 9); arrow(k, 15, 60, 49, 9); rose(k, 32, 15); rose(k, 13, 35); rose(k, 51, 35); rose(k, 32, 58); },
  uppland(g) { field(g, 'red'); const k = kit(g); k.part('gold', k.limb([32, 43, 18])); k.part('gold', k.poly([13.5, 39], [50.5, 39], [50.5, 45], [13.5, 45])); k.part('gold', k.poly([29, 25], [35, 25], [35, 39], [29, 39])); k.part('gold', k.poly([30, 24], [30, 17], [23, 18], [23, 11], [30, 12], [29, 5], [35, 5], [34, 12], [41, 11], [41, 18], [34, 17], [34, 24])); for (const x of [18, 25, 32, 39, 46]) k.dot(TONE.gold[1], [x - 1, 41, 2, 2]); k.line('#f6d982', [20, 52], [24, 56]); k.line(TONE.gold[2], [19, 33], [23, 28]); },
  vastmanland(g) { field(g, 'silver'); const k = kit(g); const fl = (x, y) => { k.part('red', k.poly([x, y - 15], [x + 5, y - 7], [x + 7, y - 9], [x + 6, y - 1], [x + 3, y + 3], [x - 3, y + 3], [x - 6, y - 1], [x - 6, y - 8], [x - 3, y - 5])); k.line(TONE.red[2], [x, y - 8], [x - 2, y - 2], [x + 1, y + 1]); };
    fl(14, 33); fl(50, 33); fl(32, 21); k.part('blue', k.limb([14, 45, 10.5], [14, 70, 12]), k.limb([50, 45, 10.5], [50, 70, 12])); k.part('blue', k.limb([32, 34, 11], [32, 46, 12.5], [32, 72, 22])); k.line(TONE.blue[2], [25, 29], [28, 26]); k.line(TONE.blue[2], [8, 41], [10, 38]); k.line(TONE.blue[2], [47, 38], [50, 37]); },
  varmland(g) { field(g, 'silver'); const k = kit(g);
    for (const f of [0, 1]) { const w = kit(g, [0, 0, 1, f]); for (const [a, b] of [[[24, 36], [18, 50]], [[22, 33], [12, 46]], [[20, 30], [8, 40]], [[18, 27], [6, 33]], [[16, 23], [5, 25]]]) w.part('blue', w.limb([...a, 3.2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 2.8], [...b, 1.8])); w.part('blue', w.limb([28, 30, 6], [21, 22, 4.6], [14, 12, 3], [10, 9, 1.8])); w.line(TONE.blue[1], [25, 32], [19, 25], [13, 15]);
      w.part('blue', w.limb([28, 46, 3.4], [22, 52, 2])); w.part('red', w.limb([22, 53, 1], [16, 55, 0.8]), w.limb([22, 53, 1], [18, 60, 0.8]), w.limb([22, 53, 1], [23, 60, 0.8])); }
    k.part('blue', k.poly([29, 48], [23, 66], [28, 63], [32, 69], [36, 63], [41, 66], [35, 48])); k.line(TONE.blue[1], [31, 54], [29, 62]); k.line(TONE.blue[1], [33, 54], [35, 62]); k.part('blue', k.limb([32, 24, 5], [32, 34, 7.5], [32, 46, 5.5])); k.part('blue', k.limb([33, 24, 4], [32, 17, 3.6], [29, 13, 4.4])); k.part('red', k.poly([26, 9], [19, 12], [18, 17], [21, 15], [26, 16])); k.line('red', [22, 17], [18, 21], [16, 20]);
    k.dot(FIELD.silver, [27, 11, 2, 2]); k.dot(INK, [27, 12]); for (const [x, y] of [[29, 28], [34, 28], [31, 33], [27, 36], [36, 36], [32, 40]]) k.line(TONE.blue[2], [x - 1, y], [x, y + 1], [x + 1, y]); },
  dalarna(g) { field(g, 'blue'); const k = kit(g); arrow(k, 49, 62, 12, 14, { wide: 1 }); arrow(k, 14, 62, 51, 14, { wide: 1 }); crown(k, 'gold', 32, 17, 19); k.dot(TONE.gold[1], [26, 21, 13, 1]); },
  gastrikland(g) { field(g, 'silver'); const k = kit(g); for (const [x, y] of [[42, 10], [54, 10], [47, 21], [57, 25], [36, 19], [7, 7], [7, 44], [31, 51], [8, 57], [56, 56], [18, 65], [45, 66], [32, 68], [19, 7]]) k.part('blue', k.limb([x + 0.5, y + 0.5, 2.7])); beast(kit(g, [4, 6, 0.93]), 'red', 'gold', { ...ELK, behind: k => elkHorns(k, 'gold') }); },
  halsingland(g) { field(g, 'black'); const k = kit(g, [1, 5, 1]); beast(k, 'gold', 'red', { neck: [[22, 33, 6.5], [17, 25, 4.6], [16, 20, 4]], tail: [[50, 31, 2], [54, 25, 1.4], [52, 22, 1]], more: k => [k.poly([18, 18], [24, 19], [18, 23])], behind: k => { k.part('red', k.limb([17, 16, 2], [21, 9, 2], [28, 6, 1.7], [35, 9, 1.2], [37, 13, 0.7])); k.part('red', k.limb([14, 15, 1.8], [16, 8, 1.7], [22, 3, 1.4], [29, 1, 0.8])); } }); k.part('gold', k.poly([9, 25], [13, 25], [11, 33], [9, 30])); k.dot('red', [5, 25, 2, 1]); },
  harjedalen(g) { field(g, 'silver'); const k = kit(g);
    k.part('black', k.poly([27, 8], [37, 8], [38, 16], [41, 22], [41, 44], [38, 50], [40, 62], [24, 62], [26, 50], [23, 44], [23, 22], [26, 16])); k.line('#8d7c69', [27, 18], [37, 18]); k.line('#8d7c69', [27, 49], [37, 49]); k.line('#8d7c69', [25, 58], [38, 58]); k.part('red', k.poly([28, 27], [36, 27], [36, 39], [28, 39])); // the end of its red shaft, seen from the front
    k.part('black', k.limb([9, 13, 1.3], [15, 26, 1.5], [15, 42, 1.4], [16, 52, 1.3])); k.part('black', k.limb([17, 13, 1.3], [11, 26, 1.5], [11, 42, 1.4], [10, 52, 1.3])); k.part('black', k.limb([13, 24, 2.6])); k.dot('#c9b99a', [12, 23, 2, 2]); k.part('black', k.limb([9, 13, 1.3], [8, 9, 1.5], [12, 7, 1.2])); k.part('black', k.limb([17, 13, 1.3], [18, 9, 1.5], [14, 7, 1.2]));
    hammer(k, 50, 27, false); hammer(k, 49, 40, true); },
  jamtland(g) { field(g, 'blue'); beast(kit(g, [14, 11, 0.82]), 'silver', null, { ...ELK, behind: k => elkHorns(k, 'silver') });
    const f = kit(g, [1, 0, 1]); f.part('gold', f.poly([42, 26], [38, 12], [45, 6], [47, 13], [52, 8], [53, 16], [49, 27])); f.part('gold', f.poly([50, 25], [58, 21], [57, 27], [59, 30], [51, 31])); f.part('gold', f.limb([39, 25, 2.6], [44, 29, 4], [51, 29, 2.6])); f.part('gold', f.poly([44, 28], [40, 14], [49, 11], [48, 18], [54, 16], [50, 28])); f.part('gold', f.limb([37, 22, 2.6]), f.poly([35, 21], [31, 23], [33, 25], [36, 25])); f.dot(INK, [36, 21]); f.line(TONE.gold[1], [45, 25], [43, 16]); f.line(TONE.gold[1], [47, 25], [50, 19]); f.part('gold', f.limb([42, 32, 0.8], [42, 35, 0.8]), f.limb([46, 33, 0.8], [46, 35, 0.8]));
    const d = kit(g, [1, 0, 1]); d.part('gold', d.limb([8, 53, 1.1], [4, 49, 1], [5, 44, 0.9])); d.part('gold', d.limb([10, 53, 3], [14, 58, 1.6], [12, 64, 1.3], [15, 64.5, 1.1])); d.part('gold', d.limb([11, 43, 2], [18, 48, 1.3], [21, 46, 1.1]));
    d.part('gold', d.limb([10, 52, 3.4], [11, 46, 3], [11, 41, 3.6]), d.limb([12, 53, 2.6], [19, 56, 1.5], [18, 62, 1.2], [21, 62.5, 1.1]), d.limb([12, 41, 2], [18, 43, 1.4], [21, 40, 1.1])); d.part('gold', d.limb([11, 36, 3], [17, 33, 1.8]), d.poly([8, 34], [6, 41], [11, 39])); d.dot(INK, [13, 34], [19, 32]); },
  medelpad(g) { wave(g, ['blue', 'silver', 'red', 'silver', 'blue']); },
  angermanland(g) { field(g, 'blue'); salmon(g, 17); salmon(g, 36, true); salmon(g, 54); },
  vasterbotten(g) { field(g, 'blue'); const k = kit(g); for (const [x, y] of [[42, 9], [54, 9], [48, 19], [57, 28], [7, 8], [8, 51], [20, 54], [32, 53], [44, 54], [15, 63], [26, 65], [38, 65], [50, 62]]) k.part('gold', SIX(k, x, y));
    const q = kit(g, [5, 6, 0.88]); beast(q, 'silver', 'red', { run: 1, body: [[44, 36, 6.4], [33, 36, 5.8], [23, 34, 7]], legs: { ff: [[24, 38, 3.8], [14, 42, 2], [7, 47, 1.4]], hf: [[43, 40, 4.6], [48, 47, 2.2], [55, 51, 1.4]], fn: [[21, 38, 4], [13, 38, 2], [5, 41, 1.4]], hn: [[46, 38, 5], [52, 43, 2.2], [59, 45, 1.4]] }, neck: [[22, 31, 6], [17, 26, 4.4], [15, 23, 3.8]], head: [[14, 22, 3.8], [7, 26, 2.3]], eye: [12, 21], tail: [[50, 32, 1.8], [54, 30, 1.2]], more: k => [k.limb([18, 30, 2.4], [17, 34, 1.4]), k.poly([17, 20], [23, 18], [18, 24])], behind: k => {
      k.part('red', k.limb([16, 19, 1.2], [22, 15, 1.2], [27, 9, 1.2], [25, 3, 1]), k.limb([27, 9, 1.1], [31, 5, 0.9]), k.limb([24, 13, 1.1], [30, 13, 0.9])); k.part('red', k.limb([13, 18, 1.2], [15, 12, 1.2], [14, 6, 1.2], [18, 1, 1]), k.limb([14, 7, 1], [9, 4, 0.9])); k.part('red', k.limb([12, 18, 1.1], [7, 15, 1.1], [3, 16, 0.9]), k.limb([7, 15, 1], [4, 11, 0.9])); } }); },
  lappland(g) { field(g, 'silver'); const k = kit(g);
    k.part('gold', k.limb([14, 37, 1.6], [17, 28, 2.4], [22, 14, 4], [23, 10, 4.2])); // the club, over the shoulder
    k.part('red', k.limb([28, 42, 4.6], [26, 54, 3.4], [26, 65, 2.6], [21, 67, 1.8])); k.part('red', k.limb([37, 42, 4.6], [39, 54, 3.4], [39, 65, 2.6], [44, 67, 1.8])); k.part('red', k.limb([40, 24, 3.6], [47, 32, 2.8], [44, 41, 2.4], [40, 43, 2]));
    k.part('red', k.limb([29, 25, 5.4], [36, 25, 5.4]), k.limb([32.5, 26, 7], [32.5, 38, 6.4])); k.part('red', k.limb([25, 24, 3.6], [18, 31, 2.8], [15, 35, 2.4]));
    k.part('red', k.limb([32.5, 14, 6])); k.part('red', k.poly([27, 17], [38, 17], [38, 22], [35, 26], [32.5, 31], [30, 26], [27, 22])); k.dot('#fffaf0', [29, 13, 2, 1], [34, 13, 2, 1]); k.dot(INK, [30, 13], [34, 13]); k.dot(TONE.red[1], [32, 15, 1, 2]); k.dot(INK, [31, 19, 4, 1]); k.line(TONE.red[1], [30, 22], [32, 26]); k.line(TONE.red[1], [35, 22], [33, 26]); k.dot(TONE.red[1], [27, 31, 2, 1], [37, 31, 2, 1], [32, 36, 1, 3], [27, 52, 1, 3], [38, 52, 1, 3], [28, 57, 1, 2], [37, 58, 1, 2]);
    const leaves = (y, x0, x1, n, r) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); k.part('green', k.poly([x, y - r - 1], [x + r, y], [x, y + r + 1], [x - r, y])); } }; leaves(9, 26, 39, 5, 2); leaves(44, 24, 41, 6, 3); leaves(41, 26, 39, 4, 2.4); },
};
function eastGriffin(g, arm) { field(g, 'red'); griffin(kit(g, [6, 7, 0.82]), 'gold', arm, true); const k = kit(g); rose(k, 11, 11); rose(k, 53, 11); rose(k, 13, 55); rose(k, 50, 57); }

R.emblem = {
  art: ART, state, now: id => record(id),
  draw(id, w = GW, h = GH) {
    const st = state(id), art = st === 'art' || st === 'draft' ? record(id).art : '', d = Math.min(4, window.devicePixelRatio || 1), k = [st, art, w, h, d].join();
    if (cache[k]) return cache[k];
    const c = can(Math.round(w * d), Math.round(h * d)), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(cells(st, art), 0, 0, c.width, c.height); c.style.width = w + 'px'; c.style.height = h + 'px';
    return cache[k] = c;
  },
};
})();
