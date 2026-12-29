var R = globalThis.R = globalThis.R || {};
// Up close: a helping hand for one kind of people in one landskap, and people who turn loyal or angry. Numbers live in R.HANDTUNE (data/pops.js), all of them GAME numbers.
// On a pop: loyal, angry (0..1), hand, handLeft, handRest, handFace (the face when it was given, 0 = worst). All may be missing: a reign of before the hands goes on, and nobody has made up their mind.
(() => {
const T = () => R.HANDTUNE, P = () => R.pops, KEYS = () => R.pops.KEYS, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), sum = (l, f) => l.reduce((s, x) => s + f(x), 0), part = x => clamp(x, 0, 1);
const soft = p => (p.loyal || 0) - (p.angry || 0), group = id => R.GROUPS.find(g => g.id === id), kinds = g => Object.keys(g.of);
// Where people would rather live: town work, moods, room and what stands there
const pull = a => 100 * sum(['work', 'desk', 'staff'], k => a.pops[k].n) / P().adults(a) + 0.3 * (a.mood - 50) - 0.3 * P().size(a) + 4 * a.projects.filter(p => p.left <= 0).length;
const better = (S, a) => { const me = pull(a); return R.neighbours(S, a.id).map(id => R.area(S, id)).map(b => [pull(b) - me, b]).sort((x, y) => y[0] - x[0])[0] || [0, null]; };
// What a hand gives them, in points of living, the longer the closer
function gift(S, a, k, h) {
  const t = T()[h], some = x => t.gift + t.more * part(x / t.per);
  return h === 'teach' ? some(a.pops[t.to[k]].living - a.pops[k].living) : h === 'move' ? some(better(S, a)[0]) : h === 'home' ? some(P().size(a) - 100) * R.POPRULES.crowd[k] : 0;
}
const loud = a => clamp(Math.sqrt(a.weight), T().loudMin, T().loudMax), near = (a, b) => T().near * P().room(P().adults(b), P().adults(a)); // how far a hand is heard; what of it reaches the people next door: less when they are many more
const calms = p => T().listen.mem + T().listen.more * (p.angry || 0); // listening: better memories a month, the angrier the more
const price = (a, h) => Math.round(T().cost[h] * R.budget.heavy(a)), used = S => sum(S.areas, a => KEYS().filter(k => a.pops[k].hand).length);
const faceNo = (a, k) => { const F = R.TUNE.mood.faces, f = R.mood.faceAt({ face: F[0].id }, P().mood(a, k)).id; return F.findIndex(x => x.id === f); };
const saddest = a => KEYS().filter(k => P().share(a, k) > 0.03).sort((x, y) => P().mood(a, x) - P().mood(a, y))[0];
const minds = (a, k) => { const o = saddest(a); return o && o !== k && P().mood(a, o) < P().mood(a, k) - T().gap ? o : null; };
// Who leads the crowd: its kinds, where it first gathered; one ear is enough
const first = S => S.move && R.area(S, S.move.first || S.move.home) || null, heard = S => { const a = first(S); return !!a && kinds(group(S.move.group)).some(k => a.pops[k].hand === 'listen'); };
const head = (S, a, k) => first(S) === a && !!group(S.move.group).of[k] && !heard(S);
let last = null; // the hand that can still be taken back: until the card closes or a month passes

R.hands = {
  gift, soft, head, better, loud,
  list: S => S.areas.flatMap(a => KEYS().filter(k => a.pops[k].hand).map(k => ({ area: a.id, pop: k, kind: a.pops[k].hand, left: a.pops[k].handLeft }))),
  // why: 'over', 'has', 'rest', 'kind' (nothing it could do for them), 'calm' (nobody angry), 'full' (three already), 'coins' (never on credit), or null
  can(S, id, k, h) {
    const a = R.area(S, id), p = a && a.pops[k], t = T(), why = !p || !t.cost[h] ? 'kind' : S.over ? 'over' : p.hand ? 'has' : p.handRest ? 'rest' : (h === 'teach' && !t.teach.to[k]) || (h === 'move' && !(t.move.who.includes(k) && better(S, a)[0] > 0)) ? 'kind'
      : h === 'listen' && !((p.angry || 0) > 0.05 || head(S, a, k)) ? 'calm' : used(S) >= t.max ? 'full' : S.coins - price(a, h) < 0 ? 'coins' : null; return { ok: !why, why };
  },
  // cost: coins, once; arrows: 1 to 3, how much it helps here; to: the kind they become, or the landskap they go to; minds: the saddest kind, when it would be hurt
  preview(S, id, k, h) {
    const a = R.area(S, id), t = T(), to = h === 'teach' ? t.teach.to[k] || null : h === 'move' && t.move.who.includes(k) && better(S, a)[0] > 0 ? better(S, a)[1].id : null, no = (h === 'teach' || h === 'move') && !to;
    const x = no ? 0 : h === 'listen' ? 2 * calms(a.pops[k]) + (head(S, a, k) ? 2 : 0) : gift(S, a, k, h); return { cost: price(a, h), arrows: 1 + t.arrows.filter(y => x >= y).length, to, minds: minds(a, k) };
  },
  give(S, id, k, h) {
    if (!this.can(S, id, k, h).ok) return false; const a = R.area(S, id), p = a.pops[k], c = price(a, h), o = minds(a, k), q = R.asks.at(S, id), wish = q && q.lever === 'hand' && q.pop === k && q.choice === h, events = [];
    last = { S, a, c, asks: S.asks, mood: a.mood, pops: Object.fromEntries(KEYS().map(k => [k, { ...a.pops[k] }])), run: [S.streak, S.streakLeft, S.streakMax, S.best, S.last, S.quiet] };
    S.coins -= c; p.hand = h; p.handLeft = T().months; p.handFace = faceNo(a, k); if (o) P().remember(a, o, T().envy); S.quiet = 0;
    if (wish) { R.asks.feel(a, k, R.TUNE.ask.yes); S.asks = S.asks.filter(x => x !== q); S.streak++; S.streakLeft = S.streakMax = R.TUNE.streak.hold; S.best = Math.max(S.best, S.streak); S.last = id; events.push({ type: 'ask-yes', area: id }); }
    else if (q && q.lever === 'hand' && q.pop === k) S.asks = S.asks.filter(x => x !== q); // another hand than they asked for: no joy, but nothing to wait for either
    a.mood = R.mood.of(a); return { events, cost: c };
  },
  // Takes the last one back, with every coin, as if it never was -> { events } or false
  undo(S) {
    const l = last; if (!l || l.S !== S || !S.areas.includes(l.a)) return false; last = null; S.coins += l.c; for (const k of KEYS()) { const p = l.a.pops[k]; for (const f in p) if (!(f in l.pops[k])) delete p[f]; Object.assign(p, l.pops[k]); }
    l.a.mood = l.mood; S.asks = l.asks; [S.streak, S.streakLeft, S.streakMax, S.best, S.last, S.quiet] = l.run; return { events: [] };
  },
  keep() { last = null; },
  side: p => ({ loyal: p.loyal || 0, angry: p.angry || 0 }),
  // The mood that counts when people vote or gather
  felt: (a, k) => clamp(P().mood(a, k) + T().heart * soft(a.pops[k]), 0, 100),
  // For a law's odds: the loyal among those who lose by it sit still, the angry shout, and a hand holds them up. o = R.gov.feel, c = R.gov.clout
  odds(S, o, c) { const t = T(), l = KEYS().filter(k => o[k] < 0); return t.word * sum(S.areas, a => loud(a) * l.filter(k => a.pops[k].hand).length) + t.odds * sum(l, k => c[k] * P().average(S, k, a => soft(a.pops[k]))); },
  // Coins to make up for a law: half when one of the group has a hand
  mend: (S, id) => Math.round(R.LAWTUNE.mend * (kinds(group(id)).some(k => S.areas.some(a => a.pops[k].hand)) ? T().mend : 1)),
  // Somebody listens to the crowd, and its clock has not stood still for long enough yet
  listens: S => !!S.move && (S.move.heard || 0) < T().quiet && heard(S),
  // The hand that would help this kind most here, for a wish -> kind or null
  best(S, a, k) { const l = ['teach', 'move', 'home', 'listen'].filter(h => [null, 'coins'].includes(this.can(S, a.id, k, h).why)).map(h => [h === 'listen' ? 0.4 + 7 * (a.pops[k].angry || 0) : gift(S, a, k, h), h]).sort((x, y) => y[0] - x[0])[0]; return l ? l[1] : null; },
  // One month, after R.pops.tick -> events hand-done { thanks }, and the first turn-loyal and turn-angry of a reign
  tick(S) {
    const t = T(), ev = [], glide = R.POPRULES.glide; if (!S.still) last = null;
    for (const a of S.areas) for (const k of KEYS()) {
      const p = a.pops[k]; if (p.handRest) p.handRest--;
      if (p.hand) {
        const h = p.hand, x = gift(S, a, k, h) * glide, next = R.neighbours(S, a.id).map(id => R.area(S, id)), up = (p, x) => { p.living = Math.min(100, p.living + x); }; up(p, x); for (const b of next) up(b.pops[k], x * near(a, b));
        if (h === 'teach') { const n = p.n * t.teach.a; p.n -= n; a.pops[t.teach.to[k]].n += n; }
        if (h === 'move') { const [d, b] = better(S, a); if (d > 0) { const n = p.n * t.move.a * P().room(P().adults(a), P().adults(b)), c = a.young * n / P().adults(a); p.n -= n; b.pops[k].n += n; a.young -= c; b.young += c; } }
        if (h === 'listen') { const calm = (b, w) => { const q = b.pops[k], mem = calms(p); P().remember(b, k, mem * w); if (q.angry) q.angry *= 1 - t.listen.calm * w; }; for (const b of next) calm(b, near(a, b)); calm(a, 1); }
        if (--p.handLeft <= 0) { const thanks = faceNo(a, k) > (p.handFace || 0); if (thanks && !S.still) S.trust = Math.min(R.LAWTUNE.trust.max, S.trust + t.thanks * loud(a)); p.hand = null; p.handLeft = 0; p.handRest = t.rest; ev.push({ type: 'hand-done', area: a.id, pop: k, kind: h, thanks }); }
      }
      const m = P().mood(a, k), was = [p.loyal || 0, p.angry || 0], free = 1 - was[0] - was[1], g = part((m - t.glad) / t.span), b = part((t.sour - m) / t.span);
      p.loyal = part(was[0] * (1 - t.fade - t.turn * b) + t.up * g * free); p.angry = part(was[1] * (1 - t.fade - t.turn * g) + t.up * b * free);
      if (!S.still) for (const [f, i] of [['loyal', 0], ['angry', 1]]) if (p[f] >= 1 / 3 && was[i] < 1 / 3 && !(S.turned || {})[f]) { S.turned = { ...S.turned, [f]: true }; ev.push({ type: 'turn-' + f, area: a.id, pop: k }); }
    }
    return ev;
  },
};
})();
