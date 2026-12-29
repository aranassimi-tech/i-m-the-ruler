var R = globalThis.R = globalThis.R || {};
// Sweden, Folkhemmet: the 25 landskap. Every entry points to a record in facts.js; a value stays null until its record is checked.
// The stand-ins the draft build runs on are in placeholders.js, never here.
R.packs = R.packs || {};
// People per landskap on 31 December 1950, from the census (proof in facts.js)
R.census1950 = { skane: 841231, blekinge: 146135, smaland: 640130, oland: 25905, gotland: 58993, halland: 163496, bohuslan: 157836, dalsland: 63085, vastergotland: 944026, ostergotland: 347079, narke: 151773, varmland: 321002, sodermanland: 686349, uppland: 812000, vastmanland: 231669, dalarna: 268853, gastrikland: 129419, halsingland: 156233, harjedalen: 14432, jamtland: 127207, medelpad: 111021, angermanland: 192165, vasterbotten: 152203, norrbotten: 171533, lappland: 130264 };
R.packs.sweden = (() => {
  // part: the map's colour family, and the card's band while the emblem is open. tint: only a colour of the ground (map.js). No claims
  // emblem: what was valid in 1950, drawn before it is checked but then stamped (the Director, 29 Dec 2026; docs/research-emblems.md): blazon (our wording), since (null = no source names a year), colours [band, accent] ('gold', 'silver', 'red', 'blue', 'black', 'green') and art (emblems.js). later: what changed inside the era.
  // none: no emblem in the years of this era, so the shield stays empty for good (the Director, 28 Dec 2026)
  const area = (id, name, part, tint, more) => ({ id, name, part, tint, nameFact: 'name-' + id,
    people: { value: R.census1950[id], fact: 'people-1950-' + id },
    shape: { path: null, labelAt: null, fact: 'border-' + id },
    emblem: { blazon: null, since: null, colours: null, art: null, ...more, fact: 'emblem-' + id } });
  const link = (a, b, more) => ({ a, b, from: null, to: null, ...more, fact: 'link-' + a + '-' + b });
  const sea = { sea: true }; // a game rule, the nearest landskap over the water; drawn only while previewing
  return { id: 'sweden', eras: { folkhemmet: {
    start: { year: 1950, month: 1, fact: 'era-start' },
    end: { year: 1976, month: 12, fact: 'era-end' },
    realParties: true, // false: every new reign has made-up parties
    trueResults: true, // false: no headline with the true count after your own night
    // The election days (docs/research-parties.md). The month is used at once; the day shows when its record is checked. seatsFact: the true count, never a part of your Sweden
    elections: ['1952-09-21', '1956-09-16', '1958-06-01', '1960-09-18', '1964-09-20', '1968-09-15', '1970-09-20', '1973-09-16', '1976-09-19'].map(date => ({ date, fact: 'election-' + date.slice(0, 4), seatsFact: 'seats-' + date.slice(0, 4) })),
    areas: [
      area('skane', 'Skåne', 'gotaland', 'c1', { blazon: 'On gold, a red griffin\'s head torn off at the neck, with a blue crown, beak and tongue.', since: '1939', colours: ['gold', 'red'], art: 'skane' }),
      area('blekinge', 'Blekinge', 'gotaland', 'c3', { blazon: 'On blue, an oak with three crowns threaded on its trunk, all gold.', since: '1944', colours: ['blue', 'gold'], art: 'blekinge' }),
      area('smaland', 'Småland', 'gotaland', 'c2', { blazon: 'On gold, a red lion with blue claws and tongue, holding an upright red crossbow with a silver arrowhead and a black bow and strings.', since: null, colours: ['gold', 'red'], art: 'smaland' }),
      area('oland', 'Öland', 'gotaland', 'c1', { blazon: 'On blue, a walking gold stag with a red collar, antlers and hooves.', since: '1944', colours: ['blue', 'gold'], art: 'oland' }),
      area('gotland', 'Gotland', 'gotaland', 'c4', { blazon: 'On blue, a standing silver ram with gold horns and hooves, carrying on a gold staff with a cross a red banner with a gold border and five gold tails.', since: '1936', colours: ['blue', 'silver'], art: 'gotland' }),
      area('halland', 'Halland', 'gotaland', 'c4', { blazon: 'On blue, a silver lion on its hind legs, with red claws and tongue.', since: '1944', colours: ['blue', 'silver'], art: 'halland' }),
      area('bohuslan', 'Bohuslän', 'gotaland', 'c3', { blazon: 'On silver, a red fortress with battlements and a tower, two gold gates with black hinges and locks; on one side a blue sword, on the other a blue lion raised against it, with gold tongue, teeth and claws.', since: null, colours: ['silver', 'red'], art: 'bohuslan' }),
      area('dalsland', 'Dalsland', 'gotaland', 'c2', { blazon: 'On silver, a walking red bull with gold horns and hooves.', since: null, colours: ['silver', 'red'], art: 'dalsland' }),
      area('vastergotland', 'Västergötland', 'gotaland', 'c1', { blazon: 'Parted slantwise in black and gold, a lion in the opposite colours with red claws and tongue, and two silver stars in the black.', since: '1884-01-18', colours: ['black', 'gold'], art: 'vastergotland' }),
      area('ostergotland', 'Östergötland', 'gotaland', 'c1', { blazon: 'On red, a gold griffin with a dragon\'s wings and tail, and a silver rose in each corner.', since: '1884', colours: ['red', 'gold'], art: 'ostergotland', later: [{ since: '1972', art: 'ostergotland72', blazon: 'On red, a gold griffin with a dragon\'s wings and tail, blue tongue and claws, and a silver rose in each corner.' }] }),
      area('narke', 'Närke', 'svealand', 'w2', { blazon: 'On red, two crossed gold arrows with silver points, and a silver rose in each angle.', since: null, colours: ['red', 'gold'], art: 'narke' }),
      area('varmland', 'Värmland', 'svealand', 'w3', { blazon: 'On silver, a blue eagle with red beak, tongue and claws.', since: '1936', colours: ['silver', 'blue'], art: 'varmland' }),
      area('sodermanland', 'Södermanland', 'svealand', 'w3', { blazon: 'On gold, a black griffin on its hind legs, with red claws and tongue.', since: null, colours: ['gold', 'black'], art: 'sodermanland' }),
      area('uppland', 'Uppland', 'svealand', 'w1', { blazon: 'On red, a gold orb.', since: null, colours: ['red', 'gold'], art: 'uppland' }),
      area('vastmanland', 'Västmanland', 'svealand', 'w4', { blazon: 'On silver, a blue mountain with three peaks rising from below, and three red flames.', since: '1943', colours: ['silver', 'blue'], art: 'vastmanland' }),
      area('dalarna', 'Dalarna', 'svealand', 'w2', { blazon: 'On blue, two crossed gold arrows with silver points, and between them an open gold crown.', since: '1925', colours: ['blue', 'gold'], art: 'dalarna' }),
      area('gastrikland', 'Gästrikland', 'norrland', 'n3', { blazon: 'On silver strewn with blue balls, a red elk with gold antlers and hooves.', since: null, colours: ['silver', 'red'], art: 'gastrikland' }),
      area('halsingland', 'Hälsingland', 'norrland', 'n2', { blazon: 'On black, a gold billy goat with red horns and hooves.', since: null, colours: ['black', 'gold'], art: 'halsingland' }),
      area('harjedalen', 'Härjedalen', 'norrland', 'n3', { blazon: 'On silver, a black forge hammer seen from the front, with a red shaft end; on one side black tongs, on the other two black hammers with red handles, one above the other, the upper one upside down.', since: '1935', colours: ['silver', 'black'], art: 'harjedalen' }),
      area('jamtland', 'Jämtland', 'norrland', 'n2', { blazon: 'On blue, a walking silver elk with a falcon rising on its back and a hound standing up before it, both gold.', since: '1935', colours: ['blue', 'silver'], art: 'jamtland' }),
      area('medelpad', 'Medelpad', 'norrland', 'n1', { blazon: 'Parted four times by waves in blue, silver, red, silver and blue.', since: null, colours: ['blue', 'silver'], art: 'medelpad' }),
      area('angermanland', 'Ångermanland', 'norrland', 'n3', { blazon: 'On blue, three silver salmon one above the other, the middle one turned the other way.', since: '1885', colours: ['blue', 'silver'], art: 'angermanland' }),
      area('vasterbotten', 'Västerbotten', 'norrland', 'n2', { blazon: 'On blue strewn with six-pointed gold stars, a running silver reindeer with red antlers and hooves.', since: null, colours: ['blue', 'silver'], art: 'vasterbotten' }),
      area('norrbotten', 'Norrbotten', 'norrland', 'n3', { none: true }),
      area('lappland', 'Lappland', 'norrland', 'n1', { blazon: 'On silver, a standing red wild man with birch leaves round his head and hips, holding a gold club over his shoulder.', since: '1949', colours: ['silver', 'red'], art: 'lappland' }),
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
