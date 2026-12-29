var R = globalThis.R = globalThis.R || {};
(() => {
// The rules: areas, levers, neighbours, streak, months and dated map changes. No page code. Every number in R.TUNE is a GAME number.
R.packs = R.packs || {};
R.TUNE = {
  startCoins: 120, cap: 999, low: 30, pace: 0.10, cooldown: 12,
  stateCost: 98, stateGrow: 1.3, stateFollow: 1, greed: { over: 200, per: 60, max: 8 }, // the state's bill a month at the start; each January adds the country's growth, stateGrow, and 1 per 60 coins over 200, 8 at most
  credit: -200, interest: 0.015, interestMax: 10, belt: 6, stateMin: 70, // the bank's line; past it the bill shrinks by belt each January, down to stateMin
  upkeep: { small: 0.4, big: 1 }, // a standing project a month
  tax: { low: { inc: 7 }, normal: { inc: 10 }, high: { inc: 13 } }, // what each kind of people feels of it: data/pops.js
  services: { lean: { cost: 3 }, normal: { cost: 6 }, generous: { cost: 8 } },
  project: { small: { cost: 60, build: 6 }, big: { cost: 150, build: 18 } },
  projectLasts: 120, projectMax: 2, priceFloor: 0.5, // the lowest weight a project's price counts with
  history: 24, growStep: 20, ripple: 2, idle: 8, ahead: 24, // ahead: how many months a preview looks
  mood: { fade: 0.04, sticky: 1, debtPer: 50, debtMax: 6,
    faces: [{ id: 'sulk', from: 0, pay: 0.65 }, { id: 'grumpy', from: 20, pay: 0.85 }, { id: 'calm', from: 34, pay: 1 }, { id: 'happy', from: 62, pay: 1.05 }] },
  ask: { max: 3, first: 3, gap: [3, 5], open: 12, rest: 24, luck: 15, turns: 5, yes: 45, opens: 45, no: -34, others: 0.8 }, // max: how many may wait at once; opens: joy when a building they asked for is ready; turns: how many other kinds ask before one asks again; others: how much the rest of the landskap cares
  streak: { hold: 12, drop: 3 },
};
R.area = (S, id) => S.areas.find(a => a.id === id);
R.eraOf = S => (R.packs[S.pack] || S.pack).eras[S.era];
R.neighbours = (S, id) => S.links.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]);

// ---- dates and the pack ----
const monthNo = (y, m) => y * 12 + m - 1;
const dateNo = d => { const [y, m] = String(d).split('-').map(Number); return monthNo(y, m || 1); }; // '1968', '1968-01' or '1968-01-01'
const nowNo = S => monthNo(S.year, S.month);
const linksNow = S => R.eraOf(S).links
  .filter(l => (!l.from || dateNo(l.from) <= nowNo(S)) && (!l.to || nowNo(S) < dateNo(l.to)) && R.area(S, l.a) && R.area(S, l.b))
  .map(l => [l.a, l.b]);
const val = id => id && R.value ? R.value(id) : null;

// Weights come from people only when every area has a checked figure; else the placeholders' own weight.
function weights(areas) {
  const v = areas.map(a => val(a.people && a.people.fact)), n = v.map(x => x && typeof x === 'object' ? (x.placeholder ? null : x.value) : x);
  if (n.every(x => typeof x === 'number' && x > 0)) { const avg = n.reduce((s, x) => s + x, 0) / n.length; return n.map(x => x / avg); }
  return v.map(x => x && x.placeholder && x.weight || 1);
}

