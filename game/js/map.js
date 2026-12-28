var R = globalThis.R = globalThis.R || {};
(() => {
// The map: chunky pixels on one canvas. Nothing here is a fact; outlines come from R.value(shape.fact).
//   R.map.init(el)          el = the box to fill (or a canvas)     R.map.resize()   call when the box changes size
//   R.map.draw(S, ms)       every frame, also while paused         R.map.hit(x, y)  CSS px from the box's corner -> id or null
//   R.map.select(id|null)   crown, and the camera keeps the area and its neighbours in view
//   R.map.showPreview(p)    p from R.preview                       R.map.clearPreview()
//   R.map.merge(change, done)  the border glows and dissolves; done() after MERGE_MS. Works before or after the rules merged S.
// The land is painted once to an offscreen canvas; a frame is only redrawn when something moves.
const W = 440, H = 460, OX = 122, OY = 76;      // world size in art pixels, and where the outlines' 0,0 sits in it
const VIEW = [2, 44, 191, 214];                 // the part that must always fit: x, y, w, h in outline pixels
const MERGE_MS = 2500, POP_MS = 280, MAXH = 21;
const C = { sea: '#2f6f9f', sea2: '#3a7dac', shal: '#5b9cc0', foam: '#a9d0de', fog: '#8fb0c0', fog2: '#86a8b9', fogD: '#6f95a9',
  line: '#6d4a35', line2: '#b99b74', ink: '#3b2a26', cream: '#f7ecd2', gold: '#f4bd3f', blue: '#8fd6f5', night: '#1d3d59' };
const LAND = [['#efe0ba', '#e8d6ab'], ['#e6ddb2', '#ded3a4'], ['#f2e6c8', '#ebdcb9'], ['#ecdaae', '#e4cf9f'], ['#e3dcb8', '#dad2aa']];

// ---- sprites: rows of palette letters ----
const PAL = { r: '#a83a2c', R: '#8a2b22', d: '#4b3a38', D: '#362a2b', w: '#fbf3de', y: '#ffd66b', g: '#4f7f4a', G: '#3a6440', l: '#6c9c58', b: '#6d4a35',
  s: '#b9b3a6', S: '#8f897f', o: '#e6a62f', O: '#b97a1c', k: '#3b2a26', c: '#efe0ba', B: '#3f82b0', n: '#c9b27f' };
const ART = {
  house: ['...ddd.s.', '..dddddDs', '.dddddddD', 'ddddddddD', '.wrrrrRw.', '.wyrryRw.', '.wrrrrRw.', '.wyddrRw.', '.wrddrRw.'],
  house2: ['.........', '.ddddddd.', 'dddddddDD', 'ddddddDDD', 'wrrrrrrRw', 'wyrdryrRw', 'wrrdrrrRw'],
  town: ['..d..', '.ddD.', 'ddddD', 'rrrrR', 'ryryR', 'rrdrR'],
  town2: ['.rrr.', 'rrrrR', 'wwwwn', 'wBwBn', 'wwkwn'],
  tree: ['...g...', '..ggG..', '..lgG..', '.gggGG.', '.lggGG.', 'ggggGGG', '...b...', '...b...'],
  bush: ['..g..', '.lgG.', '.ggG.', 'lggGG', '..b..'],
  fogtree: ['..f..', '.ffF.', '.ffF.', 'fffFF', '..F..'],
  small: ['...rr...', '..rrrR..', '.rrrrRR.', 'wwwwwwss', 'wBwBwBss', 'wwwwwwss', '.k.ww.k.', '.k.ws.k.', '..kwsk..', '..kwsk..', '.k.ws.k.', '.k.ws.k.', 'k..ws..k'], // water tower
  big: ['.....o........', '....ooO.......', '.....k........', '....ddd.......', '...ddddD......', '...wwwws......', '...wyyws......', '...wwwws......', '.ddwyywsddddd.', 'dddwwwwsdddddD', 'wwwwwwwswwwwws', 'wBwBwkwswBwBws', 'wwwwwkwswwwwws', 'wBwBwkwswBwBws', 'wwwwwkwswwwwws'], // hall with a tower
  crane: ['..o...........', '.oOoooooooooo.', 'oOo.o.o.o.o.oo', 'oooooooooooooo', '..oOo......k..', '..o.o......k..', '..oOo......k..', '..o.o....rrrR.', '..oOo....rrrR.', '..o.o.........', '..oOo..s.s.s..', '..o.o.sssssss.', '..oOo.sSsSsSs.', '..o.o.sssssss.', '.kkkkksSsSsSs.'],
  crown: ['.o..o....', '.oo.oo..o', '.oyooooo.', '..oyoooO.', '..oooOOO.', '..kOOkk..'],
  up: ['...c...', '..ccc..', '.ccccc.', 'ccccccc', '..ccc..', '..ccc..', '..ccc..'],
  down: ['..c..', '..c..', '..c..'],
};
ART.down = [...ART.up].reverse();
const FOGPAL = { f: C.fog2, F: C.fogD };

// ---- lettering: capitals 7 high, small letters 5, two rows above for rings and dots, two below ----
const F = {
  A: '.xxx. x...x x...x xxxxx x...x x...x x...x', B: 'xxxx. x...x x...x xxxx. x...x x...x xxxx.', C: '.xxx. x...x x.... x.... x.... x...x .xxx.',
  D: 'xxxx. x...x x...x x...x x...x x...x xxxx.', E: 'xxxx x... x... xxx. x... x... xxxx', F: 'xxxx x... x... xxx. x... x... x...', G: '.xxx. x...x x.... x.xxx x...x x...x .xxx.',
  H: 'x...x x...x x...x xxxxx x...x x...x x...x', I: 'x x x x x x x', J: '...x ...x ...x ...x ...x x..x .xx.', K: 'x...x x..x. x.x.. xx... x.x.. x..x. x...x', L: 'x... x... x... x... x... x... xxxx',
  M: 'x...x xx.xx x.x.x x.x.x x...x x...x x...x', N: 'x...x xx..x x.x.x x..xx x...x x...x x...x', O: '.xxx. x...x x...x x...x x...x x...x .xxx.', P: 'xxxx. x...x x...x xxxx. x.... x.... x....',
  Q: '.xxx. x...x x...x x...x x.x.x x..x. .xx.x', R: 'xxxx. x...x x...x xxxx. x.x.. x..x. x...x', S: '.xxxx x.... x.... .xxx. ....x ....x xxxx.', T: 'xxxxx ..x.. ..x.. ..x.. ..x.. ..x.. ..x..',
  U: 'x...x x...x x...x x...x x...x x...x .xxx.', V: 'x...x x...x x...x .x.x. .x.x. ..x.. ..x..', W: 'x...x x...x x...x x.x.x x.x.x xx.xx x...x', X: 'x...x x...x .x.x. ..x.. .x.x. x...x x...x',
  Y: 'x...x x...x .x.x. ..x.. ..x.. ..x.. ..x..', Z: 'xxxxx ....x ...x. ..x.. .x... x.... xxxxx',
  a: '.... .... .xx. ...x .xxx x..x .xxx', b: 'x... x... xxx. x..x x..x x..x xxx.', c: '... ... .xx x.. x.. x.. .xx', d: '...x ...x .xxx x..x x..x x..x .xxx', e: '.... .... .xx. x..x xxxx x... .xxx',
  f: '.xx x.. xxx x.. x.. x.. x..', g: '.... .... .xxx x..x x..x x..x .xxx ...x .xx.', h: 'x... x... xxx. x..x x..x x..x x..x', i: 'x . x x x x x', j: '.x .. .x .x .x .x .x .x x.', k: 'x... x... x..x x.x. xx.. x.x. x..x',
  l: 'x x x x x x x', m: '..... ..... xx.x. x.x.x x.x.x x.x.x x.x.x', n: '.... .... xxx. x..x x..x x..x x..x', o: '.... .... .xx. x..x x..x x..x .xx.', p: '.... .... xxx. x..x x..x x..x xxx. x... x...',
  q: '.... .... .xxx x..x x..x x..x .xxx ...x ...x', r: '... ... x.x xx. x.. x.. x..', s: '.... .... .xxx x... .xx. ...x xxx.', t: '.x. .x. xxx .x. .x. .x. ..x', u: '.... .... x..x x..x x..x x..x .xxx',
  v: '..... ..... x...x x...x x...x .x.x. ..x..', w: '..... ..... x...x x...x x.x.x x.x.x .x.x.', x: '... ... x.x x.x .x. x.x x.x', y: '.... .... x..x x..x x..x x..x .xxx ...x .xx.', z: '.... .... xxxx ...x .xx. x... xxxx',
  0: '.xx. x..x x..x x..x x..x x..x .xx.', 1: '.x. xx. .x. .x. .x. .x. xxx', 2: '.xx. x..x ...x ..x. .x.. x... xxxx', 3: 'xxx. ...x ...x .xx. ...x ...x xxx.', 4: '...x. ..xx. .x.x. x..x. xxxxx ...x. ...x.',
  5: 'xxxx x... xxx. ...x ...x x..x .xx.', 6: '.xx. x... xxx. x..x x..x x..x .xx.', 7: 'xxxx ...x ..x. ..x. .x.. .x.. .x..', 8: '.xx. x..x x..x .xx. x..x x..x .xx.', 9: '.xx. x..x x..x .xxx ...x ..x. .x..',
  '-': '... ... ... xxx ... ... ...', ' ': '.. .. .. .. .. .. ..',
};
const RING = { Å: ['A', '.xxx. .x.x.'], Ä: ['A', '.x.x. .....'], Ö: ['O', '.x.x. .....'], å: ['a', '.xx. .xx.', 1], ä: ['a', '.... x..x', 1], ö: ['o', '.... x..x', 1], é: ['e', '..x. .x..', 1] };
const glyph = ch => {
  if (!RING[ch]) return ['', '', ...(F[ch] || F['-']).split(' ')];
  const [b, top, low] = RING[ch], rows = ['', '', ...F[b].split(' ')], t = top.split(' ');
  rows[low ? 1 : 0] = t[0]; rows[low ? 2 : 1] = t[1];
  return rows;
};

// ---- small helpers ----
const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const cache = {};
function spr(name) {
  if (cache[name]) return cache[name];
  const a = ART[name], c = can(a[0].length, a.length), g = c.getContext('2d'), pal = name === 'fogtree' ? FOGPAL : PAL;
  a.forEach((r, y) => [...r].forEach((k, x) => { if (pal[k]) { g.fillStyle = pal[k]; g.fillRect(x, y, 1, 1); } }));
  return cache[name] = c;
}
// The same shape in one colour (ghosts, glowing arrows)
function tint(name, col) {
  const k = name + col; if (cache[k]) return cache[k];
  const s = spr(name), c = can(s.width, s.height), g = c.getContext('2d');
  g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return cache[k] = c;
}
// Text with a dark edge. lines -> canvas in letter pixels
function textCan(lines, col) {
  const k = 'T' + col + lines.join('|'); if (cache[k]) return cache[k];
  const L = lines.map(t => [...t].map(glyph)), width = l => l.reduce((s, g) => s + g[4].length + 1, -1), w = Math.max(...L.map(width)), step = 11;
  const c = can(w + 2, step * L.length + 2), g = c.getContext('2d'), dots = [];
  L.forEach((l, i) => { let x = 1 + (w - width(l) >> 1); for (const gl of l) { gl.forEach((r, y) => [...r].forEach((p, dx) => { if (p === 'x') dots.push([x + dx, 1 + i * step + y]); })); x += gl[4].length + 1; } });
  g.fillStyle = C.ink; for (const [x, y] of dots) g.fillRect(x - 1, y - 1, 3, 3);
  g.fillStyle = col; for (const [x, y] of dots) g.fillRect(x, y, 1, 1);
  return cache[k] = c;
}
const splitName = n => { const w = n.split(' '); return w.length < 2 ? w : [w.slice(0, -1).join(' '), w.at(-1)]; };

// 'M x y L x y ... Z' -> rings
const rings = path => (path || '').split(/M/i).slice(1).map(s => { const n = s.match(/-?\d+(\.\d+)?/g).map(Number), r = []; for (let i = 0; i + 1 < n.length; i += 2) r.push([n[i] + OX, n[i + 1] + OY]); return r; });
// Even-odd fill of the pixel centres; put(x, y) for each pixel inside
function fill(path, put) {
  const R0 = rings(path);
  for (let y = 0; y < H; y++) {
    const xs = [], cy = y + 0.5;
    for (const r of R0) for (let i = 0; i < r.length; i++) {
      const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % r.length];
      if ((y1 <= cy) !== (y2 <= cy)) xs.push(x1 + (cy - y1) / (y2 - y1) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < Math.min(W, xs[i + 1] - 0.5); x++) put(x, y);
  }
}

// ---- state ----
let el, cv, cx, scene, sx, dpr = 1, vw = 0, vh = 0;
let key = '', geo = null;            // geo: { ids, owner, land, area:{ id:{...} } } of the pack now on the map
let sel = null, prev = null, mg = null, held = null, dirty = true, t = 0, water = 0;
let cam = null;                      // { x, y: world pixel at the middle, s: device px per art pixel }
let show = {};                       // per area: { n, size, peak, pop:[ms...], name, trend }

// ---- building the land ----
function build(S) {
  const E = R.eraOf ? R.eraOf(S) : (R.packs[S.pack] || S.pack).eras[S.era];
  const own = new Uint8Array(W * H), fog = new Uint8Array(W * H), ids = E.areas.map(a => a.id), area = {};
  const ar = E.around && R.value(E.around.fact);
  if (ar) fill(ar.path, (x, y) => { fog[y * W + x] = 1; });
  // biggest first, so a small area inside another stays on top
  const V = E.areas.map((a, i) => { const v = R.value(a.shape.fact) || {}; let n = 0; fill(v.path, () => n++); return { a, i, v, n }; }).sort((p, q) => q.n - p.n);
  for (const { i, v } of V) fill(v.path, (x, y) => { own[y * W + x] = i + 1; });
  for (const { a, i, v } of V) {
    const o = area[a.id] = { id: a.id, i, tone: LAND[i % LAND.length] };
    measure(o, own);
    o.label = v.labelAt ? [v.labelAt[0] + OX, v.labelAt[1] + OY] : [o.cx, o.cy];
    o.name = splitName(a.name);
  }
  // Where labels sit, so houses keep clear of them
  const boxes = Object.values(area).map(o => { const c = textCan(o.name, C.cream), w = c.width * 0.8, h = c.height * 0.8; return [o.label[0] - w / 2 - 2, o.label[1] - h / 2 - 2, w + 4, h + 11]; });
  for (const o of Object.values(area)) { o.group = place(o, own, boxes); o.groups = [o.group]; }
  geo = { ids, own, fog, area, split: null, joined: {} };
  geo.land = geo.split = paint(own);
  key = ids.join();
}
function measure(o, own) {
  let n = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, X = 0, Y = 0;
  for (let p = 0; p < own.length; p++) if (own[p] === o.i + 1) { const x = p % W, y = p / W | 0; n++; X += x; Y += y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  o.n = n; o.box = [x0, y0, x1 + 1, y1 + 1]; o.cx = X / n; o.cy = Y / n;
}
// Fixed spots for houses (in the order they are built) and for two projects
function place(o, own, boxes) {
  const small = o.n < 1200, hw = small ? 5 : 9, hh = small ? 6 : 9, id = o.i + 1, taken = [];
  const clear = (x, y, w, h, m, t = 0) => x > 0 && y > 0 && x + w < W && y + h < H && !boxes.some(b => x < b[0] + b[2] - t && x + w > b[0] + t && y < b[1] + b[3] - t * 3 && y + h > b[1] + t)
    && !taken.some(q => x < q[0] + q[2] + m && x + w + m > q[0] && y < q[1] + q[3] + m && y + h + m > q[1]);
  const inside = (x, y, w, h) => { for (const [px, py] of [[0, h - 1], [w - 1, h - 1], [w >> 1, h - 1], [0, h >> 1], [w - 1, h >> 1]]) if (own[(y + py) * W + x + px] !== id) return false; return true; };
  const spots = [], [x0, y0, x1, y1] = o.box, near = (x, y) => Math.hypot(x - o.cx, (y - o.cy) * 0.8);
  if (small) { // a packed town: rows of narrow houses, projects stand at its two ends
    for (let y = y0; y < y1; y += 5) for (let x = x0 + ((y - y0) % 2) * 3; x < x1; x += 6) if (inside(x, y, 5, 6)) spots.push([x, y, near(x, y) + hash(x, y) * 9]);
  }
  const proj = [];
  for (let k = 0; k < 2; k++) {
    let best = null;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      if (small ? !(own[(y + 14) * W + x + 7] === id) : !(inside(x, y, 14, 15) && clear(x, y, 14, 15, 1))) continue;
      const s = (small ? -Math.abs(x + 7 - (k ? x1 - 5 : x0 + 5)) - Math.abs(y + 14 - (k ? y1 - 2 : y0 + 8)) : -near(x + 7, y + 8) - hash(x, y) * 8);
      if (!best || s > best[2]) best = [x, y, s];
    }
    if (!best) best = [Math.round(o.cx) - 7 + k * 8, Math.round(o.cy) - 10];
    proj.push([best[0], best[1]]); if (!small) taken.push([best[0], best[1], 14, 15]);
  }
  if (!small) for (const [step, gap, tight] of [[0, 2, 0], [1, 1, 0], [2, 0, 0], [3, 0, 3], [4, -2, 3], [5, -4, 3]]) { // roomy first, tighter if the land is short
    const cand = [];
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (inside(x, y, hw, hh)) cand.push([x, y, near(x, y) * 0.5 + hash(x + step, y) * 26 + step * 30]);
    cand.sort((a, b) => a[2] - b[2]);
    for (const c of cand) if (spots.length < MAXH && clear(c[0], c[1], hw, hh, gap, tight)) { spots.push(c); taken.push([c[0], c[1], hw, hh]); }
  }
  spots.sort((a, b) => a[2] - b[2]);
  const slots = spots.slice(0, MAXH).map(([x, y]) => [x, y, hash(x * 31 + 7, y * 17 + x) < (small ? 0.6 : 0.5) ? 1 : 0]);
  // a few firs that are always there
  const firs = [];
  if (!small) for (let k = 0; k < 400 && firs.length < o.n / 330; k++) {
    const x = x0 + (hash(k, id) * (x1 - x0) | 0), y = y0 + (hash(id, k + 50) * (y1 - y0) | 0);
    if (inside(x, y, 5, 5) && clear(x, y, 5, 5, 1)) { firs.push([x, y]); taken.push([x, y, 5, 5]); }
  }
  return { slots, proj, firs, small };
}
function paint(own) {
  const c = can(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, fog = geo ? geo.fog : null, area = Object.values(geo ? geo.area : {});
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : own[y * W + x] || (fog && fog[y * W + x] ? 200 : 0);
  const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r && at(x + i, y + j) > 0) return true; return false; };
  const col = {}, hex = h => col[h] || (col[h] = rgb(h));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = at(x, y), dot = hash(x >> 1, y) < 0.10; let h;
    if (o === 0) h = near(x, y, 1) ? C.foam : near(x, y, 3) ? C.shal : hash(x >> 2, y) < 0.035 ? C.sea2 : C.sea;
    else {
      const n = [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)], other = v => v > 0 && v !== o;
      if (o === 200) h = n.some(v => v === 0) ? C.fogD : dot ? C.fog2 : C.fog;
      else if (n.some(v => v === 0)) h = C.line2;
      else if (n.some(other)) h = C.line;
      else h = LAND[(o - 1) % LAND.length][dot ? 1 : 0];
    }
    const k = (y * W + x) * 4, v = hex(h); d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let y = 4; y < H - 8; y += 7) for (let x = 3; x < W - 8; x += 9) { // foggy woods next door
    const px = x + (hash(x, y) * 7 | 0), py = y + (hash(y, x) * 5 | 0);
    if (hash(x + 7, y) < 0.3 && [[-1, -1], [5, -1], [-1, 6], [5, 6], [2, 5]].every(([i, j]) => at(px + i, py + j) === 200)) g.drawImage(spr('fogtree'), px, py);
  }
  for (const o of area) for (const [x, y] of o.group.firs) g.drawImage(spr('bush'), x, y);
  return c;
}
// One area's land in one colour, or only its rim
function mask(id, col, rim) {
  const o = geo.area[id], k = col + rim; o.masks = o.masks || {};
  if (o.masks[k]) return o.masks[k];
  const [x0, y0, x1, y1] = o.box, w = x1 - x0, h = y1 - y0, c = can(w, h), g = c.getContext('2d'), own = geo.own, me = o.i + 1;
  const mine = (x, y) => x >= 0 && y >= 0 && x < W && y < H && own[y * W + x] === me;
  g.fillStyle = col;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (mine(x, y)) {
    let e = !rim;
    if (rim) for (let j = -rim; j <= rim && !e; j++) for (let i = -rim; i <= rim; i++) if (Math.abs(i) + Math.abs(j) <= rim && !mine(x + i, y + j)) { e = true; break; }
    if (e) g.fillRect(x - x0, y - y0, 1, 1);
  }
  return o.masks[k] = c;
}
const putMask = (id, col, rim, alpha) => { const o = geo.area[id]; sx.globalAlpha = alpha; sx.drawImage(mask(id, col, rim), o.box[0], o.box[1]); sx.globalAlpha = 1; };

