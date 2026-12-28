# v0 "First levers": build spec

The question v0 answers: is it fun to tap an area, pull a lever and watch it and its neighbours change?
`decisions.md` and `history-rules.md` win over this file.

**NEEDS SOURCE** marks a historical claim with no checked record yet. Every number not marked so is a game number, never shown as history.
Not in v0: debt, mood, streak, saving, pop groups, moose, real headlines, menu, sound, tour.

## 1. The six areas

| id | Name on the map | People, Jan 1950 | Borders (in 1950) |
|---|---|---|---|
| `stockholm-city` | City of Stockholm | empty | Stockholm County |
| `stockholm-county` | Stockholm County | empty | City of Stockholm, Uppsala, Södermanland |
| `uppsala` | Uppsala | empty | Stockholm County, Västmanland |
| `sodermanland` | Södermanland | empty | Stockholm County, Västmanland, Örebro |
| `vastmanland` | Västmanland | empty | Uppsala, Södermanland, Örebro |
| `orebro` | Örebro | empty | Södermanland, Västmanland |

- Every cell above is **NEEDS SOURCE**: names (and their 1950 spelling), outlines, people and all 7 links.
- To settle: did Uppsala and Södermanland share a border across lake Mälaren? Left out until sourced. Links that meet only in water need a source for the county border itself.
- To look up: every other border or name change among these areas from 1950 to 1976. Unknown is not the same as none.
- **1 January 1968** (NEEDS SOURCE record; `history-rules.md` names the bills): the City and the County become one area. The Director: "Merge them, make it a event". So it is a moment, not a silent change:
  - The clock pauses. The map moves to Stockholm, the border between the two glows and dissolves, and the two areas become one.
  - An event card shows the date and the true headline (our own short line). A source icon opens the proof. One button, ✓, closes it and the clock runs on at its earlier speed. There is no choice: real events always happen.
  - The headline and its details are NEEDS SOURCE. In draft builds the card carries the red stamp.
  - Size = average weighted by `weight`; weights add up; the County's tax, services and cooldowns stay; links to the City disappear.
  - Both project lists join; only two stay: biggest first, then the one with most time left.
  - If a sheet is open on the City, it closes. The area keeps id `stockholm-county`; its new name is NEEDS SOURCE.

**Placeholders.** All six areas start identical (size 100, weight 1), so nobody mistakes them for real figures. The people icon shows "–" until a checked number exists. While any fact in use is unchecked, a small red "unchecked" stamp icon sits beside the version text; tapping it lists the open facts.

## 2. Clock
- Starts January 1950. Slow = 24 s a month, **normal = 12 s**, fast = 4 s, pause = 0. The game opens paused.
- 1950 to 1976 is 324 months: about 65 minutes at normal, 22 at fast. The exact start and end dates of the era are NEEDS SOURCE; the build uses the end of December 1976. Then the clock stops, the map stays, and only the "new game" icon is lit.
- Tapping an area pauses. The clock **resumes at the speed it had** when the sheet closes: on ✓, on ✕, on a tap outside the areas, or on a swipe down. If the player had paused by hand, it stays paused.
- With the sheet open, tapping another area switches to it (still paused). Tapping a speed button closes the sheet and runs at that speed.
- A hidden tab pauses, and resumes on return at the same speed. No catching up.
- One step per frame at most; leftover time carries over.

## 3. Levers and budget

Each area has a **size** (100 at the start) and a **target**. Each month the size moves 10% of the way to its target, so about half a change shows after 7 months.

`target = 100 + own points (tax, services, finished projects) + neighbour points from every bordering area`

| Lever | Choice | Money | Own points | Each neighbour | Time |
|---|---|---|---|---|---|
| Tax | low | income 7 a month | +10 | −3 | 6-month cooldown |
| | normal (start) | income 10 | 0 | 0 | |
| | high | income 13 | −12 | +3 | |
| Services | lean | costs 3 a month | −14 | −4 | 6-month cooldown |
| | normal (start) | costs 6 | 0 | 0 | |
| | generous | costs 8 | +12 | +4 | |
| Project | small | 60 once | +6 | +2 | builds 6 months, then lasts 60 |
| | big | 150 once | +16 | +5 | builds 18 months, then lasts 60 |

