var R = globalThis.R = globalThis.R || {};
(() => {
// The map: chunky pixels on one canvas, taller than the screen. Nothing here is a fact; outlines come from R.value(shape.fact).
//   R.map.init(el)          el = the box to fill (or a canvas)     R.map.resize()   call when the box changes size
//   R.map.draw(S, ms)       every frame, also while paused         R.map.hit(x, y)  CSS px from the box's corner -> id or null
//   R.map.select(id|null)   crown; the camera brings the area and its neighbours into view, and goes back on null
//   R.map.showPreview(p)    p from R.preview                       R.map.clearPreview()
//   R.map.silhouette(id, w, h, colour) -> canvas, w x h css px: the outline filled, middle of the box. Kept: don't draw on it
//   R.map.mini(S, w, h, 'start' | 'now') -> canvas, w x h css px: all of Sweden, ground = mood, a house for so many people, flats where no plot is left. 'start' = the census, all calm. Needs no init
//   R.map.miniHit(S, w, h, x, y)  -> id of the landskap under css px x, y on that picture, or null
//   R.map.hitEdge(x, y)     -> id of a wish that waits at the edge because its landskap is off the screen, or null
//   R.map.view(kind|null)   colours every landskap by that pop's share, in five steps (R.map.STEPS, light = fewer than in the country, middle = the same)
//                           and puts them there as small figures, more where more live. The camera goes to where most of them are. No wishes, faces or houses meanwhile; null = back
//   R.map.stepOf(S, a, k)   -> 0-4, the step a landskap gets: its share beside the whole country's
//   R.map.dusk(on)          election night: a blue evening falls and some windows light up; false = morning. Only in memory: a reload is always day
//   R.map.light(id, party)  that landskap is counted: every window lit, the party's plain sign and its pattern on the land. No night, no such place: nothing
//   S.move, S.strike, S.tour   crowds with plain boards, a quiet strike, the parties' wagons: the map follows them by itself. Not in a view, not at night
//   R.map.banner()          { id, box, edge } where the movement's banner is on the map now (css px, 44 x 44 or more; edge = its home is off the screen), or null
//   R.map.hitBanner(x, y)   true on that banner
//   p.hand, p.handLeft      a small open hand by the name, its ring the time that is left. When a hand is done, that figure waves
//   R.map.wave(id, pop)     the figure waves by hand (the map also does it by itself); R.map.hitWave(x, y) { area, pop } or null; R.map.waved() once tapped
//   R.map.sides(on)         the view of one kind by ribbons and scarves instead of by how many they are; STEPS then becomes SIDES
//   R.map.scrollTo(id, now) glides there (now = at once)           R.map.merge(change, done)  no show on this map: just done()
// The map scrolls itself (pointer events, momentum). A drag never reaches the page as a click, a tap does.
// The land is painted once, in strips, when a strip is first needed. A frame is only redrawn when something moves.
const W = 505, H = 960, OX = 70, OY = 70;       // world size in art pixels, and where the outlines' 0,0 sits in it
const STRIP = 80, START = 'uppland', EDGE = 3, SPAN = 292; // strip height; the first view; water kept beside the coast; the widest stretch, Bohuslän's name to Gotland, that must fit sideways
const TAP = 46, POP_MS = 280, BUB_MS = 320, MAXH = 21, FEW = 2800;        // smallest tap area in css px
const C = { sea: '#2f6f9f', sea2: '#3a7dac', shal: '#5b9cc0', foam: '#a9d0de', fog: '#8aa9b8', fog2: '#81a1b1', fogD: '#6b8fa2',
  line: '#6d4a35', line2: '#b99b74', ink: '#3b2a26', cream: '#f7ecd2', gold: '#f4bd3f', blue: '#8fd6f5', night: '#1d3d59' };
// Ground: [plain, speckle] by the pack's tint. c = cool, w = warm, n = beige
const LAND = { c1: ['#bfe0de', '#b2d6d5'], c2: ['#d3ebe3', '#c7e2da'], c3: ['#dfe9df', '#d3dfd4'], c4: ['#a9d3d6', '#9cc8cc'],
  w1: ['#f3cf62', '#eac453'], w2: ['#f5da84', '#edd076'], w3: ['#f8e5a6', '#f1db97'], w4: ['#faf0cd', '#f3e6bd'],
  n1: ['#ede1c2', '#e5d7b4'], n2: ['#e3d3a8', '#dac99b'], n3: ['#d5c187', '#cbb67a'], n0: ['#efe0ba', '#e8d6ab'] };

// ---- sprites: rows of palette letters ----
const PAL = { r: '#a83a2c', R: '#8a2b22', d: '#4b3a38', D: '#362a2b', w: '#fbf3de', y: '#ffd66b', g: '#4f7f4a', G: '#3a6440', l: '#6c9c58', b: '#6d4a35',
  s: '#b9b3a6', S: '#8f897f', o: '#e6a62f', O: '#b97a1c', k: '#3b2a26', c: '#efe0ba', B: '#3f82b0', n: '#c9b27f', t: '#a8744a' };
const ART = {
  house: ['...ddd.s.', '..dddddDs', '.dddddddD', 'ddddddddD', '.wrrrrRw.', '.wyrryRw.', '.wrrrrRw.', '.wyddrRw.', '.wrddrRw.'],
  house2: ['.........', '.ddddddd.', 'dddddddDD', 'ddddddDDD', 'wrrrrrrRw', 'wyrdryrRw', 'wrrdrrrRw'],
  town: ['..d..', '.ddD.', 'ddddD', 'rrrrR', 'ryryR', 'rrdrR'],
  cot: ['.dddd.', 'dddddD', 'rrrrrR', 'ryrdrR'],
  tree: ['...g...', '..ggG..', '..lgG..', '.gggGG.', '.lggGG.', 'ggggGGG', '...b...', '...b...'],
  bush: ['..g..', '.lgG.', '.ggG.', 'lggGG', '..b..'],
  fogtree: ['..f..', '.ffF.', '.ffF.', 'fffFF', '..F..'],
  // The three buildings, as R.building draws them: flats with balconies, a red school with its bell, a white clinic with a heart
  homes: ['..d.......', '.dddddddd.', 'dddddddddD', '.oooooooO.', '.oBBoBBoO.', '.owwowwoO.', '.oBBoBBoO.', '.owwowwoO.', '.oBBoBBoO.', '.owwowwoO.', '.oooooooO.', '.oBBokkoO.', '.oooookkO.'],
  school: ['......r......', '.....rrr.....', '....rrrrR....', '....wkykw....', '....wyyyw....', '..RRRRRRRRR..', '.rrrrrrrrrrr.', 'RRRRRRRRRRRRR', '.wrrrrrrrrRw.', '.wrBwrGrwBRw.', '.wrBwrGrwBRw.', '.wrrrrGrrrRw.'],
  clinic: ['...sssssss...', '...wrrwrrs...', '...wrrrrrs...', '...wrrrrrs...', '...wwrrrws...', '...wwwrwws...', 'sssswwwwwssss', 'wwwwwwwwswwws', 'wBBwwwwwswBBs', 'wwwwwBBBswwws', 'wBBwwBBBswBBs', 'wwwwwBBBswwws', 'ggggwBBBsgggg'],
  crane: ['..o...........', '.oOoooooooooo.', 'oOo.o.o.o.o.oo', 'oooooooooooooo', '..oOo......k..', '..o.o......k..', '..oOo......k..', '..o.o....rrrR.', '..oOo....rrrR.', '..o.o.........', '..oOo..s.s.s..', '..o.o.sssssss.', '..oOo.sSsSsSs.', '..o.o.sssssss.', '.kkkkksSsSsSs.'],
  person: ['.ccc.', '.ccc.', '.....', 'ccccc', 'ccccc', '.ccc.', '.ccc.', '.c.c.'],
  chevR: ['c...', 'cc..', 'ccc.', 'cccc', 'ccc.', 'cc..', 'c...'],
  chevL: ['...c', '..cc', '.ccc', 'cccc', '.ccc', '..cc', '...c'],
  chevU: ['...c...', '..ccc..', '.ccccc.', 'ccccccc'],
  chevD: ['ccccccc', '.ccccc.', '..ccc..', '...c...'],
  homesT: ['.dddddd..', 'dddddddd.', '.oooooo..', '.oBoBBo..', '.oooooo..', '.oBoBBo..', '.oooooo..', '.oBokko..', '.oookko..'],
  schoolT: ['....r....', '...rrr...', '...wyw...', '..RRRRR..', '.RRRRRRR.', 'RRRRRRRRR', '.rBrGrBr.', '.rBrGrBr.', '.rrrGrrr.'],
  clinicT: ['..sssss..', '..rrsrr..', '..rrrrr..', '..srrrs..', 'ssssrssss', 's.......s', 's.B.B.B.s', 's...B...s', 'sss.B.sss'],
  less: ['.OOO......', 'OoyoO.....', 'OoooO.kkkk', 'OoooO.....', '.OOO......'],
  smallC: ['.ooooo.', '..o..k.', '..o..k.', '..o.rrr', '..o.rrr', '.kkk...'],
  crown: ['.o..o....', '.oo.oo..o', '.oyooooo.', '..oyoooO.', '..oooOOO.', '..kOOkk..'],
  // A strike: the place stands still, nobody there. A workshop with a cold chimney and tools against the wall, a hay cart with its shafts down, a stall with the shutter closed
  still: ['..........sSs..', '..........sSs..', '..........RrR..', '..........RrR..', '...d......RrR..', '..dddd....RrR..', '.dddddddddRrRd.', 'ddddddddddddddD', '.nnnnnnnnnnnnb.', '.nkknnkknkkknb.', '.nkknnkknkSknbs', '.nnnnnnnnkkknbS', '.nbbbbnnnkkknbS', 'S.b.S.b..kkk..b', '..b...b.......b'],
  cart: ['...............', '....oyoo.......', '..oyooyoyoo....', '.oyoyooyooyo...', '.ooyoOoyoOoo...', 'bbbbbbbbbbbbb..', 'btbtbtbtbtbtb..', 'bbbbbbbbbbbbbb.', '..kkk....kkk.b.', '.kbbbk..kbbbk.b', '.kbkbk..kbkbk.b', '.kbbbk..kbbbk..', '..kkk....kkk...'],
  stall: ['...............', '.kkkkkkkkkkkkk.', 'kcSScSScSScSSck', 'kcSScSScSScSSck', '.kkkkkkkkkkkkk.', '.bnnnnnnnnnnnb.', '.bSSSSSSSSSSSb.', '.bsssssssssssb.', '.bSSSSSSSSSSSb.', '.bsssssssssssb.', '.bbbbbbbbbbbbb.', '.bttttttttttbb.', '.bttttttttttbb.', '.bbbbbbbbbbbbb.'],
  seat: ['ttttttt', 'bbbbbbb', '.b...b.'],
  sign0: ['ccccccc', 'cbbcbcc', 'ccccccc', 'cbcbbbc', 'ccccccc'], sign1: ['nnnnnnn', 'nnbbbnn', 'nnnnnnn', 'nbbnbbn', 'nnnnnnn'],
  up: ['...c...', '..ccc..', '.ccccc.', 'ccccccc', '..ccc..', '..ccc..', '..ccc..'],
  down: ['..c..', '..c..', '..c..'],
};
ART.down = [...ART.up].reverse();
// Going up: the same crane, but the walls below and what hangs from the hook (a roof, a bell, a heart) tell which one it will be
const KINDS = { homes: ['o', '....d', '...ddd', '..ddddd'], school: ['r', '....y', '...yyy', '..yyyyy', '....O'], clinic: ['w', '..rr.rr', '..rrrrr', '...rrr', '....r'] };
for (const k in KINDS) { const [wall, ...load] = KINDS[k]; ART[k + 'Up'] = ART.crane.map((q, y) => { let l = y > 5 && y < 10 ? q.slice(0, 6) + (load[y - 6] || '').padEnd(8, '.') : q; if (y > 9) l = q.slice(0, 5) + q.slice(5).replace(/s/g, wall).replace(/S/g, k === 'clinic' ? 'B' : 'w'); return l; }); }
// The boards on the wagons: the parties' own plain shapes, small. t is the roof, k the wheels
const SHAPE = { p0: ['..bbb..', '.bb.bb.', '....bb.', '...bb..', '...b...', '.......', '...b...'], p1: ['..bbb..', '.bbbbb.', 'bbbbbbb', 'bbbbbbb', 'bbbbbbb', '.bbbbb.', '..bbb..'], p2: ['...b...', '...b...', '..bbb..', '..bbb..', '.bbbbb.', '.bbbbb.', 'bbbbbbb'],
  p3: ['bbbbbbb', 'bbbbbbb', 'bb...bb', 'bb...bb', 'bb...bb', 'bbbbbbb', 'bbbbbbb'], p4: ['.......', 'bbbbbbb', 'bbbbbbb', '.......', 'bbbbbbb', 'bbbbbbb', '.......'], p5: ['...b...', '..bbb..', '.bb.bb.', 'bb...bb', '.bb.bb.', '..bbb..', '...b...'] };
for (const k in SHAPE) ART['wagon' + k] = ['..rrrrrrrrr....', '.rrrrrrrrrrr...', 'RRRRRRRRRRRRR..', '.kccccccccck...', ...SHAPE[k].map(q => '.kc' + q.replace(/\./g, 'c') + 'ck...'), '.kccccccccck...', 'bbbbbbbbbbbbb..', '.kkk.b.b.kkkbb.', 'kbnbk...kbnbkbb', 'knknk...knknk..', 'kbnbk...kbnbk..', '.kkk.....kkk...'];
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
  '-': '... ... ... xxx ... ... ...', '+': '..... ..... ..x.. ..x.. xxxxx ..x.. ..x..', '\u2212': '..... ..... ..... ..... xxxxx ..... .....', ' ': '.. .. .. .. .. .. ..',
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

// An icon of the page (R.icon) as a canvas, one pixel a cell
const icon = name => cells('I', name, R.icon), figure = name => cells('F', name, R.figure);
function cells(of, name, from) {
  const k = of + name, got = !cache[k] && from && from.cells && from.cells(name); if (!got) return cache[k] || can(1, 1);
  const { rows, ink } = got, c = can(Math.max(...rows.map(r => r.length)), rows.length), g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((q, x) => { if (ink[q]) { g.fillStyle = ink[q]; g.fillRect(x, y, 1, 1); } }));
  return cache[k] = c;
}
// A wish: a round bubble with the head of those who ask and, on a small tag, what they ask for: a building, or a coin less in tax. The ring empties
function bubble(q, open) {
  const pop = q.pop && R.figure && R.figure.cells(q.pop + 'Head'), RB = pop ? 14 : 12, n = Math.max(0, Math.min(1, q.left / open)), late = n <= 0.25, k = ['B', pop ? q.pop : '', q.lever, q.choice, q.left, open].join(); if (cache[k]) return cache[k];
  const c = can(RB * 2, RB * 2), g = c.getContext('2d');
  for (let y = 0; y < RB * 2; y++) for (let x = 0; x < RB * 2; x++) {
    const dx = x + 0.5 - RB, dy = y + 0.5 - RB, d = Math.hypot(dx, dy); if (d > RB) continue;
    const turn = (Math.atan2(dx, -dy) / Math.PI / 2 + 1) % 1; // from the top, clockwise: the empty part grows that way
    g.fillStyle = d > RB - 1 ? C.ink : d > RB - 3.2 ? (turn >= 1 - n ? (late ? '#a63a2b' : '#e3b341') : '#cbbd9c') : d > RB - 4.1 ? C.ink : '#fffaf0'; g.fillRect(x, y, 1, 1);
  }
  const coin = q.lever === 'step' || q.lever === 'tax', what = coin ? 'less' : ART[q.choice + 'T'] ? q.choice + 'T' : 'smallC', th = q.lever === 'hand' ? cells('L', 'hand-open', R.lawArt) : spr(what); // a building, a coin less, or a helping hand
  if (pop) {
    const w = th.width + 4, h = th.height + 4, x = RB * 2 - w, y = RB * 2 - h;
    g.drawImage(figure(q.pop + 'Head'), RB - 8, 4);
    g.fillStyle = C.ink; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2); g.fillStyle = '#fffaf0'; g.fillRect(x + 1, y + 1, w - 2, h - 2);
    g.drawImage(th, x + 2, y + 2);
  } else g.drawImage(th, RB - (th.width >> 1), RB - (th.height >> 1));
  return cache[k] = c;
}
const STEPS = ['#fff6dc', '#f2cb6c', '#8fb583', '#3c8280', '#173f5b'], FADE = 260, CROWD = 33; // fewer = cream and gold, the same = meadow green, more = teal to night blue; darker every step, so it reads in grey. CROWD: so many figures for everybody, as on the card (people.js)
const SIDES = ['#8e3226', '#d98a72', '#f6ecd2', '#ecc968', '#bd8a1e']; // angry, a bit, neither, a bit loyal, loyal; the angry ones also wear stripes
const ALL = [...STEPS, ...SIDES];
const TINTS = { happy: '#f2a81d', grumpy: '#7a5c98', sulk: '#43305f' }; // the ground under a mood, at a quarter strength

