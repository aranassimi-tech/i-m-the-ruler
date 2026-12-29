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
  rise: 0.4, prod: 0.012, // pay follows how much the country makes; it makes this much more a year
  tax: { low: by(5, 2, 3, 4, 1.5, 7, 2, 1.5), normal: by(0, 0, 0, 0, 0, 0, 0, 0), high: by(-7, -3, -4, -6, -2, -10, -3, -2) },
  services: { lean: by(-3, -5.5, -5.5, -4, -10, -0.5, -8, -11), normal: by(0, 0, 0, 0, 0, 0, 0, 0), generous: by(1.5, 4, 4, 2, 7, -0.5, 7, 9) },
  project: { small: by(1, 2, 2.5, 1.5, 2, 1.5, 2, 1.5), big: by(2, 4, 5, 3, 4, 3, 4, 3) },
  crowd: by(0.2, 1, 1.4, 0.8, 1, 0.4, 1.2, 0.6), crowdPer: 0.03, crowdMin: -1.5, crowdMax: 5, // homes get scarce where people pour in, cheap where they leave
  // ---- mood
  base: 61, gap: 9, hope: 0.15, hopeYear: 1.5, // better than you are used to; better than people count on, and they count on more every year
  tellMood: 5, tellShare: 0.15, // the ticker hears of a kind when its mood in the whole country moved by 5, or its share by 15 in 100, since the last time
  turns: 6, // each kind in each landskap changes its face only every so many months, not all in the same one
  glide: 0.06, usedTo: 0.012, creep: 0.45, memMax: 50,
  // ---- work, share a year
  farm: { low: 0.020, normal: 0.032, high: 0.050 }, farmTo: { work: 0.6, desk: 0.2, staff: 0.1, hand: 0.1 },
  hand: 0.045, handTo: { work: 0.7, desk: 0.2, staff: 0.1 },
  home: { lean: 0.004, normal: 0.015, generous: 0.036 }, homeTo: { staff: 0.35, desk: 0.35, work: 0.3 },
  school: { lean: 0.002, normal: 0.006, generous: 0.020 }, // workers to desks
  shop: { low: 0.005, normal: 0.020, high: 0.045 }, shopTo: { desk: 0.6, work: 0.4 }, open: { low: 0.014, normal: 0.002, high: 0 }, // shops that close; desks that open one
  staff: { lean: 0.032, normal: 0.055, generous: 0.095 }, hire: 0.04, hireFrom: { home: 0.4, work: 0.4, desk: 0.2 }, // the share care and school want, and how fast a month
  site: { small: 0.012, big: 0.03 }, siteFrom: ['farm', 'hand', 'home'], // a standing project makes town work: this share of each goes to the workers a year
  // ---- age, a year
  young: 45, born: 0.034, grow: 18, work: 44, rest: 15, // children per 100 grown-ups at the start; born per grown-up; years as a child, at work and old
  first: { lean: by(0.10, 0.07, 0.36, 0.16, 0.06, 0.05, 0.20, 0), normal: by(0.10, 0.06, 0.34, 0.18, 0.08, 0.05, 0.19, 0), generous: by(0.09, 0.05, 0.31, 0.23, 0.11, 0.05, 0.16, 0) }, // what the young become
  // ---- moving to a neighbour, a month
  movers: ['hand', 'work', 'desk', 'staff', 'home'], town: ['work', 'desk', 'staff'],
  drawTown: 100, drawLife: 0.9, drawMood: 0.3, drawProject: { small: 2.5, big: 6 }, drawCrowd: 0.3, move: 0.00018, moveMax: 0.004,
  // ---- the start: the same mix everywhere (the Director, 28 Dec 2026), in shares that needn't add up to 100
  start: by(17, 9, 21, 7, 5, 5, 18, 14),
};
// Each landskap points to its open record. A checked one ({ value: { farm: 20, ... } }, any scale) replaces the common start, landskap by landskap.
for (const p of Object.values(R.packs || {})) for (const e of Object.values(p.eras)) for (const a of e.areas) a.mix = a.mix || { value: null, fact: 'mix-1950-' + a.id };
})();
