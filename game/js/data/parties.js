var R = globalThis.R = globalThis.R || {};
// The parties: blank slots and the ids of the facts that must fill them (docs/pops-design.md, section 5). NOTHING here may be typed from memory.
// A slot's name, first seats, voters and stances come in together, for all slots at once, when every fact is checked; until then parties.js deals made-up ones.
R.PARTIES = ['circle', 'square', 'triangle', 'diamond', 'cross'].map((sign, i) => {
  const id = 'p' + (i + 1);
  return { id, sign,
    names: [{ text: null, short: null, from: null, to: null, fact: `party-${id}-name` }],
    start: { share: null, fact: `party-${id}-seats-1950` },
    lean: { ...Object.fromEntries(R.POPS.map(p => [p.id, null])), fact: `party-${id}-lean` },
    stance: Object.fromEntries(R.LAWS.map(l => [l.id, [{ step: null, how: null, from: null, to: null, fact: `party-${id}-${l.id}` }]])) };
});
