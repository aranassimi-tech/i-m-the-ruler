var R = globalThis.R = globalThis.R || {};
// Nine laws, five groups and every number of politics. All of it is GAME rules (docs/pops-design.md, section 2), never shown as history.
// Where each law really stood in January 1950 is an open fact (law-<id>-1950): until it is checked, start is a guess under the red stamp,
// and its name says 'As it is' wherever a word like 'None' would claim something about 1950 (our own quotes mention a pension law of 1946).
(() => {
const by = (...v) => Object.fromEntries(R.POPS.map((p, i) => [p.id, v[i]])); // farm hand work desk staff shop home old
// A step: who likes it (-4..4, against the start), what it does to the living, coins a month, growth a year, share of the income
const step = (name, like = by(0, 0, 0, 0, 0, 0, 0, 0), living = by(0, 0, 0, 0, 0, 0, 0, 0), cost = 0, grow = 0, inc = 0) => ({ name, like, living, cost, grow, inc });
const law = (id, name, start, ...steps) => ({ id, name, start, fact: `law-${id}-1950`, steps });
R.LAWS = [
  law('week', 'Work week', 0, step('Long'),
    step('Shorter', by(-1, 1, 2, 1, 1, -2, 0, 0), by(-1, 2, 3, 2, 2, -1, 1, 0), 0, -0.001, -0.01),
    step('Shortest', by(-2, 1, 3, 1, 1, -4, 0, 0), by(-2, 3, 5, 3, 3, -2, 1, 0), 0, -0.003, -0.03)),
  law('pension', 'Pension', 0, step('As it is'),
    step('Same for all', by(1, 1, 1, 0, 0, -1, 1, 3), by(0, 0, 1, 0, 0, 1, 1, 8), 9),
    step('By pay', by(-1, 0, 2, 2, 1, -3, 1, 4), by(0, 1, 2, 3, 2, 1, 1, 12), 20)),
  law('school', 'School', 0, step('Short'),
    step('Longer', by(-1, 0, 1, 1, 2, 0, 1, 0), by(0, 1, 1, 1, 2, 1, 2, 0), 8, 0.002),
    step('Same for all', by(-2, 1, 2, 0, 3, -1, 1, -1), by(0, 2, 2, 1, 3, 2, 3, 0), 18, 0.004)),
  law('care', 'Care', 0, step('As it is'),
    step('Shared', by(1, 1, 1, 0, 1, -1, 1, 2), by(2, 3, 2, 1, 2, 1, 3, 4), 9),
    step('Free', by(0, 2, 2, -1, 2, -2, 2, 3), by(3, 5, 4, 1, 3, 1, 5, 7), 20)),
  law('homes', 'Homes', 0, step('As it is'),
    step('Help', by(0, 1, 1, 0, 0, -1, 1, 0), by(1, 2, 3, 1, 1, 0, 2, 1), 7),
    step('Built by the state', by(-1, 1, 2, 1, 1, -3, 1, 0), by(0, 3, 6, 3, 3, -1, 4, 1), 16)),
  law('land', 'Land', 1,
    step('Protect small farms', by(3, 1, -1, -1, 0, -1, 0, 1), by(9, 3, -1, -1, 0, 0, 1, 2), 6, -0.001), step('As it is'),
    step('Let farms merge', by(-3, -1, 1, 1, 0, 2, 0, -1), by(-4, -2, 1, 1, 0, 2, 0, 0), -4, 0.002)),
  law('child', 'Children', 1,
    step('Home allowance', by(2, 1, 0, -1, -1, 0, 2, 1), by(2, 2, 1, 0, 0, 0, 6, 0), 9), step('As it is'),
    step('Nurseries', by(-1, 0, 1, 2, 2, 1, 0, -1), by(0, 1, 2, 3, 4, 1, 3, 0), 11, 0.003)),
  law('share', 'Who pays tax', 1,
    step('Same rate', by(1, -1, -1, 1, 0, 3, 0, -1), by(2, -2, -2, 2, 0, 5, 0, -1), 0, 0.001, -0.08), step('As it is'),
    step('The rich pay more', by(-1, 2, 2, -1, 1, -4, 1, 1), by(-1, 2, 2, -2, 0, -6, 1, 1), 0, -0.002, 0.07)),
  law('trade', 'Trade', 1,
    step('More rules', by(2, 1, 1, -1, 1, -3, 0, 1), by(4, 2, 2, -1, 1, -3, 1, 1), 2, -0.002), step('As it is'),
    step('Fewer rules', by(-1, -1, -1, 1, -1, 3, 1, 0), by(-1, -2, -2, 2, -1, 5, 1, 0), 0, 0.002)),
];
// Game groups, not real organisations. of: how much of each kind speaks through it. No group has a party.
R.GROUPS = [
  { id: 'countryside', name: 'The Countryside', of: { farm: 1, hand: 0.5 } }, { id: 'works', name: 'The Works', of: { hand: 0.5, work: 1 } }, { id: 'offices', name: 'The Offices', of: { desk: 1, staff: 1 } },
  { id: 'shops', name: 'The Shops', of: { shop: 1 } }, { id: 'homes', name: 'The Homes', of: { home: 1, old: 1 } },
];
R.LAWTUNE = {
  power: by(1.3, 0.7, 1, 1.3, 1.1, 2.5, 0.6, 0.7), // clout per person
  // ---- trust, 0 to 100. seats and clout are full at half; agree counts from `agreeFrom`, alone: one party, or partners nobody has a proven word from; approval from `from`, full `span` higher; below `from` it takes `sour` a point
  trust: { start: 50, glide: 0.06, min: 5, max: 95, seats: 22, clout: 8, agree: 25, alone: 20, agreeFrom: 0.4, approval: 30, from: 44, span: 46, sour: 1.7, sourMax: 30, big: 5, spare: 6, debtPer: 40, debtMax: 16, low: 35, lost: 20 },
  rebuild: 5, rest: 12,  // trust for a new government, months before the next one
  topics: 2, patience: 36, // laws in a programme; months until a party tries another law when nothing comes of one
  // ---- laws (laws.js)
  mend: 35, force: 8, stuck: 3, wait: 1, promise: 60, reading: 3.2, // coins; trust; waits before a law falls; months between laws; months to keep a promise; a reading takes reading / (0.5 + trust / 100) months
  cost: 1.25, old: 72, faded: 168, fade: 0.4, dearer: 0.1, noise: 0.5, seats: 0.6, clout: 0.4, own: 2, street: 0.15, // odds: seats against clout, a governing seat counts double, a movement helps
  crawl: 0.7, doubt: 0.85, wants: 0.4, // below trust.low: readings go at 0.7 of the pace, odds count 0.85; a group asks for a law it likes at least this much
  glad: 3.5, sore: 1.8, forced: 2.5, kept: 4, broken: 8, brokenMood: 3, // memory a point when a law passes, and how much harder losers remember
  start: 9, stood: 3, partner: 42, warn: 6, // months of its cost, paid when a new law is laid; trust lost when a group stands up; months a partner waits for its law, and left when it warns
  rally: { from: 35, pace: 2.5, read: 6, pass: 8, kept: 2 }, // below this trust a law the whole government wants (or else what most people want) is always open, costs nothing up front and goes faster; each reading won and its passing give trust, and a kept promise counts double
};
R.VOTETUNE = {
  seats: 100, law: 0.18, pledge: 0.25, inGov: 20, outside: 40, tired: 0.75, home: 10, tour: 1.1, tours: 6, term: 48, first: 30, near: 12, campaign: 6, // term and first: only where the pack lists no days, and for a Build 18 reign's next one; near: a listed day this soon after an election is passed over
  turnout: 0.7, stirred: 0.25, stirredBy: 20, // 70% vote, up to 95% the further a mood is from 50
};
})();
