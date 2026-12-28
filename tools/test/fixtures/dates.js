// A made-up land for rules that v0's own pack doesn't use yet: people figures, links with dates, a new name.
module.exports = { id: 'testland', eras: { test: {
  start: { year: 1, month: 1, fact: 't-start' }, end: { year: 3, month: 6, fact: 't-end' },
  areas: ['aa', 'bb', 'cc'].map(id => ({ id, name: id, nameFact: 'n-' + id, people: { value: null, fact: 'p-' + id }, shape: {} })),
  links: [{ a: 'aa', b: 'bb', from: null, to: '2-03', fact: 'l1' }, { a: 'bb', b: 'cc', from: '2', to: null, fact: 'l2' }],
  changes: [{ date: '2-05-01', type: 'merge', from: 'cc', into: 'bb', name: 'bc', shape: null, fact: 'm1' }],
} } };