// ---- two areas become one ----
function join(ch) {
  const a = geo.area[ch.from], b = geo.area[ch.into]; if (!a || !b) return;
  const own = geo.own.slice(), v = ch.shapeFact && R.value(ch.shapeFact);
  for (let p = 0; p < own.length; p++) if (own[p] === a.i + 1) own[p] = b.i + 1;
  if (v && v.path) { for (let p = 0; p < own.length; p++) if (own[p] === b.i + 1) own[p] = 0; fill(v.path, (x, y) => { own[y * W + x] = b.i + 1; }); }
  geo.own = own; geo.land = paint(own);
  // both towns stay: each group of houses follows the joined area's size
  b.groups = [...b.groups, ...a.groups]; b.masks = null; measure(b, own);
  delete geo.area[a.id]; geo.ids = geo.ids.filter(i => i !== a.id); key = geo.ids.join();
}
function startMerge(ch) {
  const a = geo.area[ch.from], b = geo.area[ch.into];
  if (!a || !b) return false;
  const own = geo.own, dots = [], A = a.i + 1, B = b.i + 1;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const o = own[y * W + x], q = o === A ? B : o === B ? A : 0;
    if (q && [1, -1, W, -W].some(k => own[y * W + x + k] === q)) dots.push([x, y, hash(x, y)]);
  }
  mg.split = geo.land; mg.dots = dots; mg.old = { at: a.label, name: a.name };
  mg.box = [Math.min(a.box[0], b.box[0]), Math.min(a.box[1], b.box[1]), Math.max(a.box[2], b.box[2]), Math.max(a.box[3], b.box[3])];
  mg.near = a.box;
  const sa = show[a.id]; join(ch);
  if (sa) delete show[a.id];
  return true;
}

