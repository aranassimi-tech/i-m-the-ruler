var R = globalThis.R = globalThis.R || {};
// Pictures for laws and government, in the style and colours of figures.js (load that one first). All return an svg string, h css px high.
//   R.lawIcon(id, h)               week, pension, school, care, homes, land, child, share, trade
//   R.building(kind, h, going)     homes, school, clinic; going = true while it is being built
//   R.trustCrown(n, h)             0 broken, 1 worn, 2 plain, 3 with stones, 4 shining
//   R.partySign(id, h)             p1 ... p5; anything else is the "?" sign. Same board, same ink: only the plain shape differs, and it means nothing
//   R.lawDots(from, to, h)         three dots for steps 0-2: a ring where the law began, gold where it is; h = 10 or 15
//   R.handIcon(kind, h)            teach, move, home, listen; 'open' = the small open hand. Drawn on 16 cells: use h = 16, 32 or 48 for sharp pixels
//   R.lawArt(name, h)              ribbon (a pledge), gavel (a reading)
//   R.lawArt.cells(name)           { rows, ink } for a canvas; names: law-week, homes, homes-going, crown0, p1, p0 (the "?"), ribbon, gavel
(() => {
  const G = {}, memo = {};
  // A small drawing board: every picture is laid out in cells and gets the same dark rim round its outside
  const draw = (name, w, h, f, rim = true) => {
    const a = Array.from({ length: h }, () => Array(w).fill('.'));
    const p = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) a[y][x] = c; };
    const box = (x, y, bw, bh, c) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) p(x + i, y + j, c); };
    const disc = (cx, cy, r, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) p(x, y, c); };
    const rows = (x, y, l) => l.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') p(x + i, y + j, c === '_' ? '.' : c); }));
    f({ a, p, box, disc, rows });
    if (rim) { const b = a.map(r => r.slice()), full = (x, y) => (b[y] || [])[x] && b[y][x] !== '.'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (b[y][x] === '.' && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) a[y][x] = 'k'; }
    G[name] = a.map(r => r.join(''));
  };
  // ---- the nine laws, 18 x 18 ----
  draw('law-week', 18, 18, ({ box, disc, p }) => { // a wall clock
    disc(9, 9, 8, 'o'); disc(9, 9, 7.2, 'y'); disc(9, 9, 5.8, 'w');
    for (const [x, y] of [[8, 4], [9, 4], [8, 13], [9, 13], [4, 8], [4, 9], [13, 8], [13, 9]]) p(x, y, 'S');
    box(8, 5, 2, 5, 'k'); box(9, 8, 4, 2, 'k'); box(8, 8, 2, 2, 'r');
  });
  draw('law-pension', 18, 18, ({ rows, disc, box }) => { // a cane and a coin
    rows(1, 1, ['.tttt..', 'ttuutt.', 'tu..ut.', 'tt..tt.', '....tu.', '....tu.', '....tu.', '....tu.', '....tu.', '....tu.', '....tu.', '....tu.', '....tu.', '....tu.', '....SS.', '....SS.']);
    disc(12.5, 11.5, 4.7, 'o'); disc(12.5, 11.5, 3.7, 'y'); box(12, 9, 1, 5, 'o'); box(10, 9, 1, 2, 'w');
  });
  draw('law-school', 18, 18, ({ rows }) => { // an open book
    rows(1, 3, ['.wwwww....wwwww.', 'wwwwwww..wwwwwww', 'wSSSSwwkkwwSSSSw', 'wwwwwwwkkwwwwwww', 'wSSSSwwkkwwSSSSw', 'wwwwwwwkkwwwwwww', 'wSSSwwwkkwwSSSww', 'wwwwwwwkkwwwwwww', 'wwwwwwjkkjwwwwww', 'gjjjjjjkkjjjjjjg', 'ggggggggggggggGG', 'GGGGGGG..GGGGGGG']);
  });
  draw('law-care', 18, 18, ({ box, rows }) => { // a doctor's bag
    rows(5, 2, ['.uuuuuu.', 'uu....uu', 'uu....uu']);
    box(2, 5, 14, 2, 't'); box(1, 7, 16, 9, 't'); box(1, 14, 16, 2, 'u'); box(2, 6, 14, 1, 'u'); box(8, 5, 2, 2, 'y'); box(2, 8, 1, 4, 'a');
    box(5, 8, 8, 6, 'w'); rows(6, 8, ['rr..rr', 'rrrrrr', 'rrrrrd', '.rrrd.', '..rd..']);
  });
  draw('law-homes', 18, 18, ({ rows }) => { // a key whose bow is a house
    rows(1, 1, ['....yy.......', '...yyyy......', '..yyyyyy.....', '.yyykkyyo....', 'yyykkkkyyo...', '.yykkkkyo....', '.yykkkkyo....', '.yyyyyyyyo...', '.oooooyyyyo..', '......oyyyyo.', '.......oyyyyo', '........oyyyyo', '.......yyoyyyyo', '........yy.oyyy', '........o.yy.oo', '..........yo...']);
  });
  draw('law-land', 18, 18, ({ disc, box, rows, p }) => { // a sprout over furrows
    rows(3, 1, ['.gg.......gg', 'gLLg....gLLg', 'gLLgg..ggLLg', '.gLLg..gLLg.', '..ggGggGgg..', '....gGGg....', '.....GG.....', '.....GG.....', '.....GG.....']);
    box(3, 10, 12, 2, 't'); box(2, 12, 14, 2, 'u'); box(1, 14, 16, 2, 't'); box(1, 16, 16, 1, 'u');
    for (const [x, y] of [[4, 11], [8, 11], [12, 11], [3, 15], [7, 15], [11, 15], [15, 15]]) box(x, y, 2, 1, 'a');
  });
  draw('law-child', 18, 18, ({ disc, box, p }) => { // a teddy bear
    disc(4, 4.5, 2.9, 't'); disc(14, 4.5, 2.9, 't'); disc(4, 4.5, 1.4, 'f'); disc(14, 4.5, 1.4, 'f');
    disc(9, 9.5, 7.2, 't'); disc(9, 12.4, 3.4, 'f'); box(5, 7, 2, 2, 'k'); box(11, 7, 2, 2, 'k'); box(8, 10, 2, 2, 'k'); p(6, 12, 'k'); p(11, 12, 'k'); box(7, 13, 4, 1, 'k');
  });
  draw('law-share', 18, 18, ({ box }) => { // a small pile and a tall one
    const pile = (x, y, n) => { for (let i = 0; i < n; i++) { box(x, y - i * 3, 7, 2, 'y'); box(x + 5, y - i * 3, 2, 2, 'o'); box(x + 1, y - i * 3, 1, 1, 'w'); box(x, y - i * 3 - 1, 7, 1, 'k'); } };
    pile(1, 15, 2); pile(10, 15, 5); 
  });
  draw('law-trade', 18, 18, ({ rows, box }) => { // a crate, one arrow out and one in
    rows(1, 0, ['..........', '....g.....', '....gg....', 'gggggGg...', 'ggggggG...', '....GG....', '....G.....']);
    rows(9, 1, ['...b....', '..bb....', '.bbbbbbb', 'bbbnnnnn', '..bn....', '...n....']);
    box(2, 9, 14, 8, 'a'); box(2, 9, 14, 1, 't'); box(2, 12, 14, 1, 'u'); box(2, 16, 14, 1, 't'); box(4, 9, 1, 8, 'u'); box(13, 9, 1, 8, 'u');
  });
  // ---- buildings, 22 x 22 ----
  const win = (box, x, y, w = 2, h = 2) => { box(x, y, w, h, 'n'); box(x, y, 1, 1, 'l'); };
  const HOUSE = {
    homes: ({ box }) => { // three floors with balconies
      box(14, 1, 2, 3, 'd'); box(3, 3, 16, 3, 'd'); box(4, 2, 14, 1, 'r'); box(4, 6, 14, 15, 'a'); box(16, 6, 2, 15, 'o');
      for (const y of [7, 12]) { for (const x of [5, 14]) win(box, x, y, 2, 3); win(box, 9, y, 4, 3); box(8, y + 3, 6, 1, 'w'); }
      win(box, 5, 17, 2, 3); win(box, 14, 17, 2, 3); box(9, 17, 4, 4, 'u'); box(12, 19, 1, 1, 'y'); box(8, 16, 6, 1, 'w');
    },
    school: ({ box, p }) => { // a long house with a bell in its gable
      box(10, 1, 2, 1, 'r'); box(9, 2, 4, 1, 'r'); box(8, 3, 6, 4, 'w'); box(9, 4, 4, 3, 'k'); box(10, 4, 2, 1, 'y'); box(9, 5, 4, 1, 'y'); box(10, 6, 2, 1, 'o');
      box(3, 7, 16, 2, 'd'); box(2, 9, 18, 2, 'd'); box(3, 8, 16, 1, 'r');
      box(2, 11, 18, 10, 'r'); box(2, 11, 1, 10, 'w'); box(19, 11, 1, 10, 'w'); box(2, 20, 18, 1, 'S');
      for (const x of [4, 15]) { box(x - 0, 13, 4, 5, 'w'); win(box, x, 13, 1, 4); box(x + 0, 13, 3, 4, 'n'); box(x, 13, 1, 2, 'l'); box(x + 1, 13, 1, 4, 'w'); }
      box(9, 13, 4, 7, 'w'); box(10, 14, 2, 6, 'G'); box(8, 20, 6, 1, 's');
    },
    clinic: ({ box, rows }) => { // white, low wings and a heart over the door
      box(6, 2, 10, 1, 's'); box(6, 3, 10, 18, 'w'); box(14, 3, 2, 18, 'j'); box(1, 10, 5, 11, 'w'); box(16, 10, 5, 11, 'j'); box(1, 9, 5, 1, 's'); box(16, 9, 5, 1, 's');
      rows(8, 4, ['rr..rr', 'rrrrrr', 'rrrrrd', '.rrrd.', '..rd..']);
      win(box, 2, 12, 3, 2); win(box, 2, 16, 3, 2); win(box, 17, 12, 3, 2); win(box, 17, 16, 3, 2); box(7, 11, 8, 1, 'S'); win(box, 8, 13, 2, 2); win(box, 12, 13, 2, 2); box(9, 16, 4, 5, 'b'); box(11, 16, 1, 5, 'n'); box(8, 15, 6, 1, 'g');
      box(1, 20, 5, 1, 'g'); box(16, 20, 5, 1, 'g');
    },
  };
  const LOAD = { homes: ['..r..', '.rrr.', 'ddddd'], school: ['..y..', '.yyy.', 'yyyyy', '..o..'], clinic: ['rr.rr', 'rrrrr', '.rrr.', '..r..'] }; // a roof, a bell, a heart
  for (const k in HOUSE) {
    draw(k, 22, 22, HOUSE[k]);
    draw(k + '-going', 22, 22, t => { // the ground floor stands; poles and planks above, and on the hook the thing that tells which one it is
      HOUSE[k](t); const { a, box } = t; for (let y = 0; y < 13; y++) for (let x = 0; x < 22; x++) a[y][x] = '.';
      for (let x = 1; x < 21; x++) if (a[13][x] !== '.') a[13][x] = 'a';
      for (const x of [1, 7, 13]) box(x, 6, 1, 15, 'y'); box(1, 9, 13, 1, 'o'); box(1, 13, 13, 1, 'o');
      box(18, 1, 2, 20, 'y'); for (let y = 2; y < 21; y += 2) box(18, y, 2, 1, 'o'); box(7, 1, 14, 2, 'y'); for (let x = 8; x < 20; x += 2) box(x, 2, 1, 1, 'o'); box(10, 3, 1, 2, 'k'); t.rows(8, 4, LOAD[k]);
    });
  }
  // ---- the trust crown, 20 x 16: points break off, then stones and light come ----
  const CROWN = ['.........yy.........', '.........yy.........', '..yy....yyyy....yy..', '..yy....yyyy....yy..', '..yyy..yyyyyy..yyy..', '..yyyy.yyyyyy.yyyy..', '..yyyyyyyyyyyyyyyo..', '..ywyyyyyyyyyyyyyo..', '...yyyyyyyyyyyyoo...', '...oooooooooooooo...', '...yyyyyyyyyyyyyo...', '...oooooooooooooo...'];
  const crown = (n, more) => draw('crown' + n, 20, 17, t => { t.rows(0, 3, CROWN); more(t); });
  crown(0, ({ a, box, p }) => { box(15, 5, 3, 5, '.'); box(9, 3, 2, 3, '.'); box(8, 5, 2, 1, '.'); // points gone, a crack right through, no shine
    for (const [x, y] of [[12, 8], [12, 9], [11, 10], [12, 11], [13, 12], [12, 13], [12, 14]]) p(x, y, 'k'); for (const r of a) r.forEach((c, x) => { if (c === 'y' || c === 'w') r[x] = 's'; if (c === 'o') r[x] = 'S'; }); });
  crown(1, ({ a, box, p }) => { box(15, 5, 3, 3, '.'); box(2, 5, 1, 1, '.'); for (const r of a) r.forEach((c, x) => { if (c === 'y') r[x] = 'a'; if (c === 'o') r[x] = 't'; if (c === 'w') r[x] = 'a'; }); for (const [x, y] of [[12, 9], [13, 10], [12, 11]]) p(x, y, 'k'); }); // one point gone, dull
  crown(2, () => {});
  const stones = ({ box }) => { box(9, 8, 2, 3, 'r'); box(9, 8, 1, 1, 'q'); box(5, 9, 2, 2, 'b'); box(13, 9, 2, 2, 'b'); box(2, 4, 2, 1, 'w'); box(16, 4, 2, 1, 'w'); };
  crown(3, stones);
  crown(4, t => { stones(t); t.box(9, 2, 2, 2, 'w'); for (let x = 4; x < 16; x += 3) t.box(x, 13, 2, 1, 'w'); });
  G.crown4 = G.crown4.map((r, y) => [...r].map((c, x) => c === '.' && [[4, 0], [4, 1], [5, 2], [15, 0], [15, 1], [14, 2], [0, 3], [1, 4], [19, 3], [18, 4], [0, 9], [19, 9], [0, 10], [19, 10]].some(q => q[0] === x && q[1] === y) ? 'o' : c).join(''));
  // ---- the four helping hands, 16 x 16, and the open hand ----
  draw('hand-teach', 16, 16, ({ box, p }) => { // a blackboard on its legs
    box(3, 12, 2, 3, 'u'); box(11, 12, 2, 3, 'u'); box(1, 1, 14, 11, 'a'); box(1, 11, 14, 1, 't'); box(2, 2, 12, 9, 'G');
    for (const [x, y] of [[4, 4], [5, 3], [6, 4], [4, 5], [6, 5], [4, 6], [5, 5], [6, 6]]) p(x, y, 'w'); box(8, 4, 4, 1, 'w'); box(8, 6, 3, 1, 'w'); box(4, 8, 8, 1, 'w'); box(11, 11, 2, 1, 'w');
  });
  draw('hand-move', 16, 16, ({ box, rows }) => { // a packed bag, and off
    box(4, 1, 5, 1, 'u'); box(4, 2, 1, 2, 'u'); box(8, 2, 1, 2, 'u'); box(1, 4, 12, 9, 't'); box(1, 11, 12, 2, 'u'); box(3, 4, 1, 9, 'y'); box(10, 4, 1, 9, 'y'); box(1, 5, 2, 1, 'a');
    box(6, 6, 9, 6, 'k'); rows(6, 6, ['.....g...', '.....gg..', 'gLLLLLgg.', 'gggggggg.', '.....Gg..', '.....G...']);
  });
  draw('hand-home', 16, 16, ({ box, rows }) => { // a red house with its door and a heart
    box(11, 1, 2, 4, 'd'); rows(1, 1, ['......SS......', '.....SSSS.....', '....SSSSSS....', '...SSSSSSSS...', '..SSSSSSSSSS..', '.SSSSSSSSSSSS.', 'SSSSSSSSSSSSSS']); box(2, 8, 12, 7, 'r'); box(2, 8, 1, 7, 'w'); box(13, 8, 1, 7, 'w'); box(2, 8, 12, 1, 'd');
    box(4, 10, 3, 3, 'w'); box(4, 10, 2, 2, 'y'); box(9, 10, 3, 5, 'w'); box(10, 11, 2, 4, 'u'); rows(6, 3, ['w.w', 'www', '.w.']);
  });
  draw('hand-listen', 16, 16, ({ rows, box }) => { // an ear, and a voice that reaches it
    rows(5, 1, ['...ffff...', '..ffffff..', '.ffkkkkff.', '.fkffffkff', '.fkfkkffkf', '.ffkffkfkf', '.fffkfkfff', '..ffkkfff.', '..fkfffq..', '..ffkffq..', '...fffq...', '...fffq...', '....qq....']); box(2, 4, 1, 1, 'b'); box(1, 5, 1, 5, 'b'); box(2, 10, 1, 1, 'b');
  });
  draw('hand-open', 11, 11, ({ rows }) => rows(1, 1, ['..f.f....', '..f.f.f..', 'f.f.f.f..', 'f.fffff..', 'f.fffff.f', 'ffffffff.', '.ffffff..', '..ffff...', '..qqqq...'])); // a small open hand
  // ---- pledge, reading, party signs ----
  draw('ribbon', 18, 18, ({ disc, box, rows }) => { rows(3, 9, ['vvvv....vvvv', 'vvvv....vvvv', 'vvvVV..VVvvv', 'vvvV....Vvvv', 'vvvV....Vvvv', 'vvvV....Vvvv', 'vv.V....V.vv', 'v..........v']); disc(9, 6.6, 5.8, 'V'); disc(9, 6.6, 4.9, 'v'); disc(9, 6.6, 3.7, 'w'); rows(6, 5, ['.....G', 'G...GG', 'GG.GG.', '.GGG..', '..G...']); });
  draw('gavel', 18, 18, ({ rows, box }) => { rows(1, 1, ['.....yy.......', '....tyyt......', '...tttyyt.....', '..ttattyyt....', '.yytttatttu...', 'yyyytttttuu...', '.oyyyttttu....', '..oyyyttuttt..', '...oyyuu.ttt..', '....oou...ttt.', '...........ttt', '............tttu', '.............ttu']); box(1, 14, 10, 1, 'a'); box(1, 15, 10, 2, 'u'); });
  const board = (name, l) => draw(name, 18, 18, ({ box, rows }) => { box(2, 1, 14, 16, 'c'); box(1, 2, 16, 14, 'c'); box(2, 15, 14, 2, 'j'); box(1, 14, 16, 2, 'j'); rows(3, 3, l); });
  board('p0', ['...uuuuuu...', '..uuuuuuuu..', '..uuu..uuu..', '..uuu..uuu..', '.......uuu..', '......uuu...', '.....uuu....', '.....uuu....', '............', '.....uuu....', '.....uuu....']);
  board('p1', ['...uuuuuu...', '..uuuuuuuu..', '.uuuuuuuuuu.', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', '.uuuuuuuuuu.', '..uuuuuuuu..', '...uuuuuu...']); // disc
  board('p2', ['.....uu.....', '.....uu.....', '....uuuu....', '....uuuu....', '...uuuuuu...', '...uuuuuu...', '..uuuuuuuu..', '..uuuuuuuu..', '.uuuuuuuuuu.', '.uuuuuuuuuu.', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu']); // triangle
  board('p3', ['uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuu......uuu', 'uuu......uuu', 'uuu......uuu', 'uuu......uuu', 'uuu......uuu', 'uuu......uuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu']); // open square
  board('p4', ['............', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', '............', '............', '............', '............', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', 'uuuuuuuuuuuu', '............']); // two bars
  board('p5', ['.....uu.....', '....uuuu....', '...uuuuuu...', '..uuu..uuu..', '.uuu....uuu.', 'uuu......uuu', 'uuu......uuu', '.uuu....uuu.', '..uuu..uuu..', '...uuuuuu...', '....uuuu....', '.....uu.....']); // open diamond

  const cells = name => G[name] && { rows: G[name], ink: R.figure.cells('farm').ink };
  const svg = (name, h = 24) => {
    const c = cells(name); if (!c) return ''; const W = c.rows[0].length, H = c.rows.length;
    if (!memo[name]) { const P = {}; c.rows.forEach((r, y) => { for (let x = 0; x < W;) { const q = r[x]; let n = 1; while (r[x + n] === q) n++; if (q !== '.') P[q] = (P[q] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } }); memo[name] = Object.keys(P).map(q => `<path fill="${c.ink[q]}" d="${P[q]}"/>`).join(''); }
    return `<svg class="art art-${name}" aria-hidden="true" width="${Math.round(h * W / H)}" height="${h}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${memo[name]}</svg>`;
  };
  R.lawArt = svg; R.lawArt.cells = cells; R.lawArt.names = Object.keys(G);
  R.lawIcon = (id, h) => svg('law-' + id, h);
  R.handIcon = (k, h) => svg('hand-' + k, h);
  R.building = (kind, h, going) => svg(kind + (going ? '-going' : ''), h);
  R.trustCrown = (n, h) => svg('crown' + Math.max(0, Math.min(4, n | 0)), h);
  // A law's three steps: a ring where it began, filled where it is, a speck for the rest. 17 x 5 cells: h = 10 or 15 for sharp pixels
  const RING = ['.eee.', 'e...e', 'e...e', 'e...e', '.eee.'], FULL = ['.yyy.', 'yyyyo', 'yyyyo', 'yyyoo', '.ooo.'], BOTH = ['.eee.', 'eyyye', 'eyyoe', 'eyooe', '.eee.'], SPECK = ['.....', '..s..', '.sss.', '..s..', '.....'];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) draw('dots' + a + b, 17, 5, t => { for (let i = 0; i < 3; i++) t.rows(i * 6, 0, i === a && i === b ? BOTH : i === a ? RING : i === b ? FULL : SPECK); }, false);
  R.lawDots = (from, to, h = 10) => svg('dots' + [from, to].map(n => Math.max(0, Math.min(2, n | 0))).join(''), h);
  R.partySign = (id, h) => svg(/^p[1-5]$/.test(id) ? id : 'p0', h);
})();