// Every area starts alike (the Director, 28 Dec 2026). seed: who speaks up and when, never who lives where; the same seed and the same levers give the same reign
R.newGame = function (pack, era, seed) {
  if (typeof pack === 'string') pack = R.packs[pack];
  era = era || Object.keys(pack.eras)[0];
  if (!R.packs[pack.id]) R.packs[pack.id] = pack;
  const E = pack.eras[era], w = weights(E.areas);
  seed = (seed === undefined ? Math.floor(Math.random() * 4294967296) : seed) >>> 0;
  const S = { v: 3, seed, reign: seed, // seed moves on with every draw of luck, reign stays
    pack: pack.id, era, year: E.start.year, month: E.start.month, coins: R.TUNE.startCoins, net: 0, over: false,
    areas: E.areas.map((a, i) => ({ id: a.id, name: a.name, weight: w[i], size: 100, startSize: 100, tax: 'normal', services: 'normal',
      wait: { tax: 0, services: 0 }, waitMax: { tax: R.TUNE.cooldown, services: R.TUNE.cooldown }, // left / full length, for the ring
      projects: [], history: [100], mark: 100, trend: 0, drift: 0, rippled: false,
      mood: 50, face: 'calm', asked: null })), // asked: month number of its last request
    links: [], changed: [], said: {}, quiet: 0, // said: the ticker's memory, see R.ticker.filter
    state: R.TUNE.stateCost, low: false, full: false, debt: false,
    asks: [], heard: [], nextAsk: R.TUNE.ask.first, cards: [], // cards: facts whose event card isn't closed yet
    streak: 0, streakLeft: 0, streakMax: 0, best: 0, last: null }; // last: where you were kind last
  R.pops.start(S, E.areas);
  for (const a of S.areas) a.mood = R.mood.of(a);
  S.wealth = R.budget.wealth(S);
  S.links = linksNow(S);
  S.net = R.budget.net(S);
  return S;
};

// ---- levers ----
// Where the size is heading, two years from now at today's pace
R.target = (S, id) => { const a = R.area(S, id); return a.size + a.trend * R.TUNE.ahead; };

// why: 'over', 'unknown', 'same', 'wait' (cooldown), 'building', 'slots' (two already) or 'coins' (past the bank's line)
R.can = function (S, id, lever, choice) {
  const a = R.area(S, id), T = R.TUNE, no = why => ({ ok: false, why });
  if (!a || !['tax', 'services', 'project'].includes(lever) || !Object.hasOwn(T[lever], choice)) return no('unknown');
  if (S.over) return no('over');
  if (lever !== 'project') { if (a[lever] === choice) return no('same'); if (a.wait[lever] > 0) return no('wait'); }
  else { if (a.projects.some(p => p.left > 0)) return no('building'); if (a.projects.length >= T.projectMax) return no('slots'); }
  // Past its line the bank only allows levers that earn: tax up, services down. Those are the unkind ones.
  const left = S.coins - (lever === 'project' ? R.budget.price(S, id, choice) : 0);
  return left < T.credit && R.asks.kind(a, lever, choice) ? no('coins') : { ok: true, why: null };
};

// The one place a lever changes the game: money, request, memory and streak. Used by R.pull on S and by R.preview on a copy.
function apply(S, id, lever, choice) {
  const a = R.area(S, id), T = R.TUNE, kind = R.asks.kind(a, lever, choice), granted = R.asks.granted(S, id, lever, choice);
  let cost = 0;
  if (lever === 'project') {
    cost = R.budget.price(S, id, choice);
    S.coins -= cost;
    a.projects.push({ kind: choice, left: T.project[choice].build, life: T.projectLasts, pop: granted ? R.asks.at(S, id).pop : null }); // pop: who asked for it
  } else { a[lever] = choice; a.wait[lever] = a.waitMax[lever] = T.cooldown; }
  if (granted) { R.asks.feel(a, R.asks.at(S, id).pop, T.ask.yes); S.asks = S.asks.filter(q => q.area !== id); }
  const longer = granted || (kind && S.last !== null && R.neighbours(S, id).includes(S.last));
  if (longer) { S.streak++; S.streakLeft = S.streakMax = T.streak.hold; S.best = Math.max(S.best, S.streak); }
  if (kind) S.last = id;
  S.net = R.budget.net(S);
  return { cost, granted, longer };
}