// 'M x y L x y ... Z' -> rings
const rings = (path, k, dx, dy) => (path || '').split(/M/i).slice(1).map(s => { const n = s.match(/-?\d+(\.\d+)?/g).map(Number), r = []; for (let i = 0; i + 1 < n.length; i += 2) r.push([n[i] * k + dx, n[i + 1] * k + dy]); return r; });
// Even-odd fill of the pixel centres of an array that is w wide and h high; the path is scaled by k and moved by dx, dy
function fill(path, a, v, w = W, h = H, k = 1, dx = OX, dy = OY) {
  const rows = Array.from({ length: h }, () => []);
  for (const r of rings(path, k, dx, dy)) for (let i = 0; i < r.length; i++) {
    const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % r.length], lo = Math.max(0, Math.ceil(Math.min(y1, y2) - 0.5)), hi = Math.min(h, Math.max(y1, y2) - 0.5);
    for (let y = lo; y < hi; y++) rows[y].push(x1 + (y + 0.5 - y1) / (y2 - y1) * (x2 - x1));
  }
  rows.forEach((xs, y) => {
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < Math.min(w, xs[i + 1] - 0.5); x++) a[y * w + x] = v;
  });
}

// ---- state ----
let el, cv, cx, scene, sx, dpr = 1, vw = 0, vh = 0;
let geo = null, packKey = '', cur = null;  // geo: { own, area:{ id:{...} }, list, strips, lo, hi }
let sel = null, prev = null, dirty = true, t = 0, water = 0, pulseAt = -1, lookAt = -1;
let cam = null, goal = null, home = null;  // cam: { x, y: world pixel at the middle, s: device px per art pixel }; goal: () => cam
let drag = null, vel = null, eat = false, easing = false;
let bubs = {}, asked = null;                // wishes on screen: id -> { key, age, edge, box }
let keep = null, view = null, crowd = null, back = null, walk = [], walkIn = 900, walkers = 0; // the kind in view (crowd: also while it fades out), and where the map was before; people on their way
let night = null;                          // election night: { on, f: how dark 0-1, age, lit: { id: { party, age } }, S }
let sides = false, given = {}; // the view shows ribbons and scarves; hands at work, last seen: 'area pop' -> months left
let show = {}, links = [];                 // show, per area: { n, size, peak, pop:[ms...], trend, projects }

// ---- building the land ----
function build(E) {
  const own = new Uint8Array(W * H), area = {}, list = [];
  const ar = E.around && R.value(E.around.fact); if (ar) fill(ar.path, own, 200); // 200 = foggy land next door
  E.areas.forEach((a, i) => { const v = R.value(a.shape.fact) || {}; fill(v.path, own, i + 1);
    list.push(area[a.id] = { id: a.id, i, tone: LAND[a.tint] || LAND.n0, name: a.name.split(' '), at: v.labelAt, path: v.path, n: 0, box: [W, H, 0, 0], X: 0, Y: 0, masks: {} }); });
  const lo = new Int16Array(H).fill(W), hi = new Int16Array(H).fill(0); // how far the country reaches, per row
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    const v = own[p]; if (!v || v === 200) continue;
    const o = list[v - 1], b = o.box; o.n++; o.X += x; o.Y += y;
    if (x < b[0]) b[0] = x; if (x >= b[2]) b[2] = x + 1; if (y < b[1]) b[1] = y; if (y >= b[3]) b[3] = y + 1;
    if (x < lo[y]) lo[y] = x; if (x > hi[y]) hi[y] = x;
  }
  for (const o of list) { o.cx = o.X / o.n; o.cy = o.Y / o.n; o.label = o.at ? [o.at[0] + OX, o.at[1] + OY] : [o.cx, o.cy]; }
  list.forEach((o, i) => list.slice(i + 1).forEach(q => { // two names that would just touch give way, half each: else one of them has to leave its place, and stands on its buildings
    const a = textCan(o.name, C.cream), b = textCan(q.name, C.cream), dx = Math.abs(o.label[0] - q.label[0]), dy = q.label[1] - o.label[1], need = (a.height + b.height) * 0.55 + 1 - Math.abs(dy);
    if (dx < (a.width + b.width) * 0.55 && need > 0 && need < 7) { const v = need / 2 * (dy < 0 ? -1 : 1); o.label[1] -= v; q.label[1] += v; }
  }));
  for (const o of list) {
    const c = textCan(o.name, C.cream), w = c.width * 1.05, h = c.height * 1.05, [x, y] = o.label;
    o.reach = [Math.min(o.box[0], x - w / 2), Math.min(o.box[1], y - h / 2), Math.max(o.box[2], x + w / 2), Math.max(o.box[3], y + h / 2)];
    o.tag = [x - w * 0.43 - 1, y - h * 0.43, w * 0.86 + 2, h * 0.86 + 8]; // where the name (and its small arrow) sits: houses keep clear
    for (let j = Math.max(0, y - h / 2 | 0); j < Math.min(H, y + h / 2); j++) { lo[j] = Math.min(lo[j], x - w / 2 + 2); hi[j] = Math.max(hi[j], x + w / 2 - 2); }
  }
  for (const o of list) o.few = o.n < FEW; // little ones: one house per 20
  geo = { own, area, list, strips: [], lo, hi, sea: (E.links || []).filter(l => l.sea && area[l.a] && area[l.b]).map(l => ({ a: l.a, b: l.b, dots: null })) };
}
// The dots over the water, along the shortest way between two shores
function crossing(l) {
  if (l.dots) return l.dots;
  const rim = o => { const q = [], [x0, y0, x1, y1] = o.box, me = o.i + 1; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = y * W + x; if (geo.own[p] === me && (!geo.own[p + 1] || !geo.own[p - 1] || !geo.own[p + W] || !geo.own[p - W])) q.push([x, y]); } return q; };
  const A = rim(geo.area[l.a]), B = rim(geo.area[l.b]); let best = [1e9];
  for (const a of A) for (const b of B) { const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; if (d < best[0]) best = [d, a, b]; }
  const [, a, b] = best, L = Math.sqrt(best[0]), n = Math.max(2, Math.round(L / 5)); l.dots = [];
  for (let i = 0; i <= n; i++) l.dots.push([Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n)]);
  return l.dots;
}
// Fixed spots for houses (in the order they are built), four buildings and some firs. Done when the area first comes near the screen
function place(o) {
  if (o.slots) return;
  const own = geo.own, id = o.i + 1, [x0, y0, x1, y1] = o.box, tags = geo.list.map(a => a.tag), st = Math.max(1, Math.sqrt(o.n / 1100) | 0);
  const onLand = own[(o.label[1] | 0) * W + (o.label[0] | 0)] === id, mx = onLand ? o.label[0] : o.cx, my = onLand ? o.label[1] : o.cy;
  const near = (x, y) => Math.hypot(x - mx, (y - my) * 0.8), amp = 10 + Math.sqrt(o.n) * 0.25;
  const hits = (q, x, y, w, h, m) => x < q[0] + q[2] + m && x + w + m > q[0] && y < q[1] + q[3] + m && y + h + m > q[1];
  const inside = (x, y, w, h) => own[(y + h - 1) * W + x] === id && own[(y + h - 1) * W + x + w - 1] === id && own[(y + (h >> 1)) * W + x] === id && own[(y + (h >> 1)) * W + x + w - 1] === id && own[(y + h - 1) * W + x + (w >> 1)] === id;
  const proj = [];
  for (let k = 0; k < 4; k++) {
    let best = null;
    for (let y = y0 - 8; y < y1 - 14; y += st) for (let x = x0 - 3; x < x1; x += st) {
      if (own[(y + 14) * W + x + 3] !== id || own[(y + 14) * W + x + 11] !== id) continue;
      const s = near(x + 7, y + 10) + (inside(x, y, 14, 15) ? 0 : 30) + (tags.some(q => hits(q, x, y, 14, 15, 0)) ? 60 : 0) + (tags.some(q => hits(q, x, y, 14, 15, -4)) ? 250 : 0) + (proj.some(q => hits([...q, 14, 15], x, y, 14, 15, o.few ? 0 : 1)) ? 50 : 0) + (proj.some(q => hits([...q, 14, 15], x, y, 14, 15, -4)) ? 90 : 0) + hash(x, y) * 8;
      if (!best || s < best[2]) best = [x, y, s];
    }
    proj.push(best ? best.slice(0, 2) : [Math.round(o.cx) - 7, Math.round(o.cy) - 10]);
  }
  // Big houses if all fit without crowding, else small ones
  const most = o.few ? 11 : MAXH;
  let got = null;
  for (const small of [false, true]) {
    const hw = small ? 6 : 9, hh = small ? 6 : 9, spots = [], cand = [];
    for (let y = y0; y < y1 - hh + 1; y += small ? 1 : st) for (let x = x0; x < x1 - hw + 1; x += small ? 1 : st) if (inside(x, y, hw, hh)) cand.push([x, y, near(x, y) * 0.5 + hash(x, y) * amp]);
    cand.sort((a, b) => a[2] - b[2]);
    for (const [step, gap, tight, over] of small ? [[0, 1, 0], [1, 0, 0], [2, 0, 2], [3, -1, 2], [4, -1, 2, 1], [5, -2, 3, 1], [6, -3, 5, 1]] : [[0, 2, 0], [1, 1, 0], [2, 0, 0], [3, -1, 2], ...(o.few ? [] : [[4, -2, 3, 1]])])
      for (const c of cand) {
        if (spots.length >= most) break;
        if (tags.some(q => hits(q, c[0], c[1], hw, hh, -tight)) || !over && proj.some(q => hits([...q, 14, 15], c[0], c[1], hw, hh, 0)) || spots.some(q => hits(q, c[0], c[1], hw, hh, gap))) continue;
        spots.push([c[0], c[1], hw, hh, c[2] + step * 25]);
      }
    got = { small, spots }; if (spots.length >= most) break;
  }
  o.small = got.small; got.spots.sort((a, b) => a[4] - b[4]);
  o.slots = got.spots.map(([x, y]) => [x, y, hash(x * 31 + 7, y * 17 + x) < 0.5 ? 1 : 0]);
  o.proj = proj; o.firs = [];
  const full = [...got.spots, ...proj.map(q => [...q, 14, 15]), ...tags], want = o.n / 300 | 0;
  for (let k = 0; k < want * 4 && o.firs.length < want; k++) {
    const x = x0 + (hash(k, id) * (x1 - x0) | 0), y = y0 + (hash(id, k + 50) * (y1 - y0) | 0);
    if (inside(x, y, 5, 5) && !full.some(q => hits(q, x, y, 5, 5, 0))) { o.firs.push([x, y]); full.push([x, y, 5, 5]); }
  }
}
function strip(i) {
  if (geo.strips[i]) return geo.strips[i];
  const top = i * STRIP, c = can(W, STRIP), g = c.getContext('2d'), im = g.createImageData(W, STRIP), d = new Uint32Array(im.data.buffer), own = geo.own;
  const at = (x, y) => own[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const col = {}, hex = h => { if (!col[h]) { const [r, G, b] = rgb(h); col[h] = (255 << 24 | b << 16 | G << 8 | r) >>> 0; } return col[h]; };
  const shore = (x, y) => { if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) return 1; for (const [a, b] of RING3) if (at(x + a, y + b)) return 3; return 9; };
  for (let y = top; y < Math.min(H, top + STRIP); y++) for (let x = 0; x < W; x++) {
    const o = own[y * W + x], dot = hash(x >> 1, y) < 0.10; let h;
    if (!o) { const s = shore(x, y); h = s === 1 ? C.foam : s === 3 ? C.shal : hash(x >> 2, y) < 0.035 ? C.sea2 : C.sea; }
    else {
      const a = at(x + 1, y), b = at(x, y + 1), e = at(x - 1, y), f = at(x, y - 1), wet = !a || !b || !e || !f;
      if (o === 200) h = wet ? C.fogD : dot ? C.fog2 : C.fog;
      else if (wet) h = C.line2;
      else if (a !== o || b !== o || e === 200 || f === 200) h = C.line;
      else h = geo.list[o - 1].tone[dot ? 1 : 0];
    }
    d[(y - top) * W + x] = hex(h);
  }
  g.putImageData(im, 0, 0);
  for (let y = Math.floor(top / 7) * 7 - 14; y < top + STRIP; y += 7) for (let x = 3; x < W - 8; x += 9) { // foggy woods next door
    const px = x + (hash(x, y) * 7 | 0), py = y + (hash(y, x) * 5 | 0);
    if (hash(x + 7, y) < 0.3 && at(px - 1, py - 1) === 200 && at(px + 5, py - 1) === 200 && at(px - 1, py + 6) === 200 && at(px + 5, py + 6) === 200) g.drawImage(spr('fogtree'), px, py - top);
  }
  for (const o of geo.list) if (o.box[1] < top + STRIP + 8 && o.box[3] > top - 8) { place(o); for (const [x, y] of o.firs) if (y > top - 6 && y < top + STRIP) g.drawImage(spr('bush'), x, y - top); }
  return geo.strips[i] = c;
}
const RING3 = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) <= 3 && Math.abs(i) + Math.abs(j) > 1) RING3.push([i, j]);
// One area's land in one colour, or only its rim
function mask(o, col, rim) {
  const k = col + rim; if (o.masks[k]) return o.masks[k];
  const [x0, y0, x1, y1] = o.box, w = x1 - x0, h = y1 - y0, c = can(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = new Uint32Array(im.data.buffer), own = geo.own, me = o.i + 1;
  const [r, G, b] = rgb(col), v = (255 << 24 | b << 16 | G << 8 | r) >>> 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const p = y * W + x; if (own[p] !== me) continue;
    let e = PATTERN[rim] ? PATTERN[rim](x, y) : rim === -2 ? own[p + 1] === me && own[p + W] === me && own[p - 1] && own[p - W] && own[p - 1] !== 200 && own[p - W] !== 200 : rim < 0 ? (x + y) % 7 < 2 : !rim; // -1 = stripes, -2 = all but the border line
    for (let q = 1; q <= rim && !e; q++) e = own[p + q] !== me || own[p - q] !== me || own[p + q * W] !== me || own[p - q * W] !== me;
    if (e) d[(y - y0) * w + x - x0] = v;
  }
  g.putImageData(im, 0, 0);
  return o.masks[k] = c;
}

