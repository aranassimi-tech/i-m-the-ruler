var R = globalThis.R = globalThis.R || {};
// One record per historical claim (docs/history-rules.md). All are open: nobody has written or checked them yet.
//   kind: 'name' | 'border' | 'number' | 'change' | 'era' | 'emblem'      date: only as exact as the sources
//   text: our own short line      writer: who wrote it      checked: { by, on }, never the writer
//   sources: at least two, one of them primary: { title, url, quote, primary: true }
R.facts = (() => {
  const open = (id, date, kind) => ({ id, date, text: null, kind, writer: null, sources: [], checked: null });
  const areas = [
    'skane', 'blekinge', 'smaland', 'oland', 'gotland', 'halland', 'bohuslan',
    'dalsland', 'vastergotland', 'ostergotland', 'narke', 'varmland', 'sodermanland', 'uppland',
    'vastmanland', 'dalarna', 'gastrikland', 'halsingland', 'harjedalen', 'jamtland', 'medelpad',
    'angermanland', 'vasterbotten', 'norrbotten', 'lappland',
  ];
  const links = [ // read off a picture, see sweden.js
    'skane-blekinge', 'skane-smaland', 'skane-halland', 'blekinge-smaland',
    'smaland-halland', 'smaland-vastergotland', 'smaland-ostergotland', 'halland-vastergotland',
    'bohuslan-dalsland', 'bohuslan-vastergotland', 'dalsland-vastergotland', 'dalsland-varmland',
    'vastergotland-narke', 'vastergotland-varmland', 'ostergotland-narke', 'ostergotland-sodermanland',
    'narke-varmland', 'narke-sodermanland', 'narke-vastmanland', 'varmland-vastmanland',
    'varmland-dalarna', 'sodermanland-uppland', 'sodermanland-vastmanland', 'uppland-vastmanland',
    'uppland-gastrikland', 'vastmanland-dalarna', 'dalarna-gastrikland', 'dalarna-halsingland',
    'dalarna-harjedalen', 'gastrikland-halsingland', 'halsingland-harjedalen', 'halsingland-medelpad',
    'harjedalen-jamtland', 'harjedalen-medelpad', 'jamtland-medelpad', 'jamtland-angermanland',
    'jamtland-lappland', 'medelpad-angermanland', 'angermanland-vasterbotten', 'angermanland-lappland',
    'vasterbotten-norrbotten', 'vasterbotten-lappland', 'norrbotten-lappland',
    'oland-smaland', 'gotland-oland', 'gotland-smaland', // over the sea
  ];
  return [
    open('era-start', '1950', 'era'),
    open('era-end', '1976', 'era'),
    ...areas.map(id => open('name-' + id, '1950', 'name')),
    ...areas.map(id => open('people-1950-' + id, '1950', 'number')),
    ...areas.map(id => open('mix-1950-' + id, '1950', 'number')), // how many of each kind of work, children and old: until then all start alike
    ...areas.map(id => open('border-' + id, '1950', 'border')),
    ...areas.map(id => open('emblem-' + id, '1950', 'emblem')), // what was valid in 1950; the pack's since says from when
    ...links.map(id => open('link-' + id, '1950', 'border')),
    open('around-1950', '1950', 'border'),
    open('all-changes-1950-1976', '1950', 'change'),
    open('merge-1968', '1968-01-01', 'change'),
  ];
})();