// -> { ok, why, cost, events }: events are the ticker's, e.g. { type:'tax-low', area }
R.pull = function (S, id, lever, choice) {
  const c = R.can(S, id, lever, choice);
  if (!c.ok) return { ok: false, why: c.why, cost: 0, events: c.why === 'coins' ? [{ type: 'bank-no', area: null }] : [] };
  const { cost, granted, longer } = apply(S, id, lever, choice), events = [{ type: lever === 'project' ? 'project-start' : lever + '-' + choice, area: id }];
  if (granted) events.push({ type: 'ask-yes', area: id });
  if (longer && (S.streak === 2 || S.streak % 5 === 0)) events.push({ type: 'streak', area: null }); // not at every step
  S.quiet = 0;
  return { ok: true, why: null, cost, events };
};

// A copy the game can play on without touching the real one
const copy = S => ({ ...S, areas: S.areas.map(R.pops.copy), asks: S.asks.map(q => ({ ...q })), heard: S.heard.slice(), cards: S.cards.slice(), changed: S.changed.slice(), links: S.links, folk: JSON.parse(JSON.stringify(S.folk)) });
// Plays the copy on with nobody asking for anything -> the mood of one area after a year
function ahead(C, id) {
  C.asks = []; C.nextAsk = 1e9; let year = 0;
  for (let i = 1; i <= R.TUNE.ahead; i++) { R.tick(C); if (i === 12) year = R.area(C, id).mood; }
  return year;
}
// Only the money: { cost, perMonth, granted }. A project counts as finished.
function pay(S, C, id, lever, choice) {
  const before = R.budget.net(S), { cost, granted } = apply(C, id, lever, choice);
  if (lever === 'project') R.area(C, id).projects.at(-1).left = 0;
  return { cost, perMonth: R.budget.net(C) - before, granted };
}
R.quote = (S, id, lever, choice) => pay(S, copy(S), id, lever, choice);
// What R.pull would do, without doing it. A project shows its finished effect. Works when coins are short too (ask R.can for that).
// It plays the game's own months on two copies, with and without: mood is what it makes of the mood in a year, sizes are those in two years.
R.preview = function (S, id, lever, choice) {
  if (R.can(S, id, lever, choice).why === 'unknown') return null;
  const C = copy(S), O = copy(S), now = R.area(S, id), money = pay(S, C, id, lever, choice), pops = {};
  for (const k of R.pops.KEYS) { const from = R.pops.goal(S, now, k), to = R.pops.goal(C, R.area(C, id), k); if (Math.abs(to - from) > 1e-9) pops[k] = { from, to }; }
  const change = ahead(C, id) - ahead(O, id);
  return { ...money, // granted: this is what the area asks for
    pops, // the living each kind is heading for, without and with this; only the kinds that feel it
    mood: { from: now.mood, to: now.mood + change, face: R.mood.faceAt(now, now.mood + change).id }, // the face now is a.face
    own: { id, from: R.area(O, id).size, to: R.area(C, id).size },
    neighbours: R.neighbours(S, id).map(n => ({ id: n, points: R.area(C, n).size - R.area(O, n).size })), // people who come or go because of this
    months: lever === 'project' ? R.TUNE.project[choice].build : 0 };
};