// ---- camera ----
// Whole device pixels when they nearly fit, else a fraction (a third of a css px off at most, too small to see)
const baseS = () => { const s = vw / SPAN, n = Math.round(s); return Math.max(1, s < 1.65 * dpr ? (Math.abs(s - n) < 0.04 ? n : s) : Math.max(Math.round(dpr * 1.65), Math.floor(vw / (W - 60)))); };
const mid = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
const clampY = (y, s) => mid(y, OY - 24 + vh / s / 2, OY + 836 - vh / s / 2);
// Sideways the view follows the country: never further out than the coast that is on screen
function clampX(x, y, s) {
  const half = vh / s * 0.4; let a = W, b = 0; // not the rows just coming in at the top and bottom: north and south don't fit side by side
  for (let j = Math.max(0, y - half | 0); j < Math.min(H, y + half); j++) { if (geo.lo[j] < a) a = geo.lo[j]; if (geo.hi[j] > b) b = geo.hi[j]; }
  if (a <= b) x = mid(x, a - EDGE + vw / s / 2, b + EDGE - vw / s / 2);
  a = W; b = 0; for (const o of geo.list) if (o.reach[1] > y - half && o.reach[3] < y + half) { a = Math.min(a, o.reach[0]); b = Math.max(b, o.reach[2]); } // the whole ones come first
  return a > b ? x : mid(x, b + 1 - vw / s / 2, a - 1 + vw / s / 2);
}
const spot = (x, y, s) => { y = clampY(y, s); return { x: clampX(x, y, s), y, s }; };
const viewOf = id => () => { const o = geo.area[id]; return spot(o.cx, o.cy, baseS()); };
// A step back, to the stretch of the country where most of the kind in view live
function most() {
  const s = baseS() * 0.74, h = vh / s / 2 - 12, at = cur.areas.map(a => [geo.area[a.id], R.pops ? many(a, view || crowd) : 1]).filter(q => q[0]); let best = null;
  for (let y = OY; y < OY + 836; y += 6) { let n = 0, far = 0; for (const [o, m] of at) { const d = Math.abs(o.cy - y); if (d < h) { n += m; far += m * d; } } const v = n - far / h * 0.2; if (!best || v > best[0]) best = [v, y]; }
  return spot(W / 2, best[1], s);
}
// The area in the middle; the neighbours' names too when a small step back is enough (the rest get an arrow at the edge)
function cardView(id) {
  const o = geo.area[id]; if (!o) return viewOf(START);
  return () => {
    const wide = q => [q.tag[0], q.tag[1] - 8, q.tag[0] + q.tag[2], q.tag[1] + q.tag[3] + 6], own = wide(o), b = [Math.min(o.box[0], own[0]), Math.min(o.box[1], own[1]), Math.max(o.box[2], own[2]), Math.max(o.box[3], own[3])];
    const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, zoom = l => { let a = 0, c = 0; for (const q of l) { a = Math.max(a, x - q[0], q[2] - x); c = Math.max(c, y - q[1], q[3] - y); } return Math.floor(Math.min(vw / (a * 2 + 4), vh / (c * 2 + 4))); };
    const nb = links.filter(l => l.includes(id)).map(l => geo.area[l[0] === id ? l[1] : l[0]]).filter(Boolean).map(wide), full = baseS();
    const s = Math.min(Math.max(Math.round(full * 0.8), Math.min(full, zoom([b, ...nb]))), Math.max(dpr, zoom([b])));
    return { x: mid(x, vw / s / 2, W - vw / s / 2), y: mid(y, vh / s / 2, H - vh / s / 2), s: Math.max(1, s) };
  };
}
function moveCam(dt) {
  if (!cam) { cam = (goal || viewOf(START))(); goal = null; return true; }
  const old = cam.x + ',' + cam.y + ',' + cam.s;
  if (goal) {
    const g = goal(), q = 1 - Math.exp(-dt / 120);
    cam = { x: cam.x + (g.x - cam.x) * q, y: cam.y + (g.y - cam.y) * q, s: cam.s + (g.s - cam.s) * q };
    if (Math.abs(cam.x - g.x) + Math.abs(cam.y - g.y) < 0.3 && Math.abs(cam.s - g.s) < 0.03) { cam = g; if (!sel) home = null; goal = null; }
  } else {
    if (vel) {
      cam.x += vel.x * dt; cam.y += vel.y * dt;
      const f = Math.exp(-dt / 325); vel.x *= f; vel.y *= f;
      if (Math.hypot(vel.x, vel.y) * cam.s / dpr < 0.02) vel = null;
    }
    if (!sel || (drag && drag.on) || vel) { // a finger that only rests must not slide the map under itself
      const y = clampY(cam.y, cam.s), x = clampX(cam.x, y, cam.s);
      if (y !== cam.y) { if (vel) vel.y *= Math.exp(-dt / 40); if (!drag) cam.y = Math.abs(y - cam.y) < 0.2 ? y : cam.y + (y - cam.y) * (1 - Math.exp(-dt / 90)); }
       cam.x = Math.abs(x - cam.x) < 0.2 ? x : cam.x + (x - cam.x) * (1 - Math.exp(-dt / 90));
    }
  }
  return old !== cam.x + ',' + cam.y + ',' + cam.s;
}
function thumb() {
  if (el.rulerThumb) return; el.rulerThumb = true; el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => {
    if (drag || !cam || e.button) return;
    eat = !!vel; vel = null; // a finger on a gliding map only stops it
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, vx: 0, vy: 0, on: false };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 10) return; drag.on = eat = true; goal = null; home = null; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; return; }
    const k = dpr / cam.s, dx = (drag.x - e.clientX) * k, dy = (drag.y - e.clientY) * k, dt = Math.max(1, e.timeStamp - drag.t), q = Math.min(1, dt / 40);
    cam.x += dx; cam.y += clampY(cam.y, cam.s) === cam.y ? dy : dy * 0.35; drag.vx += (dx / dt - drag.vx) * q; drag.vy += (dy / dt - drag.vy) * q;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; dirty = true;
  });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; if (drag.on && e.type === 'pointerup' && e.timeStamp - drag.t < 70) vel = { x: drag.vx, y: drag.vy }; drag = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  el.addEventListener('click', e => { if (eat) { eat = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  el.addEventListener('wheel', e => { if (!cam) return; e.preventDefault(); goal = home = vel = null; cam.y = clampY(cam.y + e.deltaY * dpr / cam.s, cam.s); cam.x += e.deltaX * dpr / cam.s; dirty = true; }, { passive: false });
}

// ---- election night ----
const DUSK = 1000, WINDOWS = 3600, FLARE = 650, still = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const PATTERN = { // what the land of a party wears, all in one plain colour: spots, slants, a net, bands, diamonds. They mean nothing, like the signs
  p1: (x, y) => x % 6 < 2 && y % 6 < 2, p2: (x, y) => (x + y) % 7 < 2, p3: (x, y) => x % 7 === 0 || y % 7 === 0, p4: (x, y) => y % 6 < 2, p5: (x, y) => Math.abs(x % 10 - 5) + Math.abs(y % 10 - 5) === 4 };
const blue = f => [255 + (74 - 255) * f, 255 + (98 - 255) * f, 255 + (158 - 255) * f].map(Math.round); // the light of the evening, laid over everything
function panes(name, woke) { // the lit windows of a house, their glow and the light on the ground, in one picture; woke = with the house itself, out of the haze
  const k = 'N' + name + (woke ? 1 : 0); if (cache[k]) return cache[k]; const a = ART[name], w = a[0].length, h = a.length, c = can(w + 2, h + 2), g = c.getContext('2d'), big = Object.hasOwn(KINDS, name), at = []; // one cell wider all round, for the glow
  a.forEach((r, y) => [...r].forEach((q, x) => { if (q === 'y' || big && q === 'B') at.push([x + 1, y + 1]); }));
  if (woke) { g.globalAlpha = 0.6; g.drawImage(spr(name), 1, 1); g.globalAlpha = 1; }
  g.fillStyle = '#ffcf6a6b'; g.fillRect(2, h + 1, w - 2, 1);
  g.fillStyle = big ? '#ffb84a55' : '#ffb84a99'; for (const [x, y] of at) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(x + i, y + j, 1, 1);
  g.fillStyle = '#ffeb9c'; for (const [x, y] of at) g.fillRect(x, y, 1, 1); return cache[k] = c;
}
// Where the signs land: near the name, on the landskap's own ground, clear of every name and of each other. Found once
function signs() {
  if (geo.signs) return geo.signs; const got = geo.signs = {}, full = geo.list.map(o => o.tag), hit = (q, x, y) => x - 10 < q[0] + q[2] && x + 10 > q[0] && y - 10 < q[1] + q[3] && y + 10 > q[1];
  for (const o of [...geo.list].sort((a, b) => a.n - b.n)) { // the small ones choose first
    const [lx, ly] = o.label; let best = null;
    for (let y = o.box[1] - 12; y < o.box[3] + 12; y += 2) for (let x = o.box[0] - 16; x < o.box[2] + 16; x += 2) {
      let land = 0; for (const [i, j] of [[0, 0], [-7, 0], [7, 0], [0, -7], [0, 7]]) { const v = geo.own[(y + j) * W + x + i]; land += v === o.i + 1 ? 0 : v && v !== 200 ? 14 : 5; }
      const d = Math.hypot(x - lx, y - ly) + land + (Math.hypot(x - o.cx, y - o.cy) * 0.3); if ((!best || d < best[2]) && !full.some(q => hit(q, x, y))) best = [x, y, d];
    }
    got[o.id] = best || [lx, ly - 16]; full.push([got[o.id][0] - 10, got[o.id][1] - 10, 20, 20]);
  }
  return got;
}
function evening(dt) { // -> something moved
  if (!night) return false; const n = night, was = n.f, a0 = n.age; n.f = n.calm ? +n.on : Math.max(0, Math.min(1, n.f + (n.on ? dt : -dt * 1.4) / DUSK)); n.age += n.calm ? 1e5 : dt;
  let move = n.f !== was || a0 < WINDOWS + DUSK && Math.floor(a0 / 80) !== Math.floor(n.age / 80); // the windows come on in small steps, twelve a second
  for (const id in n.lit) { const l = n.lit[id]; if (l.age < FLARE) { l.age += n.calm ? FLARE : dt; move = true; } }
  if (!n.on && n.f <= 0) { night = null; move = true; }
  return move;
}
function nightfall(vis, x0, y0, w, h, over) { // over the painted scene
  const f = night.f; sx.globalCompositeOperation = 'multiply'; sx.fillStyle = `rgb(${blue(f)})`; sx.fillRect(x0, y0, w, h); sx.globalCompositeOperation = 'source-over'; night.windows = 0;
  const dress = (a, o) => {
    const l = night.lit[a.id], s = show[a.id], hh = o.small ? 6 : 9, one = (name, x, y, i) => { // a third of the houses are up on their own; the count wakes them all
      const q = hash(i + 3, o.i * 7 + 1), up = l && l.age > q * 300 || q < 0.34 && night.age > DUSK * 0.6 + q / 0.34 * WINDOWS; if (!up) return;
      night.windows++; sx.globalAlpha = l ? f : f * 0.9; sx.drawImage(panes(name, !!l), x - 1, y - 1); sx.globalAlpha = 1; };
    if (l) { over(o, '#ffd58a', 0, 0.26 * f); if (Object.hasOwn(PATTERN, l.party)) over(o, '#fff3d6', l.party, 0.3 * f); if (l.age < FLARE) over(o, '#fff1c0', 0, 0.6 * f * (1 - l.age / FLARE)); }
    o.slots.forEach(([x, y, v], i) => { if (i >= s.n) return; const name = o.small ? (v ? 'town' : 'cot') : (v ? 'house' : 'house2'); one(name, x, y + hh - ART[name].length, i); });
    a.projects.forEach((p, k) => { const q = o.proj[k]; if (q && p.left <= 0 && Object.hasOwn(KINDS, p.kind)) one(p.kind, q[0] + (14 - ART[p.kind][0].length >> 1), q[1] + 15 - ART[p.kind].length, 40 + k); });
  };
  for (const [a, o] of vis) {
    const l = night.lit[a.id], bx = o.box[0] - 12, by = o.box[1] - 16; if (!l || l.age < FLARE || f < 1) { dress(a, o); continue; }
    if (!l.pic) { const out = sx, n = night.windows; l.pic = can(o.box[2] - bx + 12, o.box[3] - by + 16); sx = l.pic.getContext('2d'); sx.imageSmoothingEnabled = false; sx.translate(-bx, -by); dress(a, o); sx = out; l.up = night.windows - n; night.windows = n; } // counted and calm: one picture from now on
    night.windows += l.up; sx.drawImage(l.pic, bx, by);
  }
}
function plant(X, Y) { // the signs, one size on screen; they drop in with a small bounce
  const sp = Math.max(1, Math.round(dpr * 1.25)), at = signs();
  for (const id in night.lit) { const l = night.lit[id], c = cells('L', Object.hasOwn(PATTERN, l.party) ? l.party : 'p0', R.lawArt), a = Math.min(1, l.age / BUB_MS), z = a >= 1 ? 1 : a < 0.6 ? 0.4 + a : 1.2 - (a - 0.6) / 0.4 * 0.2, x = X(at[id][0]), y = Y(at[id][1]) - (1 - a) * (1 - a) * 26 * dpr, w = Math.round(c.width * sp * z); l.box = [x - w / 2, y - w / 2, w, w].map(v => v / dpr); cx.globalAlpha = night.f * Math.min(1, a * 3); cx.drawImage(c, Math.round(x - w / 2), Math.round(y - w / 2), w, w); }
  cx.globalAlpha = 1;
}

// ---- one frame ----
const houses = (id, size) => { const few = geo.area[id] && geo.area[id].few; return few ? Math.max(3, Math.min(11, Math.round(size / 20))) : Math.max(5, Math.min(MAXH, Math.round(size / 10))); };
// ---- the street: crowds, strikes and the parties' wagons ----
// A crowd stands on its own land, near the name but clear of every name; the banner's place has room above for the cloth. Found once
const FEET = []; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) FEET.push([i * 6 + (j & 1 ? 3 : 0), j * 5]); FEET.sort((a, b) => Math.hypot(a[0], a[1] * 1.7) - Math.hypot(b[0], b[1] * 1.7));
const SEATS = []; for (const j of [9, 18, 27, 36]) for (const i of [0, -7, 7, -14, 14]) SEATS.push([i, j]);
const meets = (q, x, y, w, h) => x < q[0] + q[2] && x + w > q[0] && y < q[1] + q[3] && y + h > q[1];
function square(o, how = '') { // 'flag' = with the banner, 'sit' = a strike: the place, and benches below it
  const k = 'sq' + how, LIST = how === 'sit' ? SEATS : FEET, most = how === 'sit' ? 8 : 12, down = how === 'sit' ? 24 : 5; if (o[k]) return o[k]; place(o);
  const own = geo.own, me = o.i + 1, tags = geo.list.map(a => a.tag), up = how === 'flag' ? 36 : 17, hs = o.small ? 6 : 9, on = (x, y) => own[y * W + x] === me && own[y * W + x - 2] === me && own[y * W + x + 2] === me; let best = null;
  for (let y = o.box[1] + 6; y < o.box[3]; y += 3) for (let x = o.box[0] + 2; x < o.box[2]; x += 3) {
    if (!on(x, y)) continue; const b = [x - 13, y - up, 26, up + down]; let d = Math.hypot(x - o.label[0], y - o.label[1]) * 0.35, n = 0, i = 0;
    for (; i < LIST.length && n < most; i++) if (on(x + LIST[i][0], y + LIST[i][1])) n++; d += (i - most) * 0.8 + (most - n) * 6;
    for (const [i, j] of [[-12, 0], [12, 0], [-10, -up], [10, -up], [0, -up], [0, 8]]) { const v = own[(y + j) * W + x + i]; if (v !== me) d += v && v !== 200 ? 8 : 3; } // not on a border
    for (const q of tags) { if (meets(q, ...b)) d += 40; if (meets(q, x - 8, y - 15, 16, 16)) d += 120; } o.proj.forEach((q, j) => { if (meets([...q, 14, 15], ...b)) d += j ? 7 : 25; });
    for (const q of o.slots) if (meets([q[0], q[1], hs, hs], x - 12, y - 10, 24, 14)) d += 1.5;
    if (!best || d < best[2]) best = [x, y, d];
  }
  const [x, y] = best || [Math.round(o.cx), Math.round(o.cy)], feet = LIST.map(q => [x + q[0], y + q[1]]).filter(q => on(...q) && !tags.some(b => meets(b, q[0] - 3, q[1] - 9, 7, 9))).slice(0, most);
  while (feet.length < most) feet.push([x + (feet.length % 5 - 2) * 3, y + feet.length % 3]); // hardly any room: closer together
  return o[k] = { x, y, feet };
}
function stops(o) { // room for five wagons
  if (o.stops) return o.stops; place(o); const own = geo.own, me = o.i + 1, out = o.stops = [], full = [...geo.list.map(a => a.tag)], c = square(o), hs = o.small ? 6 : 9;
  const on = (x, y) => own[y * W + x] === me;
  for (let k = 0; k < 5; k++) { let best = null; for (let y = o.box[1] - 6; y < o.box[3] - 17; y += 2) for (let x = o.box[0] - 3; x < o.box[2] - 6; x += 2) {
    let d = Math.hypot(x + 7 - o.label[0], y + 9 - o.label[1]) * 0.3; for (const [i, j, p] of [[1, 17, 40], [12, 17, 40], [0, 8, 9], [13, 8, 9], [2, 1, 9], [11, 1, 9]]) if (!on(x + i, y + j)) d += p;
    for (const q of full) if (meets(q, x, y, 15, 18)) d += 150; for (const q of out) if (meets([...q, 15, 18], x - 1, y - 1, 17, 20)) d += 60; o.proj.forEach((q, j) => { if (meets([...q, 14, 15], x, y, 15, 18)) d += j ? 8 : 25; });
    if (meets([c.x - 13, c.y - 17, 26, 22], x, y, 15, 18)) d += 30; for (const q of o.slots) if (meets([q[0], q[1], hs, hs], x, y, 15, 18)) d += 2;
    if (!best || d < best[2]) best = [x, y, d]; }
    out.push(best ? best.slice(0, 2) : [Math.round(o.cx) - 7, Math.round(o.cy) - 9]); }
  return out;
}
let mob = {}, tour = {}, mobSig = '', mobIn = 0, beat = 0, flagAt = null; // who is out: area -> { n, want, kinds, strike }; the parties in each landskap
const HEADS = { move: [0, 4, 7, 12], strike: [0, 3, 5, 8] };
// Twelve people of a group, as many of each kind as live there (and as much as the kind belongs to the group)
function mix(S, a, id) {
  const g = (R.GROUPS || []).find(q => q.id === id); if (!g || !R.figure) return []; const K = Object.keys(g.of), w = K.map(k => g.of[k] * (R.pops && R.pops.share ? R.pops.share(a, k) : 1) + 1e-6), t = w.reduce((x, y) => x + y), n = K.map(() => 0), out = [];
  for (let i = 0; i < 12; i++) { let b = 0; K.forEach((_, j) => { if (w[j] / t * (i + 1) - n[j] > w[b] / t * (i + 1) - n[b]) b = j; }); n[b]++; out.push(K[b]); } return out;
}
function street(S, dt, first) { // -> something changed
  const m = S.strike || S.move, sig = [S.strike ? 1 : 0, m ? m.group : '', m ? JSON.stringify(m.areas) : '', S.move ? S.move.home + S.move.law + S.move.left : '', JSON.stringify(S.tour || 0)].join(); let move = false;
  if (sig !== mobSig || first) {
    mobSig = sig; move = true; tour = {};
    for (const a of S.areas) { const l = Math.max(0, Math.min(3, m && m.areas && m.areas[a.id] | 0)), old = mob[a.id], want = HEADS[S.strike ? 'strike' : 'move'][l];
      if (l) mob[a.id] = { n: first ? want : Math.min(old ? old.n : 0, 12), want, level: l, strike: !!S.strike, group: m.group, kinds: old && old.group === m.group ? old.kinds : mix(S, a, m.group) }; else if (old) { old.want = 0; if (first) delete mob[a.id]; } }
    for (const p in S.tour || {}) for (const id of S.tour[p]) (tour[id] = tour[id] || []).push(p);
  }
  if ((mobIn -= dt) <= 0) { mobIn = 110; for (const id in mob) { const q = mob[id]; if (q.n !== q.want) { q.n += q.n < q.want ? 1 : -1; move = true; } else if (!q.n) delete mob[id]; } } // they come and go one by one
  const b = Math.floor(t / 240); if (b !== beat && !still() && !(R.clock && R.clock.running && !R.clock.running()) && !view && !night) { beat = b; for (const id in mob) if (!mob[id].strike && near(geo.area[id])) { move = true; break; } }
  return move;
}
// ---- helping hands: who has one, and who waves because it is done ----
let held = {}, helpSig = null, waves = [];
const WAVE = 14000, handOf = p => p && p.hand && p.handLeft > 0;
function helping(S, dt, first) {
  let move = false;
  if (Math.floor(t / 150) !== Math.floor((t - dt) / 150) || first) {
    const now = {}; held = {}; for (const a of S.areas) if (a.pops) for (const k in a.pops) if (handOf(a.pops[k])) { now[a.id + ' ' + k] = a.pops[k].handLeft; (held[a.id] = held[a.id] || []).push(a.pops[k].handLeft); }
    if (!first) for (const k in given) if (!now[k] && given[k] <= 3) R.map.wave(...k.split(' ')); // run out, not taken back
    given = now; const sig = JSON.stringify(held); if (sig !== helpSig) { helpSig = sig; move = true; }
  }
  const w = waves[0]; if (w && !view && !night) { const was = w.age; w.age += dt; if (was < BUB_MS || Math.floor(was / 260) !== Math.floor(w.age / 260)) move = true; if (w.age > WAVE) waves.shift(); }
  return move;
}
function badge(left, many) { // the open hand, and round it what is left of its time
  const n = Math.max(0, Math.min(24, Math.round(left / ((R.HANDTUNE || {}).months || 24) * 24))), k = 'H' + n + (many > 1 ? many : ''); if (cache[k]) return cache[k];
  const c = can(many > 1 ? 23 : 17, 17), g = c.getContext('2d');
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const dx = x - 8, dy = y - 8, d = Math.hypot(dx, dy); if (d > 8.5) continue; const turn = (Math.atan2(dx, -dy) / Math.PI / 2 + 1) % 1; g.fillStyle = d > 7.6 ? C.ink : d > 5.9 ? (turn >= 1 - n / 24 ? '#e3b341' : '#9c8f78') : '#fffaf0'; g.fillRect(x, y, 1, 1); }
  g.drawImage(cells('L', 'hand-open', R.lawArt), 3, 3); if (many > 1) g.drawImage(textCan([String(many)], C.cream), 15, 6); return cache[k] = c;
}
// A free place on the screen for something that belongs to a spot on the map: near it, off every name; or at the edge when the spot is out of view
function berth(gx, gy, w, h, out, px, X, Y, free) {
  const lo = 2 * dpr, e = out ? 6 * dpr : 0, cxx = mid(gx, w / 2 + lo, vw - w / 2 - lo), cyy = mid(gy, h / 2 + lo + e, vh - h / 2 - lo - e); let best = null;
  const tags = geo.list.map(l => { const c = textCan(l.name, C.cream), tw = c.width * px + (held[l.id] ? 34 : 14) * px, th = c.height * px + 10 * px; return [X(l.label[0]) - tw / 2, Y(l.label[1]) - c.height * px / 2, tw, th]; }).filter(q => q[0] < vw && q[0] + q[2] > 0 && q[1] < vh && q[1] + q[3] > 0); // every name in view keeps its place
  for (let j = -12; j <= 12; j++) for (let i = -24; i <= 24; i++) { const x = cxx + i * 6 * dpr, y = cyy + (out ? 0 : j * 6 * dpr), d = Math.hypot(i, j); if ((!best || d < best[2]) && free([x - w / 2, y - h / 2, w, h]) && (out || !tags.some(q => meets(q, x - w / 2, y - h / 2, w, h)))) best = [x, y, d]; }
  return best;
}
function pointer(edge, x, y, h, px) { // a gold arrow: that way
  const e = edge === 'top' ? 'chevU' : 'chevD', g = tint(e, C.gold), k = tint(e, C.ink), l = Math.round(x - 3.5 * px), m = Math.round(edge === 'top' ? y - h / 2 - 5 * px : y + h / 2 + px);
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(k, l + i * px, m + j * px, 7 * px, 4 * px); cx.drawImage(g, l, m, 7 * px, 4 * px);
}
function waveSpot(X, Y, free, taken) {
  const v = waves[0]; if (!v) return; v.box = null; const o = geo.area[v.id]; if (!o || view || night) return;
  const px = Math.max(1, Math.round(dpr * 1.4)), w = 44 * dpr, h = 44 * dpr, q = square(o), gx = X(q.x), gy = Y(q.y) - 13 * px, out = gy < 0 || gy > vh || gx < 0 || gx > vw, b = berth(gx, gy, w, h, out, px, X, Y, free); if (!b) return;
  const r = [b[0] - w / 2, b[1] - h / 2, w, h]; r.at = [b[0], b[1]]; taken.push(r); v.x = b[0]; v.y = b[1]; v.px = px; v.edge = out ? (gy < vh / 2 ? 'top' : 'bottom') : null; v.box = r.map(q => q / dpr);
}
function drawWave() {
  const v = waves[0]; if (!v || !v.box) return; const c = figure(v.pop + 'Wave' + (!still() && Math.floor(v.age / 260) & 1 ? '2' : '')), a = Math.min(1, v.age / BUB_MS), z = a >= 1 ? 1 : a < 0.6 ? 0.3 + a * 1.3 : 1.08 - (a - 0.6) / 0.4 * 0.08, w = c.width * v.px * z, h = c.height * v.px * z;
  cx.globalAlpha = Math.min(1, (WAVE - v.age) / 300); if (v.edge) pointer(v.edge, v.x, v.y, 44 * dpr, v.px); cx.drawImage(c, Math.round(v.x - w / 2), Math.round(v.y + 19 * dpr - h), Math.round(w), Math.round(h)); cx.globalAlpha = 1;
}
const near = o => !!cam && !!o && Math.abs(o.cx - cam.x) < vw / cam.s / 2 + (o.box[2] - o.box[0]) / 2 && Math.abs(o.cy - cam.y) < vh / cam.s / 2 + (o.box[3] - o.box[1]) / 2;
const PLACE = { works: 'still', countryside: 'cart' };
function drawStreet(S, a, o, list) {
  const q = mob[a.id], w = tour[a.id];
  if (w) { const at = stops(o); w.slice(0, 5).forEach((p, i) => { const [x, y] = at[i], c = spr('wagon' + (Object.hasOwn(SHAPE, p) ? p : 'p0')); list.push([y + 18, c, x, y, 1]); }); }
  if (!q || !q.n || !q.kinds.length) return;
  const at = q.strike || still() ? -1 : beat % 6, flag = !!S.move && S.move.home === a.id, k = at + (flag ? 'F' : ''); if (q.n !== q.want) { crew(S, a, o, q, at, list); return; }
  if (!q.pics) q.pics = {}; let c = q.pics[k];
  if (!c) { // everybody is there: one picture for each of the six beats
    const l = []; crew(S, a, o, q, at, l); l.sort((m, n) => m[0] - n[0]); const x0 = Math.min(...l.map(m => m[2])), y0 = Math.min(...l.map(m => m[3])), out = sx; c = can(Math.max(...l.map(m => m[2] + m[1].width)) - x0, Math.max(...l.map(m => m[3] + m[1].height)) - y0);
    sx = c.getContext('2d'); sx.imageSmoothingEnabled = false; sx.translate(-x0, -y0); for (const m of l) stamp(...m.slice(1)); sx = out; c.at = [x0, y0, l[0][0]]; q.pics[k] = c;
  }
  list.push([c.at[2], c, c.at[0], c.at[1], 1]);
}
function crew(S, a, o, q, now, list) { // the people of one crowd, at one beat (-1 = standing still)
  const sq = square(o, q.strike ? 'sit' : S.move && S.move.home === a.id ? 'flag' : '');
  if (q.strike) { // the place, and the people on benches before it: no boards, nobody moves
    const c = spr(PLACE[q.group] || 'stall'), seat = spr('seat'); list.push([sq.y + 40, c, sq.x - 7, sq.y - c.height + 1, 1]);
    sq.feet.slice(0, q.n).forEach(([x, y], i) => { const f = figure(q.kinds[i] + 'Tiny'); list.push([y + 40.1, seat, x - 3, y - 2, 1], [y + 40, f, x - 3, y - f.height + 1, 1, 'sit']); });
    return;
  }
  sq.feet.slice(0, q.n).forEach(([x, y], i) => { // the bigger, the livelier: a hop now and then, then more of them and higher
    const at = now < 0 ? -1 : (now + (hash(i, o.i) * 6 | 0)) % 6, up = at === 0 && i % 4 < q.level ? (q.level > 2 && i % 2 ? 2 : 1) : 0, f = figure(q.kinds[i] + (i & 1 ? 'Tiny2' : 'Tiny')), top = y - f.height + 1 - up;
    list.push([y + 40, f, x - 3, top, 1]);
    if (i % 3 === 0 && i < 1 + q.level * 4) { const c = spr('sign' + (i & 1)), lift = at === 0 || at === 3 ? 1 : 0; list.push([y + 40.1, pole(c), x - 1, top - 8 - lift, 1]); }
  });
}
function pole(c) { // a plain board on a stick, held up beside the head
  if (c.held) return c.held; const h = can(9, 15), g = h.getContext('2d'); g.fillStyle = C.ink; g.fillRect(0, 0, 9, 7); g.fillStyle = PAL.b; g.fillRect(4, 7, 1, 8); g.drawImage(c, 1, 1); return c.held = h;
}
// Their banner: a cloth between two poles with the law they want, one size on screen. A thin line shows the time that is left
function cloth(law, part) {
  const n = Math.round(part * 20), k = 'M' + law + n; if (cache[k]) return cache[k]; const c = can(28, 32), g = c.getContext('2d'), b = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  b(0, 0, 4, 32, C.ink); b(24, 0, 4, 32, C.ink); b(1, 1, 2, 30, '#a8744a'); b(25, 1, 2, 30, '#a8744a');
  b(2, 2, 24, 25, C.ink); b(3, 3, 22, 23, '#fffaf0'); b(3, 25, 22, 1, '#e0d8c8'); b(3, 3, 22, 1, '#e0d8c8');
  g.drawImage(cells('L', 'law-' + law, R.lawArt), 5, 4); b(4, 23, 20, 2, '#cbbd9c'); b(4, 23, n, 2, part <= 0.15 ? '#a63a2b' : '#b07f22'); return cache[k] = c;
}
function flagSpot(S, X, Y, free, taken) { // before the names and the wishes: they make room
  flagAt = null; const m = S.move, o = m && geo.area[m.home]; if (!o || view || night || !R.lawArt || !mob[m.home]) return;
  const px = Math.max(1, Math.round(dpr * 1.4)), w = Math.max(44 * dpr, 28 * px), h = Math.max(44 * dpr, 32 * px), q = square(o, 'flag'), gx = X(q.x), gy = Y(q.y - 8) - 16 * px, out = Y(q.y) < 10 * dpr || Y(q.y - 30) > vh - 10 * dpr || gx < 0 || gx > vw;
  const best = berth(gx, gy, w, h, out, px, X, Y, free);
  if (!best) return; const b = [best[0] - w / 2, best[1] - h / 2, w, h]; b.at = [best[0], best[1]]; taken.push(b);
  flagAt = { id: m.home, x: best[0], y: best[1], px, edge: out ? (gy < vh / 2 ? 'top' : 'bottom') : null, box: b.map(v => v / dpr), law: m.law, part: Math.max(0, Math.min(1, m.left / ((R.MOVETUNE || {}).months || 30))) };
}
function drawFlag() {
  const f = flagAt; if (!f) return; const c = cloth(f.law, f.part), w = c.width * f.px, h = c.height * f.px;
  if (f.edge) pointer(f.edge, f.x, f.y, h, f.px);
  cx.drawImage(c, Math.round(f.x - w / 2), Math.round(f.y - h / 2), w, h);
}
function follow(S, dt) {
  let move = false; const look = Math.floor(t / 150) !== lookAt; lookAt = Math.floor(t / 150);
  for (const a of S.areas) {
    const s = show[a.id] || (show[a.id] = { size: a.size, n: houses(a.id, a.size), peak: houses(a.id, Math.max(a.startSize || 100, a.size)), pop: {} }), d = a.size - s.size;
    if (d) s.size = Math.abs(d) < 0.05 ? a.size : s.size + d * Math.min(1, dt / 500);
    const n = houses(a.id, s.size);
    if (n !== s.n) { for (let i = Math.min(n, s.n); i < Math.max(n, s.n); i++) s.pop[i] = POP_MS; s.n = n; s.peak = Math.max(s.peak, n); }
    for (const i in s.pop) { move = true; if ((s.pop[i] -= dt) <= 0) delete s.pop[i]; }
    if (s.f < 1) { s.f = Math.min(1, s.f + dt / FADE); move = true; }
    const as = view && sides ? view + '+' : view; if (!look && s.of === as) continue;
    const st = view ? stepOf(S, a, view) : -1; s.of = as;
    if (s.step == null) { s.step = s.last = -1; s.f = 1; }
    if (st !== s.step) { s.last = s.f < 0.5 ? s.last : s.step; s.step = st; s.f = 0; move = true; }
    const gap = R.target ? (R.target(S, a.id) - a.size) / a.size : 0, keep1 = q => s.trend === q ? 0.015 : 0, trend = gap > 0.07 - keep1(1) ? 1 : gap < -0.04 + keep1(-1) ? -1 : 0, // over two years: more than the few in a hundred that every landskap grows by itself, or clearly fewer
       pr = moodOf(a) + a.projects.map(p => p.kind + (p.left > 0 ? 1 : 0)).join();
    if (s.trend !== trend || s.pr !== pr) { s.trend = trend; s.pr = pr; move = true; }
  }
  return move;
}
// A landskap's share of a kind beside the whole country's: clearly fewer, fewer, the same, more, clearly more. By share, not by
// number: most kinds seldom move, so numbers stay alike for years. The small figures count the same share, as on the card
let mean = {}, meanAt = -1;
const many = (a, k) => R.pops.share(a, k) * (a.pops ? R.pops.adults(a) : a.size);
function stepOf(S, a, k) {
  if (!R.pops || !R.pops.share) return -1;
  if (sides) { const p = a.pops && a.pops[k] || {}, d = (p.loyal || 0) - (p.angry || 0); return 5 + (d <= -1 / 3 ? 0 : d <= -0.1 ? 1 : d < 0.1 ? 2 : d < 1 / 3 ? 3 : 4); } // 5 to 9 = SIDES
  if (meanAt !== lookAt || mean.S !== S) { mean = { S }; meanAt = lookAt; }
  if (mean[k] == null) { let n = 0, d = 0; for (const b of S.areas) { const m = many(b, k), f = R.pops.share(b, k); n += m; if (f) d += m / f; } mean[k] = n / d || 0; }
  const q = mean[k] ? R.pops.share(a, k) / mean[k] : 0; return q < 0.88 ? 0 : q < 0.96 ? 1 : q <= 1.04 ? 2 : q <= 1.12 ? 3 : 4; // every landskap starts alike: then all are in the middle
}
// People who move: now and then one or two small figures walk over a border, where R.pops.moves says that people leave.
// Only on screen, four at most, and nobody takes a step while the clock stands still.
function borders() { // 'a b' -> the points where a's land meets b's
  const m = geo.meet = {}, own = geo.own;
  for (let y = 1, p = W; y < H - 1; y++) for (let x = 0; x < W; x++, p++) { const a = own[p]; if (!a || a === 200) continue; for (const q of [p + 1, p + W]) { const b = own[q]; if (b && b !== 200 && b !== a) { (m[a + ' ' + b] = m[a + ' ' + b] || []).push([x, y]); (m[b + ' ' + a] = m[b + ' ' + a] || []).push([x, y]); } } }
}
function route(a, b) { // straight over the border, dry-shod all the way
  if (!geo.meet) borders();
  const at = geo.meet[(a.i + 1) + ' ' + (b.i + 1)], own = (x, y) => geo.own[Math.round(y) * W + Math.round(x)]; if (!at) return null;
  for (let i = 0; i < 10; i++) {
    const [x, y] = at[Math.random() * at.length | 0]; let dx = 0, dy = 0;
    for (let v = -7; v <= 7; v++) for (let u = -7; u <= 7; u++) { const o = own(x + u, y + v), w = o === b.i + 1 ? 1 : o === a.i + 1 ? -1 : 0; dx += u * w; dy += v * w; }
    const l = Math.hypot(dx, dy); if (!l) continue; dx /= l; dy /= l;
    let ok = true; for (let q = -15; q <= 15 && ok; q++) { const o = own(x + dx * q, y + dy * q); ok = o === (q < -2 ? a.i + 1 : q > 2 ? b.i + 1 : o) && (o === a.i + 1 || o === b.i + 1); }
    if (ok) return { x, y, dx, dy };
  }
  return null;
}
function people(S, dt) {
  if (R.clock && R.clock.running && !R.clock.running()) return false;
  let move = false;
  for (const w of walk) { const was = Math.floor(w.at); w.at += dt * 0.0062; if (Math.floor(w.at) !== was) move = true; }
  if (walk.some(w => w.at > 15)) walk = walk.filter(w => w.at <= 15);
  if ((walkIn -= dt) > 0 || !R.pops || !R.pops.moves || !R.figure || !cam) return move;
  walkIn = 700 + Math.random() * 900; if (walk.length > 2) return move;
  const near = S.areas.filter(a => { const o = geo.area[a.id]; return o && Math.abs(o.cx - cam.x) < vw / cam.s / 2 && Math.abs(o.cy - cam.y) < vh / cam.s / 2; });
  for (let i = 0; i < 8 && near.length; i++) {
    const a = near[Math.random() * near.length | 0], k = R.figure.kinds[Math.random() * 8 | 0], out = goers(S, a, k); if (!out.length) continue;
    const to = geo.area[out[Math.random() * out.length | 0]], p = to && route(geo.area[a.id], to); if (!p) continue;
    const add = at => walk.push({ ...p, k, at, from: a.id, to: to.id }); add(-15); if (Math.random() < 0.45) add(-21);
    walkers++; break;
  }
  return move;
}
const goers = (S, a, k) => { const m = R.pops.moves(S, a, k), o = m && m.out; return !o ? [] : Array.isArray(o) ? o.filter(q => q.n == null || q.n > 0).map(q => q.id || q.to || q.area || q) : typeof o === 'object' ? Object.keys(o).filter(id => o[id] > 0) : []; };
const moodOf = a => R.mood && a.face ? R.mood.face(a).id : 'calm';
function stamp(img, x, y, alpha, rows) { // rows: how much of it has risen, from the ground up
  if (alpha !== 1) sx.globalAlpha = alpha;
  if (rows == null) sx.drawImage(img, x, y); else if (rows === 'sit') sx.drawImage(img, 0, 0, 7, img.height - 3, x, y, 7, img.height - 3); // no legs: seated else if (rows > 0) sx.drawImage(img, 0, 0, img.width, rows, x, y + img.height - rows, img.width, rows);
  if (alpha !== 1) sx.globalAlpha = 1;
}
function drawArea(a, o, list) {
  const s = show[a.id], hx = o.small ? 6 : 9;
  if (crowd && (s.step >= 0 ? s.f >= 0.5 || s.last >= 0 : s.last >= 0 && s.f < 0.5) && R.pops) { // the view of one kind: they stand where the houses were
    const n = Math.max(1, Math.round(R.pops.share(a, crowd) * CROWD)), p = sides && a.pops && a.pops[crowd] || {}, red = Math.round(n * (p.angry || 0)), gold = Math.round(n * (p.loyal || 0));
    o.slots.slice(0, n).forEach(([x, y], i) => { const c = figure(crowd + 'Tiny' + (i < red ? 'Angry' : i < red + gold ? 'Loyal' : '')); list.push([y + hx, c, x + (hx - 7 >> 1), y + hx - c.height, 1]); }); return;
  }
  const own = prev && prev.own.id === a.id, to = own ? houses(a.id, prev.own.to) : s.n, pulse = 0.62 + 0.18 * Math.sin(t / 260), hh = o.small ? 6 : 9;
  o.slots.forEach(([x, y, v], i) => {
    if (i >= s.n && i >= to && i >= s.peak && !(s.pop[i] > 0)) return;
    const img = o.small ? (v ? 'town' : 'cot') : (v ? 'house' : 'house2'), c = spr(img), ground = y + hh, py = ground - c.height, pop = s.pop[i];
    if (i < s.n) { if (pop > 0) list.push([ground, c, x, py, 1, Math.ceil(c.height * (1 - pop / POP_MS))]); else list.push([ground, c, x, py, i >= to ? 0.32 : 1]); return; }
    if (i < to) { const w = tint(img, C.cream); list.push([ground, w, x - 1, py, 0.9], [ground, w, x + 1, py, 0.9], [ground, w, x, py - 1, 0.9], [ground, c, x, py, pulse]); }
    else if (i < s.peak) { const f = spr(o.small ? 'bush' : 'tree'); list.push([ground, f, x + 1, ground - f.height, pop > 0 ? 1 - pop / POP_MS : 1]); }
    if (pop > 0) list.push([ground, c, x, py, pop / POP_MS]);
  });
  // A kind the map doesn't know is left out
  a.projects.forEach((p, k) => { const q = o.proj[k]; if (!q || !Object.hasOwn(KINDS, p.kind)) return; const c = spr(p.left > 0 ? p.kind + 'Up' : p.kind); list.push([q[1] + 15, c, q[0] + (14 - c.width >> 1), q[1] + 15 - c.height, 1]); });
}
function text(c, x, y, px, alpha = 1) { // centre in device px
  cx.globalAlpha = alpha; cx.drawImage(c, Math.round(x - c.width * px / 2), Math.round(y - c.height * px / 2), c.width * px, c.height * px); cx.globalAlpha = 1;
}
// Somebody more, or somebody fewer: a small person with a plus or minus (and how many). Never an arrow: that reads as mood
function folk(n, how, x, y, q) { // x = the middle, y = the top
  const c = textCan([(n > 0 ? '+' : '\u2212') + (how || '')], C.cream), w = (7 + c.width) * q, im = spr('person'), ed = tint('person', C.ink), l = Math.round(x - w / 2) + q, t = Math.round(y) + q;
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(ed, l + i * q, t + j * q, 5 * q, 8 * q);
  cx.drawImage(im, l, t, 5 * q, 8 * q); text(c, l + 6 * q + c.width * q / 2, t + 3 * q, q);
}
function render(S) {
  // 1. the scene in art pixels, only the part in view
  const x0 = Math.max(0, Math.floor(cam.x - vw / cam.s / 2) - 1), y0 = Math.max(0, Math.floor(cam.y - vh / cam.s / 2) - 1);
  const w = Math.max(1, Math.min(W - x0, Math.ceil(vw / cam.s) + 3)), h = Math.max(1, Math.min(H - y0, Math.ceil(vh / cam.s) + 3));
  if (scene.width < w || scene.height < h) { scene.width = Math.max(scene.width, w); scene.height = Math.max(scene.height, h); }
  const seen = (b, m = 0) => b[0] < x0 + w + m && b[2] > x0 - m && b[1] < y0 + h + m && b[3] > y0 - m;
  sx.setTransform(1, 0, 0, 1, -x0, -y0);
  for (let i = Math.floor(y0 / STRIP); i * STRIP < y0 + h; i++) sx.drawImage(strip(i), 0, i * STRIP);
  sx.fillStyle = C.shal; // small waves
  for (let gy = Math.floor(y0 / 48); gy * 48 < y0 + h; gy++) for (let gx = Math.floor(x0 / 60); gx * 60 < x0 + w; gx++) {
    const wx = gx * 60 + (hash(gx + water, gy) * 55 | 0), wy = gy * 48 + (hash(gy, gx + water) * 48 | 0), p = wy * W + wx;
    if (hash(gx, gy + water) < 0.5 && wy < H && wx + 5 < W && !geo.own[p] && !geo.own[p + 4]) sx.fillRect(wx, wy, 4, 1);
  }
  const on = S.areas.map(a => [a, geo.area[a.id]]).filter(q => q[1]), vis = on.filter(q => seen(q[1].box, 16)), list = [];
  const pts = {}; if (prev) for (const n of prev.neighbours) if (n.points) pts[n.id] = n.points;
  if (prev) for (const l of geo.sea) if (pts[l.a === prev.own.id ? l.b : l.b === prev.own.id ? l.a : ''])
    for (const [x, y] of crossing(l)) { sx.fillStyle = C.night; sx.fillRect(x - 1, y, 3, 3); sx.fillStyle = C.cream; sx.fillRect(x - 1, y - 1, 3, 3); }
  const over = (o, col, rim, alpha) => { sx.globalAlpha = alpha; sx.drawImage(mask(o, col, rim), o.box[0], o.box[1]); sx.globalAlpha = 1; };
  for (const [a, o] of vis) { const v = show[a.id]; if (v && v.step >= 0 && v.f >= 1) continue; const f = TINTS[moodOf(a)]; if (f) { over(o, f, 0, 0.25); if (moodOf(a) === 'sulk') over(o, f, -1, 0.25); } }
  for (const [a, o] of vis) { const v = show[a.id]; if (!v || v.step == null) continue; const paint = (n, f) => { over(o, ALL[n], -2, f); if (n === 5 || n === 6) over(o, '#5c1d15', -1, f * (n === 5 ? 0.5 : 0.22)); }; if (v.last >= 0 && v.f < 1) paint(v.last, v.step < 0 ? 1 - v.f : 1); if (v.step >= 0) paint(v.step, v.f); }
  if (prev) for (const [a, o] of vis) if (pts[a.id]) over(o, pts[a.id] > 0 ? '#fffdf2' : C.blue, 0, 0.5);
  for (const [a, o] of vis) { place(o); drawArea(a, o, list); }
  if (!view && !night) for (const [a, o] of vis) drawStreet(S, a, o, list);
  for (const w of walk) if (w.at >= -15 && (!view || w.k === view)) { const n = Math.floor(w.at), x = Math.round(w.x + w.dx * n), y = Math.round(w.y + w.dy * n), c = figure(w.k + (n & 1 ? 'Tiny' : 'Tiny2')); list.push([y, c, x - 3, y - c.height, Math.min(1, (n + 16) / 3, (16 - n) / 3)]); }
  list.sort((p, q) => p[0] - q[0]); for (const p of list) stamp(p[1], p[2], p[3], p[4], p[5]);
  if (night) nightfall(vis, x0, y0, w, h, over);
  if (prev) {
    const pulse = 0.65 + 0.35 * Math.sin(t / 260);
    for (const [a, o] of vis) if (!pts[a.id]) { if (a.id !== prev.own.id) over(o, C.night, 0, 0.5); } else { const c = pts[a.id] > 0 ? C.cream : C.blue; over(o, c, 3, 0.4 * pulse); over(o, pts[a.id] > 0 ? '#fffdf2' : C.blue, 1, pulse); }
  }
  if (sel && geo.area[sel]) over(geo.area[sel], C.gold, cam.s < baseS() * 0.7 ? 2 : 1, 1);
  // 2. to the screen, whole device pixels
  cx.imageSmoothingEnabled = false;
  const X = v => Math.round((v - cam.x) * cam.s + vw / 2), Y = v => Math.round((v - cam.y) * cam.s + vh / 2);
  if (X(x0) > 0 || Y(y0) > 0 || X(x0 + w) < vw || Y(y0 + h) < vh) { const n = blue(night ? night.f : 0); cx.fillStyle = `rgb(${rgb(C.sea).map((v, i) => v * n[i] / 255 | 0)})`; cx.fillRect(0, 0, vw, vh); }
  cx.drawImage(scene, 0, 0, w, h, X(x0), Y(y0), X(x0 + w) - X(x0), Y(y0 + h) - Y(y0));
  names(S, on, pts, X, Y);
}
// 3. Names, crown and arrows keep one size on screen. A name stands at its own place; when that is out of view it moves to
// where the landskap still shows; a neighbour that doesn't show at all gets its arrow at the edge.
let drawn = {}, askSig = '';
function names(S, on, pts, X, Y) {
  const px = Math.max(1, Math.round(dpr * 1.4)), was = drawn, taken = [], s = cam.s, m = 2 * dpr, vx = cam.x - vw / s / 2, vy = cam.y - vh / s / 2; drawn = {};
  const free = b => b[0] >= m && b[1] >= m && b[0] + b[2] <= vw - m && b[1] + b[3] <= vh - m && !taken.some(q => b[0] < q[0] + q[2] && b[0] + b[2] > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1]);
  if (sel && vh > 200 * dpr) taken.push([0, vh - 22 * dpr, 80 * dpr, 22 * dpr], [vw - 74 * dpr, vh - 62 * dpr, 74 * dpr, 62 * dpr]); // the card's shield and the pause button stand here
  if (!sel && keep) taken.push([...keep]);
  for (const q of taken) q.at = [q[0], q[1]];
  flagSpot(S, X, Y, free, taken); waveSpot(X, Y, free, taken); const wish = wishes(S, X, Y, free, taken);
  const rank = a => a.id === sel ? 0 : pts[a.id] ? 1 : 2, home = o => { const x = X(o.label[0]), y = Y(o.label[1]); return x > 0 && x < vw && y > 0 && y < vh ? 0 : 1; };
  const line = on.map(([a, o]) => ({ a, o, k: rank(a) * 2 + home(o) })).sort((p, q) => p.k - q.k);
  for (const { a, o } of line) {
    const n = pts[a.id], mine = a.id === sel, [x0, y0, x1, y1] = o.box, shows = x1 > vx && x0 < vx + vw / s && y1 > vy && y0 < vy + vh / s;
    const natural = home(o) === 0; if (!shows && !n && !natural) continue;
    if (o.name.join(' ') !== a.name) o.name = a.name.split(' ');
    const c = textCan(o.name, C.cream), tr = !prev && !view && !night && show[a.id] ? show[a.id].trend : 0, q = Math.round(px * 1.35), cq = Math.round(px * 1.5);
    const num = n ? textCan(['+' + Math.abs(Math.round(n))], C.cream) : null, fc = view || night || moodOf(a) === 'calm' ? null : icon(moodOf(a) + '16'), fw = fc ? 14 * px : 0, hb = !view && !night && held[a.id] ? badge(Math.min(...held[a.id]), held[a.id].length) : null, bw = hb ? (hb.width + 1) * px : 0, tw = c.width * px + fw + bw, th = c.height * px, w = Math.max(tw, num ? (8 + num.width) * q : 0), up = mine ? 5 * cq : 0, down = n ? 10 * q : tr ? 10 * px : 0;
    const box = (x, y) => [x - w / 2, y - th / 2 - up, w, up + th + down], half = w / 2 + m + 1;
    let at = null, edge = null;
    // its own place, or a small push in from the edge
    const hx = X(o.label[0]), hy = Y(o.label[1]), nx = mid(hx, half, vw - half), ny = mid(hy, th / 2 + up + m + 1, vh - th / 2 - down - m - 1);
    if (Math.abs(nx - hx) + Math.abs(ny - hy) < 16 * dpr + bw && free(box(nx, ny))) at = [nx, ny];
    if (!at && natural && !sel && (keep || view)) { // the People button stands on its place, or a view has packed the names closer: step aside
      const b = box(nx, ny); if (view || b[0] < keep[0] + keep[2] && b[0] + b[2] > keep[0] && b[1] < keep[1] + keep[3] && b[1] + b[3] > keep[1]) { let best = (view ? 45 : 90) * dpr; for (let j = -16; j <= 8; j++) for (let i = -16; i <= 8; i++) { const x = mid(hx + i * 5 * dpr, half, vw - half), y = ny + j * 5 * dpr, d = Math.hypot(x - hx, y - hy); if (d < best && free(box(x, y))) { best = d; at = [x, y]; } } }
    }
    if (!at && shows) { // the nearest spot where the land in view is wide enough
      const lw = w / s * 0.42, me = o.i + 1, own = (x, y) => geo.own[(y | 0) * W + (x | 0)] === me; let best = 1e9;
      for (let y = Math.ceil(Math.max(y0, vy) / 4) * 4; y < Math.min(y1, vy + vh / s); y += 4) for (let x = Math.ceil(Math.max(x0, vx) / 4) * 4; x < Math.min(x1, vx + vw / s); x += 4) {
        const d = Math.hypot(x - o.label[0], y - o.label[1]);
        if (d < best && own(x, y) && own(x - lw, y) && own(x + lw, y) && free(box(X(x), Y(y)))) { best = d; at = [X(x), Y(y)]; }
      }
    }
    if (!at && n) { // at the edge, on the way to it; slides along until there is room
      const dx = hx - vw / 2, dy = hy - vh / 2, iw = vw / 2 - half - 6 * px, ih = [vh / 2 - th / 2 - m - 6 * px, vh / 2 - th / 2 - down - m - 6 * px], ky = Math.abs(dy) / Math.max(1, dy < 0 ? ih[0] : ih[1]), kx = Math.abs(dx) / Math.max(1, iw), k = Math.max(kx, ky, 0.01);
      edge = kx > ky ? (dx < 0 ? 'chevL' : 'chevR') : dy < 0 ? 'chevU' : 'chevD';
      const ex = vw / 2 + dx / k, ey = vh / 2 + dy / k;
      // of all free places along that edge (or a row or two further in): the nearest that keeps the names in their true order
      const side = kx > ky, ax = side ? 1 : 0, true0 = side ? hy : hx; let best = 1e9;
      for (let row = 0; row < 3; row++) for (let i = -40; i <= 40; i++) {
        const j = i * 5 * dpr, p = side ? [ex - Math.sign(dx) * row * w, ey + j] : [ex + j, ey - Math.sign(dy) * row * (th + down + m)], b = box(...p);
        let d = Math.abs(j) + row * 80 * dpr; if (d >= best || !free(b)) continue;
        for (const q of taken) if ((q.at[ax] - true0) * (q[ax] + q[ax + 2] / 2 - p[ax]) < 0) d += 60 * dpr;
        if (d < best) { best = d; at = p; }
      }
    }
    if (!at) continue;
    const tb = box(...at); tb.at = [hx, hy]; taken.push(tb);
    // glide there instead of jumping
    const goalX = (at[0] - vw / 2) / s + cam.x, goalY = (at[1] - vh / 2) / s + cam.y, p = !edge && was[a.id] && !was[a.id].edge ? was[a.id] : null, far = p ? Math.hypot(goalX - p.wx, goalY - p.wy) : 0;
    const wx = p && far > 0.5 ? p.wx + (goalX - p.wx) * 0.3 : goalX, wy = p && far > 0.5 ? p.wy + (goalY - p.wy) * 0.3 : goalY; if (p && far > 0.5) dirty = true;
    const lx = p ? X(wx) : at[0], ly = p ? Y(wy) : at[1];
    drawn[a.id] = { wx, wy, edge, box: box(lx, ly).map(v => v / dpr) };
    const pale = prev && !mine && !n ? 0.55 : night && !night.lit[a.id] ? 1 - 0.3 * night.f : 1; text(c, lx + (fw - bw) / 2, ly, px, pale); if (hb) text(hb, lx + tw / 2 - hb.width * px / 2, ly, px, pale);
    if (fc) text(fc, lx - tw / 2 + 6 * px, ly + px / 2, px, pale);
    if (mine) cx.drawImage(spr('crown'), Math.round(lx - 5 * cq), Math.round(ly - th / 2 - 5 * cq), 9 * cq, 6 * cq);
    if (n) folk(n, Math.abs(Math.round(n)), lx, ly + th / 2, q); else if (tr) folk(tr, '', lx, ly + th / 2, px);
    if (edge) { // a gold pointer: that way
      const e = tint(edge, C.gold), k = tint(edge, C.ink), ew = e.width * px, eh = e.height * px, cy = ly + down / 2;
      const [gx, gy] = edge === 'chevL' ? [m, cy - eh / 2] : edge === 'chevR' ? [vw - m - ew, cy - eh / 2] : edge === 'chevU' ? [lx - ew / 2, Math.max(m, ly - th / 2 - eh - px)] : [lx - ew / 2, Math.min(vh - m - eh, ly + th / 2 + down + px)];
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(k, Math.round(gx) + i * px, Math.round(gy) + j * px, ew, eh);
      cx.drawImage(e, Math.round(gx), Math.round(gy), ew, eh);
    }
  }
  drawFlag(); wish(px, was); drawWave(); if (night) plant(X, Y);
}
// Wishes. Those whose landskap is off the screen take their place at the edge first; the names make room for them.
// The others are drawn after the names, in the free spot nearest their own name. Each has 44 x 44 css px to itself.
function wishes(S, X, Y, free, taken) {
  if (night) { const at = signs(), z = 24 * dpr; for (const id in night.lit) { const b = [X(at[id][0]) - z / 2, Y(at[id][1]) - z / 2, z, z]; b.at = [b[0], b[1]]; taken.push(b); } }
  if (view || night) { bubs = {}; asked = null; return () => {}; } // a view shows one thing only; the wishes come back with the moods, without a new pop
  const later = asked === S, list = (S.asks || []).filter(q => geo.area[q.area]), open = R.TUNE.ask ? R.TUNE.ask.open : 12, z = 44 * dpr, old = bubs, s = cam.s, near = []; bubs = {};
  const box = (x, y) => [x - z / 2, y - z / 2, z, z], add = (q, x, y, more) => { const b = box(x, y); b.at = [x, y]; taken.push(b); bubs[q.area] = { key: q.lever + q.choice + q.pop, q, age: old[q.area] && old[q.area].key === q.lever + q.choice + q.pop ? old[q.area].age : later ? 0 : 1e9, x, y, ...more }; };
  for (const q of list) {
    const [lx, ly] = geo.area[q.area].label, x = X(lx), y = Y(ly);
    if (x >= 0 && x <= vw && y >= 0 && y <= vh) { near.push(q); continue; }
    const edge = y < vh / 2 ? 'top' : 'bottom', ey = edge === 'top' ? z / 2 + 2 * dpr : vh - z / 2 - 2 * dpr, ex = mid(x, z / 2 + 2 * dpr, vw - z / 2 - 2 * dpr); let best = null;
    for (let i = 0; i <= 60; i++) for (const w of [1, -1]) { const p = ex + w * i * 6 * dpr; if (!best && free(box(p, ey))) best = p; }
    if (best !== null) add(q, best, ey, { edge });
  }
  asked = S;
  return (px, was) => {
    for (const q of near) {
      const o = geo.area[q.area], n = drawn[q.area], at = n && !n.edge ? [X(n.wx), Y(n.wy)] : [X(o.label[0]), Y(o.label[1])], me = o.i + 1, st = 5 * dpr; let best = null;
      for (let j = -26; j <= 26; j++) for (let i = -26; i <= 26; i++) {
        const x = at[0] + i * st, y = at[1] + j * st, wx = (x - vw / 2) / s + cam.x | 0, wy = (y - vh / 2) / s + cam.y | 0, g = geo.own[wy * W + wx];
        const cost = Math.hypot(i, j * 1.05) + (j > 0 ? 0.6 : 0) + (g === me ? 0 : g && g !== 200 ? 8 : 3); // own land, then sea, then somebody else's
        if ((!best || cost < best[0]) && free(box(x, y))) best = [cost, x, y];
      }
      if (!best) continue;
      const p = old[q.area], gx = (best[1] - vw / 2) / s + cam.x, gy = (best[2] - vh / 2) / s + cam.y; let wx = gx, wy = gy;
      if (p && !p.edge && Math.hypot(gx - p.wx, gy - p.wy) > 0.5) { wx = p.wx + (gx - p.wx) * 0.3; wy = p.wy + (gy - p.wy) * 0.3; dirty = true; }
      add(q, best[1], best[2], { wx, wy, dx: X(wx), dy: Y(wy), to: at });
    }
    for (const b of Object.values(bubs)) {
      const x = b.dx ?? b.x, y = b.dy ?? b.y, a = b.age / BUB_MS, z = a >= 1 ? 1 : a < 0.6 ? Math.max(0.15, a / 0.6 * 1.18) : 1.18 - (a - 0.6) / 0.4 * 0.18, pale = prev && b.q.area !== prev.own.id ? 0.55 : 1;
      if (a < 1) dirty = true;
      b.box = [x - 22 * dpr, y - 22 * dpr, 44 * dpr, 44 * dpr].map(v => v / dpr);
      // the tail: towards its name, or off the screen
      const [tx, ty] = b.edge ? [0, b.edge === 'top' ? -1 : 1] : [b.to[0] - x, b.to[1] - y], l = Math.hypot(tx, ty) || 1, c = bubble(b.q, open);
      cx.globalAlpha = pale;
      const u = px * z, nib = (g, col) => { cx.fillStyle = col; for (let r = 9; r <= 16; r += 0.5) { const w = (16.5 - r) * 1.25 + g; if (w > 0) cx.fillRect(Math.round(x + (tx / l * r - w / 2) * u), Math.round(y + (ty / l * r - w / 2) * u), Math.ceil(w * u), Math.ceil(w * u)); } };
      nib(1, C.ink); nib(-1.2, b.edge ? C.gold : '#fffaf0');
      const w = Math.round(c.width * px * z); cx.drawImage(c, Math.round(x - w / 2), Math.round(y - w / 2), w, w); cx.globalAlpha = 1;
    }
  };
}
const inBox = (b, x, y) => b && x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
// The outline in one colour, in blocks of 2 px
const shapes = {};
function silhouette(id, w, h, col = C.ink) {
  const k = [id, w, h, col].join(); if (shapes[k]) return shapes[k];
  let path = geo && geo.area[id] && geo.area[id].path;
  if (!path) for (const p of Object.values(R.packs)) for (const e of Object.values(p.eras)) { const a = e.areas.find(a => a.id === id); if (a) path = (R.value(a.shape.fact) || {}).path; }
  const gw = Math.max(1, w >> 1), gh = Math.max(1, h >> 1), c = can(gw, gh); c.style.cssText = `width:${w}px;height:${h}px;image-rendering:pixelated`;
  if (!path) return c;
  const pt = rings(path, 1, 0, 0).flat(), xs = pt.map(p => p[0]), ys = pt.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const z = Math.min((gw - 1) / (x1 - x0), (gh - 1) / (y1 - y0)), a = new Uint8Array(gw * gh), g = c.getContext('2d');
  fill(path, a, 1, gw, gh, z, gw / 2 - (x0 + x1) / 2 * z, gh / 2 - (y0 + y1) / 2 * z);
  g.fillStyle = col; for (let i = 0; i < a.length; i++) if (a[i]) g.fillRect(i % gw, i / gw | 0, 1, 1);
  return shapes[k] = c;
}

