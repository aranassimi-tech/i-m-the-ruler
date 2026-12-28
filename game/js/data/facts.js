var R = globalThis.R = globalThis.R || {};
// One record per historical claim (docs/history-rules.md). All are open: nobody has written or checked them yet.
//   kind: 'name' | 'border' | 'number' | 'change' | 'era'      date: only as exact as the sources
//   text: our own short line      writer: who wrote it      checked: { by, on }, never the writer
//   sources: at least two, one of them primary: { title, url, quote, primary: true }
R.facts = (() => {
  const open = (id, date, kind) => ({ id, date, text: null, kind, writer: null, sources: [], checked: null });
  const areas = ['stockholm-city', 'stockholm-county', 'uppsala', 'sodermanland', 'vastmanland', 'orebro'];
  return [
    open('era-start', '1950', 'era'),
    open('era-end', '1976', 'era'),
    ...areas.map(id => open('name-' + id, '1950', 'name')),
    ...areas.map(id => open('people-1950-' + id, '1950', 'number')),
    ...areas.map(id => open('border-1950-' + id, '1950', 'border')),
    open('link-stockholm-city-stockholm-county', '1950', 'border'),
    open('link-stockholm-county-uppsala', '1950', 'border'),
    open('link-stockholm-county-sodermanland', '1950', 'border'),
    open('link-uppsala-vastmanland', '1950', 'border'),
    open('link-sodermanland-vastmanland', '1950', 'border'),
    open('link-sodermanland-orebro', '1950', 'border'),
    open('link-vastmanland-orebro', '1950', 'border'),
    open('around-1950', '1950', 'border'),
    open('all-changes-1950-1976', '1950', 'change'),
    open('merge-1968', '1968-01-01', 'change'),
    open('name-1968-stockholm-county', '1968-01-01', 'name'),
    open('border-1968-stockholm-county', '1968-01-01', 'border'),
  ];
})();
