var R = globalThis.R = globalThis.R || {};
// Pixel icons, the top row (date, chest) and the bottom row (speeds, version, stamp).
(() => {
  const INK = { k: '#33261f', r: '#a63a2b', d: '#74251b', p: '#d98a75', c: '#f3e8d0', w: '#fffaf0', b: '#3f7396', n: '#26495f', l: '#8fb6cc', y: '#e3b341', o: '#a8771f', g: '#6b8f4e', t: '#9a6b42', u: '#6d472a', s: '#a99c88', v: '#a48db5', V: '#5c4a70', x: 'currentColor' };
  const G = {
    coin: '...oooo...|..oyyyyo..|.oywwyyyo.|oywyyyyyyo|oywyyooyyo|oyyyyooyyo|oyyyyyyyyo|.oyyyyyyo.|..oyyyyo..|...oooo...',
    heart: '.ddd...ddd.|drrrd.drrrd|drwrrdrrrrd|drwrrrrrrrd|drrrrrrrrrd|.drrrrrrrd.|..drrrrrd..|...drrrd...|....drd....|.....d.....',
    sack: '....uttu....|...uttttu...|....uuuu....|...uttttu...|..uttttttu..|.uttooootttu|.uttoyyottu.|uttoywyottu.|utttoyyottu.|uttttootttu.|.uttttttttu.|..uuuuuuuu..',
    care: '......dd......|.....drrd.....|....drrrrd....|...drrrrrrd...|..drrrrrrrrd..|.drrrrrrrrrrd.|..kwwwwwwwwk..|..kwrrwwrrwk..|..kwrrrrrrwk..|..kwwrrrrwwk..|..kwwwrrwwwk..|..kwwwwwwwwk..|..kkkkkkkkkk..',
    hammer: '...kkkkkk...|..ksssssskk.|..kswssssssk|..ksssssskk.|...kkkkkk...|....kttk....|....kttk....|....kttk....|....kttk....|....kttk....|....kttk....|....kkkk....',
    craneS: '.oooooooo.|.oyoyoyoyo|.oooooooo.|..yo...k..|..oy...k..|..yo..rrr.|..oy..rdr.|..yo......|.kkkk.....',
    craneB: '....yy..........|...oyyo.........|ooooooooooooooo.|oyoyoyoyoyoyoyo.|ooooooooooooooo.|kk.oyyo.....k...|kk.oyyo.....k...|...yooy.....k...|...oyyo...rrrrr.|...oyyo...rdrdr.|...yooy...rrrrr.|...oyyo...rdrdr.|...oyyo.........|...yooy.........|..kkkkkk........|.kkkkkkkk.......',
    chest: '..uuuuuuuuuu..|.utttttttttttu|uttttttttttttu|uuuuuuyyuuuuuu|uttttyooyttttu|uttttyooyttttu|utttttyyttttku|uttttttttttttu|uttttttttttttu|uuuuuuuuuuuuuu',
    crown: 'o....o....o|oo..oyo..oo|oyo.oyo.oyo|oyyoyyyoyyo|oyyyyyyyyyo|oyryybyyryo|oyyyyyyyyyo|ooooooooooo',
    house: '.....d.....|....drd.kk.|...drrrdkk.|..drrrrrdk.|.drrrrrrrd.|drrrrrrrrrd|.kwwwwwwwk.|.kwbbwuuwk.|.kwbbwuuwk.|.kwwwwuuwk.|.kkkkkkkkk.',
    glass: 'kkkkkkkkk|.kwwwwwk.|.kyyyyyk.|..kyyyk..|...kyk...|...kyk...|..kwywk..|.kwwywwk.|.kyyyyyk.|kkkkkkkkk',
    people: '..kkk...kkk..|.kpppk.knnnk.|.kpppk.kpppk.|..kkk...kkk..|.krrrk.kbbbk.|krrrrrkbbbbbk|krrrrrkbbbbbk|krrrrrkbbbbbk|.kkkkk.kkkkk.',
    source: 'kkkkkkkkk..|kwwwwwwkck.|kwbbbbwkcck|kwwwwwwkkkk|kwbbbbbbbwk|kwwwwwwwwwk|kwbbbbbbbwk|kwwwwwwwwwk|kwbbbbwrrwk|kwwwwwwrrwk|kkkkkkkkkkk',
    stamp: '.rrrrrrrrrrr.|rr.........rr|r...rrrrr...r|r..rr...rr..r|r.......rr..r|r.....rrr...r|r.....rr....r|r...........r|r.....rr....r|r.....rr....r|rr.........rr|.rrrrrrrrrrr.',
    check: '..........xx|.........xxx|........xxx.|.......xxx..|xx....xxx...|xxx..xxx....|.xxxxxx.....|..xxxx......|...xx.......',
    close: 'xx.....xx|xxx...xxx|.xxx.xxx.|..xxxxx..|...xxx...|..xxxxx..|.xxx.xxx.|xxx...xxx|xx.....xx',
    pause: 'xxx..xxx|xxx..xxx|xxx..xxx|xxx..xxx|xxx..xxx|xxx..xxx|xxx..xxx|xxx..xxx|xxx..xxx',
    play1: 'xx....|xxx...|xxxx..|xxxxx.|xxxxxx|xxxxx.|xxxx..|xxx...|xx....',
    up: '...x...|..xxx..|.xxxxx.|xxxxxxx', down: 'xxxxxxx|.xxxxx.|..xxx..|...x...', flat: 'xxxxxxx|xxxxxxx',
    border: 'kk.kk.kk.kk|ggggg.lllll|ggggg.lllll|gggg.llllll|gggg.llllll|ggggg.lllll|gggggg.llll|gggggg.llll|ggggg.lllll|kk.kk.kk.kk',
    era: 'kk.kkkkk.kk|krkrrrrrkrk|krrrrrrrrrk|kkkkkkkkkkk|kwwwwwwwwwk|kwkwkwkwkwk|kwwwwwwwwwk|kwkwkwkwkwk|kwwwwwwwwwk|kkkkkkkkkkk',
    sign: 'kkkkkkkkkkk|kwwwwwwwwwk|kwbbbbbbbwk|kwwwwwwwwwk|kwbbbbbwwwk|kkkkkkkkkkk|....ktk....|....ktk....|....ktk....|....ktk....',
    shield: 'kkkkkkkkkkk|kccccccccck|kccccccccck|kccccccccck|kccccccccck|kccccccccck|kccccccccck|.kccccccck.|.kccccccck.|..kccccck..|...kccck...|....kkk....',
    tower: '...rr...|..rrrd..|.rrrrdd.|wwwwwwss|wbwbwbss|wwwwwwss|.k.ww.k.|.k.ws.k.|..kwsk..|..kwsk..|.k.ws.k.|.k.ws.k.|k..ws..k',
    hall: '.....y........|....yyo.......|.....k........|....kkk.......|...kkkkk......|...wwwws......|...wyyws......|...wwwws......|.kkwyywskkkkk.|kkkwwwwskkkkkk|wwwwwwwswwwwws|wbwbwkwswbwbws|wwwwwkwswwwwws|wbwbwkwswbwbws|wwwwwkwswwwwws',
    ask: '.kkkkkkkkkk.|kwwwwwwwwwwk|kwwwwwwwwwwk|kwwwwwwwwwwk|kwkkwkkwkkwk|kwkkwkkwkkwk|kwwwwwwwwwwk|kwwwwwwwwwwk|.kkkwwkkkkk.|...kwwk.....|...kwk......|...kk.......',
    yes: '.kkkkkkkkkk.|kwwwwwwwwwwk|kwwwwwwwggwk|kwwwwwwgggwk|kwggwwgggwwk|kwggggggwwwk|kwwggggwwwwk|kwwwggwwwwwk|.kkkwwkkkkk.|...kwwk.....|...kwk......|...kk.......',
    bank: '.....kk.....|...kkwwkk...|.kkwwyywwkk.|kwwwwyywwwwk|kkkkkkkkkkkk|.kswk..kswk.|.kswk..kswk.|.kswk..kswk.|.kswk..kswk.|kkkkkkkkkkkk|kssssssssssk|kkkkkkkkkkkk',
    cup: '..oooooooo..|oooyyyyyyooo|o.oywyyyyo.o|o.oywyyyyo.o|oo.oyyyyo.oo|.oooyyyyooo.|...oyyyyo...|....oyyo....|.....oo.....|.....oo.....|...oooooo...|..oyyyyyyo..|..oooooooo..',
    link: '.kkkk......|k....k.....|k.kk.kkkkk.|k.k.k.k...k|k.kk.k.kk.k|k....k.k..k|.kkkkkkkk.k|.....k....k|......kkkk.',
  };
  G.play2 = G.play1.split('|').map(r => r + r).join('|');
  G.play3 = G.play1.split('|').map(r => r + r + r).join('|');
  G.crane = G.craneS;
  // The four faces: told apart by eyes, mouth and how dark they are, not by colour. 14 cells for the card, 12 cells (key + 16) for the map and small places.
  const face = (fill, base, marks) => base.map((r, y) => [...r].map((c, x) => { const m = (marks[y] || '')[x]; return m && m !== '.' ? m : c === 'F' ? fill : c; }).join('')).join('|');
  const BIG = ['....kkkkkk....', '..kkFFFFFFkk..', '.kFFFFFFFFFFk.', '.kFFFFFFFFFFk.', ...Array(6).fill('kFFFFFFFFFFFFk'), '.kFFFFFFFFFFk.', '.kFFFFFFFFFFk.', '..kkFFFFFFkk..', '....kkkkkk....'];
  const TINY = ['...kkkkkk...', '..kFFFFFFk..', '.kFFFFFFFFk.', ...Array(6).fill('kFFFFFFFFFFk'), '.kFFFFFFFFk.', '..kFFFFFFk..', '...kkkkkk...'];
  G.happy = face('y', BIG, { 4: '...k......k...', 5: '..k.k....k.k..', 8: '...kkkkkkkk...', 9: '...krrrrrrk...', 10: '....krrrrk....', 11: '.....kkkk.....' });
  G.calm = face('c', BIG, { 5: '...kk....kk...', 6: '...kk....kk...', 9: '....kkkkkk....' });
  G.grumpy = face('v', BIG, { 3: '..kk......kk..', 4: '...kkk..kkk...', 5: '.....k..k.....', 6: '...kk....kk...', 9: '.....kkkk.....', 10: '....k....k....', 11: '...k......k...' });
  G.sulk = face('V', BIG, { 5: '..www....www..', 6: '..l...........', 7: '.lll..........', 8: '.lll.wwww.....', 9: '....w....w....', 10: '...w......w...', 11: '...w......w...' });
  G.happy16 = face('y', TINY, { 3: '...k....k...', 4: '..k.k..k.k..', 6: '..kkkkkkkk..', 7: '..kwwwwwwk..', 8: '...krrrrk...', 9: '....kkkk....' });
  G.calm16 = face('c', TINY, { 4: '...k....k...', 5: '...k....k...', 8: '....kkkk....' });
  G.grumpy16 = face('v', TINY, { 2: '..k......k..', 3: '..kkk..kkk..', 4: '....k..k....', 5: '...kk..kk...', 7: '....kkkk....', 8: '...k....k...', 9: '...k....k...' });
  G.sulk16 = face('V', TINY, { 4: '..www..www..', 5: '...w....w...', 6: '........ll..', 7: '....www.ll..', 8: '...w...w....', 9: '...w...w....' });
  const memo = {};
  R.icon = (name, h) => {
    h = h || 20; if (h <= 16 && G[name + '16']) name += '16';
    if (!memo[name]) {
      const rows = G[name].split('|'), W = Math.max(...rows.map(r => r.length)), P = {};
      rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (c !== '.') P[c] = (P[c] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } });
      memo[name] = { W, H: rows.length, s: Object.keys(P).map(c => `<path fill="${INK[c]}" d="${P[c]}"/>`).join('') };
    }
    const m = memo[name];
    return `<svg class="ic ic-${name}" aria-hidden="true" width="${Math.round(h * m.W / m.H)}" height="${h}" viewBox="0 0 ${m.W} ${m.H}" shape-rendering="crispEdges">${m.s}</svg>`;
  };
  R.icon.cells = name => ({ rows: G[name].split('|'), ink: INK }); // the same drawing for a canvas (map.js)
  R.$ = (sel, el) => (el || document).querySelector(sel);
  R.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  R.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  R.signed = n => { n = Math.round(n); return n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '\u00b10'; };
  R.signed1 = n => { n = Math.round(n * 10) / 10; return n ? (n > 0 ? '+' : '\u2212') + Math.abs(n) : '\u00b10'; };
  // A ring that empties: f = the part still to go.
  R.ring = (f, r) => { const c = 2 * Math.PI * r, d = 2 * r + 6; return `<svg class="ring" viewBox="0 0 ${d} ${d}" aria-hidden="true"><circle cx="${d / 2}" cy="${d / 2}" r="${r}"/><circle class="on" cx="${d / 2}" cy="${d / 2}" r="${r}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}"/></svg>`; };
  const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } }; // only touch the page when something changed

  // Swipes on a panel, wherever they start: 'down' drags it along, 'left' and 'right' are told on release. el._slid keeps the click out.
  R.slide = (el, isOpen, done) => {
    let g = null;
    el.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY, d: 0, s: 0, way: '' }; el._slid = false; });
    addEventListener('pointermove', e => {
      if (!g || !isOpen()) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.way) { if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) g.way = 'side'; else if (dy > 10) g.way = 'down'; if (g.way) el._slid = true; }
      if (g.way === 'side') g.s = dx; else if (g.way === 'down') { g.d = Math.max(0, dy); el.style.transition = 'none'; el.style.transform = `translateY(${g.d}px)`; }
    });
    const up = e => { if (!g) return; const q = g; g = null; el.style.transition = el.style.transform = ''; if (q.way) setTimeout(() => { el._slid = false; }, 50); if (e.type !== 'pointerup') return; if (q.d > 60) done('down'); else if (Math.abs(q.s) > 45) done(q.s < 0 ? 'left' : 'right'); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };

  const SPEEDS = ['Pause', 'Slow', 'Normal', 'Fast'], IC = ['pause', 'play1', 'play2', 'play3'];
  let date, chest, trust, box, crown, house, btns, pv = null, level = null, seen = null, open = null, over = false, sure = 0, shut = false;

  function totals(S) {
    const B = R.budget, sum = f => S.areas.reduce((s, a) => s + B[f](a), 0);
    return { inc: B.income(S), care: sum('costOf'), works: sum('upkeep'), laws: B.lawCost(S), state: S.state, step: B.stateStep(S), interest: B.interest(S), net: B.net(S) };
  }
  // One small panel at a time under the top row: the chest (with the nation's tax) or the date (streak, new reign, version, open facts). A tap elsewhere closes it.
  function panel(p) { open = open === p ? null : p; sure = 0; level = seen = null; H.preview(null); R.game[open === box ? 'hold' : 'free']('purse'); for (const q of [box, crown]) { q.classList.toggle('on', q === open); q.setAttribute('aria-hidden', q !== open); } }
  // The chest is running dry: { months, why } from the budget, asked once for every state of the chest; and the open laws that would bring coins, the best first
  let dry = null, dryKey = '';
  function warn(S) {
    const k = [S.year, S.month, Math.round(S.coins), S.tax, S.bill && S.bill.law, R.budget.net(S).toFixed(1)].join(); if (k === dryKey) return dry; dryKey = k;
    return dry = !S.over && R.budget.forecast ? R.budget.forecast(S) : null;
  }
  const HELP = S => R.laws.open(S).map(x => ({ ...x, coins: R.laws.coins(S, x.law, x.to) })).filter(x => x.coins > 0.5 && !R.laws.why(S, x.law, x.to)).sort((a, b) => b.coins - a.coins).slice(0, 2);
  const mark = (w, h) => w === 'strike' ? R.house.pic('fist', h) : w === 'gavel' ? R.lawArt('gavel', h) : R.icon(w, h);
  const crownOf = (t, h) => R.trustCrown(t < 20 ? 0 : t < 35 ? 1 : t < 60 ? 2 : t < 80 ? 3 : 4, h);
  const H = R.hud = {
    crown: crownOf,
    init() {
      R.openFacts.n = R.openFacts().length; // counted once: proof only comes with a new build
      R.$('#hud').innerHTML = '<button id="date" aria-label="Date"></button><button id="trust"></button><button id="chest"></button><div id="purse" class="drop" aria-hidden="true"></div><div id="reign" class="drop" aria-hidden="true"></div>';
      R.$('#bar').innerHTML = SPEEDS.map((n, i) => `<button class="spd" data-i="${i}" aria-label="${n}">${R.icon(IC[i], 20)}</button>`).join('') + '<button id="folkbtn" class="go2" aria-label="People"></button><button id="housebtn" class="go2" aria-label="The house"></button>';
      date = R.$('#date'); chest = R.$('#chest'); box = R.$('#purse'); trust = R.$('#trust'); crown = R.$('#reign'); house = R.$('#housebtn'); btns = [...document.querySelectorAll('.spd')];
      R.$('#folkbtn').innerHTML = R.figure('workHead', 28) + R.figure('farmHead', 28); R.$('#folkbtn').onclick = () => R.folk.open(R.game.S);
      for (const b of [trust, house]) b.addEventListener('click', () => { if (open) panel(open); if (b === trust && R.house.isOpen()) R.house.why(); else R.house.open(b === trust ? 'why' : 'laws'); }); // the crown also says why it moves
      btns.forEach((b, i) => b.addEventListener('click', () => over ? i === 0 && R.game.restart() : R.game.speed(i)));
      chest.addEventListener('click', () => panel(box)); date.addEventListener('click', () => panel(crown));
      box.addEventListener('click', e => { // the nation's tax: pick a level, see who feels it, then the check
        const b = e.target.closest('button'), S = R.game.S; if (!b) return;
        if (b.dataset.law) { panel(box); return R.house.open('law:' + b.dataset.law); }
        if (b.dataset.t) { const t = +b.dataset.t; level = level === t || !R.can(S, null, 'tax', t).ok ? null : t; seen = level === null ? null : R.preview(S, null, 'tax', level); H.preview(seen); }
        else if (level !== null) { const x = R.pull(S, null, 'tax', level); panel(box); if (x.events.length) R.game.say(x.events); R.game.save(); }
      });
      crown.addEventListener('click', e => { // the crown first, then yes or no
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'ver') R.event.changes(); else if (b.id === 'stamp') R.event.facts(R.openFacts()); else if (b.className === 'fresh') { sure = Date.now(); H.draw(R.game.S); } else if (Date.now() - sure > 700) { // the second half of a double tap must not end a reign
          panel(crown); if (b.className === 'ok go') R.game.renew(); }
      });
      document.addEventListener('pointerdown', e => { shut = !!open && !e.target.closest('#hud'); if (shut) panel(open); });
    },
    draw(S) {
      put(date, `<b>${R.MONTHS[S.month - 1]}</b><span>${S.year}${R.openFacts.n ? R.icon('stamp', 13) : ''}</span>`);
      const n = Math.round(R.budget.net(S)), coins = Math.trunc(S.coins) || 0, minus = v => (v < 0 ? '\u2212' : '') + Math.abs(v), dir = n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
      const f = warn(S), extra = (v, c) => Math.abs(v) >= 0.05 ? `<i class="pv ${c}">${R.signed1(v)}</i>` : '';
      put(chest, `${R.icon('chest', 26)}<span class="num${coins < 0 ? ' down' : ''}">${minus(coins)}${pv ? extra(-pv.cost, 'cost') : f ? `<i class="dry">${R.icon('glass', 13)}${f.months}${mark(f.why, 14)}</i>` : ''}</span>` +
        `<span class="net ${dir}"><span>${R.icon(dir, 7)}${Math.abs(n)}</span>${pv ? extra(pv.perMonth, pv.perMonth > 0 ? 'up' : 'down') : ''}</span>`);
      chest.classList.toggle('dry0', !!f); const lab = `Chest: ${coins} coins, ${n} a month${f ? `, empty in ${f.months} months` : ''}`; if (chest._l !== lab) chest.setAttribute('aria-label', chest._l = lab);
      const tr = Math.round(S.trust), wk = [S.year, S.month, S.gov, S.coins < 0].join(); if (wk !== H.wk) { H.wk = wk; H.aim = S.gov.length ? R.gov.worth(S, S.gov).trust : S.trust; }
      const d = H.aim - S.trust, badge = R.house.fresh() ? '<i class="news0"></i>' : ''; put(trust, `${crownOf(S.trust, 28)}<b class="${S.trust < 35 ? 'down' : ''}">${tr}</b>${Math.abs(d) < 1.5 ? '' : `<span class="${d > 0 ? 'up' : 'down'}">${R.icon(d > 0 ? 'up' : 'down', 7)}</span>`}${badge}`); if (trust._l !== tr) trust.setAttribute('aria-label', 'Trust ' + (trust._l = tr));
      const B = S.bill; put(house, R.icon('hall', 30) + (B ? R.ring((B.step + Math.min(1, B.p)) / 3, 23) : '') + badge);
      if (open === box) {
        const t = totals(S), row = (i, v, x) => `<div${f && (f.why === i || f.why === 'strike' && i === 'sack') ? ' class="worst"' : ''}>${i === 'gavel' ? R.lawArt('gavel', 24) : R.icon(i, 22)}${x || ''}<b class="${v < 0 ? 'down' : v ? 'up' : ''}">${R.signed1(v)}</b></div>`;
        put(box, row('sack', t.inc) + row('care', -t.care) + row('crane', -t.works) + row('gavel', -t.laws) + row('crown', -t.state, `<i class="jan">${R.icon('era', 14)}${R.signed1(-t.step)}</i>`) + (t.interest > 0 ? row('bank', -t.interest) : '') + row('coin', t.net) + (f ? HELP(S).map(x => { const l = R.LAWS.find(l => l.id === x.law); return `<button class="save0" data-law="${x.law}" aria-label="${R.esc(l.name)}: ${R.esc(l.steps[x.to].name)}, ${R.signed1(x.coins)}">${R.lawIcon(x.law, 30)}<span>${R.esc(l.name)}<em>${R.esc(l.steps[x.to].name)}</em></span>${R.icon('coin', 18)}<b class="up">${R.signed1(x.coins)}</b></button>`; }).join('') : '') + `<div class="nat" role="group" aria-label="Tax"><span class="lev${S.taxWait ? ' wait' : ''}">${R.icon('sack', 26)}<span class="r">${S.taxWait ? R.ring(S.taxWait / R.TUNE.cooldown, 19) : ''}</span></span>${[-1, 0, 1].map(v => `<button data-t="${v}" class="${S.tax === v ? 'in' : ''}${level === v ? ' pre' : ''}" aria-label="Tax ${['low', 'normal', 'high'][v + 1]}" aria-pressed="${S.tax === v || level === v}" ${S.taxWait || (S.tax !== v && !R.can(S, null, 'tax', v).ok) ? 'disabled' : ''}>${R.icon('coin', 16).repeat(v + 2)}</button>`).join('')}</div>` +
          (seen ? `<div class="felt" role="img" aria-label="Who feels it">${R.pops.KEYS.map(k => { const x = R.folk.pull(seen.pops[k]); return `<span class="${x ? '' : 'off'}" data-pop="${k}">${R.folk.head(k, 26)}${x}</span>`; }).join('')}</div><button class="ok go" aria-label="Confirm">${R.icon('check', 22)}</button>` : ''));
      } else if (open === crown) put(crown, sure ? `<button class="ok go" aria-label="Yes, new reign">${R.icon('check', 20)}</button><button class="x" aria-label="No">${R.icon('close', 18)}</button>` :
        `<div class="best" role="img" aria-label="Streak ${S.streak}, best ${S.best}, ever ${Math.max(S.best, R.save.best())}"><span>${R.icon('heart', 16)}${S.streak ? R.ring(S.streakLeft / (S.streakMax || 1), 17) : ''}</span><b>${S.streak}</b><span>${R.icon('cup', 22)}</span><b>${Math.max(S.best, R.save.best())}</b></div>` +
        `<div class="three"><button class="fresh" aria-label="New reign">${R.icon('crown', 26)}</button><button id="stamp" class="${R.openFacts.n ? 'on' : ''}" aria-label="Unchecked facts">${R.icon('stamp', 28)}</button><button id="ver" aria-label="What's new">b${R.changes[0].b}</button></div>`);
    },
    speed(i) { btns.forEach((b, k) => { b.classList.toggle('in', k === i); b.setAttribute('aria-pressed', k === i); }); },
    // After the last month the first button becomes "new game"; the short wait keeps a thumb on pause from restarting.
    end(on) {
      over = on; for (const b of document.querySelectorAll('.go2')) b.disabled = on; trust.disabled = on;
      btns.forEach((b, i) => { b.disabled = on; if (on) { b.classList.remove('in'); b.setAttribute('aria-pressed', false); } if (!i) { b.innerHTML = R.icon(on ? 'crown' : 'pause', on ? 24 : 20); b.setAttribute('aria-label', on ? 'New game' : 'Pause'); b.classList.toggle('new', on); } });
      if (on) setTimeout(() => { if (over) btns[0].disabled = false; }, 1200);
    },
    shut: () => shut, // this touch closed a panel, so it does nothing else
    preview(p) { pv = p || null; },
    shake() { chest.classList.remove('shake'); void chest.offsetWidth; chest.classList.add('shake'); },
  };
})();