- Tax and services change at once and are free to change. Each has its own cooldown per area.
- At most 2 projects per area, only 1 under construction. No cancelling. Points start when building ends and stop when the project wears out.
- The same lever always gives the same neighbour points. They do not travel further than one border.
- Lowest and highest possible size: 53 and 205. No clamp needed.

**Budget** (coins, a game unit; no kronor sign)
- Monthly income per area = tax income × size/100 × weight.
- Monthly spending = 15 for the state + services cost × size/100 × weight, over all areas.
- A project costs price × weight, rounded, paid when confirmed.
- `weight` is 1 now. With checked figures it becomes the area's people ÷ the average of the six, so the total and the balance hold.
- The chest starts at 120 and holds at most 999.
- **Empty chest:** if a month would take the chest below 0, services step down one notch at a time, dearest area first, until the month earns at least 6 (or all are lean). Those areas can't change services for 12 months. The chest never goes below 0. Debt replaces this in v0.4.

**Month order:** cooldowns and projects → targets → sizes → income and spending → empty-chest rule → chest limit → next month → map changes → ticker.

## 4. Preview, before confirming
Tap a choice in the sheet (nothing is spent yet):
- **The area:** ghost houses show its new target; houses it would lose turn see-through.
- **Each bordering area:** glows, with an arrow and its points (▲3 or ▼3). Up = birch cream glow, down = Baltic blue glow; the arrow's shape carries the meaning, not only the colour. Other areas dim.
- **The chest:** the one-off price, and the change in coins per month at today's size.
- ✓ lights up. Tapping it applies the choice, closes the sheet and the clock runs on.
- Tapping the chosen option again, or another one, removes or replaces the preview. Only one lever is previewed at a time.
- Not enough coins: ✓ stays grey and the chest shakes when tapped. Cooldown or building: the lever shows a ring that empties, and can't be tapped.
- Projects preview the finished effect, with an hourglass and the number of months.

## 5. What the player sees change
- **Borders never move because of the player**; they are history. Growth shows inside the area: one house per 10 size (5 at least), and trees grow back where houses go.
- Between months the size glides; a house pops up or fades when a step of 10 is crossed. A small ▲ or ▼ shows while the target is more than 1 away.
- The sheet shows the change since the start, for example +12%. Its small line graph shows the last 24 months.
- A crane stands on an area while a project is built, then a small landmark for as long as it lasts. Landmarks are plain shapes in v0, not real buildings.

