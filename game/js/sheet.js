var R = globalThis.R = globalThis.R || {};
// The area sheet: three levers, a preview, one big check. Nothing is spent before the check.
(() => {
  const ROWS = [
    ['tax', 'sack', 'Tax', [['low', 'coin', 1], ['normal', 'coin', 2], ['high', 'coin', 3]]],
    ['services', 'care', 'Services', [['lean', 'heart', 1], ['normal', 'heart', 2], ['generous', 'heart', 3]]],
    ['project', 'hammer', 'Project', [['small', 'craneS', 1], ['big', 'craneB', 1]]],
  ];
  let el, S, id = null, pick = null, drag = null, dragged = false;
  const put = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  // A ring that empties: f = the part still to go.
  const ring = (f, r) => { const c = 2 * Math.PI * r, d = 2 * r + 6; return `<svg class="ring" viewBox="0 0 ${d} ${d}" aria-hidden="true"><circle cx="${d / 2}" cy="${d / 2}" r="${r}"/><circle class="on" cx="${d / 2}" cy="${d / 2}" r="${r}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}"/></svg>`; };
  const blocked = why => why === 'wait' || why === 'building' || why === 'slots' || why === 'over';

  function graph(a) {
    const h = a.history.slice(-24), W = 88, H = 44; if (h.length < 2) h.unshift(h[0] ?? a.size);
    const lo = Math.min(a.startSize, ...h) - 4, hi = Math.max(a.startSize, ...h) + 4;
    const X = i => (4 + (W - 8) * (24 - h.length + i) / 23).toFixed(1), Y = v => (H - 3 - (H - 6) * (v - lo) / (hi - lo)).toFixed(1);
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="base" d="M4 ${Y(a.startSize)}H${W - 4}"/><path class="line" d="M${h.map((v, i) => X(i) + ' ' + Y(v)).join('L')}"/><circle cx="${X(h.length - 1)}" cy="${Y(h.at(-1))}" r="3"/></svg>`;
  }
  function setPick(p) {
    pick = p;
    const v = p && R.preview(S, id, p[0], p[1]);
    if (v) R.map.showPreview(v); else { pick = null; R.map.clearPreview(); }
    R.hud.preview(v);
    R.sheet.refresh(S);
  }
  function tap(lever, choice) {
    const c = R.can(S, id, lever, choice);
    if (blocked(c.why)) return;
    setPick(c.why === 'same' || (pick && pick[0] === lever && pick[1] === choice) ? null : [lever, choice]);
  }
  function confirm() {
    if (!pick) return;
    if (R.can(S, id, ...pick).why === 'coins') return R.hud.shake();
    const r = R.pull(S, id, ...pick); if (!r.ok) return R.sheet.refresh(S);
    R.ticker.push(r.events, S);
    R.sheet.close();
  }
  function build() {
    el = R.$('#sheet');
    el.innerHTML = `<div class="in"><div class="top"><h1></h1><span class="ppl"></span><span class="chg"></span><button class="x" aria-label="Close">${R.icon('close', 16)}</button></div>` +
      ROWS.map(([k, ic, lab, ch]) => `<div class="row ${k}" role="group" aria-label="${lab}"><span class="lev">${R.icon(ic, 26)}<span class="r"></span></span>` +
        ch.map(([c, i, n]) => `<button data-l="${k}" data-c="${c}" aria-label="${lab} ${c}">${R.icon(i, i === 'craneB' ? 30 : i === 'craneS' ? 19 : 17).repeat(n)}</button>`).join('') + (k === 'project' ? '<span class="slots"></span>' : '') + '</div>').join('') +
      `<div class="last"><span class="graph" role="img"></span><span class="sum"></span><button class="ok" aria-label="Confirm">${R.icon('check', 24)}</button></div></div>`;
    el.addEventListener('click', e => {
      if (dragged) return; const b = e.target.closest('button'); if (!b || id === null) return;
      if (b.classList.contains('x')) R.sheet.close(); else if (b.classList.contains('ok')) confirm(); else tap(b.dataset.l, b.dataset.c);
    });
    // Swipe down closes, wherever on the sheet it starts.
    el.addEventListener('pointerdown', e => { drag = { y: e.clientY, x: e.clientX, d: 0 }; dragged = false; });
    window.addEventListener('pointermove', e => {
      if (!drag || id === null) return;
      drag.d = Math.max(0, e.clientY - drag.y); if (drag.d > 10) dragged = true;
      if (dragged) { el.style.transition = 'none'; el.style.transform = `translateY(${drag.d}px)`; }
    });
    const up = () => { if (!drag) return; const d = drag.d; drag = null; el.style.transition = el.style.transform = ''; if (dragged) setTimeout(() => { dragged = false; }, 50); if (d > 60) R.sheet.close(); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  R.sheet = {
    open(s, area) {
      if (!el) build();
      S = s; const was = id; id = area; pick = null;
      R.hud.preview(null); R.map.clearPreview(); R.map.select(id);
      if (was === null) { R.game.hold('sheet'); document.body.classList.add('sheet'); el.setAttribute('aria-hidden', 'false'); R.game.fit(); }
      this.refresh(S);
    },
    close() {
      if (id === null) return;
      id = null; pick = null;
      R.hud.preview(null); R.map.clearPreview(); R.map.select(null);
      document.body.classList.remove('sheet'); el.setAttribute('aria-hidden', 'true'); R.game.fit();
      R.game.free('sheet');
    },
    area: () => id,
    refresh(s) {
      if (id === null) return; S = s;
      const a = R.area(S, id); if (!a) return this.close(); // the area joined another one
      const T = R.TUNE, q = x => R.$(x, el), ppl = R.people(id);
      put(q('h1'), R.esc(a.name));
      put(q('.ppl'), R.icon('people', 18) + (ppl === null ? '\u2013' : ppl.toLocaleString('en-GB')));
      const pct = Math.round((a.size / a.startSize - 1) * 100);
      put(q('.chg'), R.icon('house', 17) + `<b class="${pct < 0 ? 'down' : pct ? 'up' : ''}">${pct > 0 ? '+' : pct < 0 ? '\u2212' : ''}${Math.abs(pct)}%</b>`);
      for (const b of el.querySelectorAll('.row button')) {
        const [l, c] = [b.dataset.l, b.dataset.c], can = R.can(S, id, l, c), on = l !== 'project' && a[l] === c, pre = !!pick && pick[0] === l && pick[1] === c;
        b.classList.toggle('in', on); b.classList.toggle('pre', pre); b.classList.toggle('poor', can.why === 'coins');
        b.disabled = blocked(can.why) || a.wait[l] > 0; b.setAttribute('aria-pressed', on || pre);
      }
      for (const [l] of ROWS) {
        const site = a.projects.find(p => p.left > 0);
        const f = l === 'project' ? (site ? site.left / T.project[site.kind].build : 0) : a.wait[l] / (a.waitMax ? a.waitMax[l] : T.cooldown);
        const lev = q(`.${l} .lev`); lev.classList.toggle('wait', f > 0); put(R.$('.r', lev), f > 0 ? ring(f, 21) : '');
      }
      put(q('.slots'), [0, 1].map(i => { const p = a.projects[i]; return `<span class="slot">${p ? R.icon(p.kind === 'big' ? 'craneB' : 'craneS', p.kind === 'big' ? 18 : 13) + (p.left > 0 ? '' : ring(p.life / T.projectLasts, 17)) : ''}</span>`; }).join(''));
      put(q('.graph'), graph(a)); q('.graph').setAttribute('aria-label', `Size ${Math.round(a.size)}`);
      const v = pick && R.preview(S, id, ...pick), chip = (i, h, t, c) => `<span class="${c || ''}">${R.icon(i, h)}${t}</span>`;
      put(q('.sum'), v ? chip('chest', 15, R.signed(-v.cost), v.cost > S.coins ? 'bad' : '') + chip('coin', 15, R.signed(v.perMonth), v.perMonth < 0 ? 'down' : v.perMonth > 0 ? 'up' : '') +
        chip('house', 15, `${Math.round(v.own.from)}\u2009\u203a\u2009${Math.round(v.own.to)}`) + (v.months ? chip('glass', 15, v.months) : '') : '');
      const ok = q('.ok'), go = !!pick && R.can(S, id, ...pick).ok; ok.classList.toggle('go', go); ok.setAttribute('aria-disabled', !go);
    },
  };
})();
