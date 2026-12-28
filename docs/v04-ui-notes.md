# Step 2: what the screens must show and call

The rules are done (`mood.js`, `asks.js`, `save.js`, `rules.js`, `budget.js`, `ticker.js`). Nothing below is drawn yet. Look and sizes: `v02-spec.md` sections 9 to 13.

## main.js
- Start: `S = R.save.read() || R.newGame(R.packs.sweden, 'folkhemmet')`, always paused. After a read: `R.hud.end(S.over)`, no `start` ticker line, then show `S.cards`.
- `R.save.write(S)`: after each month (after the ticker filter, which writes `S.said`), each ✓, each closed event card, and on `visibilitychange` to hidden and `pagehide`.
- **Event cards come from `S.cards`** (fact ids), not from an own list. `R.tick` adds them. Show the first; when it closes: `R.closeCard(S, fact)`, save, next. Use `R.eraOf(S).changes` to find the change of a fact.
- New reign, also in the middle of one: `R.save.clear()`, `R.newGame(...)`. `restart()` now only works when the reign is over.
- An open card must be refreshed or closed if `S` is replaced.

## hud.js
- The state's bill is `S.state`, no longer `R.TUNE.stateCost` (the present `totals()` shows wrong numbers until this changes).
- Chest panel, one row each: income `R.budget.income(S)`; services = sum of `R.budget.costOf(a)`; standing projects = sum of `R.budget.upkeep(a)`; the state `S.state` with January's step `R.budget.stateStep(S)` (can be 0 or negative); interest `R.budget.interest(S)`, only when above 0; the total `R.budget.net(S)`.
- `S.coins < 0`: red with a minus. Round towards 0, so −0.4 isn't shown as −1.
- Streak: crown and number when `S.streak >= 2`, ring = `S.streakLeft / S.streakMax`. Tap: `S.best` and `Math.max(S.best, R.save.best())`.
- Tap on the date: crown button for a new reign, then ✓ and ✕.

## sheet.js
- `R.can(...).why === 'coins'` now also comes for tax and services, past the bank's line. "Too dear" is that answer, never `cost > coins`: the chest may go down to −200. The number in the preview line turns red only then.
- Tapping a grey ✓: shake the chest and call `R.pull` anyway. It refuses, changes nothing and returns the `bank-no` line for the ticker. Today `confirm()` stops before `R.pull`.
- Face: `R.mood.face(a).id` is `sulk`, `grumpy`, `calm` or `happy`. Tap: `R.mood.why(S, a)` gives `[{ icon, points }]` with icons `coin`, `heart`, `crane`, `ask`, `chest`; round, and leave out zeros.
- Preview: `R.preview(...).mood` = `{ from, to, face }`. Show `a.face`, an arrow and `face`; nothing when they are the same.
- Bubble on the asked button: `R.asks.at(S, id)` = `{ area, lever, choice, left }` or null. `R.preview(...).granted` is true when the choice, or a kinder one, says yes.
- `perMonth` counts a finished project's upkeep and any new interest, so a project shows a small minus.

## map.js
- Face and tint for every area whose `R.mood.face(a).id` isn't `calm`.
- Bubbles from `S.asks` (3 at most): icon from `lever` and `choice`, ring = `left / R.TUNE.ask.open`. Off the screen: at the edge, `R.map.hitEdge(x, y)` → id, then `R.map.scrollTo(id)`.

## ticker
- New line types are in `R.ticker`'s order already. `chest-empty` is never sent any more. `idle` practically never comes, because requests leave no 8 silent months.

## Icons needed
Four faces (28 and 16 px), request bubble, crane, bank or interest. `crane` and `ask` don't exist in `R.icon` yet.