// ---- camera ----
const base = () => Math.max(1, Math.floor(Math.min(vw / VIEW[2], vh / VIEW[3]) + 0.02));
function goal() {
  let b = null, top = 0;
  const id = mg ? null : sel, u = ids => ids.map(i => geo.area[i]).filter(Boolean).map(o => o.box).reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]);
  if (mg && mg.near) { const n = mg.near; b = [n[0] - 28, n[1] - 34, n[2] + 28, n[3] + 40]; }
  else if (held) b = held;
  else if (id && geo.area[id]) { const nb = links.filter(l => l.includes(id)).flat(); b = u([id, ...nb]); top = 4; }
  const full = [VIEW[0] + OX, VIEW[1] + OY, VIEW[0] + VIEW[2] + OX, VIEW[1] + VIEW[3] + OY], s0 = Math.max(1, Math.floor(vw / VIEW[2] + 0.02));
  if (!b) { const s = base(); return { x: (full[0] + full[2]) / 2, y: (full[1] + full[3]) / 2, s }; }
  const fit = Math.floor(Math.min(vw / (b[2] - b[0] + 6), vh / (b[3] - b[1] + 6 + top))), s = Math.max(1, Math.min(mg || held ? Math.ceil(s0 * 1.5) : s0, fit));
  // stay near the whole map: only slide as far as needed
  const slide = (lo, hi, fl, fh, span) => { const m = (fl + fh) / 2, h = span / s / 2; return h * 2 >= hi - lo ? Math.min(Math.max(m, hi - h), lo + h) : (lo + hi) / 2; };
  return { x: mg || held ? (b[0] + b[2]) / 2 : slide(b[0] - 3, b[2] + 3, full[0], full[2], vw), y: mg || held ? (b[1] + b[3]) / 2 : slide(b[1] - 3 - top, b[3] + 3, full[1], full[3], vh), s };
}
let links = [];

