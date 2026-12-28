var R = globalThis.R = globalThis.R || {};
// Sweden, Folkhemmet: the 25 landskap. Every entry points to a record in facts.js; a value stays null until its record is checked.
// The stand-ins the draft build runs on are in placeholders.js, never here.
R.packs = R.packs || {};
R.packs.sweden = (() => {
  // part: the map's colour family, and the card's band while the emblem is open. tint: only a colour of the ground (map.js). No claims
  // emblem: all null until its record is checked, then blazon (our wording), since, colours [band, accent] ('gold', 'silver', 'red', 'blue', 'black', 'green') and art (emblems.js).
  // none: no emblem in the years of this era, so the shield stays empty for good (the Director, 28 Dec 2026)
  const area = (id, name, part, tint, more) => ({ id, name, part, tint, nameFact: 'name-' + id,
    people: { value: null, fact: 'people-1950-' + id },
    shape: { path: null, labelAt: null, fact: 'border-' + id },
    emblem: { blazon: null, since: null, colours: null, art: null, ...more, fact: 'emblem-' + id } });
  const link = (a, b, more) => ({ a, b, from: null, to: null, ...more, fact: 'link-' + a + '-' + b });
  const sea = { sea: true }; // a game rule, the nearest landskap over the water; drawn only while previewing
  return { id: 'sweden', eras: { folkhemmet: {
    start: { year: 1950, month: 1, fact: 'era-start' },
    end: { year: 1976, month: 12, fact: 'era-end' },
    areas: [
      area('skane', 'Skåne', 'gotaland', 'c1'),
      area('blekinge', 'Blekinge', 'gotaland', 'c3'),
      area('smaland', 'Småland', 'gotaland', 'c2'),
      area('oland', 'Öland', 'gotaland', 'c1'),
      area('gotland', 'Gotland', 'gotaland', 'c4'),
      area('halland', 'Halland', 'gotaland', 'c4'),
      area('bohuslan', 'Bohuslän', 'gotaland', 'c3'),
      area('dalsland', 'Dalsland', 'gotaland', 'c2'),
      area('vastergotland', 'Västergötland', 'gotaland', 'c1'),
      area('ostergotland', 'Östergötland', 'gotaland', 'c1'),
      area('narke', 'Närke', 'svealand', 'w2'),
      area('varmland', 'Värmland', 'svealand', 'w3'),
      area('sodermanland', 'Södermanland', 'svealand', 'w3'),
      area('uppland', 'Uppland', 'svealand', 'w1'),
      area('vastmanland', 'Västmanland', 'svealand', 'w4'),
      area('dalarna', 'Dalarna', 'svealand', 'w2'),
      area('gastrikland', 'Gästrikland', 'norrland', 'n3'),
      area('halsingland', 'Hälsingland', 'norrland', 'n2'),
      area('harjedalen', 'Härjedalen', 'norrland', 'n3'),
      area('jamtland', 'Jämtland', 'norrland', 'n2'),
      area('medelpad', 'Medelpad', 'norrland', 'n1'),
      area('angermanland', 'Ångermanland', 'norrland', 'n3'),
      area('vasterbotten', 'Västerbotten', 'norrland', 'n2'),
      area('norrbotten', 'Norrbotten', 'norrland', 'n3', { none: true }),
      area('lappland', 'Lappland', 'norrland', 'n1'),
    ],
    // Which regions touch in the Director's picture (tools/landskap-links.json, docs/v02-spec.md). Each needs sources.
    links: [
      link('skane', 'blekinge'),
      link('skane', 'smaland'),
      link('skane', 'halland'),
      link('blekinge', 'smaland'),
      link('smaland', 'halland'),
      link('smaland', 'vastergotland'),
      link('smaland', 'ostergotland'),
      link('halland', 'vastergotland'),
      link('bohuslan', 'dalsland'),
      link('bohuslan', 'vastergotland'),
      link('dalsland', 'vastergotland'),
      link('dalsland', 'varmland'),
      link('vastergotland', 'narke'),
      link('vastergotland', 'varmland'),
      link('ostergotland', 'narke'),
      link('ostergotland', 'sodermanland'),
      link('narke', 'varmland'),
      link('narke', 'sodermanland'),
      link('narke', 'vastmanland'),
      link('varmland', 'vastmanland'),
      link('varmland', 'dalarna'),
      link('sodermanland', 'uppland'),
      link('sodermanland', 'vastmanland'),
      link('uppland', 'vastmanland'),
      link('uppland', 'gastrikland'),
      link('vastmanland', 'dalarna'),
      link('dalarna', 'gastrikland'),
      link('dalarna', 'halsingland'),
      link('dalarna', 'harjedalen'),
      link('gastrikland', 'halsingland'),
      link('halsingland', 'harjedalen'),
      link('halsingland', 'medelpad'),
      link('harjedalen', 'jamtland'),
      link('harjedalen', 'medelpad'),
      link('jamtland', 'medelpad'),
      link('jamtland', 'angermanland'),
      link('jamtland', 'lappland'),
      link('medelpad', 'angermanland'),
      link('angermanland', 'vasterbotten'),
      link('angermanland', 'lappland'),
      link('vasterbotten', 'norrbotten'),
      link('vasterbotten', 'lappland'),
      link('norrbotten', 'lappland'),
      link('oland', 'smaland', sea),
      link('gotland', 'oland', sea),
      link('gotland', 'smaland', sea),
    ],
    // The land outside Sweden (scenery, can't be tapped)
    around: { path: null, fact: 'around-1950' },
    // Open until someone has looked up every name and border change of the era: unknown is not the same as none
    allChanges: { fact: 'all-changes-1950-1976' },
    // headline: a card on its date, the map stays as it is
    changes: [{ date: '1968-01-01', type: 'headline', fact: 'merge-1968' }],
  } } };
})();
