var R = globalThis.R = globalThis.R || {};
// They push back: the banner of a movement on the map and in the house, its card with the answers, and the strike.
// Everything shown comes from R.move.info. A crowd is drawn bigger or smaller, never counted.
// S.crowd = { card: 'start' | 'last' | 'strike' | null, seen: warnings looked at }: a card that waits is there again after a reload.
(() => {
  const esc = s => R.esc(s), pic = (n, h) => R.house.pic(n, h), G = id => R.GROUPS.find(g => g.id === id), L = id => R.LAWS.find(l => l.id === id), T = () => R.MOVETUNE, crown = (S, h) => R.hud.crown(S.trust, h);
  const kinds = (S, id) => { const o = G(id).of; return Object.keys(o).sort((a, b) => o[b] * R.pops.nation(S, b).share - o[a] * R.pops.nation(S, a).share); };
  const glass = (n, h) => `${R.icon('glass', h)}<b>${n}</b>`, cost = (S, v) => { const c = Math.round(R.laws.price(S, v.law, v.to)); return c ? `${R.icon('chest', 18)}<b class="down">${R.signed(-c)}</b>` : R.laws.coins && R.laws.coins(S, v.law, v.to) < 0 ? '<b class="up">Free</b>' : ''; };
  const lost = S => Math.round(R.move.loss(S, S.strike.areas)), when = (S, d) => { const m = S.year * 12 + S.month - 1 + d; return `${R.MONTHS[m % 12]} ${Math.floor(m / 12)}`; };
  const quiet = S => R.handrow && R.handrow.listens(S) ? `<i class="quiet0">${R.handIcon('listen', 24)}</i>` : ''; // somebody listens: the clock stands still
  // Where it first gathered, and who leads it there: only an ear for them stops the clock
  const at = S => S.move && R.area(S, S.move.first || S.move.home), leads = (S, a, k) => !!S.move && at(S) === a && !!G(S.move.group).of[k] && (a.pops[k].hand === 'listen' || !R.hands.listens(S));
  const leader = S => { const a = at(S), K = kinds(S, S.move.group).sort((x, y) => R.pops.share(a, y) - R.pops.share(a, x)); return K.find(k => a.pops[k].hand === 'listen') || K.find(k => R.hands.can(S, a.id, k, 'listen').ok) || K[0]; };
  let el = null, el0 = '';

  // The banner: who, for which law, how big, how long. Inside a button of its own on the map, or in the house
  function inside(S) {
    const m = S.move, k = S.strike; if (!m && !k) return '';
    const id = (m || k).group, K = kinds(S, id), n = m ? 2 + Math.round(m.size * 4) : 6, heads = `<span class="heads">${Array.from({ length: n }, (_, i) => R.figure(K[i % K.length] + 'Head', 28)).join('')}</span>`;
    if (k) return `<span class="sign0">${pic('fist', 26)}</span>${heads}<span class="left0">${glass(k.left, 18)}</span><span class="left0">${R.icon('coin', 18)}<b>${R.signed(-lost(S))}</b></span>`;
    const on = S.bill && S.bill.law === m.law && S.bill.to === m.to, news = m.told > ((S.crowd || {}).seen || 0) || !!(S.crowd || {}).card;
    return `<span class="sign0">${R.lawIcon(m.law, 30)}</span>${heads}<span class="left0">${on ? R.lawArt('gavel', 28) : quiet(S) + glass(m.left, 20)}</span>${way(m.left)}${news ? `<i class="shout">${pic('horn', 16)}</i>` : ''}`;
  }
  // The way to a strike: it fills, with a mark at every warning
  const way = left => `<span class="way0"><u style="width:${(100 - 100 * left / T().months).toFixed(1)}%"></u>${T().warn.map(w => `<i class="${left <= w ? 'on' : ''}" style="left:${(100 - 100 * w / T().months).toFixed(1)}%"></i>`).join('')}</span>`;
  const label = S => S.strike ? `${esc(G(S.strike.group).name)}, strike, ${S.strike.left} months left, ${lost(S)} coins a month` : `${esc(G(S.move.group).name)} want ${esc(L(S.move.law).name)}: ${esc(L(S.move.law).steps[S.move.to].name)}, ${S.move.left} months left`;
  const look = S => (S.strike ? ' red' : S.move.left <= T().warn[T().warn.length - 1] ? ' hot' : '') + (!S.strike && S.move.told > ((S.crowd || {}).seen || 0) ? ' calls' : '');
  const has = S => !!(R.move && !S.over && (S.move || S.strike));

  function card(S, done) {
    const c = S.crowd || (S.crowd = { seen: 0 }); if (!has(S)) { c.card = null; return done && done(); }
    c.card = c.card || (S.strike ? 'strike' : 'open'); if (S.move) c.seen = S.move.told; // looked at
    const k = S.strike, v = k ? null : R.move.info(S), id = (k || v).group, K = kinds(S, id), size = k ? 1 : v.size, last = k || v.left <= T().warn[T().warn.length - 1], n = 3 + Math.round(size * 6);
    const men = Array.from({ length: n }, (_, i) => { const row = i % 2, x = n > 1 ? i / (n - 1) : 0.5; return `<i class="${row ? 'far' : ''}" style="left:${(3 + 76 * x).toFixed(1)}%;--i:${i}">${i % 3 === 1 || k && i % 3 === 0 ? `<u>${k ? pic('fist', 26) : R.lawIcon(v.law, 28)}</u>` : ''}${R.figure(K[i % K.length], row ? 96 : 118)}</i>`; }).join('');
    const d = document.createElement('div'); d.className = 'veil mob0' + (k ? ' struck' : last ? ' hot' : ''); R.game.hold('crowd');
    const head = `<div class="street" role="img" aria-label="${esc(G(id).name)}">${men}</div>${k || last ? '' : `<button class="x" aria-label="Close">${R.icon('close', 16)}</button>`}`;
    const ans = (a, name, icon, body, why) => `<button class="ans" data-a="${a}" ${why ? 'disabled' : ''} aria-label="${name}">${icon}<em>${name}</em><span>${body}</span></button>`;
    const no = w => ({ tabled: 'Being read', busy: 'Table busy', trust: 'Low trust', coins: 'No coins', shut: 'Nobody asks' }[w] || 'Not now'), t = T();
    if (k) {
      const gone = t.strike - k.left;
      d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${label(S)}">${head}<h2>${esc(G(id).name)}<b class="tag">Strike</b></h2>` +
        `<div class="span0"><span>${pic('fist', 24)}<em>${when(S, -gone)}</em></span><span class="pips0">${Array.from({ length: t.strike }, (_, i) => `<i class="${i < gone ? 'on' : i === gone ? 'next' : ''}"></i>`).join('')}</span><span>${R.icon('calm', 24)}<em>${when(S, k.left)}</em></span></div>` +
        `<div class="toll" role="img" aria-label="Each month ${lost(S)} coins and ${t.drain} trust"><span>${R.icon('coin', 28)}<b class="down">${R.signed(-lost(S))}</b></span><span>${crown(S, 28)}<b class="down">${R.signed(-t.drain)}</b></span><em>a month</em><button class="ok" aria-label="Go on">${R.icon('check', 24)}</button></div></div>`;
    } else {
      const a = v.answers, p = v.price, s = v.strike, law = L(v.law);
      d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${label(S)}">${head}<h2>${esc(G(id).name)}</h2><div class="why3">${R.folk.reasons(v.why)}</div>` +
        `<div class="want">${R.lawIcon(v.law, 40)}<span><b>${esc(law.name)}</b><em>${esc(law.steps[v.to].name)}</em></span>${R.handrow && at(S) ? `<button class="at0" data-at="1" aria-label="${esc(at(S).name)}, ${esc(R.folk.nameOf(leader(S)))}">${R.figure(leader(S) + 'Head', 28)}<em>${esc(at(S).name)}</em></button>` : ''}</div><div class="clock0">${way(v.left)}${pic('fist', 26)}<span>${v.tabled ? R.lawArt('gavel', 26) : quiet(S) + glass(v.left, 20)}</span></div><div class="answers">` +
        ans('law', 'Lay the law', R.lawArt('gavel', 36), a.law ? `<b>${no(v.tabled ? 'tabled' : a.law)}</b>` : `${cost(S, v)}<small>${Math.round(v.odds * 100)}%</small>`, a.law) +
        ans('promise', 'Promise', R.lawArt('ribbon', 38), a.promise === 'against' ? v.against.map(q => R.partySign(q, 22)).join('') + R.icon('sulk', 18) : a.promise ? `<b>${no(a.promise)}</b>` : `${glass(R.LAWTUNE.promise, 16)}${R.icon('close', 11)}${crown(S, 18)}<b class="down">${R.signed(-(v.broken && (v.broken.trust || +v.broken) || R.LAWTUNE.broken))}</b>`, a.promise) +
        ans('talk', 'Talk down', pic('shake', 26), p.coins ? `${R.icon('chest', 18)}<b class="down">${R.signed(-p.coins)}</b>` : `${crown(S, 18)}<b class="down">${R.signed(-p.trust)}</b>`, a.talk) +
        ans('wait', 'Wait', pic('fist', 24), `${crown(S, 18)}<b class="down">${R.signed(-s.trust)}</b>${R.icon('coin', 18)}<b class="down">${R.signed(-s.coins * s.months)}</b>`) + '</div></div>';
    }
    R.$('#over').appendChild(d); draw(S); const born = performance.now(); let sent = false;
    const shut = then => { sent = true; c.card = null; d.classList.add('gone'); setTimeout(() => { d.remove(); R.game.free('crowd'); R.game.save(); R.sheet.refresh(S); R.folk.refresh(S); R.house.refresh(S); draw(S); if (done) done(); if (then) then(); }, 260); };
    d.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled || sent || performance.now() - born < 500) return; if (b.dataset.at) { const a = at(S).id, k = leader(S); b.classList.add('in'); return shut(() => { if (R.event.isOpen()) return; R.house.close(true); R.folk.close0(); R.sheet.open(S, a, k); }); } const w = b.dataset.a;
      if (w && w !== 'wait') { const x = R.move.answer(S, w); if (!x) { b.classList.remove('nope'); void b.offsetWidth; return b.classList.add('nope'); } R.game.say(x.events || []); }
      b.classList.add('in'); shut();
    };
  }

  function draw(S) {
    if (!el) { el = document.createElement('button'); el.id = 'mob'; el.className = 'mob'; el.hidden = true; R.$('#app').appendChild(el); el.onclick = () => R.crowd.open(); }
    const m = S.move, k = S.strike, c = S.crowd || {}, key = has(S) ? [m && [m.group, m.law, m.to, m.left, m.told, !!S.bill && S.bill.law + S.bill.to, quiet(S)], k && [k.group, k.left], c.seen, c.card].join() : ''; if (key === el0) return; el0 = key;
    el.hidden = !key; if (key) { el.className = 'mob' + look(S); el.innerHTML = inside(S); el.setAttribute('aria-label', label(S)); } else el.innerHTML = '';
  }

  R.crowd = {
    card, draw, leads,
    // What a month brought: a card at the start, at the last warning and when they strike; the warnings between only call from the banner
    after(S, ev, quick) {
      for (const e of ev) { const set = card => { S.crowd = { seen: 0, ...(e.type === 'move-start' ? {} : S.crowd), card: quick ? null : card }; };
        if (e.type === 'move-start') set('start'); else if (e.type === 'strike') set('strike'); else if (e.type === 'move-grow' && S.move && S.move.told >= T().warn.length) set('last'); }
      if (!has(S)) delete S.crowd;
    },
    waits: S => !!(has(S) && S.crowd && S.crowd.card),
    open() { const S = R.game.S; if (!has(S) || R.event.isOpen()) return; card(S); },
    // Its banner for the house, and who asks for a law: the heads and the step, or ''
    bar: S => has(S) ? `<button class="mob${look(S)}" data-mob="1" aria-label="${label(S)}">${inside(S)}</button>` : '',
    head: (S, law, to, h) => R.move && S.move && S.move.law === law && (to === undefined || S.move.to === to) ? `<span class="who1" role="img" aria-label="${esc(G(S.move.group).name)}">${R.figure(kinds(S, S.move.group)[0] + 'Head', h)}${pic('fist', Math.round(h * 0.6))}</span>` : '',
  };
})();