// ---- one frame ----
const houses = size => Math.max(5, Math.min(MAXH, Math.round(size / 10)));
function follow(S, dt) {
  let move = false;
  for (const a of S.areas) {
    const o = geo.area[a.id]; if (!o) continue;
    const s = show[a.id] || (show[a.id] = { size: a.size, n: houses(a.size), peak: houses(Math.max(a.startSize || 100, a.size)), pop: {} });
    const d = a.size - s.size;
    if (d) { s.size = Math.abs(d) < 0.05 ? a.size : s.size + d * Math.min(1, dt / 500); }
    const n = houses(s.size);
    if (n !== s.n) { for (let i = Math.min(n, s.n); i < Math.max(n, s.n); i++) s.pop[i] = POP_MS; s.n = n; s.peak = Math.max(s.peak, n); }
    for (const i in s.pop) { move = true; if ((s.pop[i] -= dt) <= 0) delete s.pop[i]; }
    const gap = R.target ? R.target(S, a.id) - a.size : 0, trend = Math.abs(gap) > 1 ? Math.sign(gap) : 0;
    const pr = a.projects.map(p => p.kind + (p.left > 0 ? 1 : 0)).join();
    if (s.trend !== trend || s.pr !== pr || s.name !== a.name) { s.trend = trend; s.pr = pr; s.name = a.name; o.name = splitName(a.name); move = true; }
  }
  return move;
}
function stamp(img, x, y, alpha, rows) { // rows: how much of it has risen, from the ground up
  sx.globalAlpha = alpha;
  if (rows == null) sx.drawImage(img, x, y); else if (rows > 0) sx.drawImage(img, 0, 0, img.width, rows, x, y + img.height - rows, img.width, rows);
  sx.globalAlpha = 1;
}
function drawArea(S, a, list) {
  const o = geo.area[a.id], s = show[a.id]; if (!o || !s) return;
  const own = prev && prev.own.id === a.id, to = own ? houses(prev.own.to) : s.n, pulse = 0.62 + 0.18 * Math.sin(t / 260);
  o.groups.forEach((g, gi) => g.slots.forEach(([x, y, v], i) => {
    const img = g.small ? (v ? 'town' : 'town2') : (v ? 'house' : 'house2'), tree = g.small ? 'bush' : 'tree', c = spr(img), ground = y + (g.small ? 6 : 9), px = x, py = ground - c.height, pop = s.pop[i];
    if (i < s.n) list.push([ground, () => {
      if (pop > 0) stamp(c, px, py, 1, Math.ceil(c.height * (1 - pop / POP_MS)));
      else if (i >= to) { stamp(c, px, py, 0.32); } else stamp(c, px, py, 1);
    }]);
    else {
      if (i < to) list.push([ground, () => { stamp(tint(img, C.cream), px - 1, py, 0.9); stamp(tint(img, C.cream), px + 1, py, 0.9); stamp(tint(img, C.cream), px, py - 1, 0.9); stamp(c, px, py, pulse); }]);
      else if (i < s.peak) { const f = spr(tree); list.push([ground, () => stamp(f, px + 1, ground - f.height, pop > 0 ? 1 - pop / POP_MS : 1)]); }
      if (pop > 0) list.push([ground, () => stamp(c, px, py, pop / POP_MS)]);
    }
  }));
  a.projects.forEach((p, k) => { const q = o.groups[0].proj[k]; if (!q) return; const c = spr(p.left > 0 ? 'crane' : p.kind); list.push([q[1] + 15, () => stamp(c, q[0] + (14 - c.width >> 1), q[1] + 15 - c.height, 1)]); });
}
function text(c, x, y, px, alpha = 1) { // centre in device px
  cx.globalAlpha = alpha; cx.drawImage(c, Math.round(x - c.width * px / 2), Math.round(y - c.height * px / 2), c.width * px, c.height * px); cx.globalAlpha = 1;
}
function render(S) {
  // 1. the scene, in art pixels, only the part in view
  const x0 = Math.max(0, Math.floor(cam.x - vw / cam.s / 2) - 1), y0 = Math.max(0, Math.floor(cam.y - vh / cam.s / 2) - 1);
  const w = Math.min(W - x0, Math.ceil(vw / cam.s) + 3), h = Math.min(H - y0, Math.ceil(vh / cam.s) + 3);
  sx.save(); sx.beginPath(); sx.rect(x0, y0, w, h); sx.clip();
  sx.drawImage(geo.land, x0, y0, w, h, x0, y0, w, h);
  const k = mg && mg.dots ? mg.t / MERGE_MS : 0, gone = Math.max(0, Math.min(1, (k - 0.4) / 0.45));
  if (mg && mg.split && gone < 1) { sx.globalAlpha = 1 - gone; sx.drawImage(mg.split, x0, y0, w, h, x0, y0, w, h); sx.globalAlpha = 1; }
  sx.fillStyle = C.shal; // small waves
  for (let i = 0; i < 26; i++) { const wx = hash(i, water) * W | 0, wy = hash(water, i) * H | 0, p = wy * W + wx; if (!geo.own[p] && !geo.fog[p] && !geo.own[p + 4] && !geo.fog[p + 4]) sx.fillRect(wx, wy, 4, 1); }
  if (mg && mg.dots) {
    const glow = 0.55 + 0.45 * Math.sin(mg.t / 95);
    for (const [x, y, r] of mg.dots) {
      if (r < gone) { const up = (gone - r) * 26; if (up < 7) { sx.globalAlpha = 1 - up / 7; sx.fillStyle = r < 0.5 ? C.gold : C.cream; sx.fillRect(x, y - up | 0, 1, 1); } continue; }
      sx.globalAlpha = Math.min(1, k * 6); sx.fillStyle = glow > 0.5 ? C.gold : C.cream; sx.fillRect(x, y, 1, 1);
      sx.globalAlpha *= 0.16 + 0.2 * glow; sx.fillStyle = '#f0861c'; sx.fillRect(x - 2, y - 2, 5, 5);
    }
    sx.globalAlpha = 1;
  }
  if (prev) for (const n of prev.neighbours) if (n.points && geo.area[n.id]) putMask(n.id, n.points > 0 ? '#fffdf2' : C.blue, 0, 0.45);
  const list = [];
  for (const a of S.areas) drawArea(S, a, list);
  list.sort((p, q) => p[0] - q[0]).forEach(p => p[1]());
  if (prev) {
    const nb = prev.neighbours.filter(n => n.points), pulse = 0.65 + 0.35 * Math.sin(t / 260);
    for (const a of S.areas) if (geo.area[a.id] && a.id !== prev.own.id && !nb.some(n => n.id === a.id)) putMask(a.id, C.night, 0, 0.5);
    for (const n of nb) if (geo.area[n.id]) { const c = n.points > 0 ? C.cream : C.blue; putMask(n.id, c, 3, 0.4 * pulse); putMask(n.id, n.points > 0 ? '#fffdf2' : C.blue, 1, pulse); }
  } else if (mg && mg.dots) {
    for (const a of S.areas) if (geo.area[a.id] && a.id !== mg.ch.into) putMask(a.id, C.night, 0, 0.42);
    if (k > 0.8) putMask(mg.ch.into, C.gold, 2, Math.max(0, 1 - (k - 0.8) / 0.2));
  }
  const crowned = !mg && sel && geo.area[sel] ? sel : null;
  if (crowned) putMask(crowned, C.gold, 1, 1);
  sx.restore();
  // 2. to the screen, whole device pixels
  cx.imageSmoothingEnabled = false;
  cx.fillStyle = C.sea; cx.fillRect(0, 0, vw, vh);
  const X = v => Math.round((v - cam.x) * cam.s + vw / 2), Y = v => Math.round((v - cam.y) * cam.s + vh / 2);
  cx.drawImage(scene, x0, y0, w, h, X(x0), Y(y0), X(x0 + w) - X(x0), Y(y0 + h) - Y(y0));
  // 3. names, crown and arrows keep one size on screen
  const px = Math.max(1, Math.round(dpr * 1.5)), dim = id => prev && prev.own.id !== id && !prev.neighbours.some(n => n.id === id && n.points);
  const seen = S.areas.filter(a => geo.area[a.id]);
  for (const a of seen) {
    const o = geo.area[a.id], c = textCan(o.name, C.cream), lx = Math.max(c.width * px / 2 + 2, Math.min(vw - c.width * px / 2 - 2, X(o.label[0]))), ly = Y(o.label[1]);
    if (Math.abs(lx - X(o.label[0])) > 14 * dpr) continue; // mostly out of view
    text(c, lx, ly, px, dim(a.id) ? 0.55 : 1);
    if (crowned === a.id) { const r = spr('crown'), q = Math.round(px * 1.5); const top = o.n < 1200 ? Y(o.box[1]) - q : ly - c.height * px / 2; cx.drawImage(r, Math.round((o.n < 1200 ? X(o.cx) : lx) - 5 * q), Math.round(top - 5 * q), 9 * q, 6 * q); }
    const n = prev && prev.neighbours.find(v => v.id === a.id && v.points), tr = show[a.id] && show[a.id].trend;
    if (n) {
      const up = n.points > 0, col = up ? '#fffdf2' : C.blue, q = Math.round(px * 1.35), num = textCan([String(Math.abs(Math.round(n.points)))], col), tot = 7 * q + 2 * q + num.width * q, ay = ly + c.height * px / 2 + 6 * q, ax = Math.round(lx - tot / 2);
      const im = tint(up ? 'up' : 'down', col), ed = tint(up ? 'up' : 'down', C.ink);
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(ed, ax + i * q, Math.round(ay - 3.5 * q) + j * q, 7 * q, 7 * q);
      cx.drawImage(im, ax, Math.round(ay - 3.5 * q), 7 * q, 7 * q);
      text(num, ax + 9 * q + num.width * q / 2, ay + q, q);
    } else if (tr && !prev && !mg) {
      const im = tint(tr > 0 ? 'up' : 'down', tr > 0 ? C.cream : C.blue), ed = tint(tr > 0 ? 'up' : 'down', C.ink), q = px, ax = Math.round(lx - 3.5 * q), ay = Math.round(ly + c.height * px / 2 + q);
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(ed, ax + i * q, ay + j * q, 7 * q, 7 * q);
      cx.drawImage(im, ax, ay, 7 * q, 7 * q);
    }
  }
  if (mg && mg.old && gone < 1) text(textCan(mg.old.name, C.cream), X(mg.old.at[0]), Y(mg.old.at[1]), px, 1 - gone);
}

