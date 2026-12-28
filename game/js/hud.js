var R = globalThis.R = globalThis.R || {};
// Pixel icons, the top row (date, chest) and the bottom row (speeds, version, stamp).
(() => {
  const INK = { k: '#33261f', r: '#a63a2b', d: '#74251b', p: '#d98a75', c: '#f3e8d0', w: '#fffaf0', b: '#3f7396', n: '#26495f', l: '#8fb6cc', y: '#e3b341', o: '#a8771f', g: '#6b8f4e', t: '#9a6b42', u: '#6d472a', s: '#a99c88', x: 'currentColor' };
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
    link: '.kkkk......|k....k.....|k.kk.kkkkk.|k.k.k.k...k|k.kk.k.kk.k|k....k.k..k|.kkkkkkkk.k|.....k....k|......kkkk.',
  };
  G.play2 = G.play1.split('|').map(r => r + r).join('|');
  G.play3 = G.play1.split('|').map(r => r + r + r).join('|');
  const memo = {};
  R.icon = (name, h) => {
    if (!memo[name]) {
      const rows = G[name].split('|'), W = Math.max(...rows.map(r => r.length)), P = {};
      rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (c !== '.') P[c] = (P[c] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } });
      memo[name] = { W, H: rows.length, s: Object.keys(P).map(c => `<path fill="${INK[c]}" d="${P[c]}"/>`).join('') };
    }
    const m = memo[name]; h = h || 20;
    return `<svg class="ic ic-${name}" aria-hidden="true" width="${Math.round(h * m.W / m.H)}" height="${h}" viewBox="0 0 ${m.W} ${m.H}" shape-rendering="crispEdges">${m.s}</svg>`;
  };
  R.$ = (sel, el) => (el || document).querySelector(sel);
  R.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  R.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  R.signed = n => { n = Math.round(n); return n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '\u00b10'; };
  const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } }; // only touch the page when something changed

  const SPEEDS = ['Pause', 'Slow', 'Normal', 'Fast'], IC = ['pause', 'play1', 'play2', 'play3'];
  let date, chest, box, btns, pv = null, open = false, over = false;

  function totals(S) {
    const inc = Math.round(R.budget.income(S)), out = Math.round(R.budget.spend(S)), state = Math.round(R.TUNE.stateCost || 0);
    return { inc, state, care: out - state, net: inc - out };
  }
  const H = R.hud = {
    init() {
      R.$('#hud').innerHTML = '<div id="date"></div><button id="chest"></button><div id="purse" aria-hidden="true"></div>';
      R.$('#bar').innerHTML = SPEEDS.map((n, i) => `<button class="spd" data-i="${i}" aria-label="${n}">${R.icon(IC[i], 20)}</button>`).join('') +
        `<div id="corner"><button id="ver" aria-label="What's new"></button><button id="stamp" aria-label="Unchecked facts">${R.icon('stamp', 30)}</button></div>`;
      date = R.$('#date'); chest = R.$('#chest'); box = R.$('#purse'); btns = [...document.querySelectorAll('.spd')];
      R.$('#stamp').classList.toggle('on', R.openFacts().length > 0);
      R.$('#ver').textContent = 'b' + R.changes[0].b;
      btns.forEach((b, i) => b.addEventListener('click', () => over ? i === 0 && R.game.restart() : R.game.speed(i)));
      chest.addEventListener('click', () => { open = !open; box.classList.toggle('on', open); box.setAttribute('aria-hidden', !open); });
      document.addEventListener('pointerdown', e => { if (open && !e.target.closest('#hud')) { open = false; box.classList.remove('on'); box.setAttribute('aria-hidden', true); } });
      R.$('#ver').addEventListener('click', () => R.event.changes());
      R.$('#stamp').addEventListener('click', () => R.event.facts(R.openFacts()));
    },
    draw(S) {
      put(date, `<b>${R.MONTHS[S.month - 1]}</b> ${S.year}`);
      const t = totals(S), n = t.net, dir = n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
      const extra = (v, c) => v ? `<i class="pv ${c}">${R.signed(v)}</i>` : '';
      put(chest, `${R.icon('chest', 26)}<span class="num">${Math.floor(S.coins)}${pv ? extra(-pv.cost, 'cost') : ''}</span>` +
        `<span class="net ${dir}">${R.icon(dir, 7)}${Math.abs(n)}${pv ? extra(pv.perMonth, pv.perMonth > 0 ? 'up' : 'down') : ''}</span>`);
      const lab = `Chest: ${Math.floor(S.coins)} coins, ${n} a month`; if (chest._l !== lab) chest.setAttribute('aria-label', chest._l = lab);
      if (open) put(box, [['sack', t.inc], ['care', -t.care], ['crown', -t.state], ['coin', n]].map(([i, v]) => `<div>${R.icon(i, 22)}<b class="${v < 0 ? 'down' : 'up'}">${R.signed(v)}</b></div>`).join(''));
    },
    speed(i) { btns.forEach((b, k) => { b.classList.toggle('in', k === i); b.setAttribute('aria-pressed', k === i); }); },
    // After the last month the first button becomes "new game"; the short wait keeps a thumb on pause from restarting.
    end(on) {
      over = on;
      btns.forEach((b, i) => { b.disabled = on; if (on) { b.classList.remove('in'); b.setAttribute('aria-pressed', false); } if (!i) { b.innerHTML = R.icon(on ? 'crown' : 'pause', on ? 24 : 20); b.setAttribute('aria-label', on ? 'New game' : 'Pause'); b.classList.toggle('new', on); } });
      if (on) setTimeout(() => { if (over) btns[0].disabled = false; }, 1200);
    },
    preview(p) { pv = p || null; },
    shake() { chest.classList.remove('shake'); void chest.offsetWidth; chest.classList.add('shake'); },
  };
})();
