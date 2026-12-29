var R = globalThis.R = globalThis.R || {};
// The chest: income, spending (both follow the people), debt, the state's bill and what a building costs. Numbers live in R.TUNE (rules.js).
R.budget = {
  earns: a => { let s = 0; for (const k of R.pops.KEYS) s += a.pops[k].n * R.POPRULES.pay[k]; return s * a.rate; }, // what can be taxed: 1 per landskap of average people at the start
  rate: (S, a) => 1 + R.TUNE.tax.nation * S.tax + R.TUNE.tax.step * a.step, // tax against the start: the nation's level and this area's own step
  rise: S => 1 + R.TUNE.tax.rise * (S.prod - 1), // a country that makes more pays more
  taxOf(S, a) { return this.earns(a) * this.rise(S) * R.TUNE.tax.inc * this.rate(S, a) * (1 + R.laws.sum(S, 'inc')) * R.mood.face(a).pay * (R.move ? R.move.tax(S, a) : 1); }, // one area's income a month; less in a strike
  costOf: a => a.weight * a.size / 100 * R.TUNE.basics,                            // what every land has to do for its people, laws or not
  lawCost: S => R.laws.sum(S, 'cost') * R.LAWTUNE.cost * S.areas.reduce((s, a) => s + a.weight * a.size, 0) / 100 / S.areas.reduce((s, a) => s + a.weight, 0), // all laws a month; they follow the people too
  wealth(S) { return S.areas.reduce((s, a) => s + this.earns(a), 0) * this.rise(S); },
  heavy: a => Math.max(R.TUNE.priceFloor, a.weight),
  upkeep(a) { return a.projects.reduce((s, p) => s + (p.left > 0 ? 0 : R.TUNE.upkeep * this.heavy(a)), 0); }, // one area's standing buildings a month
  interest: S => Math.min(R.TUNE.interestMax, Math.max(0, -S.coins) * R.TUNE.interest),
  income(S) { return S.areas.reduce((s, a) => s + this.taxOf(S, a), 0); },
  spend(S) { return S.state + this.interest(S) + this.lawCost(S) + S.areas.reduce((s, a) => s + this.costOf(a) + this.upkeep(a), 0); },
  net(S) { return this.income(S) - this.spend(S); },
  price(S, id) { const a = R.area(S, id), T = R.TUNE.project; return Math.round((T.cost + T.more * a.projects.length) * this.heavy(a)); }, // any building: dearer for each that stands
  // Month end: money in and out. The chest may go below 0; no law is ever cut for you.
  settle(S) {
    const T = R.TUNE, ev = [], say = type => ev.push({ type, area: null });
    S.coins = Math.min(T.cap, S.coins + this.net(S));
    const debt = S.coins < 0;
    if (debt !== S.debt) say(debt ? 'debt-start' : 'debt-out');
    else if (!debt && S.coins < T.low && !S.low) say('chest-low');
    if (S.coins >= T.cap && !S.full) say('chest-full');
    S.debt = debt; S.low = S.coins < T.low; S.full = S.coins >= T.cap;
    return ev;
  },
  // What next January would do to the state's bill with the chest and the people as they are now: it grows with the country,
  // faster over a full chest; stands still in debt; shrinks past the bank's line.
  stateStep(S) {
    const T = R.TUNE;
    if (S.coins < T.credit) return Math.max(T.stateMin, S.state - T.belt) - S.state;
    return S.coins < 0 ? 0 : S.state * T.stateFollow * Math.max(0, this.wealth(S) / S.wealth - 1) + T.stateGrow + Math.min(T.greed.max, Math.max(0, S.coins - T.greed.over) / T.greed.per);
  },
  january(S) {
    const step = this.stateStep(S);
    S.state += step; S.wealth = this.wealth(S);
    return S.coins > R.TUNE.greed.over ? [{ type: 'state-grows', area: null }] : []; // only a well-filled chest is worth a line
  },
};
