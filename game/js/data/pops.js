var R = globalThis.R = globalThis.R || {};
// The eight kinds of people. The kinds, and every number here, are GAME rules, never shown as history (docs/pops-design.md).
// How many of each really lived where around 1950 is an open fact per landskap (mix-1950-<id>): until it is checked, all start alike.
(() => {
R.POPS = [
  { id: 'farm', name: 'Farmers' }, { id: 'hand', name: 'Farm and forest hands' }, { id: 'work', name: 'Workers' }, { id: 'desk', name: 'Office people' },
  { id: 'staff', name: 'Care and school staff' }, { id: 'shop', name: 'Shop owners' }, { id: 'home', name: 'At home' }, { id: 'old', name: 'Old' },
];
const by = (...v) => Object.fromEntries(R.POPS.map((p, i) => [p.id, v[i]])); // farm hand work desk staff shop home old
R.POPRULES = {
  // ---- living standard, in points
  pay: by(44, 36, 54, 66, 58, 74, 44, 34),
  rise: 0.4, prod: 0.012, lawGrow: 0.6, // pay follows how much the country makes; it makes this much more a year, and laws add or take their part
  tax: { low: by(5, 2, 3, 4, 1.5, 7, 2, 1.5), high: by(-7, -3, -4, -6, -2, -10, -3, -2), full: 0.3 }, // what a tax 0.3 lower or higher than at the start gives or takes; less changes less
  project: { homes: by(1, 2.5, 4, 1.5, 2, 1, 3, 1), school: by(1.5, 1.5, 2, 2.5, 4, 1.5, 2.5, 0.5), clinic: by(1.5, 2.5, 2, 1, 3.5, 1, 2.5, 5) }, // a standing building, for the people of its landskap
  crowd: by(0.2, 1, 1.4, 0.8, 1, 0.4, 1.2, 0.6), crowdPer: 0.03, crowdMin: -1.5, crowdMax: 5, // homes get scarce where people pour in, cheap where they leave
  // ---- mood
  base: 54, gap: 5, hope: 0.15, hopeYear: 1, // better than you are used to; better than people count on, and they count on more every year
  tellMood: 5, tellShare: 0.15, // the ticker hears of a kind when its mood in the whole country moved by 5, or its share by 15 in 100, since the last time
  turns: 6, // each kind in each landskap changes its face only every so many months, not all in the same one
  glide: 0.06, usedTo: 0.012, creep: 0.35, memMax: 50,
  // ---- work, share a year; a list of three goes by the step of a law (R.LAWS)
  farm: [0.006, 0.032, 0.065], farmTo: { work: 0.6, desk: 0.2, staff: 0.1, hand: 0.1 }, hand: [0.030, 0.045, 0.060], handTo: { work: 0.7, desk: 0.2, staff: 0.1 }, // land
  home: [0.004, 0.015, 0.050], homeTo: { staff: 0.35, desk: 0.35, work: 0.3 }, // child
  school: [0.006, 0.013, 0.020], // school: workers to desks
  shop: [0.032, 0.020, 0.005], shopTo: { desk: 0.6, work: 0.4 }, open: [0, 0.002, 0.012], // trade: shops that close; desks that open one
  staff: 0.05, staffLaw: { school: [0, 0.012, 0.024], care: [0, 0.012, 0.024], child: [0, 0, 0.030] }, staffHouse: { homes: 0, school: 0.006, clinic: 0.006 }, // the share of the grown-ups that care and school want: always, by law, and for each building
  hire: 0.04, hireFrom: { home: 0.4, work: 0.4, desk: 0.2 }, // how fast a month, and from where
  site: { homes: 0.012, school: 0.006, clinic: 0.006 }, siteFrom: ['farm', 'hand', 'home'], // a standing building makes town work: this share of each goes to the workers a year
  // ---- age, a year
  young: 45, born: 0.034, grow: 18, work: 44, rest: 15, // children per 100 grown-ups at the start; born per grown-up; years as a child, at work and old
  first: by(0.10, 0.06, 0.34, 0.18, 0.08, 0.05, 0.19, 0), // what the young become, and what the steps of three laws add
  firstLaw: { land: [by(0.07, 0, 0, 0, 0, 0, 0, 0), by(0, 0, 0, 0, 0, 0, 0, 0), by(-0.04, 0, 0, 0, 0, 0, 0, 0)], school: [by(0, 0, 0, 0, 0, 0, 0, 0), by(0, 0, -0.04, 0.05, 0.01, 0, -0.02, 0), by(0, 0, -0.08, 0.10, 0.02, 0, -0.04, 0)], child: [by(0, 0, 0, 0, 0, 0, 0.03, 0), by(0, 0, 0, 0, 0, 0, 0, 0), by(0, 0, 0, 0.03, 0.03, 0, -0.07, 0)] },
  // ---- moving to a neighbour, a month
  movers: ['hand', 'work', 'desk', 'staff', 'home'], town: ['work', 'desk', 'staff'],
  drawTown: 100, drawLife: 0.9, drawMood: 0.3, drawProject: { homes: 5, school: 3, clinic: 3 }, drawCrowd: 0.3, move: 0.00018, moveMax: 0.004,
  // ---- the start: the same mix everywhere (the Director, 28 Dec 2026), in shares that needn't add up to 100
  start: by(17, 9, 21, 7, 5, 5, 18, 14),
};
// Each landskap points to its open record. A checked one ({ value: { farm: 20, ... } }, any scale) replaces the common start, landskap by landskap.
for (const p of Object.values(R.packs || {})) for (const e of Object.values(p.eras)) for (const a of e.areas) a.mix = a.mix || { value: null, fact: 'mix-1950-' + a.id };
})();
