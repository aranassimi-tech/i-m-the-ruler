var R = globalThis.R = globalThis.R || {};
// Page start, frame loop and wiring.
(() => {
  let S, last = 0, quick = false, live = false; // live: this reign ends while you watch, so dusk falls before the last page
  const changeOf = f => (R.eraOf(S).changes || []).find(c => c.fact === f);

  // Checked people only; the stand-ins never reach the screen.
  R.people = id => {
    const def = R.eraOf(S).areas.find(a => a.id === id); if (!def || S.changed.some(f => (changeOf(f) || {}).into === id)) return null;
    const v = R.value(def.people.fact); if (v && typeof v === 'object') return v.placeholder ? null : v.value ?? null;
    return typeof v === 'number' ? v : null;
  };

  const G = R.game = {
    get S() { return S; },
    running: () => R.clock.running() && !S.over,
    hold: why => R.clock.hold(why), free: why => R.clock.release(why),
    speed(i) {
      if (S.over || R.event.isOpen()) return;
      R.clock.set(i); R.hud.speed(i); R.sheet.close(); R.folk.close0(); R.house.close();
    },
    save() { R.save.write(S); },
    say(ev) { R.ticker.push(R.ticker.filter ? R.ticker.filter(ev, S) : ev, S); },
    fit() { R.map.resize(); },
    // A saved reign goes on in the same month, paused; without one a new reign starts.
    start(saved) {
      R.end.clear(); live = false; S = saved || R.newGame(R.packs.sweden, 'folkhemmet');
      R.sheet.close(); R.folk.close0(); R.house.close(true); R.night.clear(); R.event.clear(); R.clock.reset(); if (document.hidden) R.clock.hold('hidden');
      R.hud.preview(null); R.hud.end(S.over); R.hud.speed(0); R.ticker.reset(); R.map.clearPreview(); R.map.select(null); R.map.draw(S, 0); R.hud.draw(S);
      if (!saved) R.ticker.push([{ type: 'start' }], S);
      next(); // a reign begins with a government
    },
    renew() { R.save.clear(); G.start(); },
    step() {
      const was = quick ? null : R.house.before(S), ev = R.tick(S); R.house.after(S, was, ev); if (!quick && ev.some(e => e.type === 'campaign')) S.night = { campaign: true }; // its card waits, also over a reload
      R.crowd.after(S, ev, quick); R.partner.after(S, ev, quick);
      G.say(ev); G.save(); R.sheet.refresh(S); R.folk.refresh(S); R.house.refresh(S);
      if (S.over) { R.sheet.close(); R.folk.close0(); R.house.close(); R.clock.set(0); R.hud.end(true); live = !quick; }
      next();
    },
  };
  // A hearing first: no month passes until it is answered. A law that passed or fell. Then real events, one card at a time, what a closed page left open, and elections. They wait in S.cards until they are closed, also over a reload.
  // After the last month and its cards comes the last page (end.js).
  function next() {
    if (R.event.isOpen()) return; if (S.hearing) return R.event.hearing(S, next); if (S.news) return R.house.moment(S, next); if (R.partner.waits(S)) return R.partner.card(S, next); if (R.crowd.waits(S)) return R.crowd.card(S, next);
    while (S.cards.length && !changeOf(S.cards[0])) R.closeCard(S, S.cards[0]);
    const f = S.cards[0]; if (f) R.event.show(changeOf(f), () => { R.closeCard(S, f); G.save(); next(); }); else if (S.night && S.night.campaign && !S.gov.length || !R.night.resume(S, after)) election(); // no pledge without a government: form one first
  }
  // Election day: the count, the night, then the house, where you may form anew. When the last partner has walked out you need new ones at once
  function election() {
    if (S.over) return R.end.open(S, live);
    if (R.vote.due(S) !== 'vote') { if (!S.gov.length && !S.over) { if (quick) R.gov.form(S, R.parties.ids(S).slice(0, 3)); else R.house.open('gov'); } return; }
    const r = R.vote.count(S); if (!quick) R.night.play(r, after);
  }
  // go = the advice of the night, when it was tapped
  function after(r, go) { if (r && r.seats && !S.over) { if (go && go.do === 'people') R.folk.open(S); else R.house.open(go && go.do === 'law' && S.gov.length ? 'law:' + go.law : 'gov', r.next && r.next.do === 'form' ? r.next.set : null); } G.save(); next(); }

  function frame(t) {
    const dt = Math.min(1000, t - last); last = t;
    if (R.clock.frame(dt)) G.step();
    R.map.draw(S, dt); R.hud.draw(S); R.crowd.draw(S); if (R.handrow) R.handrow.draw(); R.ticker.draw(dt);
    requestAnimationFrame(frame);
  }

  R.hud.init(); R.folk.init(); R.map.init(R.$('#map')); G.start(R.save.read());
  R.$('#map').addEventListener('click', e => {
    if (R.event.isOpen() || R.hud.shut()) return;
    const b = R.$('#map').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, far = R.map.hitEdge && R.map.hitEdge(x, y); if (far) return R.map.scrollTo(far); // a wish off the screen
    if (R.map.hitBanner && R.map.hitBanner(x, y)) return R.crowd.open(); // the movement's banner at its home
    const w = R.map.hitWave && R.map.hitWave(x, y); if (w) { R.map.waved(); if (!S.over) R.sheet.open(S, w.area, w.pop); return; } // a hand is done, and they wave
    const id = R.map.hit(x, y);
    const k = R.folk.one(); R.folk.close0(); // from the coloured map straight to that kind in that landskap
    if (id && !S.over) R.sheet.open(S, id, k); else R.sheet.close();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { R.clock.hold('hidden'); G.save(); } else R.clock.release('hidden'); });
  addEventListener('pagehide', () => G.save());
  addEventListener('resize', () => R.map.resize());
  requestAnimationFrame(t => { last = t; frame(t); });

  // For tests and play-checks: jump n months ahead; stops at an event card or at the end. Elections are counted without their screens; step() is a month as it is played.
  window.__ruler = {
    hit(x, y) { const b = R.$('#map').getBoundingClientRect(); return R.map.hit(x - b.left, y - b.top); },
    get S() { return S; }, R, step: () => G.step(), jump(n) { quick = true; while (n-- > 0 && !S.over && !R.event.isOpen()) G.step(); quick = false; return S.year + '-' + S.month; },
    to(y, m) { return this.jump((y - S.year) * 12 + m - S.month); } };
})();
