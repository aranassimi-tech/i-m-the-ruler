// Loads the game's page-free scripts into Node, in index.html's order. -> R
'use strict';
module.exports = () => {
  for (const f of ['data/sweden', 'data/pops', 'data/laws', 'data/parties', 'data/facts', 'data/placeholders', 'data/lines', 'facts', 'clock', 'budget', 'pops', 'mood', 'asks', 'parties', 'govern', 'laws', 'vote', 'movement', 'hands', 'rules', 'ticker', 'save', 'end']) require('../game/js/' + f + '.js');
  return globalThis.R;
};
