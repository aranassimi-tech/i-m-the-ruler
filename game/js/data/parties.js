var R = globalThis.R = globalThis.R || {};
// The parties: their names and the true election results, each pointing at its record in data/facts.js. NOTHING here may be typed from memory.
// Voters and stances are not proven yet, so they stay blank here: everybody starts out voting alike, and a wish comes from the people (govern.js).
// A name changes the January after the year of the change, when that whole year is surely past. When Högern became Högerpartiet is open: that name is
// first seen in a table of the 1958 election, so it takes over in 1958 and stays stamped. The change of January 1969 has its month, so it counts from February. seats: the Second Chamber to 1968, the Riksdag from 1970;
// the totals are in the records' text. 1964 has no number: two official counts differ. share = the 1948 seats out of the 230 of that chamber.
R.PARTIES = [
  { id: 'p1', sign: 'circle',
    names: [
      { text: 'Högerns riksorganisation', short: 'Högern', from: null, to: '1958', fact: 'party-p1-name' },
      { text: 'Högerpartiet', short: null, from: '1958', to: '1969-02', fact: 'party-p1-name-hogerpartiet' },
      { text: 'Moderata samlingspartiet', short: null, from: '1969-02', to: null, fact: 'party-p1-name-1969' },
    ],
    seats: [{ year: 1948, n: 23, fact: 'seats-1948' }, { year: 1952, n: 31, fact: 'seats-1952' }, { year: 1956, n: 42, fact: 'seats-1956' }, { year: 1958, n: 45, fact: 'seats-1958' }, { year: 1960, n: 39, fact: 'seats-1960' }, { year: 1964, n: null, fact: 'seats-1964' }, { year: 1968, n: 32, fact: 'seats-1968' }, { year: 1970, n: 41, fact: 'seats-1970' }, { year: 1973, n: 51, fact: 'seats-1973' }, { year: 1976, n: 55, fact: 'seats-1976' }] },
  { id: 'p2', sign: 'square',
    names: [
      { text: 'Bondeförbundet', short: 'Bondeförbundet', from: null, to: '1958', fact: 'party-p2-name' },
      { text: 'Centerpartiet', short: 'Centerpartiet', from: '1958', to: null, fact: 'party-p2-name-1957' },
    ],
    seats: [{ year: 1948, n: 30, fact: 'seats-1948' }, { year: 1952, n: 26, fact: 'seats-1952' }, { year: 1956, n: 19, fact: 'seats-1956' }, { year: 1958, n: 32, fact: 'seats-1958' }, { year: 1960, n: 34, fact: 'seats-1960' }, { year: 1964, n: null, fact: 'seats-1964' }, { year: 1968, n: 39, fact: 'seats-1968' }, { year: 1970, n: 71, fact: 'seats-1970' }, { year: 1973, n: 90, fact: 'seats-1973' }, { year: 1976, n: 86, fact: 'seats-1976' }] },
  { id: 'p3', sign: 'triangle',
    names: [
      { text: 'Folkpartiet', short: 'Folkpartiet', from: null, to: null, fact: 'party-p3-name' },
    ],
    seats: [{ year: 1948, n: 57, fact: 'seats-1948' }, { year: 1952, n: 58, fact: 'seats-1952' }, { year: 1956, n: 58, fact: 'seats-1956' }, { year: 1958, n: 38, fact: 'seats-1958' }, { year: 1960, n: 40, fact: 'seats-1960' }, { year: 1964, n: null, fact: 'seats-1964' }, { year: 1968, n: 34, fact: 'seats-1968' }, { year: 1970, n: 58, fact: 'seats-1970' }, { year: 1973, n: 34, fact: 'seats-1973' }, { year: 1976, n: 39, fact: 'seats-1976' }] },
  { id: 'p4', sign: 'diamond',
    names: [
      { text: 'Sveriges socialdemokratiska arbetareparti', short: null, from: null, to: null, fact: 'party-p4-name' },
    ],
    seats: [{ year: 1948, n: 112, fact: 'seats-1948' }, { year: 1952, n: 110, fact: 'seats-1952' }, { year: 1956, n: 106, fact: 'seats-1956' }, { year: 1958, n: 111, fact: 'seats-1958' }, { year: 1960, n: 114, fact: 'seats-1960' }, { year: 1964, n: null, fact: 'seats-1964' }, { year: 1968, n: 125, fact: 'seats-1968' }, { year: 1970, n: 163, fact: 'seats-1970' }, { year: 1973, n: 156, fact: 'seats-1973' }, { year: 1976, n: 152, fact: 'seats-1976' }] },
  { id: 'p5', sign: 'cross',
    names: [
      { text: 'Sveriges kommunistiska parti', short: null, from: null, to: '1968', fact: 'party-p5-name' },
      { text: 'Vänsterpartiet kommunisterna', short: null, from: '1968', to: null, fact: 'party-p5-name-1967' },
    ],
    seats: [{ year: 1948, n: 8, fact: 'seats-1948' }, { year: 1952, n: 5, fact: 'seats-1952' }, { year: 1956, n: 6, fact: 'seats-1956' }, { year: 1958, n: 5, fact: 'seats-1958' }, { year: 1960, n: 5, fact: 'seats-1960' }, { year: 1964, n: null, fact: 'seats-1964' }, { year: 1968, n: 3, fact: 'seats-1968' }, { year: 1970, n: 17, fact: 'seats-1970' }, { year: 1973, n: 19, fact: 'seats-1973' }, { year: 1976, n: 17, fact: 'seats-1976' }] },
].map(p => ({ ...p,
  start: { share: p.seats[0].n / 230, fact: p.seats[0].fact },
  lean: { ...Object.fromEntries(R.POPS.map(k => [k.id, null])), fact: `party-${p.id}-lean` },
  stance: Object.fromEntries(R.LAWS.map(l => [l.id, [{ step: null, how: null, from: null, to: null, fact: `party-${p.id}-${l.id}` }]])) }));
