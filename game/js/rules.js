var R = globalThis.R = globalThis.R || {};
(() => {
// The rules: areas, tax, buildings, neighbours, streak, months and dated map changes. No page code. Every number in R.TUNE is a GAME number.
R.packs = R.packs || {};
R.TUNE = {
  startCoins: 120, cap: 999, low: 30, pace: 0.10, cooldown: 12,
  stateCost: 98, stateGrow: 1.3, stateFollow: 0.6, greed: { over: 200, per: 20, max: 15 }, // the state's bill a month at the start; each January adds stateFollow of the country's growth, stateGrow, and 1 per 20 coins over 200, 15 at most: a rich chest is an expensive one
  credit: -200, interest: 0.015, interestMax: 10, belt: 10, trim: 1, stateMin: 40, // the bank's line; past it the bill shrinks by belt each January, or back to what it was at the start when that is more (trim: how much of that at once), down to stateMin
  floor: -500, floorTrust: 1, // the debt never gets deeper (-Infinity: no floor); trust lost each month down there
  upkeep: 0.5, basics: 6, // a month: a standing building; what an average landskap costs, laws or not
  tax: { inc: 10, rise: 0.6, nation: 0.16, step: 0.10, marks: 5 }, // income of an average landskap; one level up or down for all, or for one landskap; how many may differ from the nation at once
  project: { cost: 60, more: 30, build: 9, max: 4 }, // more: for each that stands there
  priceFloor: 0.2, priceBig: 0.5, // the lowest part of a price; and how it grows with the people: 0.5 = with the root, so four times the people cost twice as much
  history: 24, growStep: 20, ripple: 2, idle: 8, ahead: 24, // ahead: how many months a preview looks
  mood: { fade: 0.04, sticky: 1, debtPer: 50, debtMax: 6, hoard: { over: 200, per: 30, max: 22 }, // a debt weighs on everybody; so does a full chest that nobody sees anything of
   
    faces: [{ id: 'sulk', from: 0, pay: 0.45 }, { id: 'grumpy', from: 20, pay: 0.7 }, { id: 'calm', from: 34, pay: 1 }, { id: 'happy', from: 80, pay: 1.05 }] },
  ask: { max: 3, first: 3, gap: [3, 4], open: 12, rest: 24, luck: 15, turns: 5, yes: 32, opens: 20, no: -34, others: 0.4, othersNo: 0.8 }, // max: how many may wait at once; opens: joy when a building they asked for is ready; turns: how many other kinds ask before one asks again; others, othersNo: how much the rest of the landskap cares for a yes and a no
  streak: { hold: 12, drop: 3 },
};
const KINDS = ['homes', 'school', 'clinic'], NATION = ['nation-low', 'nation-normal', 'nation-high'], STEP = ['tax-low', 'tax-normal', 'tax-high'];
// All luck of a reign comes from S.seed, so a saved reign goes on the same way
R.luck = S => (S.seed = (S.seed * 1664525 + 1013904223) >>> 0) / 4294967296;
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
  const S = { v: 5, seed: Math.imul(seed ^ seed >>> 15 ^ 1779033703, 2246822519) >>> 0, reign: seed, // seed moves on with every draw of luck (stirred first, so that near seeds don't draw alike), reign stays
    pack: pack.id, era, year: E.start.year, month: E.start.month, coins: R.TUNE.startCoins, net: 0, over: false,
    areas: E.areas.map((a, i) => ({ id: a.id, name: a.name, weight: w[i], size: 100, startSize: 100, step: 0, stepWait: 0, // step: -1, 0 or 1 against the nation's tax; stepWait: months until it may change
      projects: [], history: [100], mark: 100, trend: 0, drift: 0, rippled: false,
      mood: 50, face: 'calm', asked: null })), // asked: month number of its last request
    tax: 0, taxWait: 0, owed: [], // tax: the nation's level, -1, 0 or 1
    links: [], changed: [], said: {}, quiet: 0, // said: the ticker's memory, see R.ticker.filter
    state: R.TUNE.stateCost, low: false, full: false, debt: false,
    asks: [], heard: [], nextAsk: R.TUNE.ask.first, cards: [], // cards: facts whose event card isn't closed yet
    streak: 0, streakLeft: 0, streakMax: 0, best: 0, last: null }; // last: where you were kind last
  R.pops.start(S, E.areas);
  for (const a of S.areas) a.mood = R.mood.of(a);
  R.gov.start(S); // laws, parties, seats, programmes; no government yet
  if (R.vote) S.nextVote = R.vote.after(S, S.year * 12 + S.month - 1);
  S.wealth = R.budget.wealth(S);
  S.links = linksNow(S);
  S.net = R.budget.net(S);
  return S;
};

// ---- levers ----
// Where the size is heading, two years from now at today's pace
R.target = (S, id) => { const a = R.area(S, id); return a.size + a.trend * R.TUNE.ahead; };

// Levers: 'tax' (the whole nation, id is null) and 'step' (one landskap against it), both -1, 0 or 1; 'project': 'homes', 'school' or 'clinic'
// why: 'over', 'unknown', 'same', 'wait' (changed less than a year ago), 'marks' (five landskap differ already), 'building', 'slots' (four already) or 'coins' (past the bank's line)
R.can = function (S, id, lever, choice) {
  if (lever === 'hand') { const q = R.asks.at(S, id); return q && q.lever === 'hand' ? R.hands.can(S, id, q.pop, choice) : { ok: false, why: 'unknown' }; } // a wish for a hand: the kind that asked
  const a = lever === 'tax' ? null : R.area(S, id), T = R.TUNE, no = why => ({ ok: false, why });
  if ((lever !== 'tax' && !a) || !(lever === 'project' ? KINDS : lever === 'tax' || lever === 'step' ? [-1, 0, 1] : []).includes(choice)) return no('unknown');
  if (S.over) return no('over');
  if (lever === 'tax') { if (S.tax === choice) return no('same'); if (S.taxWait > 0) return no('wait'); }
  else if (lever === 'step') { if (a.step === choice) return no('same'); if (a.stepWait > 0) return no('wait'); if (!a.step && R.marks(S) >= T.tax.marks) return no('marks'); }
  else { if (a.projects.some(p => p.left > 0)) return no('building'); if (a.projects.length >= T.project.max) return no('slots'); }
  // Past its line the bank only allows what earns: tax up
  const left = S.coins - (lever === 'project' ? R.budget.price(S, id) : 0);
  return left < T.credit && R.asks.kind(S, a, lever, choice) ? no('coins') : { ok: true, why: null };
};
R.marks = S => S.areas.filter(a => a.step).length; // landskap whose tax differs from the nation's

// The one place a lever changes the game: money, request, memory and streak. Used by R.pull on S and by R.preview on a copy.
function apply(S, id, lever, choice) {
  const T = R.TUNE, a = lever === 'tax' ? null : R.area(S, id), kind = !!a && R.asks.kind(S, a, lever, choice), granted = !!a && R.asks.granted(S, id, lever, choice);
  let cost = 0;
  if (lever === 'tax') { S.tax = choice; S.taxWait = T.cooldown; }
  else if (lever === 'step') { a.step = choice; a.stepWait = choice ? T.cooldown : 0; } // a mark stays at least a year; without one there is nothing to wait for
  else { cost = R.budget.price(S, id); S.coins -= cost; a.projects.push({ kind: choice, left: T.project.build, pop: granted ? R.asks.at(S, id).pop : null }); } // pop: who asked for it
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
  if (lever === 'hand') { const r = R.hands.give(S, id, R.asks.at(S, id).pop, choice); return { ok: true, why: null, ...r }; }
  const { cost, granted, longer } = apply(S, id, lever, choice), events = [lever === 'tax' ? { type: NATION[choice + 1], area: null } : { type: lever === 'project' ? 'project-start' : STEP[choice + 1], area: id }];
  if (granted) events.push({ type: 'ask-yes', area: id });
  if (longer && (S.streak === 2 || S.streak % 5 === 0)) events.push({ type: 'streak', area: null }); // not at every step
  S.quiet = 0;
  return { ok: true, why: null, cost, events };
};

// A copy the game can play on without touching the real one
const copy = S => ({ ...S, areas: S.areas.map(R.pops.copy), asks: S.asks.map(q => ({ ...q })), heard: S.heard.slice(), cards: S.cards.slice(), changed: S.changed.slice(), links: S.links, folk: JSON.parse(JSON.stringify(S.folk)), still: true }); R.copy = copy; // still: laws, parties and trust stand as they are
// Plays the copy on with nobody asking for anything, and no bill -> mood after a year, of one area or (id null) of everybody
const moodOf = (S, id) => { if (id !== null) return R.area(S, id).mood; let s = 0, t = 0; for (const a of S.areas) { const n = R.pops.adults(a); s += n * a.mood; t += n; } return s / t; };
function ahead(C, id) {
  C.asks = []; C.nextAsk = 1e9; C.hearing = null; let year = 0;
  for (let i = 1; i <= R.TUNE.ahead; i++) { R.tick(C); if (i === 12) year = moodOf(C, id); }
  return year;
}
// Only the money: { cost, perMonth, granted }. A building counts as finished.
function pay(S, C, id, lever, choice) {
  const before = R.budget.net(S), { cost, granted } = apply(C, id, lever, choice);
  if (lever === 'project') R.area(C, id).projects.at(-1).left = 0;
  return { cost, perMonth: R.budget.net(C) - before, granted };
}
R.quote = (S, id, lever, choice) => lever === 'hand' ? { cost: R.hands.preview(S, id, R.asks.at(S, id).pop, choice).cost, perMonth: 0, granted: true } : pay(S, copy(S), id, lever, choice);
// What R.pull would do, without doing it. A building shows its finished effect. Works when coins are short too (ask R.can for that).
// It plays the game's own months on two copies, with and without: mood is what it makes of the mood in a year, sizes are those in two years.
// For the nation's tax (id null) pops and mood are the whole country's, and own is null.
R.preview = function (S, id, lever, choice) {
  if (lever === 'hand') return null; if (lever === 'tax') id = null;
  if (R.can(S, id, lever, choice).why === 'unknown') return null;
  const C = copy(S), O = copy(S), money = pay(S, C, id, lever, choice), pops = {}, goal = (S, k) => id === null ? R.pops.average(S, k, a => R.pops.goal(S, a, k)) : R.pops.goal(S, R.area(S, id), k);
  for (const k of R.pops.KEYS) { const from = goal(S, k), to = goal(C, k); if (Math.abs(to - from) > 1e-9) pops[k] = { from, to }; }
  const from = moodOf(S, id), to = from + ahead(C, id) - ahead(O, id), now = id === null ? { face: R.mood.faceAt({ face: 'calm' }, from).id } : R.area(S, id);
  return { ...money, // granted: this is what the area asks for
    pops, // the living each kind is heading for, without and with this; only the kinds that feel it
    mood: { from, to, face: R.mood.faceAt(now, to).id }, // the face now is a.face
    own: id === null ? null : { id, from: R.area(O, id).size, to: R.area(C, id).size },
    neighbours: id === null ? [] : R.neighbours(S, id).map(n => ({ id: n, points: R.area(C, n).size - R.area(O, n).size })), // people who come or go because of this
    months: lever === 'project' ? R.TUNE.project.build : 0 };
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
    .sort((x, y) => x.left - y.left).slice(0, T.project.max); // what stands goes before what is being built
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
// cooldowns and buildings, people and sizes, money and interest, next month, January's bill, moods, requests, streak, laws and trust, real events. A hearing or an election day holds the clock: no month passes until it is answered or counted
R.tick = function (S) {
  if (S.over || (S.hearing && !S.still) || (R.vote && !S.still && R.vote.due(S) === 'vote')) return [];
  if (S.taxWait) S.taxWait--;
  const T = R.TUNE, ev = [], say = (type, a) => ev.push({ type, area: a ? a.id : null });
  for (const a of S.areas) {
    if (a.stepWait) a.stepWait--;
    for (const p of a.projects) if (p.left > 0) { if (!--p.left) { ev.push({ type: 'project-done', area: a.id, pop: p.pop }); if (p.pop) R.asks.feel(a, p.pop, T.ask.opens); } }
  }
  ev.push(...R.pops.tick(S), ...R.hands.tick(S));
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
  if (nowNo(S) >= monthNo(end.year, end.month)) { S.over = true; S.asks = []; S.bill = null; } // the date stays on the last month, and nobody waits for an answer
  else {
    if (++S.month > 12) { S.month = 1; S.year++; }
    if (S.month === 1) { R.pops.january(S); ev.push(...R.budget.january(S)); }
    ev.push(...R.mood.tick(S), ...R.asks.tick(S));
    if (S.streak && --S.streakLeft <= 0) { S.streak--; S.streakLeft = S.streakMax = S.streak ? T.streak.drop : 0; }
    if (!S.still) ev.push(...R.laws.tick(S), ...R.gov.tick(S));
    const due = !S.still && R.vote && R.vote.due(S); if (due === 'campaign') ev.push(...R.vote.campaign(S).events); else if (due) say('election'); // election day: the clock stands until R.vote.count
    if (!S.still && R.move) ev.push(...R.move.tick(S, ev.some(e => /^(hearing|campaign|election)$/.test(e.type)))); // one big thing a month
    ev.push(...R.applyChanges(S));
  }
  if (!S.still) { // steps that opened this month, for a card; what a new government brings is seen when you form it
    const open = S.over ? [] : R.laws.open(S), key = x => x.law + x.to, was = S.opened, laws = was ? open.filter(x => !was.includes(key(x))) : []; S.opened = open.map(key);
    if (laws.length) ev.push({ type: 'open-new', area: null, laws: laws.map(x => ({ law: x.law, to: x.to })) });
  }
  S.net = R.budget.net(S);
  S.quiet = ev.length ? 0 : S.quiet + 1;
  if (S.quiet >= T.idle) { S.quiet = 0; say('idle'); }
  return ev;
};
})();
