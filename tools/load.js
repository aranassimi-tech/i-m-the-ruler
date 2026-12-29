// Loads the game's page-free scripts into Node, in index.html's order. -> R
'use strict';
module.exports = () => {
  for (const f of ['data/sweden', 'data/pops', 'data/facts', 'data/placeholders', 'data/lines', 'facts', 'clock', 'budget', 'pops', 'mood', 'asks', 'rules', 'ticker', 'save']) require('../game/js/' + f + '.js');
  return globalThis.R;
};
