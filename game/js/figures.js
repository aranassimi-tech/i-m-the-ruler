var R = globalThis.R = globalThis.R || {};
// The eight kinds of people. R.figure(kind, h) -> svg string, h css px high; R.figure(kind + 'Head', h) -> only the head.
//   Kinds: farm, hand, work, desk, staff, shop, home, old. R.figure.cells(name) -> { rows, ink } for a canvas; kind + 'Tiny' is the walker on the map (two steps: Tiny, Tiny2).
//   R.figure.moose(h) -> the moose, breathing, one blink every seven seconds; h = 48, 60 or 72 for sharp pixels. Still frames: moose, mooseBreath, mooseBlink; parts: mooseBody, mooseHeadUp, mooseLids
//   + 'Loyal' (a gold ribbon) or 'Angry' (a red scarf) after a kind or kind + 'Tiny' / 'Tiny2': the same figure wearing it. R.figure.wears(pop) -> 'Loyal', 'Angry' or ''.
//   kind + 'Wave' / 'Wave2': the arm up, two steps (five cells wider on the left).
// Told apart by hat, hair and what they hold, never by colour alone. Everyone has the same height, the same face and the same
// friendly look. The clothes are plain on purpose: they claim nothing about what people wore.
(() => {
  const INK = { k: '#33261f', f: '#f2c9a0', q: '#e39f80', m: '#a4503c', w: '#fffaf0', c: '#f3e8d0', r: '#b5432f', d: '#84291d', y: '#e9bd4b', o: '#b07f22', b: '#4a80a5', n: '#2c4f6b', l: '#9cc3d8',
    g: '#6b8f4e', L: '#93b573', G: '#466a3a', t: '#a8744a', u: '#6d472a', s: '#b3ab9c', S: '#857d70', v: '#8a6fa0', V: '#5c4a70', j: '#e0d8c8', a: '#d9a050', e: '#4d3020', R: '#d63d2a' };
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
  // What they wear when they have turned: a rosette with two tails on the chest, or a scarf round the neck with one end hanging. Told apart by shape, not only by colour
  const RIB = { 14: '......kkkk..........', 15: '.....kyyyyk.........', 16: '.....kywwyk.........', 17: '.....kywwok.........', 18: '.....kkyokk.........', 19: '.....kykkok.........', 20: '.....kyk.kok........', 21: '......k...k.........' },
    SCARF = { 13: '.....kkkkkkkkkk.....', 14: '....kRRRRRRRRRRk....', 15: '....krRRRRRRRRrk....', 16: '.....kkRRrkkkkk.....', 17: '......kRRrk.........', 18: '......kRRrk.........', 19: '......kRRrk.........', 20: '......kRkrk.........', 21: '.......k.k..........' };
  const RIBT = { 4: 'kyyk...', 5: 'kyok...', 6: 'kyk....' }, SCARFT = { 3: '.k...k.', 4: 'kRRRRRk', 5: 'kRRk...', 6: 'kRRk...', 7: '.kk....' };
  for (const k in HEAD) {
    G[k + 'Loyal'] = lay(G[k], RIB); G[k + 'Angry'] = lay(G[k], SCARF);
    for (const v of ['Tiny', 'Tiny2']) { G[k + v + 'Loyal'] = lay(G[k + v], RIBT); G[k + v + 'Angry'] = lay(G[k + v], SCARFT); }
    // Waving: the left arm leaves the side and goes up, well clear of the widest hat
    const t = DO[k][0], ARM = [{ 5: '.k.k.k', 6: 'kfkfkfk', 7: 'kfkfkfk', 8: 'kfffffk', 9: '.kfffk', 10: '..kfk', 11: '.kTTk', 12: '.kTTk', 13: '..kTTk', 14: '..kTTTTkkk', 15: '...kTTTTTTT', 16: '....kkkkkTT' }, { 6: '.kkk.k', 7: 'kffkkfk', 8: '.kkfffk', 9: 'kfffffk', 10: '.kkffk', 11: '..kTTk', 12: '.kTTk', 13: '..kTTk', 14: '..kTTTTkkk', 15: '...kTTTTTTT', 16: '....kkkkkTT' }];
    ARM.forEach((m, i) => { const w = {}; for (const y in m) w[y] = m[y].replace(/T/g, t); G[k + 'Wave' + (i ? 2 : '')] = lay(G[k].map((r, y) => '.....' + (y > 14 && y < 20 ? '......' + r.slice(6) : r)), w); });
  }
  // The moose: seen from the front, 36 x 36 cells, so 72 px is sharp. Half of him is drawn, the other half is its mirror. He wears nothing
  const HEADM = ['..k..k..k.........', '.kak.kak.kk.......', '.kakkkakkaak......', '.kaakkaaaaaak.....', '.kaaaaaaaaaak.....', '.kjaaaaaaaaaak....', '..kjaaaaaaaaak....', '..kkjjaaaaaaak....', '....kkjjaaaaakkkkk', '......kkkaaaakuttt', '...kkkk..kkaakuttt', '..kuuttkkk.kkutttt', '..kkuqqttukkuttttt', '....kkuuutkutttttt', '......kkkkkutttttt', '..........kutttttt', '..........kuuuuutt', '..........kkkkkkkt', '..........kwwkkwtt', '..........kuuuuutt', '...........kuuuttt', '...........kuttttt', '...........kuttttt', '...........ktttttt', '..........ktjjjjjj', '..........kjjjjjjj', '.........kjjjeejjj', '.........kjjjeejjj', '.........kjjjjjjjj', '.........kjjjkkkkk', '..........kjjjjjjj', '...........kkjjjjj', '.............kkkkk'], BODYM = ['..........kkkkkkkk', '.......kkkuuuuuuuu', '.....kkuuuuuuuuuuu', '....kuuuuuuuuueeee', '...kuuuuuuuuueeeee', '..kuuuuuuuuuueeeee', '..kuuuuuuuuuuueeee', '.kuuuuuuuuuuuueeee', '.kuuuuuuuuuuuuuuee'];
  const both = l => l.map(r => r + [...r].reverse().join('')), HM = both(HEADM), BM = both(BODYM), empty = '.'.repeat(36), LID = { 17: '..........kuuuuutt', 18: '..........kuuuuutt', 19: '..........kkkkkkkt' };
  const over = (lo, hi) => lo.map((r, y) => [...r].map((c, x) => hi[y][x] !== '.' ? hi[y][x] : c).join('')), padTo = (l, top) => [...Array(top).fill(empty), ...l, ...Array(36).fill(empty)].slice(0, 36);
  const shut = both(HEADM.map((r, y) => LID[y] || r)), lids = shut.map((r, y) => LID[y] ? r : empty);
  G.mooseBody = padTo(BM, 27); G.mooseHeadUp = padTo(HM, 1); G.mooseLids = padTo(lids, 1);
  G.moose = over(G.mooseBody, G.mooseHeadUp); G.mooseBlink = over(G.moose, G.mooseLids); G.mooseBreath = over(padTo([...BM, BM[8]], 26), padTo(HM, 0));
  // Same paths as R.icon: one per colour
  R.figure = (name, h) => {
    const rows = G[name]; if (!rows) return ''; h = h || 40;
    if (!memo[name]) { const P = {}; rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (c !== '.') P[c] = (P[c] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } }); memo[name] = Object.keys(P).map(c => `<path fill="${INK[c]}" d="${P[c]}"/>`).join(''); }
    const w = rows[0].length;
    return `<svg class="fig fig-${name}" aria-hidden="true" width="${Math.round(h * w / rows.length)}" height="${h}" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges">${memo[name]}</svg>`;
  };
  // He breathes, slowly, and blinks once every seven seconds. Still for those who asked for less motion
  R.figure.moose = (h = 72) => { const part = n => R.figure(n, h).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    return `<svg class="fig moose" aria-hidden="true" width="${h}" height="${h}" viewBox="0 0 36 36" shape-rendering="crispEdges"><style>@media (prefers-reduced-motion:no-preference){.moose .mb{animation:mooseb 3.5s steps(1) infinite}.moose .mh{animation:mooseb 3.5s steps(1) .25s infinite}.moose .ml{animation:moosel 7s steps(1) infinite}}.moose .ml{opacity:0}@keyframes mooseb{0%{transform:none}45%{transform:translateY(-1px)}90%{transform:none}}@keyframes moosel{0%{opacity:0}62%{opacity:1}65%{opacity:0}}</style><g class="mb">${part('mooseBody')}<path fill="${INK.u}" d="M2 36h32v1h-32z"/></g><g class="mh">${part('mooseHeadUp')}<g class="ml">${part('mooseLids')}</g></g></svg>`; };
  R.figure.kinds = Object.keys(HEAD);
  R.figure.wears = p => { const l = p && p.loyal || 0, a = p && p.angry || 0; return a >= 1 / 3 && a >= l ? 'Angry' : l >= 1 / 3 ? 'Loyal' : ''; };
  R.figure.cells = name => G[name] && { rows: G[name], ink: INK };
})();
