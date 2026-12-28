var R = globalThis.R = globalThis.R || {};
// Sweden, Folkhemmet. Every entry points to a record in facts.js; a value stays null until its record is checked.
// The stand-ins the draft build runs on are in placeholders.js, never here.
R.packs = R.packs || {};
R.packs.sweden = (() => {
  const area = (id, name) => ({ id, name, nameFact: 'name-' + id,
    people: { value: null, fact: 'people-1950-' + id },
    shape: { path: null, labelAt: null, fact: 'border-1950-' + id } });
  const link = (a, b) => ({ a, b, from: null, to: null, fact: 'link-' + a + '-' + b });
  return { id: 'sweden', eras: { folkhemmet: {
    start: { year: 1950, month: 1, fact: 'era-start' },
    end: { year: 1976, month: 12, fact: 'era-end' },
    areas: [
      area('stockholm-city', 'City of Stockholm'),
      area('stockholm-county', 'Stockholm County'),
      area('uppsala', 'Uppsala'),
      area('sodermanland', 'Södermanland'),
      area('vastmanland', 'Västmanland'),
      area('orebro', 'Örebro'),
    ],
    links: [
      link('stockholm-city', 'stockholm-county'),
      link('stockholm-county', 'uppsala'),
      link('stockholm-county', 'sodermanland'),
      link('uppsala', 'vastmanland'),
      link('sodermanland', 'vastmanland'),
      link('sodermanland', 'orebro'),
      link('vastmanland', 'orebro'),
    ],
    // The land outside the six areas (scenery, can't be tapped)
    around: { path: null, fact: 'around-1950' },
    // Open until someone has looked up every name and border change of the era: unknown is not the same as none
    allChanges: { fact: 'all-changes-1950-1976' },
    changes: [
      { date: '1968-01-01', type: 'merge', from: 'stockholm-city', into: 'stockholm-county',
        name: null, nameFact: 'name-1968-stockholm-county', shape: null, shapeFact: 'border-1968-stockholm-county', fact: 'merge-1968' },
    ],
  } } };
})();