**Ticker line types** (the ticker's own voice; at least 3 lines each, written by Wren; `{area}` is filled in):

| Type | When | Example of the tone |
|---|---|---|
| `tax-low`, `tax-high`, `tax-normal` | lever confirmed | "{area} counts its coins. Twice. The Ruler is thanked." |
| `services-lean`, `-generous`, `-normal` | lever confirmed | "{area} gets more of everything. Suspicion spreads." |
| `project-start`, `-done`, `-worn` | project steps | "The Ruler orders a big thing. {area} asks how big." |
| `grow`, `shrink` | size crosses a step of 20 | "{area} is running out of chairs." |
| `ripple` | a neighbour first moves 5 because of a lever | "{area} looks over the fence, and packs." |
| `chest-low`, `chest-empty`, `chest-full` | under 30, rule used, at 999 | "The chest is full. It would like to be noticed." |
| `idle` | nothing said for 8 months | "The Ruler has no plan. Noted." |

- No dates, real people, real events, quotes or numbers in these lines. The newest line shows; a queue of 3, oldest dropped. Lever and chest lines go first. No line repeats within its last 2 uses.
- A real map change gets a line only when its fact is checked, with its date, and a tap opens the source. The 1968 merge uses the event card (section 1).

## 6. Data and modules
Plain scripts on one global, `R`. No build step, no modules, no libraries. `rules.js`, `budget.js` and `clock.js` never touch the page, so Node can load them.

```js
// game/js/data/sweden.js
R.packs.sweden = { id:'sweden', eras:{ folkhemmet:{
  start:{ year:1950, month:1, fact:'era-start' }, end:{ year:1976, month:12, fact:'era-end' },
  areas:[ { id:'uppsala', name:'Uppsala', nameFact:'name-uppsala',
            people:{ value:null, fact:'people-1950-uppsala' },
            shape:{ path:null, labelAt:null, fact:'border-1950-uppsala' } } ],
  links:[ { a:'uppsala', b:'vastmanland', from:null, to:null, fact:'link-uppsala-vastmanland' } ],
  changes:[ { date:'1968-01-01', type:'merge', from:'stockholm-city', into:'stockholm-county',
              name:null, shape:null, fact:'merge-1968' } ] } } };

// game/js/data/facts.js        kind: 'name'|'border'|'number'|'change'|'era'
R.facts = [ { id:'people-1950-uppsala', date:'1950', text:null, kind:'number',
              sources:[ /* { title, url, quote } */ ], checked:null /* { by, on } */ } ];

// game/js/data/placeholders.js   the only file with stand-ins; every entry has placeholder:true
R.placeholders = { 'people-1950-uppsala':{ placeholder:true, weight:1 },
                   'border-1950-uppsala':{ placeholder:true, path:'M…' } };

// The running game
S = { pack, era, year, month, coins, net, over, areas:[ { id, name, weight, size, startSize, tax, services,
      wait:{ tax, services }, projects:[ { kind, left, life } ], history:[] } ], links:[ [a, b] ] }
```

- A fact with no sources, fewer than 2 sources, or no `checked` is **unchecked**. `R.fact(id)` returns the record; `R.value(id)` returns the checked value, or else the placeholder, flagged.
- `tools/test/facts.js` fails if a fact is unchecked, if the writer is also the checker, if a date is outside the era, or if anything in the pack has no fact id. With `--draft` it lists the unchecked ones and passes. Draft is only for private play-test builds that carry the red stamp.

| File in `game/js/` | Main functions | Who |
|---|---|---|
| `clock.js` | `R.clock.set(speed)`, `.hold()`, `.release()`, `.frame(ms)` → months passed | A |
| `rules.js` | `R.TUNE`, `R.newGame(pack, era)`, `R.can(S, id, lever, choice)` → `{ok, why}`, `R.pull(...)`, `R.target(S, id)`, `R.preview(S, id, lever, choice)`, `R.tick(S)` → events, `R.applyChanges(S)` | A |
| `budget.js` | `R.budget.income(S)`, `.spend(S)`, `.price(S, id, kind)`, `.settle(S)` → events | A |
| `data/*`, `facts.js` | the pack, `R.fact`, `R.value`, `R.openFacts()` | B |
| `map.js` | `R.map.init(el)`, `.draw(S, dt)`, `.hit(x, y)` → id, `.select(id)`, `.showPreview(p)`, `.clearPreview()` | B |
| `hud.js` | `R.hud.init()`, `.draw(S)`, `.preview(p)`, `.shake()` | C |
| `sheet.js` | `R.sheet.open(S, id)`, `.close()`, `.refresh(S)` | C |
| `ticker.js` | `R.ticker.push(events, S)`, `.draw(dt)`; lines in `data/lines.js` | C |
| `event.js` | `R.event.show(change, done)`, `.isOpen()`: the event card, made for any dated change | C |
| `main.js` | page start, frame loop, wiring, hidden tab | C |

- `R.preview` returns `{ cost, perMonth, own:{ id, from, to }, neighbours:[ { id, points } ], months }`, where `from` and `to` are targets. It must use the same code as `R.pull`.
- Events are `{ type, area }`, with `type` from the ticker table, plus `{ type:'change', fact }`.
- Load order: `data/sweden`, `data/facts`, `data/placeholders`, `data/lines`, `facts`, `clock`, `budget`, `rules`, `map`, `hud`, `sheet`, `ticker`, `event`, `main`. The first line of each file: `var R = globalThis.R = globalThis.R || {};`
- A, B and C start at once against these shapes. C can fake `S` from `R.newGame`'s shape; B draws from the placeholders.

## 7. The phone screen (390×800)

| From the top | What |
|---|---|
| 0–56 | Left: month and year. Right: chest icon with coins, and ▲ or ▼ with coins per month. A tap on the chest opens income and spending as icons with numbers |
| 56–92 | Ticker, one line, slides in. No scrolling text while paused |
| 92–724 | The map, all six areas in view. City of Stockholm's tap area is at least 48×48 even if its shape is smaller |
| 724–800 | Four buttons, 56 px: pause, slow, normal, fast (one to three arrows). The chosen one is pressed in. Version text and stamp in the corner |

**The sheet** slides up over the bottom 330 px; the map shrinks into the space above it, so the area and all its neighbours stay in view.
- Top row: area name, people icon with number or "–", change since the start, ✕.
- Three rows, one per lever: icon, then its choices as buttons (tax: one, two, three coins; services: one, two, three hearts; project: small and big crane). The current choice is pressed in. Buttons at least 56×48.
- Last row: the preview's price and coins per month, and a big ✓.
- Only area names, numbers and the ticker are words. No labels, hints or "tap here". Icons carry `aria-label` for screen readers.

## 8. Balance check
`node tools/sim/v0sim.js`: 200 reigns per ruler, 324 months, at most one lever a month, merge in 1968 included. Averages, equal areas:

| Ruler | Country size at the end | Smallest and largest area | Coins at the end | Months with under 60 coins (longest run) | Months at 999 |
|---|---|---|---|---|---|
| Careful | 130 | 100 to 156 | 269 | 0 | 0 |
| Greedy | 72 | 71 to 100 | 999 | 0 | 295 |
| Generous | 135 | 100 to 171 | 72 | 156 (14) | 0 |

- Extra bots: doing nothing stays at 100; low tax with generous services everywhere empties the chest again and again but always recovers; random levers end at 122. No reign goes broke, also with very uneven weights (0.3 to 3).
- **Changed while tuning:** generous services 10 → 8 coins, high tax 13.5 → 13, state cost 12 → 15, projects last 120 → 60 months, and the empty-chest rule got its 12-month lock and its +6 goal. Before, the generous Ruler sat at zero for 317 of 324 months; careful had a full chest for 82 months and now never does.
- **Known:** the greedy Ruler fills the chest in about 2½ game years and has a small, shrunken country. That is the trade in v0; mood in v0.4 should make it sting.
- The bots don't measure fun. When `rules.js` exists, the sim must load it instead of its own copy, and be run again when real people figures arrive.

## 9. Acceptance checks for QA
1. `tools/sim/v0sim.js` ends with OK using the game's own rules. `tools/test/facts.js --draft` passes and lists every open fact; without `--draft` it fails while any is open.
2. At 390×800 nothing overlaps or scrolls sideways, and every area and button can be hit with a thumb, the City too.
3. 10 months at normal take 120 s ± 2; slow 240; fast 40.
4. Tapping an area pauses. ✓, ✕, a tap outside and a swipe down each bring back the earlier speed; after a manual pause it stays paused.
5. For all 8 choices: the preview's price, coins per month, target and neighbour points equal what happens on ✓. Closing without ✓ changes nothing.
6. The same lever gives the same neighbour points in every area, and nothing two borders away changes.
7. Cooldowns are 6 months; a third project, or a second one under construction, is refused; ✓ stays grey without enough coins.
8. Low tax and generous services everywhere: the chest reaches 0, never less; services step down, lock for 12 months and money comes back.
9. January 1968: the City and the County become one, sizes and coins make sense, and an open sheet doesn't break. The event card shows once, pauses the clock, and ✓ brings back the earlier speed.
10. The clock stops after December 1976 and "new game" works.
11. No ticker line contains a date, real person, real event or number. No unchecked number is shown as history, and the red stamp shows while facts are open.
12. No helper text anywhere, and no console errors in a full reign at fast speed.
