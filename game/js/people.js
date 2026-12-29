var R = globalThis.R = globalThis.R || {};
// The people on screen: a tile per kind, one kind up close, and the People screen for the whole country.
// Figures and faces first, numbers small, never a head count. The landskap card (sheet.js) uses the tiles and the close-up too.
(() => {
  const nameOf = k => R.POPS.find(p => p.id === k).name, pct = x => Math.round(x * 100) + '%';
  const put = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  // One walker per 3 in 100: the crowd is the bar
  const crowd = (k, share, h, at, max = 12) => { const H = R.handrow, n = Math.max(1, Math.min(max, Math.round(share * 33))); return `<span class="crowd">${H && H.on() && at ? H.crowd(at.S, at.a, k, n, h) : R.figure(k + 'Tiny', h).repeat(n)}</span>`; };
  const trend = t => t ? `<span class="tr ${t > 0 ? 'grow' : 'fall'}">${R.icon(t > 0 ? 'up' : 'down', 8)}</span>` : '';
  // What a kind HAS is a gold bar with a mark; what it FEELS is a face. Reasons are named, arrows only say that something rises or falls in time
  const gauge = '<svg class="ic ic-gauge" aria-hidden="true" width="20" height="16" viewBox="0 0 10 8" shape-rendering="crispEdges"><path fill="#33261f" d="M0 2h10v4h-10zM6 0h2v8h-2z"/><path fill="#e3b341" d="M1 3h4v2h-4z"/></svg>';
  const FEEL = { up: v => v < 0 ? 'Used to more' : 'Better off', glass: 'Hope', ask: 'Memory', chest: () => R.game.S.coins < 0 ? 'Debt' : 'Hoarding' }, HAVE = { coin: 'Pay', sack: 'Tax', house: v => v < 0 ? 'Crowded' : 'Room', heart: 'Laws', crane: 'Buildings' };
  const word = (T, x) => typeof T[x.icon] === 'function' ? T[x.icon](x.points) : T[x.icon] || '', some = l => l.filter(x => !x.base && Math.round(x.points)).sort((x, y) => Math.abs(y.points) - Math.abs(x.points));
  const reasons = l => some(l).map(x => `<span>${x.icon === 'up' ? gauge : R.icon(x.icon, 16)}<em>${word(FEEL, x)}</em><b class="${x.points < 0 ? 'down' : 'up'}">${R.signed(x.points)}</b></span>`).join('');
  const pieces = l => some(l).map(x => `<span><em>${word(HAVE, x)}</em><b class="${x.icon === 'coin' ? '' : x.points < 0 ? 'down' : 'up'}">${x.icon === 'coin' ? Math.round(x.points) : R.signed(x.points)}</b></span>`).join('');
  const want = (q, h) => q.lever === 'hand' ? R.handIcon(q.choice, h) : q.lever === 'project' ? R.building(q.choice, h) : R.icon('sack', h); // what a wish is for
  // How a choice moves the living of a kind: one arrow, two when it is felt a lot
  const pull = p => { const d = p ? p.to - p.from : 0; return Math.abs(d) < 0.3 ? '' : `<span class="pull ${d > 0 ? 'up' : 'down'}">${R.icon(d > 0 ? 'up' : 'down', 7).repeat(Math.abs(d) > 2.5 ? 2 : 1)}</span>`; };

  // Loyal ones wear a ribbon, angry ones a scarf, and a small hand is on those who have one (handrow.js)
  const worn = p => R.handrow ? R.handrow.wear(p) : '', handed = p => R.handrow ? R.handrow.small(p) : '';

  // Everything the close-up shows, for one landskap or (a = null) for all of Sweden
  // What the land and its laws pay, and what the tax of today takes or gives, each on its own
  const parted = (S, a, k) => { const P = R.pops, t = R.POPRULES.tax, d = R.budget.rate(S, a) - 1, x = (d > 0 ? t.high : t.low)[k] * Math.abs(d) / t.full; return P.parts(S, a, k).flatMap(y => y.icon === 'coin' ? [{ ...y, points: y.points - x }, { icon: 'sack', points: x }] : [y]); };
  function facts(S, a, k) {
    const P = R.pops;
    if (a) { const m = P.moves(S, a, k), p = a.pops[k]; return { share: P.share(a, k), living: p.living, used: p.used, face: p.face, trend: P.trend(a, k), parts: parted(S, a, k), why: P.why(S, a, k), work: m.work, out: m.out, open: open(a.id) }; }
    const n = P.nation(S, k), sum = f => { const o = {}; for (const b of S.areas) for (const x of f(b)) { const y = o[x.icon] = o[x.icon] || { ...x, points: 0 }; y.points += x.points * b.pops[k].n; } const t = S.areas.reduce((s, b) => s + b.pops[k].n, 0); return Object.values(o).map(x => ({ ...x, points: x.points / t })); };
    const net = {}; for (const b of S.areas) for (const w of P.moves(S, b, k).work) net[w.to] = (net[w.to] || 0) + w.dir * b.pops[k].n;
    const work = Object.entries(net).filter(x => x[1]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 2).map(([to, v]) => ({ to, dir: Math.sign(v) }));
    const l = n.line, was = l.at(-2) ?? n.start, d = n.share - was;
    return { share: n.share, start: n.start, line: l, living: n.living, used: n.used, face: n.face, trend: d > 0.002 ? 1 : d < -0.002 ? -1 : 0, parts: sum(b => parted(S, b, k)), why: sum(b => P.why(S, b, k)), work, home: [...S.areas].sort((x, y) => P.share(y, k) - P.share(x, k)).slice(0, 2).map(b => b.id), open: S.areas.some(b => open(b.id)) };
  }
  const open = id => { const d = R.eraOf(R.game.S).areas.find(a => a.id === id); return !d || !d.mix || !R.isChecked(d.mix.fact); };
  const stamp = on => on ? `<i class="un">${R.icon('stamp', 13)}</i>` : '';

  // From the start until now, with the start as a dashed line
  function line(f, W, H) {
    const l = [...f.line, f.share], lo = Math.min(...l) - 0.004, hi = Math.max(...l) + 0.004, X = i => (4 + (W - 10) * i / Math.max(26, l.length - 1)).toFixed(1), Y = v => (H - 4 - (H - 8) * (v - lo) / (hi - lo)).toFixed(1);
    return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="base" d="M4 ${Y(f.start)}H${W - 4}"/><path class="line" d="M${l.map((v, i) => X(i) + ' ' + Y(v)).join('L')}"/><circle cx="${X(l.length - 1)}" cy="${Y(f.share)}" r="3"/></svg>`;
  }

  // ---- the People screen ----
  let el, S, on = false, one = null;
  const F = R.folk = {
    want, pull, nameOf, reasons,
    head: (k, h) => R.figure(k + 'Head', h),
    // The eight tiles of one landskap; pv = the pops of a preview, wish = what is asked for here
    tiles(s, a, pv, wish) {
      const un = open(a.id);
      return R.pops.KEYS.map(k => { const f = R.pops.share(a, k), t = R.pops.trend(a, k), face = R.pops.face(a, k), q = wish && wish.pop === k;
        return `<button class="pop f-${face}" data-pop="${k}" aria-label="${R.esc(nameOf(k))}, ${pct(f)}, ${face}${t ? t > 0 ? ', growing' : ', shrinking' : ''}${q ? ', wishes' : ''}">${stamp(un)}<span class="who">${R.figure(k + worn(a.pops[k]), 74)}</span>${handed(a.pops[k])}<span class="mug">${R.icon(face, 28)}</span>${pv ? pull(pv[k]) : ''}<em>${R.esc(nameOf(k))}</em><span class="bar"><u style="width:${Math.min(100, Math.max(5, f * 280)).toFixed(0)}%"></u></span>${trend(t)}${q ? `<span class="say">${want(wish, 19)}</span>` : ''}</button>`; }).join('');
    },
    // One kind up close, in one landskap or in all of Sweden
    close(s, a, k) {
      const f = facts(s, a, k), P = R.pops, w = v => Math.max(2, Math.min(98, v)).toFixed(1);
      const work = f.work.map(x => `<button class="way" data-pop="${x.to}" aria-label="${x.dir > 0 ? 'Become' : 'Once'} ${R.esc(nameOf(x.to))}"><small>${x.dir > 0 ? 'Become' : 'Once'}</small>${F.head(x.to, 30)}</button>`).join('');
      const land = (f.out || f.home).map(id => `<button class="way land" data-area="${id}" aria-label="${f.out ? 'Move to' : 'Most in'} ${R.esc(R.area(s, id).name)}"><small>${f.out ? 'Move to' : 'Most in'}</small><b>${R.esc(R.area(s, id).name)}</b></button>`).join('');
      return `<div class="one f-${f.face}"><div class="top1"><div class="por">${stamp(f.open)}${R.figure(k + (a ? worn(a.pops[k]) : ''), 118)}${a ? handed(a.pops[k]) : ''}</div>` +
        `<div class="how"><h2>${R.esc(nameOf(k))}</h2><div class="size">${crowd(k, f.share, 20, { S: s, a })}<small>${pct(f.share)}</small>${trend(f.trend)}${f.line ? line(f, 62, 26) : ''}</div>` +
        `<div class="have"><em>Living</em><div class="life" role="img" aria-label="Living ${Math.round(f.living)}, used to ${Math.round(f.used)}"><u style="width:${w(f.living)}%"></u><s style="left:${w(f.used)}%"></s><i class="${f.used > 74 ? 'end' : ''}" style="left:${w(f.used)}%">Used to</i></div></div><div class="bits">${pieces(f.parts)}</div></div>` +
        `<button class="ret" aria-label="Back">${R.icon('play1', 18)}</button></div>` +
        `<div class="reason"><span class="feel">${R.icon(f.face, 40)}<em>Mood</em></span><div class="why2">${reasons(f.why)}</div></div>${a && R.handrow ? R.handrow.row(s, a, k) : ''}<div class="goes">${work}${land}</div></div>`;
    },
    init() {
      el = document.createElement('section'); el.id = 'folk'; el.setAttribute('aria-hidden', 'true'); R.$('#app').appendChild(el);
      el.innerHTML = `<div class="fhead"><span class="many"></span><button class="x" aria-label="Close">${R.icon('close', 16)}</button></div><div class="rows"></div><div class="near"></div>`;
      el.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t || el._slid) return;
        if (t.classList.contains('x')) F.close0(); else if (t.classList.contains('ret')) F.show(null); else if (t.dataset.area) { const k = one, id = t.dataset.area; F.close0(); R.sheet.open(R.game.S, id, k); } else if (t.dataset.pop) F.show(t.dataset.pop);
      });
      R.slide(el, () => on, d => { if (d === 'down') F.close0(); else if (d === 'right' && one) F.show(null); });
    },
    isOpen: () => on, one: () => one,
    open(s) {
      if (on || s.over && R.event.isOpen()) return; R.sheet.close(); R.house.close(); S = s; on = true; one = null; R.game.hold('folk');
      document.body.classList.add('folk'); el.setAttribute('aria-hidden', 'false'); R.$('#bar').inert = true; F.refresh(S);
    },
    // One kind up close over the coloured map; null = back to all eight
    show(k) {
      one = k; document.body.classList.toggle('folk1', !!k); if (R.map.view) R.map.view(k); R.game.fit(); F.refresh(S);
    },
    close0() {
      if (!on) return; on = false; one = null; if (R.map.view) R.map.view(null);
      document.body.classList.remove('folk', 'folk1'); el.setAttribute('aria-hidden', 'true'); R.$('#bar').inert = false; R.game.fit(); R.game.free('folk');
    },
    refresh(s) {
      if (!on) return; S = s; el.classList.toggle('single', !!one);
      const a = R.$('.rows', el), b = R.$('.near', el); a.inert = !!one; b.inert = !one;
      const l = R.pops.KEYS.map(k => [k, facts(S, null, k)]).sort((x, y) => y[1].share - x[1].share);
      put(R.$('.many', el), l.map(([k]) => `<span class="${one && one !== k ? 'off' : ''}">${F.head(k, 30)}</span>`).join(''));
      if (one) return put(b, F.close(S, null, one));
      put(a, l.map(([k, f]) => `<button class="prow f-${f.face}" data-pop="${k}" aria-label="${R.esc(nameOf(k))}, ${pct(f.share)}, ${f.face}">${stamp(f.open)}<span class="fig0">${R.figure(k, 64)}</span><span class="mid"><em>${R.esc(nameOf(k))}</em>${crowd(k, f.share, 20)}</span>${line(f, 78, 40)}<span class="side0"><small>${pct(f.share)}</small>${trend(f.trend)}</span>${R.icon(f.face, 28)}</button>`).join(''));
    },
  };
})();
