var R = globalThis.R = globalThis.R || {};
// Page start, frame loop and wiring.
(() => {
  let S, last = 0, jobs = [];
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
      R.clock.set(i); R.hud.speed(i); R.sheet.close();
    },
    say(ev) { R.ticker.push(R.ticker.filter ? R.ticker.filter(ev, S) : ev, S); },
    fit() { R.map.resize(); },
    start() {
      S = R.newGame(R.packs.sweden, 'folkhemmet'); jobs = [];
      R.sheet.close(); R.event.clear(); R.clock.reset(); if (document.hidden) R.clock.hold('hidden');
      R.hud.preview(null); R.hud.end(false); R.hud.speed(0); R.ticker.reset(); R.map.clearPreview(); R.map.select(null); R.map.draw(S, 0); R.hud.draw(S);
      R.ticker.push([{ type: 'start' }], S);
    },
    restart() { if (S.over) G.start(); },
    step() {
      const ev = R.tick(S);
      for (const e of ev) if (e.type === 'change') jobs.push(e.change || changeOf(e.fact)); // every real event gets its card
      G.say(ev); R.sheet.refresh(S); next();
      if (S.over) { R.sheet.close(); R.clock.set(0); R.hud.end(true); }
    },
  };
  // Real events, one card at a time.
  function next() { if (jobs.length && !R.event.isOpen()) R.event.show(jobs.shift(), next); }

  function frame(t) {
    const dt = Math.min(1000, t - last); last = t;
    if (R.clock.frame(dt)) G.step();
    R.map.draw(S, dt); R.hud.draw(S); R.ticker.draw(dt);
    requestAnimationFrame(frame);
  }

  R.hud.init(); R.map.init(R.$('#map')); G.start();
  R.$('#map').addEventListener('click', e => {
    if (R.event.isOpen()) return;
    const b = R.$('#map').getBoundingClientRect(), id = R.map.hit(e.clientX - b.left, e.clientY - b.top);
    if (id && !S.over) R.sheet.open(S, id); else R.sheet.close();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? R.clock.hold('hidden') : R.clock.release('hidden'));
  addEventListener('resize', () => R.map.resize());
  requestAnimationFrame(t => { last = t; frame(t); });

  // For tests and play-checks: jump n months ahead; stops at an event card or at the end.
  window.__ruler = {
    hit(x, y) { const b = R.$('#map').getBoundingClientRect(); return R.map.hit(x - b.left, y - b.top); },
    get S() { return S; }, R, jump(n) { while (n-- > 0 && !S.over && !R.event.isOpen()) G.step(); return S.year + '-' + S.month; },
    to(y, m) { return this.jump((y - S.year) * 12 + m - S.month); } };
})();
