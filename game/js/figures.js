var R = globalThis.R = globalThis.R || {};
// The eight kinds of people. R.figure(kind, h) -> svg string, h css px high; R.figure(kind + 'Head', h) -> only the head.
//   Kinds: farm, hand, work, desk, staff, shop, home, old. R.figure.cells(name) -> { rows, ink } for a canvas; kind + 'Tiny' is the walker on the map (two steps: Tiny, Tiny2).
// Told apart by hat, hair and what they hold, never by colour alone. Everyone has the same height, the same face and the same
// friendly look. The clothes are plain on purpose: they claim nothing about what people wore.
(() => {
  const INK = { k: '#33261f', f: '#f2c9a0', q: '#e39f80', m: '#a4503c', w: '#fffaf0', c: '#f3e8d0', r: '#b5432f', d: '#84291d', y: '#e9bd4b', o: '#b07f22', b: '#4a80a5', n: '#2c4f6b', l: '#9cc3d8',
    g: '#6b8f4e', L: '#93b573', G: '#466a3a', t: '#a8744a', u: '#6d472a', s: '#b3ab9c', S: '#857d70', v: '#8a6fa0', V: '#5c4a70', j: '#e0d8c8', a: '#d9a050', e: '#4d3020' };
  const lay = (base, marks) => base.map((r, y) => [...r].map((c, x) => { const m = (marks[y] || '')[x]; return m && m !== '.' ? (m === '_' ? '.' : m) : c; }).join(''));
  const none = '.'.repeat(16);
  const FACE = [none, none, none, none, none, none, '...kffffffffk...', '...kffffffffk...', '...kfkffffkfk...', '...kfkffffkfk...', '...kqffffffqk...', '...kfffmmfffk...', '....kffffffk....', '.....kkkkkk.....'];
  const HEAD = {
    farm: ['....kkkkkkkk....', '...kyyyyyyyyk...', '...kywyyyyyok...', '...krrrrrrrrk...', '.kkkyyyyyyyykkk.', 'kyyyyyyyyyyyyyyk', 'kkkkkkkkkkkkkkkk', '..kt........tk..', '..kt........tk..', '..ku........uk..', '..kt........tk..', '..ku........uk..', '..krk......krk..', '...k........k...'],
    hand: ['......kkkk......', '.....kccwck.....', '....kkcccckk....', '...kgLggggggk...', '..kgLggggggGGk..', '..kGcGcGcGcGck..', '..kkkkkkkkkkkk..', '................', '................', '....u......u....', '....uu....uu....', '....uuummuuu....', '....kuuuuuuk....'],
    work: ['................', '....kkkkkkk.....', '...kblbbbbbkk...', '..kblbbbbbbbbk..', '..kbbbbbbbbbbkk.', '..kkkkkkkkkbbbbk', '.kkaaaaafffkkkk.', 'kaaa........k...', 'kaak............', 'kaak............', '.kak............', '..k.............'],
    desk: ['................', '.....kkkkkkk....', '....kuuuuuuuk...', '...kuutuuuuuk...', '...kuuuuuuuuk...', '...kuuuuuffuk...', '...kuufffffuk...', '....nnnffnnn....', '....wkwnnwkw....', '....wkwffwkw....', '....nnnffnnn....'],
    staff: ['................', '....kkkkkkkk....', '...kwwwwwwwwk...', '...kwwrwwrwwk...', '...kwwrrrrwwk...', '...kjjjrrjjjk...', '...keeeeeeeek...', '....e......e....', '................'],
    shop: ['......kkkk......', '.....kdrddk.....', '.....kddddk.....', '....kkkkkkkk....', '...kddrdddddk...', '..kdddddddddrk..', '..kdddffffdddk..', '..kdd......ddk..', '..kd........dk..', '..kd........dk..', '...k........k...'],
    home: ['................', '.....kkkkkk.....', '...kkaaaaaakk...', '..kaaaaaaaaaak..', '..kvvvvvvvvvvk..', '.kaaaaaaaaaaaak.', '.kaaaffffffaaak.', '.kaa........aak.', '.kaa........aak.', '.kaa........aak.', '.kaa........aak.', '.kaa........aak.', '.kaak......kaak.', '..kkk......kkk..'],
    old: ['................', '................', '.....kkkkkk.....', '....kffffffk....', '...kfwwfffffk...', '...kffffffffk...', '..kj........jk..', '.kjj.jj..jj.jjk.', '.kjj........jjk.', '..kj........jk..', '................', '....jjjmmjjj....', '....kjjjjjjk....'],
  };
  // body: t top, p legs, shoes u; 20 wide, so that hands have room for what they hold
  const BODY = ['.....kkTTTTTTkk.....', '....kTTTTTTTTTTk....', '....kTkTTTTTTkTk....', '....kTkTTTTTTkTk....', '....kTkTTTTTTkTk....', '....kfkTTTTTTkfk....', '.....kkPPPPPPkk.....', '......kPPkkPPk......', '......kPPkkPPk......', '......kPPkkPPk......', '.....kuuukkuuuk.....', '.....kkkkkkkkkk.....'];
  const SKIRT = { 5: '.......PPPPPP.......', 6: '.....kPPPPPPPPk.....', 7: '.....kPPPPPPPPk.....', 8: '.....kkkkkkkkkk.....', 9: '......kffkkffk......' };
  const DO = {
    farm: ['g', 't', { ...SKIRT }, { 12: '................y...', 13: '...............yoy.y', 14: '................yoyo', 15: '...............yoyo.', 16: '................oGo.', 17: '................GoG.', 18: '...............kGG..', 19: '...............fG...', 20: '................Gk..' }],
    hand: ['r', 'n', { 0: '.......dd.dd........', 5: '.......kkkokk.......' }, { 11: '................kkk.', 12: '...............ktkkk', 13: '...............ktssk', 14: '...............ktssk', 15: '...............ktkkk', 16: '...............ktk..', 17: '...............ktk..', 18: '...............ktk..', 19: '..............kftk..', 20: '...............ktk..', 21: '...............ktk..', 22: '...............ktk..', 23: '...............ktk..', 24: '................k...' }],
    work: ['c', 'b', { 1: '.......b....b.......', 2: '.......bbbbbb.......', 3: '.......bnnnnb.......', 4: '.......bbbbbb.......', 5: '.......bbbbbb.......' }, { 12: '...............k.k..', 13: '..............kskskk', 14: '..............ksssk.', 15: '...............ksk..', 16: '...............ksk..', 17: '...............ksk..', 18: '...............ksk..', 19: '..............kfsk..', 20: '...............kk...' }],
    desk: ['n', 'S', { 0: '........wffw........', 1: '.........ww.........', 3: '..........l.........', 5: '..........l.........' }, { 15: '...............kkkkk', 16: '..............kwwwwk', 17: '..............kwSSwk', 18: '..............kwwwwk', 19: '..............ffSSwk', 20: '..............kwwwwk', 21: '..............kkkkkk' }],
    staff: ['l', 'n', { 0: '........ffff........', 1: '.........ff.........', 3: '..........wwb.......' }, { 15: '..............kkkkkk', 16: '..............kGgggk', 17: '..............kGyygk', 18: '..............kGgggk', 19: '..............kfgggk', 20: '..............kwwwwk', 21: '..............kkkkkk' }],
    shop: ['v', 'V', { ...SKIRT, 1: '........w..w........', 2: '........wwww........', 3: '.......wwwwww.......', 4: '.......wwwwww.......', 5: '.......wjjjjw.......', 6: '.......wwwwww.......', 7: '.......wwwwww.......' }, { 14: '...............G.rr.', 15: '..............Ggrrrk', 16: '..............kkkkkk', 17: '..............kaaaok', 18: '..............kaaaok', 19: '..............ffaaok', 20: '..............kaaaok', 21: '..............kkkkkk' }],
    home: ['r', 'b', { 0: '........ffff........', 1: '.........ff.........', 3: '.......dd...........' }, { 14: '..............kkkkk.', 15: '.............kuuuuuk', 16: '.............kuufffk', 17: '.............kfkfkfk', 18: '.............kffmffk', 19: '..............kkkkk.', 20: '.............kyyyyyk', 21: '.............kyyyyyk', 22: '..............knknk.', 23: '..............knknk.', 24: '..............kukuk.', 25: '..............kkkkk.' }],
    old: ['t', 'S', { 1: '.........cc.........', 2: '.........uu.........', 3: '.........uu.........', 4: '.........uu.........' }, { 17: '..............kkkk..', 18: '..............kuuuk.', 19: '..............kfkuk.', 20: '...............kuk..', 21: '...............kuk..', 22: '...............kuk..', 23: '...............kuk..', 24: '...............kuk..', 25: '...............kkk..' }],
  };
  // 5 x 8 walkers, with a dark rim 7 x 9: the hat still tells who it is
  const WALK = { farm: ['..y..', 'yyyyy', '.fff.', '.ggg.', '.ggg.', '.ttt.'], hand: ['..c..', '.GGG.', '.fff.', '.rrr.', '.rrr.', '.nnn.'], work: ['.bbb.', '.bbbb', 'afff.', '.ccc.', '.bbb.', '.bbb.'], desk: ['.uuu.', '.uuu.', '.fff.', '.nnn.', '.nnnw', '.SSS.'],
    staff: ['.www.', '.wrw.', '.fff.', '.lll.', '.lllG', '.nnn.'], shop: ['..d..', '.ddd.', '.fff.', '.vvv.', '.wwwa', '.VVV.'], home: ['.aaa.', 'aaaaa', 'afffa', '.rrr.', '.rwr.', '.bbb.'], old: ['.fff.', 'jfffj', '.jjj.', '.ttt.', '.tttu', '.SSSu'] };
  const rim = rows => { const at = (x, y) => (rows[y] || '')[x] || '.', o = []; for (let y = -1; y < rows.length; y++) { let l = ''; for (let x = -1; x <= 5; x++) l += at(x, y) !== '.' ? at(x, y) : [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some(c => c !== '.') ? 'k' : '.'; o.push(l); } return o; };
  const G = {}, memo = {};
  for (const k in HEAD) {
    const head = lay(FACE, HEAD[k]), [t, p, on, hold] = DO[k], body = lay(BODY, on).map(r => r.replace(/T/g, t).replace(/P/g, p));
    G[k + 'Head'] = head;
    G[k] = lay([...head.map(r => '..' + r + '..'), ...body], hold);
    G[k + 'Tiny'] = [...rim(WALK[k]), '..k.k..', '..k.k..']; G[k + 'Tiny2'] = [...rim(WALK[k]), '...k...', '...k...'];
  }
  // Same paths as R.icon: one per colour
  R.figure = (name, h) => {
    const rows = G[name]; if (!rows) return ''; h = h || 40;
    if (!memo[name]) { const P = {}; rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (c !== '.') P[c] = (P[c] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } }); memo[name] = Object.keys(P).map(c => `<path fill="${INK[c]}" d="${P[c]}"/>`).join(''); }
    const w = rows[0].length;
    return `<svg class="fig fig-${name}" aria-hidden="true" width="${Math.round(h * w / rows.length)}" height="${h}" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges">${memo[name]}</svg>`;
  };
  R.figure.kinds = Object.keys(HEAD);
  R.figure.cells = name => G[name] && { rows: G[name], ink: INK };
})();
