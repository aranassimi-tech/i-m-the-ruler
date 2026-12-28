var R = globalThis.R = globalThis.R || {};
(() => {
// The rules: areas, levers, neighbours, months and dated map changes. No page code. Every number in R.TUNE is a GAME number.
R.packs = R.packs || {};
R.TUNE = {
  startCoins: 120, cap: 999, low: 30, stateCost: 95, pace: 0.10, cooldown: 12, rescueNet: 6, rescueLock: 12,
  tax: { low: { inc: 7, own: 10, nb: -2 }, normal: { inc: 10, own: 0, nb: 0 }, high: { inc: 13, own: -12, nb: 2 } },
  services: { lean: { cost: 3, own: -14, nb: -4 }, normal: { cost: 6, own: 0, nb: 0 }, generous: { cost: 8, own: 12, nb: 4 } },
  project: { small: { cost: 60, build: 6, own: 6, nb: 2 }, big: { cost: 150, build: 18, own: 16, nb: 5 } },
  projectLasts: 120, projectMax: 2, priceFloor: 0.5, // the lowest weight a project's price counts with
  history: 24, growStep: 20, ripple: 5, idle: 8,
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

R.newGame = function (pack, era) {
  if (typeof pack === 'string') pack = R.packs[pack];
  era = era || Object.keys(pack.eras)[0];
  if (!R.packs[pack.id]) R.packs[pack.id] = pack;
  const E = pack.eras[era], w = weights(E.areas);
  const S = { pack: pack.id, era, year: E.start.year, month: E.start.month, coins: R.TUNE.startCoins, net: 0, over: false,
    areas: E.areas.map((a, i) => ({ id: a.id, name: a.name, weight: w[i], size: 100, startSize: 100, tax: 'normal', services: 'normal',
      wait: { tax: 0, services: 0 }, waitMax: { tax: R.TUNE.cooldown, services: R.TUNE.cooldown }, // left / full length, for the ring
      projects: [], history: [100], mark: 100, drift: 0, rippled: false })),
    links: [], changed: [], said: {}, quiet: 0, // said: the ticker's memory, see R.ticker.filter
    low: false, full: false };
  S.links = linksNow(S);
  S.net = R.budget.net(S);
  return S;
};

// ---- levers ----
const points = (a, k) => R.TUNE.tax[a.tax][k] + R.TUNE.services[a.services][k]
  + a.projects.reduce((s, p) => s + (p.left > 0 ? 0 : R.TUNE.project[p.kind][k]), 0);
const fromNeighbours = (S, id) => R.neighbours(S, id).reduce((s, n) => s + points(R.area(S, n), 'nb'), 0);
R.target = (S, id) => 100 + points(R.area(S, id), 'own') + fromNeighbours(S, id);

// why: 'over', 'unknown', 'same', 'wait' (cooldown), 'building', 'slots' (two already) or 'coins'
R.can = function (S, id, lever, choice) {
  const a = R.area(S, id), T = R.TUNE, no = why => ({ ok: false, why });
  if (!a || !['tax', 'services', 'project'].includes(lever) || !Object.hasOwn(T[lever], choice)) return no('unknown');
  if (S.over) return no('over');
  if (lever !== 'project') return a[lever] === choice ? no('same') : a.wait[lever] > 0 ? no('wait') : { ok: true, why: null };
  if (a.projects.some(p => p.left > 0)) return no('building');
  if (a.projects.length >= T.projectMax) return no('slots');
  return S.coins < R.budget.price(S, id, choice) ? no('coins') : { ok: true, why: null };
};

// The one place a lever changes the game. Used by R.pull on S and by R.preview on a copy.
function apply(S, id, lever, choice) {
  const a = R.area(S, id), T = R.TUNE;
  let cost = 0;
  if (lever === 'project') {
    cost = R.budget.price(S, id, choice);
    S.coins -= cost;
    a.projects.push({ kind: choice, left: T.project[choice].build, life: T.projectLasts });
  } else { a[lever] = choice; a.wait[lever] = a.waitMax[lever] = T.cooldown; }
  S.net = R.budget.net(S);
  return cost;
}

// -> { ok, why, cost, events }: events are the ticker's, e.g. { type:'tax-low', area }
R.pull = function (S, id, lever, choice) {
  const c = R.can(S, id, lever, choice);
  if (!c.ok) return { ok: false, why: c.why, cost: 0, events: [] };
  const cost = apply(S, id, lever, choice);
  S.quiet = 0;
  return { ok: true, why: null, cost, events: [{ type: lever === 'project' ? 'project-start' : lever + '-' + choice, area: id }] };
};

// What R.pull would do, without doing it. A project shows its finished effect. Works when coins are short too (ask R.can for that).
R.preview = function (S, id, lever, choice) {
  if (R.can(S, id, lever, choice).why === 'unknown') return null;
  const C = { ...S, areas: S.areas.map(a => ({ ...a, wait: { ...a.wait }, waitMax: { ...a.waitMax }, projects: a.projects.map(p => ({ ...p })) })) };
  const before = R.budget.net(S), cost = apply(C, id, lever, choice), project = lever === 'project';
  if (project) R.area(C, id).projects.at(-1).left = 0;
  return { cost, perMonth: C.net - before, own: { id, from: R.target(S, id), to: R.target(C, id) },
    neighbours: R.neighbours(S, id).map(n => ({ id: n, points: R.target(C, n) - R.target(S, n) })),
    months: project ? R.TUNE.project[choice].build : 0 };
};

// ---- dated map changes ----
const mix = (a, b, x, y) => (x * a.weight + y * b.weight) / (a.weight + b.weight);
function merge(S, ch) {
  const c = R.area(S, ch.from), k = R.area(S, ch.into), T = R.TUNE;
  if (!c || !k) return false;
  const n = Math.min(c.history.length, k.history.length), ch2 = c.history.slice(-n);
  k.history = k.history.slice(-n).map((h, i) => mix(c, k, ch2[i], h)); // the graph shows the two as one all along
  for (const f of ['size', 'startSize', 'drift']) k[f] = mix(c, k, c[f], k[f]);
  k.mark = Math.round(k.size / T.growStep) * T.growStep;
  k.weight += c.weight;
  k.projects = [...k.projects, ...c.projects]
    .sort((x, y) => T.project[y.kind].own - T.project[x.kind].own || y.left + y.life - x.left - x.life).slice(0, T.projectMax);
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
    ev.push({ type: 'change', fact: change.fact, change });
  }
  S.links = linksNow(S);
  S.net = R.budget.net(S);
  return ev;
};

// ---- one month ----
R.tick = function (S) {
  if (S.over) return [];
  const T = R.TUNE, ev = [], say = (type, a) => ev.push({ type, area: a ? a.id : null });
  for (const a of S.areas) {
    for (const k in a.wait) a.wait[k] = Math.max(0, a.wait[k] - 1);
    for (const p of a.projects) if (p.left > 0) { if (!--p.left) say('project-done', a); } else if (!--p.life) say('project-worn', a);
    a.projects = a.projects.filter(p => p.life > 0);
  }
  const goals = S.areas.map(a => [R.target(S, a.id), fromNeighbours(S, a.id)]);
  S.areas.forEach((a, i) => {
    a.size += (goals[i][0] - a.size) * T.pace;
    a.drift += (goals[i][1] - a.drift) * T.pace; // the part of the size that came over the borders
    while (a.size >= a.mark + T.growStep) { a.mark += T.growStep; say('grow', a); }
    while (a.size <= a.mark - T.growStep) { a.mark -= T.growStep; say('shrink', a); }
    if (!a.rippled && Math.abs(a.drift) >= T.ripple) { a.rippled = true; say('ripple', a); }
    else if (Math.abs(a.drift) < T.ripple / 2) a.rippled = false;
    a.history.push(a.size);
    if (a.history.length > T.history) a.history.shift();
  });
  ev.push(...R.budget.settle(S));
  const end = R.eraOf(S).end;
  if (nowNo(S) >= monthNo(end.year, end.month)) S.over = true; // the date stays on the last month
  else {
    if (++S.month > 12) { S.month = 1; S.year++; }
    ev.push(...R.applyChanges(S));
  }
  S.quiet = ev.length ? 0 : S.quiet + 1;
  if (S.quiet >= T.idle) { S.quiet = 0; say('idle'); }
  return ev;
};
})();
