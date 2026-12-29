var R = globalThis.R = globalThis.R || {};
// Movements: a group nobody in the government speaks for gathers behind the law it wants most. Answer it, or sit it out and get a strike.
// The game's own crowds: no movement, union or strike of history is meant or named. One at a time.
// S.move = { group, law, to, left, size, areas: { area: 0..3 }, home, told, calm, first, heard }: left = months until the strike, size = 0..1, home = where most of them live, told = how many warnings were given, first = where it gathered, heard = months its clock stood still
// S.strike = { group, left, areas }; S.moveWait = months until the next may start; S.talked = { group: how often it was talked down }; S.moved = { group: the month it last gathered, counted from the start }. All may be missing in an older reign.
// Read elsewhere: R.gov.opens opens S.move's law, R.laws.odds adds to its odds.
(() => {
R.MOVETUNE = {
  first: 18, rest: 18, soon: 4,           // months without one: at the start; after an answer or a strike; after talking it down
  below: 47, year: 4, home: 9,            // a group gathers below this approval, and a bit sooner for each year since it last did (or since the start); it goes home when approval is up by `home`
  mine: 0.5, yearMine: 0.02,              // a group with this part of its voters behind the government is not left out; also a bit more each year
  pause: 84, back: 12,                    // months until the same group can gather again; sooner if it was only talked down
  months: 30, warn: [20, 10, 4],          // on the clock; the warnings, months before the strike
  crowds: 9,                              // landskap with a crowd when it is at its biggest
  won: 9, talk: 50, more: 80, again: 1.5, // trust when the law passes; coins to talk it down, and more the bigger it is; this much more on top each time for the same group
  word: 5, wordMax: 10,                            // trust instead of coins when the bank says no; dearer each time too, up to wordMax: a strike must stay worse
  sour: 4, sad: 0.06, many: 0.1,          // where a crowd gathers: an angry one counts for this many more, and each point of mood below `below` for this part more; how much the number of people there counts, 0..1
  strike: 6, trust: 12, drain: 4, tax: 0.35, mem: 10,  // months; trust at once, and each month of it; the part of the tax that stays away where the crowd is biggest; how much they hold it against you
};
const T = () => R.MOVETUNE, sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), G = id => R.GROUPS.find(g => g.id === id), key = x => x.law + x.to;
const trust = (S, x) => { S.trust = Math.max(R.LAWTUNE.trust.min, Math.min(R.LAWTUNE.trust.max, S.trust + x)); };
const start = S => { const d = R.packs[S.pack].eras[S.era].start; return S.year * 12 + S.month - d.year * 12 - d.month; }; // months since the first
const live = (a, g) => sum(Object.keys(g.of), k => g.of[k] * a.pops[k].n * (1 + T().sour * (a.pops[k].angry || 0)) * Math.max(0.2, 1 + (T().below - R.hands.felt(a, k)) * T().sad)) / R.pops.adults(a) ** (1 - T().many); // many among the others, the sad and the angry first; how many live there counts too, but not so much that it is always the same place
const homes = (S, g) => S.areas.map(a => [live(a, g), a.id]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
// How much of a group's voters stands behind the government, 0..1
function behind(S, g) { const c = R.gov.clout(S), t = sum(Object.keys(g.of), k => g.of[k] * c[k]); return sum(Object.keys(g.of), k => g.of[k] * c[k] * sum(S.gov, p => S.support[p][k])) / t; }
// The step a group wants most and that isn't promised yet, or null
function wish(S, g) {
  const c = R.gov.clout(S), l = R.gov.moves(S).filter(x => !(S.owed || []).some(o => o.promise && o.law === x.law)).map(x => [R.gov.heard(S, g, x, c), x]).filter(x => x[0] > R.LAWTUNE.wants).sort((x, y) => y[0] - x[0])[0];
  return l ? { law: l[1].law, to: l[1].to } : null;
}
// The crowds: the biggest where most of them live, 0..3 in each landskap
function crowds(S, g, size) { const n = T().crowds, l = homes(S, g), out = {}; l.forEach((id, i) => { out[id] = i >= n ? 0 : Math.max(i ? 0 : 1, Math.min(3, Math.round(3.4 * size * (1 - i / n * 0.8)))); }); return out; }
// Years a group has waited for its turn: the same for all, so nobody is forgotten and nobody shouts all the time
const waited = (S, g) => (start(S) - ((S.moved || {})[g.id] ?? 0)) / 12, rests = (S, g) => (S.moved || {})[g.id] !== undefined && waited(S, g) * 12 < T().pause;
const limit = (S, g) => T().below + T().year * waited(S, g), out = (S, g) => behind(S, g) < T().mine + T().yearMine * waited(S, g);
function gather(S) {
  const now = R.gov.groups(S).approval, l = R.GROUPS.filter(g => !rests(S, g) && now[g.id] < limit(S, g) && out(S, g)).sort((x, y) => now[x.id] - limit(S, x) - now[y.id] + limit(S, y));
  for (const g of l) { const x = wish(S, g); if (x) { S.move = { group: g.id, ...x, left: T().months, size: 0, home: homes(S, g)[0], first: homes(S, g)[0], heard: 0, told: 0, calm: now[g.id] + T().home, areas: crowds(S, g, 0) }; S.moved = { ...S.moved, [g.id]: start(S) }; return { type: 'move-start', area: S.move.home, group: g.id, law: x.law, to: x.to }; } }
  return null;
}
const end = (S, wait) => { S.move = null; S.moveWait = wait; };
const tabled = S => !!S.bill && !!S.move && key(S.bill) === key(S.move);
const say = (S, type, more) => ({ type, area: S.move.home, group: S.move.group, law: S.move.law, to: S.move.to, ...more });

R.move = {
  behind, wish, limit, out, rests,
  // Everything a card or the map needs, or null: who, why, where, how long, and what each answer costs; promise: months to keep it, trust when kept, trust lost when broken
  info(S) {
    const m = S.move; if (!m) return null; const g = G(m.group), a = R.area(S, m.home) || S.areas[0], kinds = Object.keys(g.of).sort((x, y) => g.of[y] * a.pops[y].n - g.of[x] * a.pops[x].n);
    return { group: m.group, law: m.law, to: m.to, left: m.left, size: m.size, home: a.id, areas: { ...m.areas }, kinds, tabled: tabled(S), approval: R.gov.groups(S).approval[m.group],
      why: R.pops.why(S, a, kinds[0]).filter(x => !x.base).sort((x, y) => x.points - y.points).filter((x, i) => !i || x.points < 0).slice(0, 2), // what weighs on them most: the same icons as on the pop card
      odds: R.laws.odds(S, m.law, m.to), against: S.gov.filter(p => R.gov.stance(S, p, m.law, m.to) < 0), price: this.price(S), promise: { months: R.LAWTUNE.promise, kept: R.LAWTUNE.kept, broken: R.LAWTUNE.broken }, answers: Object.fromEntries(['law', 'promise', 'talk'].map(h => [h, this.why(S, h)])),
      strike: { months: T().strike, trust: T().trust + T().drain * T().strike, coins: Math.round(this.loss(S, crowds(S, g, 1))) } }; // coins a month, when it comes
  },
  // What talking it down costs now: { coins, trust }, one of them 0. Cheaper early, dearer every time
  price(S) { const n = (1 + T().again) ** ((S.talked || {})[S.move.group] || 0), c = Math.round((T().talk + T().more * S.move.size) * n); return S.coins - c < R.TUNE.credit ? { coins: 0, trust: Math.min(T().wordMax, Math.round(T().word * n)) } : { coins: c, trust: 0 }; },
  // Why an answer isn't possible, or null. 'none' (no movement), 'over'; for the law R.laws.why, or 'busy' when it is on the table already; for a promise 'against' (a partner stops it) or 'tabled'. Talking always works
  why(S, how) {
    if (S.over) return 'over'; if (!S.move) return 'none'; const m = S.move;
    if (how === 'law') return R.laws.why(S, m.law, m.to);
    if (how === 'promise') return tabled(S) ? 'tabled' : S.gov.length && !S.gov.some(p => R.gov.stance(S, p, m.law, m.to) < 0) ? null : 'against';
    return how === 'talk' ? null : 'unknown';
  },
  // 'law' lays it, and the crowd waits while it is on the table; 'promise' sends it home, and now you owe it; 'talk' sends it home for a while -> { events } or false
  answer(S, how) {
    if (this.why(S, how)) return false; const m = S.move;
    if (how === 'law') return R.laws.lay(S, m.law, m.to);
    S.quiet = 0;
    if (how === 'promise') { S.owed.push({ party: null, group: m.group, law: m.law, to: m.to, left: R.LAWTUNE.promise, promise: true }); const ev = [say(S, 'promise', { area: null }), say(S, 'move-home', { how })]; end(S, T().rest); return { events: ev }; }
    const p = this.price(S), ev = [say(S, 'move-home', { how })]; S.coins -= p.coins; trust(S, -p.trust); S.talked = { ...S.talked, [m.group]: ((S.talked || {})[m.group] || 0) + 1 }; S.moved = { ...S.moved, [m.group]: start(S) - T().pause + T().back }; end(S, T().soon); return { events: ev };
  },
  // The part of its tax a landskap pays: all of it, or less where people strike
  tax: (S, a) => S.strike ? 1 - T().tax * (S.strike.areas[a.id] || 0) / 3 : 1,
  // coins a month that stay away with crowds like these
  loss(S, areas) { return sum(S.areas, a => R.budget.taxOf({ ...S, strike: null }, a) * T().tax * (areas[a.id] || 0) / 3); },
  // One month, after laws and trust. busy: this month has a hearing, a campaign or an election already, so nobody gathers or strikes yet. -> events
  tick(S, busy) {
    const ev = []; if (S.over) { S.move = null; S.strike = null; return ev; }
    if (S.strike && S.trust >= R.LAWTUNE.trust.low) trust(S, -T().drain); // every month of it hurts, until there is little left to lose
    if (S.strike && --S.strike.left <= 0) { ev.push({ type: 'strike-over', area: null, group: S.strike.group }); S.strike = null; }
    if (S.moveWait === undefined) S.moveWait = Math.max(6, T().first - start(S) + 1);
    const m = S.move;
    if (!m) { if (S.moveWait > 0) S.moveWait--; if (S.moveWait <= 0 && !S.strike && !S.tour && !busy && S.gov.length) { const e = gather(S); if (e) ev.push(e); } return ev; }
    m.first = m.first || m.home; const g = G(m.group), done = S.law[m.law].at === m.to && S.law[m.law].age <= 1;
    if (done) { trust(S, T().won); ev.push(say(S, 'move-won')); end(S, T().rest); return ev; }
    if (R.gov.groups(S).approval[m.group] > Math.max(m.calm, T().below + T().home)) { ev.push(say(S, 'move-home', { how: 'glad' })); end(S, T().rest); return ev; } // life got better: nothing left to shout about
    if (!R.gov.moves(S).some(x => key(x) === key(m))) { const x = wish(S, g); if (!x) { ev.push(say(S, 'move-home', { how: 'none' })); end(S, T().rest); return ev; } Object.assign(m, x); ev.push(say(S, 'move-turn')); } // the law moved: they want the next one
    if (tabled(S)) return ev; // on the table: they wait and see
    if (busy && m.left <= 1) return ev;
    if (R.hands.listens(S)) { m.heard = (m.heard || 0) + 1; return ev; } // somebody listens: the clock stands still
    m.left--; m.size = 1 - m.left / T().months; m.areas = crowds(S, g, m.size); m.home = homes(S, g)[0];
    if (m.left <= 0) { S.strike = { group: m.group, left: T().strike, areas: { ...m.areas } }; trust(S, -T().trust); for (const a of S.areas) { for (const k in g.of) R.pops.remember(a, k, -T().mem * g.of[k]); a.mood = R.mood.of(a); } ev.push(say(S, 'strike')); end(S, T().rest); }
    else if (m.told < T().warn.length && m.left <= T().warn[m.told]) { m.told++; ev.push(say(S, 'move-grow', { left: m.left })); }
    return ev;
  },
};
})();
