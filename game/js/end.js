var R = globalThis.R = globalThis.R || {};
// The last page, December 1976: 1950 beside your own 1976. No score and no verdict. R.end.open(S, fresh): fresh = the last month just ended, so dusk falls first; R.end.clear() for a new reign.
// R.end.data(S) is every number on it, straight from the save. What a reign never wrote down (S.tale: laws, votes, first seats) is left out, never guessed.
// The red stamp: a start that nobody has proven. The crown stamp: what you made of it.
(() => {
  const esc = s => R.esc(s), sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), num = n => n.toLocaleString('en-GB'), pct = x => Math.round(x * 100) + '%', put = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  const TINT = ['#c4b596', '#8d8678', '#d8ccb6', '#a5937c', '#756e64'], PART = { seat: 'Seats', horn: 'Voices', shake: 'Agree', heart: 'Mood', cup: 'No winner', people: 'Too many', chest: 'Debt' }; // as in the house
  const pop = k => R.POPS.find(p => p.id === k).name, crown = h => `<i class="own1" role="img" aria-label="Your Sweden">${R.icon('crown', h || 11)}</i>`, stamp = (l, h) => { const o = l.filter(f => !R.isChecked(f)); return o.length ? `<i class="open2" role="img" aria-label="Unchecked">${R.icon('stamp', h || 14)}</i>` : ''; };
  const stampB = l => { const o = l.filter(f => !R.isChecked(f)); return o.length ? `<button class="proof" data-facts="${o.join()}" aria-label="Unchecked">${R.icon('stamp', 24)}</button>` : ''; };
  const NIGHT = 1500, WAKE = 1200; let el = null, S = null, D = null, timers = [];

  // -> { trust, parts, total: { was, now }, areas, pops, laws, first, seats, votes, line }
  function data(S) {
    const E = R.eraOf(S), tale = S.tale || {}, K = R.pops.KEYS;
    const areas = S.areas.map(a => { const f = (E.areas.find(x => x.id === a.id) || {}).people, v = f && R.isChecked(f.fact) ? f.value : null; return { id: a.id, name: a.name, fact: f && f.fact, was: v, now: v === null ? null : Math.round(v * a.size / a.startSize), grown: a.size / a.startSize - 1, face: a.face }; });
    const known = areas.every(a => a.was !== null), total = known ? { was: sum(areas, a => a.was), now: sum(areas, a => a.now) } : null;
    const pops = K.map(k => { const n = R.pops.nation(S, k); return { k, was: n.start, now: n.share, face: n.face, line: n.line, moved: Math.abs(n.share - n.start) }; });
    const laws = R.LAWS.map(l => ({ id: l.id, name: l.name, was: l.start, now: S.law[l.id].at, steps: l.steps.map(s => s.name), fact: l.fact, moved: Math.abs(S.law[l.id].at - l.start), times: (tale.laws || []).filter(x => x.law === l.id) }));
    const d = { trust: Math.round(S.trust), parts: R.gov.worth(S, S.gov).parts.filter(p => Math.round(p.points)), total, areas, pops, laws, ids: R.parties.ids(S), first: tale.first || null, seats: { ...S.seats }, votes: tale.votes || [] };
    d.line = most(S, d); return d;
  }
  // What changed most in this reign -> the id of the moose's line. 0 = what happens to a Ruler who does nothing, 1 = about as far as it goes. The whole country's growth is the same in every reign, so it doesn't count
  function most(S, d) {
    const mean = f => sum(R.pops.KEYS, k => R.pops.average(S, k, a => f(a.pops[k])) * R.pops.nation(S, k).share), up = d.areas.map(a => a.grown), far = Math.max(...up) - Math.min(...up);
    const l = [['end-people', Math.max((far - 0.45) / 0.5, (Math.max(...d.pops.map(p => p.moved)) - 0.12) / 0.08)], ['end-law-new', sum(d.laws, l => l.moved) / 14], ['end-loyal', mean(p => p.loyal || 0) / 0.42], ['end-angry', (mean(p => p.angry || 0) - 0.1) / 0.25], ['end-debt', Math.max(0, -S.coins) / 200],
      ['end-parties', d.first ? sum(d.ids, p => Math.abs((d.seats[p] || 0) - (d.first[p] || 0))) / 2 / 28 - 0.43 : 0]].sort((a, b) => b[1] - a[1])[0];
    return l[1] >= 0.5 ? l[0] : d.areas.filter(a => a.face === 'sulk' || a.face === 'grumpy').length > 2 ? 'end-angry' : 'end-calm'; // no calm words over an angry map
  }
  const words = () => { const l = (R.lines && R.lines[D.line]) || []; return l.length ? l[(S.reign >>> 0) % l.length] : ''; };

  // ---- pictures ----
  // Seats as a bow, from the left in the order of the parties; r and w in the units of a 200 x 104 box
  function bow(seats, r, w) {
    const all = sum(D.ids, p => seats[p] || 0) || 1, at = f => `${(100 - Math.cos(f * Math.PI) * r).toFixed(1)} ${(100 - Math.sin(f * Math.PI) * r).toFixed(1)}`; let n = 0;
    return D.ids.map((p, i) => { const a = n / all; n += seats[p] || 0; const b = n / all; return b > a ? `<path d="M${at(a)}A${r} ${r} 0 0 1 ${at(b)}" stroke="${TINT[i % 5]}" stroke-width="${w}"/>${a ? `<path d="M${(100 - Math.cos(a * Math.PI) * (r - w / 2)).toFixed(1)} ${(100 - Math.sin(a * Math.PI) * (r - w / 2)).toFixed(1)}L${(100 - Math.cos(a * Math.PI) * (r + w / 2)).toFixed(1)} ${(100 - Math.sin(a * Math.PI) * (r + w / 2)).toFixed(1)}" stroke="#33261f" stroke-width="1.6"/>` : ''}` : ''; }).join('');
  }
  const half = (a, b) => `<svg class="bow" viewBox="0 0 200 106" aria-hidden="true" fill="none">${bow(a, 82, 26)}${b ? bow(b, 56, 12) : ''}<path d="M100 2V22" stroke="#a63a2b" stroke-width="2.5"/></svg>`;
  // From 1950 until now; the dashed line is where it began. 1950, then every January, then today
  function curve(p, W, H) {
    const l = [...p.line, p.now], lo = Math.min(...l) - 0.005, hi = Math.max(...l) + 0.005, X = i => (6 + (W - 14) * i / (l.length - 1)).toFixed(1), Y = v => (H - 6 - (H - 12) * (v - lo) / (hi - lo)).toFixed(1);
    return `<svg class="curve" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="base" d="M6 ${Y(p.was)}H${W - 6}"/><path class="line" d="M${l.map((v, i) => X(i) + ' ' + Y(v)).join('L')}"/><circle cx="${X(l.length - 1)}" cy="${Y(p.now)}" r="4.5"/></svg>`;
  }
  const arrow = (a, b, h) => a === b ? '' : R.icon(b > a ? 'up' : 'down', h || 8), way = (a, b) => b > a ? 'up' : b < a ? 'down' : '';

  // ---- the page ----
  function page() {
    const d = D, E = R.eraOf(S), y0 = E.start.year, y1 = S.year, popsTop = d.pops.reduce((a, b) => b.moved > a.moved ? b : a), lawTop = d.laws.reduce((a, b) => b.moved > a.moved ? b : a), t = d.total;
    el.innerHTML = `<div class="page"><header><h1>${y0}<i>${R.icon('play1', 13)}</i>${y1}</h1><span class="mine2" role="img" aria-label="Your Sweden">${R.icon('crown', 12)}<b>Your<br>Sweden</b></span><button class="rest" data-open="trust" aria-label="Trust ${d.trust}">${R.hud.crown(S.trust, 28)}<b>${d.trust}</b></button></header>` +
      `<div class="maps"><button data-map="start" aria-label="${y0}"><span class="tag">${y0}${stamp(d.areas.map(a => 'border-' + a.id))}</span></button><button data-map="now" aria-label="${y1}"><span class="tag">${y1}${crown(12)}</span></button></div>` +
      (t ? `<button class="all" data-open="all" aria-label="People: ${num(t.was)} in ${y0}, ${num(t.now)} in ${y1}">${R.icon('people', 20)}<span>${num(t.was)}</span><i>${R.icon('play1', 10)}</i><b>${num(t.now)}</b><span class="${way(t.was, t.now)}">${arrow(t.was, t.now)}</span>${crown(12)}</button>` : '') +
      `<div class="kinds" role="group" aria-label="People">${stamp(d.areas.map(a => 'mix-1950-' + a.id), 15)}${d.pops.map(p => `<button data-pop="${p.k}" class="f-${p.face}${p === popsTop && p.moved > 0.005 ? ' most' : ''}" aria-label="${esc(pop(p.k))}, ${pct(p.was)}, now ${pct(p.now)}, ${p.face}">${R.figure(p.k + 'Head', 30)}<span>${R.icon(p.face, 20)}<span class="bar2"><u style="width:${Math.min(100, Math.max(5, p.now * 280)).toFixed(1)}%"></u><s style="left:${Math.min(98, p.was * 280).toFixed(1)}%"></s></span></span></button>`).join('')}</div>` +
      `<div class="nine" role="group" aria-label="Laws">${d.laws.map(l => `<button data-law="${l.id}" class="${l === lawTop && l.moved ? 'most' : ''}" aria-label="${esc(l.name)}: ${esc(l.steps[l.was])}, now ${esc(l.steps[l.now])}">${R.lawIcon(l.id, 26)}${R.lawDots(l.was, l.now, 10)}</button>`).join('')}<span class="key">${stamp(d.laws.map(l => l.fact), 22)}${crown(18)}</span></div>` +
      `<button class="seats2" data-open="votes" aria-label="Seats: ${d.ids.map(p => `${esc(R.parties.name(S, p))} ${d.first ? d.first[p] + ', now ' : ''}${d.seats[p] || 0}`).join(', ')}">${half(d.seats, d.first)}${D.ids.some(p => R.parties.open(S, p)) ? `<i class="open2">${R.icon('stamp', 15)}</i>` : ''}<span class="table2">${d.ids.map(p => `<span data-party="${p}">${R.partySign(p, 18)}${d.first ? `<small>${d.first[p]}</small><i>${R.icon('play1', 7)}</i>` : ''}<b>${d.seats[p] || 0}</b></span>`).join('')}</span></button>` +
      `<footer><span class="elk">${R.figure.moose(el.clientHeight > 700 ? 72 : 48)}</span><p>${esc(words())}</p><button class="anew" aria-label="New reign" disabled>${R.icon('crown', 30)}</button></footer></div>`;
    maps();
  }
  // The two maps: whole, side by side, drawn for the size they get
  function maps() {
    for (const b of el.querySelectorAll('[data-map]')) { const w = b.clientWidth, h = b.clientHeight, k = w + 'x' + h; if (!w || !h || b._k === k) continue; b._k = k; const o = R.$('canvas', b), c = R.map.mini(S, w, h, b.dataset.map); if (o) o.remove(); b.prepend(c); }
  }

  // ---- what a tap opens ----
  function peek(name, body) {
    const o = R.$('.peek', el); if (o) o.remove(); const d = document.createElement('div'); d.className = 'peek';
    d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(name)}"><button class="x" aria-label="Close">${R.icon('close', 16)}</button>${body}</div>`; el.appendChild(d); R.$('.x', d).focus({ preventScroll: true });
  }
  const pair = (a, b, more = '') => `<div class="two"><span><small>${R.eraOf(S).start.year}</small><b>${a}</b></span><i>${R.icon('play1', 13)}</i><span><small>${S.year}${crown(11)}</small><b>${b}</b></span>${more}</div>`;
  const OPEN = {
    trust: () => peek('Trust', `<h2>${R.hud.crown(S.trust, 34)}${D.trust}${crown(14)}</h2><div class="why4">${D.parts.map(p => `<span>${R.house.pic(p.icon, 18)}<em>${PART[p.icon] || ''}</em><b class="${p.points < 0 ? 'down' : 'up'}">${R.signed(p.points)}</b></span>`).join('')}</div>`),
    all: () => R.event.facts(D.areas.map(a => a.fact)),
    area(id) { const a = D.areas.find(a => a.id === id), s = R.area(S, id); if (!a) return; peek(a.name, `<h2>${esc(a.name)}${stamp(['name-' + id], 16)}${R.icon(a.face, 30)}</h2>` + (a.was === null ? '' : pair(num(a.was), num(a.now), `<span class="${way(0, Math.round(a.grown * 100))}">${arrow(0, Math.round(a.grown * 100), 9)}${Math.abs(Math.round(a.grown * 100))}%</span>`)) + `<div class="why2">${R.folk.reasons(R.mood.why(S, s).filter(x => Math.round(x.points)))}</div>${a.was === null ? '' : `<button class="proof" data-facts="${a.fact}" aria-label="Source">${R.icon('source', 24)}</button>`}`); },
    pop(k) { const p = D.pops.find(p => p.k === k); peek(pop(k), `<h2>${R.figure(k, 74)}${esc(pop(k))}${R.icon(p.face, 30)}</h2>${pair(pct(p.was), pct(p.now), `<span class="${way(p.was, p.now)}">${arrow(p.was, p.now, 9)}</span>`)}${curve(p, 320, 116)}${stampB(D.areas.map(a => 'mix-1950-' + a.id))}`); },
    law(id) {
      const l = D.laws.find(l => l.id === id), L = R.LAWS.find(x => x.id === id); let at = l.was;
      const heads = (o, d) => R.POPS.filter(p => o[p.id] * d > 0).map(p => R.figure(p.id + 'Head', 24)).join(''), rows = l.times.map(x => { const a = L.steps[at].like, b = L.steps[x.to].like, o = Object.fromEntries(R.POPS.map(p => [p.id, b[p.id] - a[p.id]])), same = at === x.to; at = x.to;
        return `<li><time>${R.MONTHS[x.m - 1]} ${x.y}</time><b>${esc(l.steps[x.to])}</b>${same ? R.house.pic('again', 16) : `<span class="yes0">${R.icon('happy', 20)}${heads(o, 1)}</span><span class="no0">${R.icon('sulk', 20)}${heads(o, -1)}</span>`}</li>`; }).join('');
      peek(l.name, `<h2>${R.lawIcon(id, 40)}${esc(l.name)}</h2><div class="steps0">${l.steps.map((n, i) => `<span class="${i === l.now ? 'now' : ''}${i === l.was ? ' was' : ''}"><i></i>${esc(n)}</span>`).join('')}</div>${rows ? `<ul class="when">${rows}</ul>` : ''}${stampB([l.fact])}`);
    },
    votes() {
      const real = `seats-${S.year}`, true0 = R.parties.proven(S) && R.isChecked(real); if (!D.votes.length && !true0) return;
      peek('Elections', `<h2>${R.house.pic('seat', 28)}Elections${crown(16)}</h2><div class="nights">${D.votes.map(v => `<span role="img" aria-label="${v.y}: ${D.ids.map(p => esc(R.parties.name(S, p)) + ' ' + (v.seats[p] || 0)).join(', ')}">${half(v.seats)}<em>${R.trustCrown(v.held ? 3 : 0, 15)}${v.y}</em></span>`).join('')}</div><div class="names0">${D.ids.map((p, i) => `<span>${R.partySign(p, 20)}<i style="background:${TINT[i % 5]}"></i>${esc(R.parties.name(S, p))}${R.parties.open(S, p) ? `<b class="open2">${R.icon('stamp', 13)}</b>` : ''}</span>`).join('')}</div>${true0 ? `<button class="proof" data-facts="${[real, ...R.parties.sources(S).filter(f => f !== real)].join()}" aria-label="The true seats">${R.icon('source', 24)}</button>` : ''}`);
    },
  };
  function tap(e) {
    const b = e.target.closest('button'), card = R.$('.peek', el);
    if (card) { if (b && b.dataset.facts) return R.event.facts(b.dataset.facts.split(',')); if (b || !e.target.closest('.card')) card.remove(); return; }
    if (!b) return; if (b.classList.contains('anew')) return R.game.renew(); if (b.dataset.open) return OPEN[b.dataset.open](); if (b.dataset.pop) return OPEN.pop(b.dataset.pop); if (b.dataset.law) return OPEN.law(b.dataset.law);
    if (b.dataset.map) { const c = R.$('canvas', b), r = c && c.getBoundingClientRect(), id = c && R.map.miniHit(S, b.clientWidth, b.clientHeight, e.clientX - r.left, e.clientY - r.top); if (id) OPEN.area(id); }
  }

  R.end = {
    data, isOpen: () => !!el,
    open(s, fresh) {
      if (el) return; S = s; D = data(S); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = fresh && !calm ? NIGHT : 0, later = (f, ms) => timers.push(setTimeout(f, ms));
      el = document.createElement('section'); el.id = 'end'; el.setAttribute('aria-label', 'The last page'); el.onclick = tap; R.$('#app').appendChild(el); if (wait) R.map.dusk(true);
      const rise = () => { page(); if (!wait) el.classList.add('still'); for (const q of ['#hud', '#map', '#bar', '#ticker']) R.$(q).inert = true; later(() => { const b = R.$('.anew', el); b.disabled = false; }, WAKE); }; if (wait) later(rise, wait); else rise();
      addEventListener('resize', maps);
    },
    clear() { if (!el) return; timers.forEach(clearTimeout); timers = []; removeEventListener('resize', maps); el.remove(); el = S = D = null; R.map.dusk(false); for (const q of ['#hud', '#map', '#bar', '#ticker']) R.$(q).inert = false; },
  };
})();
