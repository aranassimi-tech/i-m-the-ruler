var R = globalThis.R = globalThis.R || {};
// The chest: income, spending (both follow the people), debt, the state's bill and project prices. Numbers live in R.TUNE (rules.js).
R.budget = {
  earns: a => { let s = 0; for (const k of R.pops.KEYS) s += a.pops[k].n * R.POPRULES.pay[k]; return s * a.rate; }, // what can be taxed: 1 per landskap of average people at the start
  taxOf(a) { return this.earns(a) * R.TUNE.tax[a.tax].inc * R.mood.face(a).pay; }, // one area's income a month
  costOf: a => a.weight * a.size / 100 * R.TUNE.services[a.services].cost,         // one area's services a month
  wealth(S) { return S.areas.reduce((s, a) => s + this.earns(a), 0); },
  heavy: a => Math.max(R.TUNE.priceFloor, a.weight),
  upkeep(a) { return a.projects.reduce((s, p) => s + (p.left > 0 ? 0 : R.TUNE.upkeep[p.kind] * this.heavy(a)), 0); }, // one area's standing projects a month
  interest: S => Math.min(R.TUNE.interestMax, Math.max(0, -S.coins) * R.TUNE.interest),
  income(S) { return S.areas.reduce((s, a) => s + this.taxOf(a), 0); },
  spend(S) { return S.state + this.interest(S) + S.areas.reduce((s, a) => s + this.costOf(a) + this.upkeep(a), 0); },
  net(S) { return this.income(S) - this.spend(S); },
  price(S, id, kind) { return Math.round(R.TUNE.project[kind].cost * this.heavy(R.area(S, id))); },
  // Month end: money in and out. The chest may go below 0; no service is ever cut for you.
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
