# I'm the Ruler

A mobile-first pixel-art sandbox about ruling Sweden from 1950. A Godzill Crafts game: plain static site, no build step, checked at 390x800, icon-based UI without helper text.

**Rule number one: the history is 100% correct. Read `docs/history-rules.md` before writing any fact, name, number, date or picture.**

Read next: `docs/decisions.md` (the Director's final answers), `docs/pitch.md`, `docs/room-notes.md`, `docs/roadmap.md`.

Build numbers: `b` in `game/js/changes.js` is the commit count on main after the push.
Tests: `node tools/test/rules.js`, `node tools/sim/v02sim.js`, `node tools/test/facts.js --draft`, and with `NODE_PATH=$(npm root -g)`: `node tools/test/map.js`, `node tools/test/ui.js`.