// ---- dated map changes ----
const mix = (a, b, x, y) => (x * a.weight + y * b.weight) / (a.weight + b.weight);
function merge(S, ch) {
  const c = R.area(S, ch.from), k = R.area(S, ch.into), T = R.TUNE;
  if (!c || !k) return false;
  const n = Math.min(c.history.length, k.history.length), ch2 = c.history.slice(-n);
  k.history = k.history.slice(-n).map((h, i) => mix(c, k, ch2[i], h)); // the graph shows the two as one all along
  R.pops.merge(k, c);
  k.size = R.pops.size(k); k.mood = R.mood.of(k);
  for (const f of ['trend', 'drift']) k[f] = mix(c, k, c[f], k[f]);
  k.mark = Math.round(k.size / T.growStep) * T.growStep;
  k.face = R.mood.faceAt(k, k.mood).id;
  k.weight += c.weight;
  k.projects = [...k.projects, ...c.projects]
    .sort((x, y) => T.project[y.kind].cost - T.project[x.kind].cost || y.left + y.life - x.left - x.life).slice(0, T.projectMax);
  S.asks = S.asks.filter(q => q.area !== c.id);
  S.areas.splice(S.areas.indexOf(c), 1);
  return true;
}
// Does every change whose date has come, once each. A 'headline' only makes its event: a card, nothing on the map moves. -> events { type:'change', fact, change }
R.applyChanges = function (S) {
  const ev = [];
  for (const change of R.eraOf(S).changes || []) {
    if (S.changed.includes(change.fact) || dateNo(change.date) > nowNo(S)) continue;
    S.changed.push(change.fact);
    if (change.type === 'merge' && !merge(S, change)) continue;
    const a = R.area(S, change.into);
    if (a && change.name) a.name = change.name;
    S.cards.push(change.fact); // until R.closeCard
    ev.push({ type: 'change', fact: change.fact, change });
  }
  S.links = linksNow(S);
  S.net = R.budget.net(S);
  return ev;
};

R.closeCard = (S, fact) => { S.cards = S.cards.filter(f => f !== fact); };

// ---- one month ----
// cooldowns and projects, people and sizes, money and interest, next month, January's bill, moods, requests, streak, real events
R.tick = function (S) {
  if (S.over) return [];
  const T = R.TUNE, ev = [], say = (type, a) => ev.push({ type, area: a ? a.id : null });
  for (const a of S.areas) {
    for (const k in a.wait) a.wait[k] = Math.max(0, a.wait[k] - 1);
    for (const p of a.projects) if (p.left > 0) { if (!--p.left) { ev.push({ type: 'project-done', area: a.id, pop: p.pop }); if (p.pop) R.asks.feel(a, p.pop, T.ask.opens); } } else if (!--p.life) say('project-worn', a);
    a.projects = a.projects.filter(p => p.life > 0);
  }
  ev.push(...R.pops.tick(S));
  for (const a of S.areas) {
    const was = a.size; a.size = R.pops.size(a);
    a.trend += (a.size - was - a.trend) * T.pace;
    a.drift += 100 * a.moved / a.start - a.drift * 0.02; // the part of the size that came over the borders of late
    while (a.size >= a.mark + T.growStep) { a.mark += T.growStep; say('grow', a); }
    while (a.size <= a.mark - T.growStep) { a.mark -= T.growStep; say('shrink', a); }
    if (!a.rippled && Math.abs(a.drift) >= T.ripple) { a.rippled = true; const p = R.pops.partner(S, a); if (p) ev.push({ type: 'moving', area: a.drift < 0 ? a.id : p, to: a.drift < 0 ? p : a.id }); }
    else if (Math.abs(a.drift) < T.ripple / 2) a.rippled = false;
    a.history.push(a.size);
    if (a.history.length > T.history) a.history.shift();
  }
  ev.push(...R.budget.settle(S));
  const end = R.eraOf(S).end;
  if (nowNo(S) >= monthNo(end.year, end.month)) { S.over = true; S.asks = []; } // the date stays on the last month, and nobody waits for an answer
  else {
    if (++S.month > 12) { S.month = 1; S.year++; }
    if (S.month === 1) { R.pops.january(S); ev.push(...R.budget.january(S)); }
    ev.push(...R.mood.tick(S), ...R.asks.tick(S));
    if (S.streak && --S.streakLeft <= 0) { S.streak--; S.streakLeft = S.streakMax = S.streak ? T.streak.drop : 0; }
    ev.push(...R.applyChanges(S));
  }
  S.net = R.budget.net(S);
  S.quiet = ev.length ? 0 : S.quiet + 1;
  if (S.quiet >= T.idle) { S.quiet = 0; say('idle'); }
  return ev;
};
})();
