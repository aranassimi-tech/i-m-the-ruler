var R = globalThis.R = globalThis.R || {};
// The landskap card: its own band and shield, its people on one side, its own tax step and its buildings on the other, a preview, one big check. Nothing is spent before the check.
(() => {
  const KINDS = [['homes', 'Homes'], ['school', 'School'], ['clinic', 'Clinic']], STEP = ['Less tax', 'As the nation', 'More tax'], val = c => /^-?\d$/.test(c) ? +c : c;
  let el, S, id = null, pick = null, seen = null, side = 'men', pop = null; // seen: the preview of the pick; side: men or levers; pop: the kind up close
  const SPEED = [['pause', 'Pause'], ['play1', 'Slow'], ['play2', 'Normal'], ['play3', 'Fast']];
  // ---- colours: a checked emblem's own two, or else the map colour of its part ----
  const HUES = { gold: '#e3b341', silver: '#f3e8d0', red: '#a63a2b', blue: '#3f7396', black: '#33261f', green: '#4f7f4a' };
  const PART = { c: ['#b9dcda', '#5b979b'], w: ['#f3cf62', '#bf8a1f'], n: ['#e3d3a8', '#a4844f'] }; // [band, accent]: cool, warm, beige, as on the map
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = h => rgb(h).reduce((s, v, i) => { v /= 255; return s + (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]; }, 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const mix = (a, b, f) => { const B = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v * f + B[i] * (1 - f)).toString(16).padStart(2, '0')).join(''); };
  const inkOn = c => { const all = ['#33261f', '#f3e8d0', '#fffaf0', '#ffffff']; return all.find(i => contrast(i, c) >= 4.5) || all.sort((a, b) => contrast(b, c) - contrast(a, c))[0]; };
  const areaOf = id => R.eraOf(S || R.game.S).areas.find(a => a.id === id) || {};
  // { open, live, e }: open = no proof yet (red stamp); live = there is an emblem to show, once its date has come
  const emblem = id => { const st = R.emblem.state(id); return { open: st === 'open' || st === 'draft', live: st === 'art' || st === 'draft', e: R.emblem.now(id) || areaOf(id).emblem || {} }; };
  const put = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  const names = (v, d) => R.pops.KEYS.filter(k => v.pops[k] && Math.sign(v.pops[k].to - v.pops[k].from) === d).map(R.folk.nameOf).join(', ');
  const blocked = why => why === 'wait' || why === 'marks' || why === 'building' || why === 'slots' || why === 'over';

  function graph(a) {
    const h = a.history.slice(-24), W = 96, H = 54; if (h.length < 2) h.unshift(h[0] ?? a.size);
    const lo = Math.min(a.startSize, ...h) - 4, hi = Math.max(a.startSize, ...h) + 4;
    const X = i => (4 + (W - 8) * (24 - h.length + i) / 23).toFixed(1), Y = v => (H - 3 - (H - 6) * (v - lo) / (hi - lo)).toFixed(1);
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="base" d="M4 ${Y(a.startSize)}H${W - 4}"/><path class="line" d="M${h.map((v, i) => X(i) + ' ' + Y(v)).join('L')}"/><circle cx="${X(h.length - 1)}" cy="${Y(h.at(-1))}" r="3"/></svg>`;
  }
  // The tax here: one coin less than the nation, as the nation (its hall), one more
  const coins = v => { const n = S.tax + 2 + v; return R.icon('coin', 17).repeat(Math.max(1, Math.min(4, n))) + (n < 1 ? R.icon('down', 7) : ''); };
  function setPick(p) {
    pick = p;
    const v = seen = p && R.preview(S, id, p[0], p[1]);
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
    const r = R.pull(S, id, ...pick); if (r.why === 'coins') R.hud.shake(); // past the bank's line: nothing happens, and the ticker says so
    if (r.events.length) R.game.say(r.events);
    if (!r.ok) return R.sheet.refresh(S);
    R.game.save();
    R.sheet.close();
  }
  // What drives the mood, as icons with numbers; the next tap closes it.
  function why(on) {
    el.classList.toggle('asked', on); const w = R.$('.why', el); w.setAttribute('aria-hidden', !on); if (!on) return;
    const a = R.area(S, id), l = R.mood.why(S, a).filter(x => Math.round(x.points));
    put(w, R.folk.reasons(l) || `<span>${R.icon(a.face, 20)}<b>\u00b10</b></span>`);
  }
  // The people or the levers, and one kind up close
  function turn(to, k = null) { side = to; pop = k; why(false); R.sheet.refresh(S); }
  function build() {
    el = R.$('#sheet');
    el.innerHTML = `<button class="back"></button><div class="band"><span class="land"></span><h1></h1><button class="src0"></button><div class="nums"><span class="ppl"></span><span class="chg"></span><button class="face"></button></div><button class="x" aria-label="Close">${R.icon('close', 16)}</button></div><button class="flip"></button><div class="why" aria-hidden="true"></div><span class="hook"></span><div class="in"><div class="side men"><div class="tiles"></div><div class="near"></div></div><div class="side levers">` +
      `<div class="row step" role="group" aria-label="Tax here"><span class="lev">${R.icon('sack', 30)}<span class="r"></span></span>${STEP.map((n, i) => `<button data-l="step" data-c="${i - 1}" data-wish="" data-name="${n}" aria-label="${n}"><span class="cs"></span></button>`).join('')}</div><div class="marks" role="img"></div>` +
      `<div class="row project" role="group" aria-label="Build"><span class="lev">${R.icon('hammer', 30)}<span class="r"></span></span>${KINDS.map(([k, n]) => `<button data-l="project" data-c="${k}" data-wish="" data-name="${n}" aria-label="${n}">${R.building(k, 42)}<em>${n}</em></button>`).join('')}<span class="plots" role="img"></span></div>` +
      `<div class="felt" role="img"></div><div class="last"><span class="graph" role="img"></span><span class="sum"></span><button class="ok" aria-label="Confirm">${R.icon('check', 24)}</button></div></div></div>`;
    el.addEventListener('click', e => {
      if (el._slid) return; const b = e.target.closest('button'), face = !!b && b.classList.contains('face'), asked = el.classList.contains('asked'); why(face && !asked); if (id !== null && (b ? b.classList.contains('src0') : e.target.closest('h1, .ppl'))) { const d = areaOf(id); return asked || R.event.facts([d.nameFact, d.people && d.people.fact].filter(Boolean)); /* the first tap only closes the reasons */ } if (!b || id === null || face) return;
      if (b.classList.contains('x')) R.sheet.close(); else if (b.classList.contains('back')) R.game.speed(R.clock.speed); else if (b.classList.contains('crest')) R.sheet.emblem(id); else if (b.classList.contains('ok')) confirm(); else if (b.classList.contains('flip')) turn(side === 'men' ? 'levers' : 'men'); else if (b.classList.contains('ret')) turn('men'); else if (b.dataset.hand || b.dataset.hands) R.handrow.tap(S, id, pop, b); else if (b.dataset.area) R.sheet.open(S, b.dataset.area, pop); else if (b.dataset.pop) turn('men', b.dataset.pop); else tap(b.dataset.l, val(b.dataset.c));
    });
    // Down closes, left shows the levers, right goes back to the people.
    R.slide(el, () => id !== null, d => { if (d === 'down') R.sheet.close(); else if (d === 'left') { if (side === 'men') turn('levers'); } else turn('men'); });
  }
  // What only changes with the landskap: colours, outline, shield. The shield is a new element each time, so it drops in anew.
  function dress(first) {
    const t = R.sheet.theme(id), st = el.style, a = R.area(S, id), land = R.$('.land', el);
    st.setProperty('--band', t.band); st.setProperty('--accent', t.accent); st.setProperty('--on', t.ink);
    st.setProperty('--press', mix(t.accent, '#fbf4e4', 0.42)); st.setProperty('--rim', mix(t.accent, '#33261f', 0.75));
    land.replaceChildren(R.map.silhouette(id, 170, 92, t.ink));
    const b = document.createElement('button'); b.className = 'crest' + (first ? ' first' : ''); b.setAttribute('aria-label', 'Emblem of ' + a.name);
    b.appendChild(R.emblem.draw(id, 64, 76));
    R.$('.hook', el).replaceChildren(b);
    const sp = SPEED[R.clock.speed], k = R.$('.back', el); put(k, R.icon(sp[0], 18)); k.setAttribute('aria-label', sp[1]);
  }
  R.sheet = {
    // -> { band, accent, ink, stamped }
    theme(id) {
      const m = emblem(id), hue = c => HUES[c] || c, c = m.live && m.e.colours;
      const [band, accent] = c && c.length ? [hue(c[0]), hue(c[1] || 'silver')] : PART[String(areaOf(id).tint || 'n')[0]] || PART.n;
      return { band, accent, ink: inkOn(band), stamped: m.open };
    },
    // The big shield with its blazon; without a proven one, the fact paper
    emblem(id) {
      const m = emblem(id), f = m.e.fact || 'emblem-' + id; if (!m.live) return R.event.facts([f]);
      const d = document.createElement('div'); d.className = 'veil big'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Emblem of ' + R.area(S, id).name);
      d.innerHTML = `<div><span class="art"></span><p>${R.esc(m.e.blazon)}</p><div class="foot">${m.e.since ? `<time>${R.esc(R.event.day(m.e.since))}</time>` : ''}<button class="src" aria-label="Source">${R.icon('source', 26)}</button></div></div>`;
      R.$('.art', d).appendChild(R.emblem.draw(id, 200, 236));
      R.game.hold('emblem'); R.$('#over').appendChild(d);
      d.onclick = e => { if (e.target.closest('.src')) return R.event.facts([f]); d.remove(); R.game.free('emblem'); };
    },
    // k: open with this kind of people up close
    open(s, area, k) {
      if (!el) build();
      S = s; const was = id; id = area; pick = seen = null; if (was === null) { side = 'men'; pop = null; } if (k) { side = 'men'; pop = k; }
      if (R.handrow) { const q = R.handrow.wish(S, id); if (q && !k && was !== id) { side = 'men'; pop = q; } }
      R.hud.preview(null); R.map.clearPreview(); R.map.select(id);
      if (was === null) { R.game.hold('sheet'); document.body.classList.add('sheet'); el.setAttribute('aria-hidden', 'false'); R.$('#bar').inert = true; R.game.fit(); }
      why(false); if (was !== id) dress(was === null);
      this.refresh(S);
    },
    close() {
      if (id === null) return;
      id = null; pick = seen = null; if (R.handrow) R.handrow.shut();
      R.hud.preview(null); R.map.clearPreview(); R.map.select(null);
      document.body.classList.remove('sheet'); el.setAttribute('aria-hidden', 'true'); R.$('#bar').inert = false; R.game.fit();
      R.game.free('sheet');
    },
    area: () => id,
    refresh(s) {
      if (id === null) return; S = s;
      const a = R.area(S, id); if (!a) return this.close(); // the area joined another one
      const T = R.TUNE, q = x => R.$(x, el), ppl = R.people(id);
      const named = areaOf(id).nameFact || 'name-' + id, named0 = R.isChecked(named); put(q('h1'), R.esc(a.name) + (named0 ? '' : `<i class="un1">${R.icon('stamp', 16)}</i>`));
      q('.src0').setAttribute('aria-label', `Sources: ${a.name}, ${ppl === null ? 'people' : ppl.toLocaleString('en-GB') + ' people'}${named0 ? '' : ', not checked yet'}`);
      put(q('.ppl'), R.icon('people', 18) + (ppl === null ? '\u2013' : ppl.toLocaleString('en-GB')));
      const pct = Math.round((a.size / a.startSize - 1) * 100);
      put(q('.chg'), R.icon('house', 17) + `<b class="${pct < 0 ? 'down' : pct ? 'up' : ''}">${pct > 0 ? '+' : pct < 0 ? '\u2212' : ''}${Math.abs(pct)}%</b>`);
      const v = pick && seen, dear = !!pick && R.can(S, id, ...pick).why === 'coins', wish = R.asks.at(S, id), next = v && v.mood.face !== a.face ? v.mood.face : null;
      put(q('.face'), R.icon(a.face, 28) + (next ? `<i>\u203a</i>${R.icon(next, 28)}` : '')); q('.face').toggleAttribute('data-two', !!next); q('.face').setAttribute('aria-label', 'Mood: ' + a.face + (next ? ', then ' + next : ''));
      el.dataset.side = side; el.classList.toggle('single', !!pop); q('.men').inert = side !== 'men'; q('.levers').inert = side === 'men'; q('.tiles').inert = !!pop;
      put(q('.flip'), side === 'men' ? R.icon('hammer', 26) + (wish && wish.lever !== 'hand' ? `<span class="wish">${R.icon('ask', 18)}</span>` : '') : R.folk.head('work', 26) + R.folk.head('farm', 26)); q('.flip').setAttribute('aria-label', side === 'men' ? 'Levers' + (wish && wish.lever !== 'hand' ? ', a wish waits' : '') : 'People');
      put(q('.tiles'), R.folk.tiles(S, a, v && v.pops, wish)); put(q('.near'), pop ? R.folk.close(S, a, pop) : '');
      put(q('.felt'), R.pops.KEYS.map(k => { const x = v && R.folk.pull(v.pops[k]); return `<span class="${v && !x ? 'off' : ''}" data-pop="${k}">${R.folk.head(k, 28)}${x || (v ? '' : R.icon(R.pops.face(a, k), 16))}</span>`; }).join('')); q('.felt').setAttribute('aria-label', v ? 'Gain: ' + names(v, 1) + '. Lose: ' + names(v, -1) : 'People');
      for (const b of el.querySelectorAll('.row button')) {
        const [l, c] = [b.dataset.l, val(b.dataset.c)], can = R.can(S, id, l, c), on = l === 'step' && a.step === c, pre = !!pick && pick[0] === l && pick[1] === c;
        b.classList.toggle('in', on); b.classList.toggle('pre', pre); b.classList.toggle('poor', can.why === 'coins');
        if (can.why === 'coins' && !R.$('.nobank', b)) b.insertAdjacentHTML('beforeend', `<span class="nobank">${R.icon('bank', 18)}</span>`); // the bank says no: not the grey of a cooldown
        // the wish sits on the button that was asked for; a tick when the picked choice grants it
        const asked = !!wish && wish.lever === l && wish.choice === c, yes = pre && v && v.granted, k = asked || yes ? yes ? 'yes' : 'ask' : '';
        if (b.dataset.wish !== k || b.dataset.by !== (k && wish ? wish.pop : '')) { b.dataset.wish = k; b.dataset.by = k && wish ? wish.pop : ''; const o = R.$('.wish', b); if (o) o.remove(); if (k) b.insertAdjacentHTML('beforeend', `<span class="wish${k === 'ask' && wish.pop ? ' say' : ''}">${k === 'ask' && wish.pop ? R.folk.head(wish.pop, 20) : R.icon(k, 24)}</span>`); b.setAttribute('aria-label', b.dataset.name + (asked ? ', wished for' : '')); }
        b.disabled = blocked(can.why) || (l === 'step' && a.stepWait > 0); if (l === 'step') put(R.$('.cs', b), c ? coins(c) : R.icon('hall', 20) + coins(0)); b.setAttribute('aria-pressed', on || pre);
      }
      const site = a.projects.find(p => p.left > 0), ring = (l, f) => { const lev = q(`.${l} .lev`); lev.classList.toggle('wait', f > 0); put(R.$('.r', lev), f > 0 ? R.ring(f, 21) : ''); };
      ring('step', a.stepWait / T.cooldown); ring('project', site ? site.left / T.project.build : 0);
      const n = R.marks(S), mine = !!a.step, will = v && pick[0] === 'step' ? n + !!pick[1] - mine : n; // five marks: this landskap's own in red
      put(q('.marks'), Array.from({ length: T.tax.marks }, (_, i) => `<i class="${i < n - mine ? 'on' : i < Math.max(n, will) ? i < will ? 'own' : 'gone' : ''}"></i>`).join('')); q('.marks').setAttribute('aria-label', `${n} of ${T.tax.marks} landskap differ`);
      put(q('.plots'), Array.from({ length: T.project.max }, (_, i) => { const p = a.projects[i]; return `<span class="plot">${p ? R.building(p.kind, 26, p.left > 0) : ''}</span>`; }).join('')); q('.plots').setAttribute('aria-label', a.projects.map(p => p.kind).join(', ') || 'Empty');
      put(q('.graph'), graph(a)); q('.graph').setAttribute('aria-label', `Size ${Math.round(a.size)}`);
      const chip = (i, h, t, c) => `<span class="${c || ''}">${R.icon(i, h)}${t}</span>`;
      put(q('.sum'), v ? chip('chest', 15, R.signed(-v.cost), dear ? 'bad' : '') + chip('coin', 15, R.signed1(v.perMonth), v.perMonth < -0.05 ? 'down' : v.perMonth > 0.05 ? 'up' : '') +
        chip('house', 15, `${Math.round(v.own.from)}\u2009\u203a\u2009${Math.round(v.own.to)}`) + (v.months ? chip('glass', 15, v.months) : '') : '');
      const ok = q('.ok'), go = !!pick && R.can(S, id, ...pick).ok; ok.classList.toggle('go', go); ok.setAttribute('aria-disabled', !go);
    },
  };
})();