R.map = {
  init(box) {
    el = box; cv = box.tagName === 'CANVAS' ? box : box.querySelector('canvas') || box.appendChild(can(1, 1));
    cv.style.display = 'block'; if (cv !== box) cv.style.width = cv.style.height = '100%';
    cx = cv.getContext('2d', { alpha: false }); scene = can(W, H); sx = scene.getContext('2d');
    cam = null; key = ''; geo = null; show = {}; sel = prev = mg = held = null;
    R.map.resize();
  },
  resize() {
    if (!el) return;
    const d = Math.min(4, window.devicePixelRatio || 1), w = Math.round(el.clientWidth * d), h = Math.round(el.clientHeight * d);
    if (!w || !h || (w === vw && h === vh && d === dpr)) return;
    if (cam) { cam.x += (w - vw) / 2 / cam.s; cam.y += (h - vh) / 2 / cam.s; } // the top left corner stays put
    dpr = d; vw = cv.width = w; vh = cv.height = h; dirty = true;
  },
  draw(S, dt = 16) {
    if (!cx || !S) return;
    R.map.resize(); if (!vw) return;
    dt = Math.min(100, Math.max(0, dt)); t += dt;
    const now = S.areas.map(a => a.id).join();
    if (!geo || now !== key && !(mg && mg.dots)) { // a new game, or a merge nobody animated
      if (!geo || !S.areas.every(a => geo.area[a.id])) { build(S); show = {}; held = null; if (!mg) sel = prev = null; }
      if (mg && !mg.dots) startMerge(mg.ch);
      else if (!mg) for (const ch of (R.eraOf ? R.eraOf(S).changes : [])) if (ch.type === 'merge' && !S.areas.some(a => a.id === ch.from)) join(ch);
      dirty = true;
    } else if (mg && !mg.dots) startMerge(mg.ch);
    links = S.links;
    let move = follow(S, dt), done = null;
    if (mg) { move = true; mg.t += dt; if (mg.t >= MERGE_MS) { done = mg.done; const n = mg.near; held = n ? [n[0] - 28, n[1] - 34, n[2] + 28, n[3] + 40] : null; heldFor = 0; mg = null; } }
    else if (held) { heldFor += dt; if (sel || heldFor > 600 && !(R.event && R.event.isOpen && R.event.isOpen())) held = null; }
    const g = goal();
    if (!cam) { cam = g; dirty = true; }
    else if (cam.x !== g.x || cam.y !== g.y || cam.s !== g.s) {
      const q = 1 - Math.exp(-dt / 110); move = true;
      cam = { x: cam.x + (g.x - cam.x) * q, y: cam.y + (g.y - cam.y) * q, s: cam.s + (g.s - cam.s) * q };
      if (Math.abs(cam.x - g.x) + Math.abs(cam.y - g.y) < 0.3 && Math.abs(cam.s - g.s) < 0.03) cam = g;
    }
    const wv = Math.floor(t / 900); if (wv !== water) { water = wv; dirty = true; }
    const pv = prev ? Math.floor(t / 66) : -1; if (pv !== pulseAt) { pulseAt = pv; dirty = true; } // the glow breathes 15 times a second
    if (move || dirty) { dirty = false; render(S); }
    if (done) done();
  },
  // Small areas get at least a thumb's width (48 css px); a near miss of the shore still counts
  hit(x, y) {
    if (!geo || !cam) return null;
    const wx = (x * dpr - vw / 2) / cam.s + cam.x, wy = (y * dpr - vh / 2) / cam.s + cam.y, min = 25 * dpr / cam.s;
    for (const o of Object.values(geo.area)) {
      const [x0, y0, x1, y1] = o.box; if (o.n >= 1200) continue;
      if (Math.abs(wx - (x0 + x1) / 2) <= Math.max(min, (x1 - x0) / 2) && Math.abs(wy - (y0 + y1) / 2) <= Math.max(min, (y1 - y0) / 2)) return o.id;
    }
    const who = (a, b) => { a = Math.floor(a); b = Math.floor(b); if (a < 0 || b < 0 || a >= W || b >= H) return null; const i = geo.own[b * W + a]; const o = i && Object.values(geo.area).find(v => v.i === i - 1); return o ? o.id : null; };
    for (const r of [0, 2, 4]) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const id = who(wx + i * r, wy + j * r); if (id) return id; }
    return null;
  },
  select(id) { sel = id || null; if (!sel) prev = null; dirty = true; },
  showPreview(p) { prev = p || null; dirty = true; },
  clearPreview() { prev = null; dirty = true; },
  merge(change, done) {
    sel = prev = null; mg = { ch: change, done, t: 0 }; dirty = true;
    // the rules may have joined them already, and the map may have followed: go back to two for the show
    if (geo && !geo.area[change.from]) { geo = null; key = ''; }
  },
  busy: () => !!mg,
  spots: () => Object.fromEntries(Object.values(geo.area).map(o => [o.id, o.groups[0].slots.length])), // for the test
};
let heldFor = 0, pulseAt = -1;
})();
