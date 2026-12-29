var R = globalThis.R = globalThis.R || {};
// People: every area has eight kinds of them (R.POPS). They live, get used to it, change work, grow old and move to a neighbour.
// a.pops[k] = { n, living, used, mem, face, flow }, a.young = children, a.hope = how much more than at the start people count on. n is never shown as a number: use share().
// Nobody appears or vanishes except by birth and death: S.folk.born and S.folk.died count them.
(() => {
const P = () => R.POPRULES, KEYS = R.POPS.map(p => p.id), clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const adults = a => { let t = 0; for (const k of KEYS) t += a.pops[k].n; return t; };
const people = a => adults(a) + a.young;

// ---- the start ----
// The one place that decides who lives where: checked figures for this area if there are any, else the same mix as everywhere. -> { kind: share }
function mixOf(def) {
  const v = def.mix && R.value ? R.value(def.mix.fact) : null, mix = v && !v.placeholder && v.value ? v.value : P().start, t = KEYS.reduce((s, k) => s + mix[k], 0);
  return Object.fromEntries(KEYS.map(k => [k, mix[k] / t]));
}
function start(S, defs) {
  const D = P(); S.prod = 1; let pay = 0, w = 0;
  S.areas.forEach((a, i) => {
    const mix = mixOf(defs[i]);
    a.pops = Object.fromEntries(KEYS.map(k => [k, { n: mix[k] * 100 * a.weight, living: D.pay[k], used: D.pay[k], mem: 0, face: 'calm', flow: 0, soon: 0 }]));
    a.young = D.young * a.weight; a.start = people(a); a.hope = 0; a.owe = 0;
    for (const k of KEYS) pay += a.pops[k].n * D.pay[k]; w += a.weight;
  });
  for (const a of S.areas) a.rate = w / pay; // what one person's pay brings in: 1 per weight and tax point at the start, all areas together
  S.folk = { born: 0, died: 0, line: {}, face: {}, told: {} }; // the whole country; told: what the ticker last heard of
  for (const k of KEYS) { S.folk.told[k] = { mood: average(S, k, a => mood(a, k)), share: share(S, k) }; S.folk.line[k] = [share(S, k)]; S.folk.face[k] = 'calm'; }
}
// Is it this area's (and kind's) turn to show another face? The reign's seed spreads the turns, so equal landskap don't all change in one month.
function turn(S, i, j) {
  const T = P().turns; let h = (S.reign ^ (i + 1) * 2654435761 ^ (j + 1) * 1597334677) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = (h ^ h >>> 13) >>> 0;
  return (S.year * 12 + S.month + h) % T === 0;
}
const share = (S, k) => { let n = 0, t = 0; for (const a of S.areas) { n += a.pops[k].n; t += adults(a); } return n / t; };
const size = a => 100 * people(a) / a.start;

// ---- living ----
const standing = (a, f) => { let s = 0; for (const p of a.projects) if (p.left <= 0) s += f(p.kind) || 0; return s; };
const gives = (kind, k) => (P().project[kind] || {})[k] || 0; // a building this version doesn't know gives nothing
// What tax gives or takes against the start, in points of living
const taxed = (S, a, k, rate = R.budget.rate(S, a) - 1) => { const t = P().tax; return (rate > 0 ? t.high : t.low)[k] * Math.abs(rate) / t.full; };
const fit = l => { const s = l.reduce((s, x) => s + x.points, 0), off = clamp(s, 0, 100) - s; if (off) l[0].points += off; return l; }; // past 0 or 100 pay gives way
const parts = (S, a, k) => { const D = P(); return fit([
  { icon: 'coin', points: D.pay[k] * (1 - D.rise + D.rise * S.prod) + taxed(S, a, k) },
  { icon: 'house', points: -D.crowd[k] * clamp((size(a) - 100) * D.crowdPer, D.crowdMin, D.crowdMax) },
  { icon: 'heart', points: R.laws.living(S, k) },
  { icon: 'crane', points: standing(a, kind => gives(kind, k)) }]); };
// The living a kind is heading for: the sum of its parts. Same sums, without the lists, because every month asks 200 times.
const goalsOf = (S, a) => {
  const D = P(), rise = 1 - D.rise + D.rise * S.prod, crowd = clamp((size(a) - 100) * D.crowdPer, D.crowdMin, D.crowdMax), rate = R.budget.rate(S, a) - 1, done = a.projects.filter(p => p.left <= 0);
  return k => { let s = D.pay[k] * rise + taxed(S, a, k, rate) - D.crowd[k] * crowd + R.laws.living(S, k); for (const p of done) s += gives(p.kind, k); return clamp(s, 0, 100); };
};
const goal = (S, a, k) => goalsOf(S, a)(k);

// ---- mood ----
function pieces(a, k) {
  const D = P(), p = a.pops[k];
  return [{ icon: 'flat', points: D.base, base: true }, { icon: 'up', points: D.gap * (p.living - p.used) }, { icon: 'glass', points: D.hope * (p.living - D.pay[k] - a.hope) }, { icon: 'ask', points: p.mem }, { icon: 'chest', points: -a.owe }];
}
const mood = (a, k) => { const D = P(), p = a.pops[k]; return clamp(D.base + D.gap * (p.living - p.used) + D.hope * (p.living - D.pay[k] - a.hope) + p.mem - a.owe, 0, 100); };
function why(S, a, k) {
  const l = pieces(a, k), shown = mood(a, k), off = shown - l.reduce((s, x) => s + x.points, 0);
  if (off) l.slice(1).reduce((m, x) => Math.abs(x.points) > Math.abs(m.points) ? x : m).points += off; // past 0 or 100 the biggest reason gives way
  return l;
}
const remember = (a, k, x) => { const p = a.pops[k], m = P().memMax; p.mem = clamp(p.mem + x, -m, m); };
// Somebody got what they asked for: they needn't wait for their turn to show it
const cheer = (a, k, x) => { remember(a, k, x); a.pops[k].soon = 2; };

// ---- work: who becomes what this month -> [from, to, how many] ----
function flows(S, a) {
  const D = P(), at = l => S.law[l].at, n = k => a.pops[k].n, out = [], go = (from, year, to) => { const x = n(from) * year / 12; for (const k in to) out.push([from, k, x * to[k]]); };
  go('farm', D.farm[at('land')], D.farmTo); go('hand', D.hand[at('land')], D.handTo); go('home', D.home[at('child')], D.homeTo);
  go('work', D.school[at('school')], { desk: 1 }); go('shop', D.shop[at('trade')], D.shopTo); go('desk', D.open[at('trade')], { shop: 1 });
  const site = standing(a, x => D.site[x]); if (site) for (const k of D.siteFrom) go(k, site, { work: 1 });
  let part = D.staff + standing(a, x => D.staffHouse[x]); for (const l in D.staffLaw) part += D.staffLaw[l][at(l)];
  const want = (part * adults(a) - n('staff')) * D.hire;
  for (const k in D.hireFrom) out.push(want > 0 ? [k, 'staff', Math.min(want * D.hireFrom[k], n(k) * 0.02)] : ['staff', k, -want * D.hireFrom[k]]);
  return out;
}
// ---- moving: what draws people to an area ----
function draw(S, a) {
  const D = P(), t = adults(a); let town = 0, life = 0;
  for (const k of D.town) town += a.pops[k].n;
  const rate = R.budget.rate(S, a) - 1, done = a.projects.filter(p => p.left <= 0); // laws are the same everywhere
  for (const k of KEYS) { let x = taxed(S, a, k, rate); for (const p of done) x += gives(p.kind, k); life += a.pops[k].n * x; }
  return D.drawTown * town / t + D.drawLife * life / t + standing(a, x => D.drawProject[x]) + D.drawMood * (a.mood - 50) - D.drawCrowd * size(a);
}
const room = (from, to) => Math.min(1, P().room * to / from); // a small landskap can't take in everybody from a big one next door
const pace = (from, to) => { const D = P(); return clamp((to - from) * D.move, 0, D.moveMax); }; // share of a kind that goes, a month

// How the chest weighs on every mood: a debt, or coins heaped up over people's heads
const weight = S => { const M = R.TUNE.mood, H = M.hoard; return S.coins < 0 ? Math.min(M.debtMax, -S.coins / M.debtPer) : Math.min(H.max, Math.max(0, S.coins - H.over) / H.per); };
function live(S) {
  const D = P(); S.prod *= 1 + (D.prod + D.lawGrow * R.laws.sum(S, 'grow')) / 12;
  for (const a of S.areas) {
    a.hope += D.hopeYear / 12; a.owe = weight(S);
    const to = goalsOf(S, a); for (const k of KEYS) { const p = a.pops[k]; p.living += (to(k) - p.living) * D.glide; p.used += (p.living - p.used) * D.usedTo + D.creep / 12; p.mem *= 1 - R.TUNE.mood.fade; }
  }
}
// What the young become, as the laws stand
const firsts = S => { const D = P(); return Object.fromEntries(KEYS.map(k => { let x = D.first[k]; for (const l in D.firstLaw) x += D.firstLaw[l][S.law[l].at][k]; return [k, Math.max(0, x)]; })); };
function age(S, a) {
  const D = P(), first = firsts(S), grown = a.young / D.grow / 12, born = adults(a) * D.born / 12, died = a.pops.old.n / D.rest / 12;
  let w = 0; for (const k of KEYS) w += first[k];
  for (const k of KEYS) if (k !== 'old') { const g = a.pops[k].n / D.work / 12; a.pops[k].n -= g; a.pops.old.n += g; }
  a.pops.old.n -= died; a.young += born - grown;
  for (const k of KEYS) a.pops[k].n += grown * first[k] / w;
  S.folk.born += born; S.folk.died += died;
}
function move(S) {
  const D = P(), by = {}, plan = []; for (const a of S.areas) by[a.id] = { a, d: draw(S, a), t: adults(a) };
  for (const l of S.links) for (const [x, y] of [[by[l[0]], by[l[1]]], [by[l[1]], by[l[0]]]]) {
    const r = pace(x.d, y.d); if (!r) continue;
    for (const k of D.movers) plan.push([x.a, y.a, k, x.a.pops[k].n * r * room(x.t, y.t), x.a.young * x.a.pops[k].n / x.t * r * room(x.t, y.t)]); // their children go along
  }
  for (const a of S.areas) a.moved = 0;
  for (const [x, y, k, n, c] of plan) { x.pops[k].n -= n; y.pops[k].n += n; x.young -= c; y.young += c; x.moved -= n + c; y.moved += n + c; }
}
// One month: living, work, age, moving. a.moved = how many came over the borders (minus: left). -> events pop-up-<kind>, pop-down-<kind>, pop-more-<kind>, pop-less-<kind>: news of the whole country
function tick(S) {
  const ev = [], was = S.areas.map(a => { const t = adults(a); return KEYS.map(k => a.pops[k].n / t); });
  live(S);
  for (const a of S.areas) { for (const [x, y, n] of flows(S, a)) { a.pops[x].n -= n; a.pops[y].n += n; } age(S, a); }
  move(S);
  S.areas.forEach((a, i) => {
    const t = adults(a);
    KEYS.forEach((k, j) => {
      const p = a.pops[k]; p.flow += ((p.n / t - was[i][j]) * 12 - p.flow) * 0.2;
      if (p.soon) p.soon--; else if (!turn(S, i, j)) return;
      p.face = R.mood.faceAt(p, mood(a, k)).id;
    });
  });
  const D = P(), say = (what, k) => ev.push({ type: 'pop-' + what + '-' + k, area: null, pop: k });
  for (const k of KEYS) {
    const m = average(S, k, a => mood(a, k)), s = share(S, k), t = S.folk.told[k]; S.folk.face[k] = R.mood.faceAt({ face: S.folk.face[k] }, m).id;
    if (Math.abs(m - t.mood) >= D.tellMood) { say(m > t.mood ? 'up' : 'down', k); t.mood = m; }
    if (Math.abs(s / t.share - 1) >= D.tellShare) { say(s > t.share ? 'more' : 'less', k); t.share = s; }
  }
  return ev;
}
const average = (S, k, f) => { let s = 0, t = 0; for (const a of S.areas) { const n = a.pops[k].n; s += n * f(a); t += n; } return s / t; };

R.pops = {
  KEYS, room, start, tick, turn, mixOf, adults, people, size, goal, parts, mood, why, remember, cheer, average,
  share: (a, k) => a.pops[k].n / adults(a),                 // 0..1 of the grown-ups here
  face: (a, k) => a.pops[k].face,                           // 'sulk', 'grumpy', 'calm', 'happy'
  trend(a, k) { const p = a.pops[k], y = p.flow / this.share(a, k); return y > 0.01 ? 1 : y < -0.01 ? -1 : 0; }, // its share grows or shrinks by 1 in 100 a year
  // Where this kind goes: out = areas it moves to; work = kinds it turns into (dir 1) or is joined by (dir -1). The strongest one or two of each, strongest first
  moves(S, a, k) {
    const me = draw(S, a), out = P().movers.includes(k) ? R.neighbours(S, a.id).map(id => [id, pace(me, draw(S, R.area(S, id)))]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0]) : [];
    const net = {}; for (const [x, y, n] of flows(S, a)) { if (x === k) net[y] = (net[y] || 0) + n; if (y === k) net[x] = (net[x] || 0) - n; }
    const work = Object.entries(net).filter(x => Math.abs(x[1]) * 12 > a.pops[k].n * 0.003).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 2).map(([to, n]) => ({ to, dir: n > 0 ? 1 : -1 }));
    return { out, work };
  },
  // The whole country: share now and at the start, living, what they are used to, face, and the share every January
  nation: (S, k) => ({ share: share(S, k), start: S.folk.line[k][0], living: average(S, k, a => a.pops[k].living), used: average(S, k, a => a.pops[k].used), face: S.folk.face[k], line: S.folk.line[k] }),
  // The neighbour most people go to (or, where more come than go, come from)
  partner(S, a) {
    const me = draw(S, a), l = R.neighbours(S, a.id).map(id => { const b = R.area(S, id), d = draw(S, b); return [id, a.drift < 0 ? pace(me, d) * adults(a) * room(adults(a), adults(b)) : pace(d, me) * adults(b) * room(adults(b), adults(a))]; }).sort((x, y) => y[1] - x[1])[0];
    return l && l[1] > 0 ? l[0] : null;
  },
  january(S) { for (const k of KEYS) S.folk.line[k].push(share(S, k)); },
  // Two areas become one (rules.js merge)
  merge(k, c) {
    const h = people(k), g = people(c); k.hope = (k.hope * h + c.hope * g) / (h + g);
    for (const id of KEYS) { const p = k.pops[id], q = c.pops[id], t = p.n + q.n; for (const f of ['living', 'used', 'mem', 'flow']) p[f] = (p[f] * p.n + q[f] * q.n) / t; for (const f of ['loyal', 'angry']) if (p[f] || q[f]) p[f] = ((p[f] || 0) * (t - q.n) + (q[f] || 0) * q.n) / t; if (!p.hand && (q.hand || !p.handRest) || q.hand && q.n > t / 2) for (const f of ['hand', 'handLeft', 'handRest', 'handFace']) if (q[f] !== undefined) p[f] = q[f]; p.n = t; p.face = R.mood.faceAt(p, mood(k, id)).id; }
    k.young += c.young; k.start += c.start;
  },
  copy: a => ({ ...a, history: a.history.slice(), projects: a.projects.map(p => ({ ...p })), pops: Object.fromEntries(KEYS.map(k => [k, { ...a.pops[k] }])) }),
};
})();