// ---- all of Sweden, small: two of them stand side by side on the last page ----
const MINI = { calm: ['#e9dcb4', '#dfd09f'], happy: ['#f5b52c', '#eda51d'], grumpy: ['#a98cc4', '#8d6fac'], sulk: ['#5b4380', '#3d2b5c'] }; // [ground, its pattern]: calm speckles, happy checks, grumpy dashes, sulk stripes
const MINIS = { cot: ['.ddd.', 'ddddd', 'wrrrw', 'wryrw'], flats: ['.ddd.', 'ddddd', 'wrrrw', 'wyryw', 'wrrrw', 'wyryw', 'wrrrw'] };
const minis = {}, grounds = {};
// Outlines, borders and building plots at one size. Cells are whole device pixels
function ground(E, key, gw, gh) {
  const k = [key, gw, gh].join(); if (grounds[k]) return grounds[k];
  const L = E.areas.map(a => ({ id: a.id, path: (R.value(a.shape.fact) || {}).path || '', plots: [] })), pt = L.flatMap(l => rings(l.path, 1, 0, 0).flat()), own = new Uint8Array(gw * gh);
  if (!pt.length) return grounds[k] = { L, own };
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pt) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const z = Math.min((gw - 6) / (x1 - x0), (gh - 6) / (y1 - y0)); L.forEach((l, i) => fill(l.path, own, i + 1, gw, gh, z, gw / 2 - (x0 + x1) / 2 * z, gh / 2 - (y0 + y1) / 2 * z));
  L.forEach((l, i) => {
    let X = 0, Y = 0, n = 0; for (let p = 0; p < own.length; p++) if (own[p] === i + 1) { X += p % gw; Y += p / gw | 0; n++; } if (!n) return; X /= n; Y /= n;
    const mine = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && own[y * gw + x] === i + 1, free = [];
    for (let y = 0; y < gh - 4; y++) for (let x = 0; x < gw - 5; x++) if ([[0, 0], [4, 0], [0, 3], [4, 3], [2, 2]].every(([dx, dy]) => mine(x + dx, y + dy))) free.push([x, y, Math.hypot(x + 2 - X, (y + 2 - Y) * 0.8) + hash(x + i * 31, y) * 4]);
    free.sort((p, q) => p[2] - q[2]); for (const f of free) if (!l.plots.some(q => Math.abs(q[0] - f[0]) < 6 && Math.abs(q[1] - f[1]) < 5)) l.plots.push(f);
    if (!l.plots.length) l.plots.push([Math.round(X) - 2, Math.round(Y) - 2]);
  });
  return grounds[k] = { L, own };
}
const miniCells = (w, h) => { const d = Math.max(1, Math.min(4, Math.round(window.devicePixelRatio || 1))), q = h < 200 ? Math.max(1, Math.round(d * 0.67)) : d; return [Math.floor(w * d / q), Math.floor(h * d / q), q / d]; };
function mini(S, w, h, when) {
  const E = R.eraOf(S), key = S.pack + '/' + S.era, [gw, gh, css] = miniCells(w, h), then = when === 'start', each = h < 200 ? 100000 : 75000; // people per house
  const at = E.areas.map(e => { const a = S.areas.find(a => a.id === e.id), p = R.value(e.people && e.people.fact), n = typeof p === 'number' ? p : p && !p.placeholder && p.value || 280000;
    return { mood: then || !a ? 'calm' : moodOf(a), n: Math.max(1, Math.round(n * (then || !a ? 1 : a.size / (a.startSize || 100)) / each)) }; });
  const k = key + (then ? 1 : 0), sig = [gw, gh, ...at.map(o => o.mood + o.n)].join(); if (minis[k] && minis[k].sig === sig && !minis[k].c.isConnected) return minis[k].c;
  const { L, own } = ground(E, key, gw, gh), c = can(gw, gh), g = c.getContext('2d'), im = g.createImageData(gw, gh), pen = {}, put = (p, h) => { const q = pen[h] || (pen[h] = rgb(h)); im.data.set([q[0], q[1], q[2], 255], p * 4); };
  const who = (x, y) => x < 0 || y < 0 || x >= gw || y >= gh ? 0 : own[y * gw + x];
  for (let y = 0, p = 0; y < gh; y++) for (let x = 0; x < gw; x++, p++) {
    const v = own[p]; if (!v) { put(p, who(x - 1, y) || who(x + 1, y) || who(x, y - 1) || who(x, y + 1) ? C.foam : who(x - 2, y) || who(x + 2, y) || who(x, y - 2) || who(x, y + 2) ? C.shal : C.sea); continue; }
    const r = who(x + 1, y), b = who(x, y + 1); if (r !== v || b !== v) { put(p, r && b ? C.line : C.ink); continue; }
    const m = at[v - 1].mood, [lo, hi] = MINI[m] || MINI.calm; put(p, (m === 'sulk' ? (x + y) % 4 < 2 : m === 'grumpy' ? y % 3 === 0 && (x + (y / 3 | 0) * 2) % 5 < 3 : m === 'happy' ? x % 4 === y % 4 && x % 2 === 0 : hash(x, y) < 0.08) ? hi : lo);
  }
  g.putImageData(im, 0, 0);
  const todo = []; L.forEach((l, i) => { if (!l.plots.length) return; const room = l.plots.length, tall = Math.min(room, Math.max(0, Math.ceil((at[i].n - room) / 2))); // no plots left: flats, worth three houses
    l.plots.slice(0, Math.min(room, at[i].n)).forEach((q, j) => todo.push([q[0], q[1], j < tall ? 'flats' : 'cot'])); });
  todo.sort((p, q) => p[1] - q[1]); for (const [x, y, s] of todo) { const a = MINIS[s], up = a.length - 4; a.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') { g.fillStyle = PAL[q]; g.fillRect(x + i, y - up + j, 1, 1); } })); }
  c.style.cssText = `width:${gw * css}px;height:${gh * css}px;image-rendering:pixelated;display:block`; minis[k] = { sig, c }; return c;
}
// Which landskap is under a finger on the small map; the nearest one within 14 px
function miniHit(S, w, h, x, y) {
  const [gw, gh, css] = miniCells(w, h), { L, own } = ground(R.eraOf(S), S.pack + '/' + S.era, gw, gh), X = x / css, Y = y / css, far = 14 / css; let best = null, d = far * far;
  for (let j = Math.max(0, Math.floor(Y - far)); j < Math.min(gh, Y + far); j++) for (let i = Math.max(0, Math.floor(X - far)); i < Math.min(gw, X + far); i++) { const v = own[j * gw + i], e = v && (i + 0.5 - X) ** 2 + (j + 0.5 - Y) ** 2; if (v && e < d) { d = e; best = L[v - 1].id; } }
  return best;
}

R.map = {
  init(box) {
    el = box; cv = box.tagName === 'CANVAS' ? box : box.querySelector('canvas') || box.appendChild(can(1, 1));
    cv.style.display = 'block'; if (cv !== box) cv.style.width = cv.style.height = '100%';
    cx = cv.getContext('2d', { alpha: false }); scene = can(8, 8); sx = scene.getContext('2d');
    night = null; geo = cam = cur = goal = home = sel = prev = drag = vel = null; packKey = ''; show = {}; vw = vh = 0;
    R.map.resize(); thumb();
  },
  resize() {
    if (!el) return;
    const d = Math.min(4, window.devicePixelRatio || 1), w = Math.round(el.clientWidth * d), h = Math.round(el.clientHeight * d);
    if (!w || !h || (w === vw && h === vh && d === dpr)) return;
    if (cam) { cam.x += (w - vw) / 2 / cam.s; cam.y += (h - vh) / 2 / cam.s; if (d !== dpr) goal = goal || (sel ? cardView(sel) : (y => () => spot(cam.x, y, baseS()))(cam.y)); } // the top left corner stays put
    dpr = d; vw = cv.width = w; vh = cv.height = h; dirty = true; keep = null;
    const fb = document.getElementById('folkbtn'), q = fb && fb.getBoundingClientRect(), m = cv.getBoundingClientRect(); if (q && q.width && q.top < m.bottom && q.bottom > m.top) keep = [(q.left - m.left - 3) * d, (q.top - m.top - 3) * d, (q.width + 6) * d, (q.height + 9) * d]; // names and wishes stay clear of the page's round button
    if (sel && !drag && home) goal = cardView(sel);
  },
  draw(S, dt = 16) {
    if (!cx || !S) return;
    R.map.resize(); if (!vw) return;
    dt = Math.min(100, Math.max(0, dt)); t += dt;
    const k = (S.pack.id || S.pack) + '/' + S.era;
    if (k !== packKey) { build(R.eraOf ? R.eraOf(S) : (R.packs[S.pack] || S.pack).eras[S.era]); packKey = k; cam = null; dirty = true; }
    for (const b of Object.values(bubs)) if (b.age < BUB_MS) { b.age += dt; dirty = true; }
    if (night && night.S !== S) { if (night.S) night = null; else night.S = S; } // another reign never starts in the dark
    const fresh = S !== cur; if (fresh) { mob = {}; waves = [];  cur = S; show = {}; walk = []; bubs = {}; asked = null; askSig = ''; lookAt = -1; dirty = true; }
    links = S.links;
    easing = moveCam(dt); if (easing) dirty = true;
    if (follow(S, dt)) dirty = true;
    if (people(S, dt)) dirty = true;
    if (evening(dt)) dirty = true;
    if (street(S, dt, fresh)) dirty = true;
    if (helping(S, dt, fresh)) dirty = true;
    const sig = (S.asks || []).map(q => q.area + q.lever + q.choice + q.pop + q.left).join(); if (sig !== askSig) { askSig = sig; dirty = true; }
    const wv = Math.floor(t / 900); if (wv !== water) { water = wv; dirty = true; }
    const pv = prev ? Math.floor(t / 66) : -1; if (pv !== pulseAt) { pulseAt = pv; dirty = true; } // the glow breathes 15 times a second
    if (dirty) { dirty = false; render(S); }
    else { // a quiet frame: paint one more strip, the nearest first
      let best = -1; const at = cam.y / STRIP;
      for (let i = 0; i * STRIP < H; i++) if (!geo.strips[i] && (best < 0 || Math.abs(i + 0.5 - at) < Math.abs(best + 0.5 - at))) best = i;
      if (best >= 0) strip(best);
    }
  },
  // Small ones get at least a thumb's width; a near miss of the shore still counts
  hit(x, y) {
    if (!geo || !cam) return null;
    for (const id in bubs) if (inBox(bubs[id].box, x, y)) return id;
    if (flagAt && inBox(flagAt.box, x, y)) return flagAt.id;
    if (waves[0] && inBox(waves[0].box, x, y)) return waves[0].id;
    const k = dpr / cam.s, wx = (x * dpr - vw / 2) / cam.s + cam.x, wy = (y * dpr - vh / 2) / cam.s + cam.y, r = TAP / 2 * k;
    const who = (a, b) => { a = Math.floor(a); b = Math.floor(b); const v = a < 0 || b < 0 || a >= W || b >= H ? 0 : geo.own[b * W + a]; return v && v !== 200 ? geo.list[v - 1].id : null; };
    const by = geo.list.filter(o => o.n < 2300 && Math.abs(wx - o.cx) <= r && Math.abs(wy - o.cy) <= r);
    if (by.length === 1) return by[0].id;
    if (by.length) { const me = who(wx, wy); if (by.some(o => o.id === me)) return me; // two boxes overlap: the nearest shore or border wins
      for (let q = 1; q < r * 2; q++) for (let i = 0; i < 16; i++) { const id = who(wx + Math.cos(i * Math.PI / 8) * q, wy + Math.sin(i * Math.PI / 8) * q); if (by.some(o => o.id === id)) return id; } }
    const got = who(wx, wy); if (got) return got;
    for (const [id, n] of Object.entries(drawn)) if (!n.edge && x > n.box[0] && x < n.box[0] + n.box[2] && y > n.box[1] && y < n.box[1] + n.box[3]) return id; // a name out at sea
    for (const q of [4, 8, 12, 16, 20]) for (let i = 0; i < 12; i++) { const id = who(wx + Math.cos(i * Math.PI / 6) * q * k, wy + Math.sin(i * Math.PI / 6) * q * k); if (id) return id; }
    return null;
  },
  hitEdge(x, y) { for (const id in bubs) if (bubs[id].edge && inBox(bubs[id].box, x, y)) return id; return null; },
  select(id) {
    id = id || null; dirty = true; if (!id) prev = null;
    if (id === sel) return;
    if (id && cam) {
      if (!sel) { const s = goal ? baseS() : cam.s; home = { x: cam.x, top: cam.y - vh / 2 / cam.s, s }; } else if (!home) home = { x: cam.x, top: cam.y - vh / 2 / cam.s, s: baseS() };
      vel = null; sel = id; goal = cardView(id);
    } else if (cam && geo) { // back to where the thumb was
      const h = home || { x: cam.x, top: cam.y - vh / 2 / cam.s }, mx = cam.x, my = cam.y; sel = null; vel = null;
      goal = home ? () => spot(h.x, h.top + vh / 2 / baseS(), baseS()) : () => spot(mx, my, baseS());
    } else sel = id;
  },
  scrollTo(id, now) { if (!geo || !geo.area[id]) return; vel = home = null; goal = viewOf(id); if (now) { cam = goal(); goal = null; } dirty = true; },
  dusk(on) { if (on) { if (night && night.on) return; night = { on: true, f: night ? night.f : 0, age: 0, lit: {}, S: null, calm: still() }; } else if (night) night.on = false; dirty = true; },
  light(id, party) { if (!night || !night.on || night.lit[id] || geo && !geo.area[id]) return; night.lit[id] = { party, age: 0 }; dirty = true; },
  banner: () => flagAt && { id: flagAt.id, box: flagAt.box.slice(), edge: flagAt.edge },
  hitBanner: (x, y) => !!flagAt && inBox(flagAt.box, x, y),
  wave(id, pop) { if (waves.length > 3 || !geo || !geo.area[id] || !R.figure || !R.figure.cells(pop + 'Wave') || waves.some(w => w.id === id && w.pop === pop)) return; waves.push({ id, pop, age: 0, box: null }); dirty = true; },
  hitWave: (x, y) => waves[0] && inBox(waves[0].box, x, y) ? { area: waves[0].id, pop: waves[0].pop } : null,
  waved() { waves.shift(); dirty = true; },
  sides(on) { if (on !== undefined && !!on !== sides) { sides = !!on; dirty = true; } return sides; }, SIDES,
  silhouette, mini, miniHit, STEPS, stepOf,
  view(k) {
    k = k || null; if (k === view) return; const was = view; view = k; dirty = true; if (k) crowd = k; if (!cam || !geo || sel) return;
    if (k) { if (!was) back = { x: cam.x, top: cam.y - vh / 2 / cam.s }; vel = home = null; goal = most; }
    else if (back) { const b = back; back = null; vel = null; goal = () => spot(b.x, b.top + vh / 2 / baseS(), baseS()); }
  },
  showPreview(p) { prev = p && p.own ? p : null; /* a tax for the whole nation has no place of its own */dirty = true; },
  clearPreview() { prev = null; dirty = true; },
  merge(change, done) { if (done) done(); },
  busy: () => false,
  // for tests: houses that fit, and where things are on screen (css px)
  probe: () => ({ cam: { ...cam }, moving: !!(goal || vel || drag || easing), strips: geo.strips.filter(Boolean).length, names: drawn, night: night && { on: night.on, f: night.f, windows: night.windows || 0, lit: Object.fromEntries(Object.entries(night.lit).map(([id, l]) => [id, { ...l, pic: undefined }])) }, trend: Object.fromEntries(Object.entries(show).map(([id, v]) => [id, v.trend])), view, walk: walk.map(w => ({ ...w })), walkers, held: { ...held }, wave: waves[0] ? { ...waves[0] } : null, sides, mob: Object.fromEntries(Object.entries(mob).map(([id, q]) => [id, { ...q }])), tour: JSON.parse(JSON.stringify(tour)), wishes: Object.fromEntries(Object.entries(bubs).map(([id, b]) => [id, { box: b.box, edge: b.edge || null, age: b.age }])), areas: Object.fromEntries(geo.list.map(o => { place(o); const f = (v, c, s) => ((v - c) * cam.s + s / 2) / dpr;
    return [o.id, { sites: o.proj.map(q => [f(q[0], cam.x, vw), f(q[1], cam.y, vh)]), slots: o.slots.length, small: o.small, few: o.few, n: o.n, x: f(o.cx, cam.x, vw), y: f(o.cy, cam.y, vh), label: [f(o.label[0], cam.x, vw), f(o.label[1], cam.y, vh)], box: [f(o.box[0], cam.x, vw), f(o.box[1], cam.y, vh), f(o.box[2], cam.x, vw), f(o.box[3], cam.y, vh)] }]; })) }),
};
})();
