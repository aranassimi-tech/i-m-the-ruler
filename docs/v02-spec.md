# v0.2 "The landskap" and v0.4 "The budget bites": build spec
`decisions.md` and `history-rules.md` win over this file. What isn't mentioned stays as in `v0-spec.md`. Two steps, shipped apart: **Step 1** = map, cards, 25 areas. **Step 2** = mood, requests, debt, streak, autosave.
**NEEDS SOURCE** = a claim about the real Sweden with no checked record. Every other number is a game number. In 1950 a landskap had no government. The game rules through them because the Director chose it; no line or card may claim Sweden did.

# STEP 1: the landskap
## 1. The 25
All names, outlines, people, emblems and links below are **NEEDS SOURCE** (read from the Director's picture). Order here = order in the pack.

| Part (map colour family) | id: name |
|---|---|
| Götaland | skane: Skåne, blekinge: Blekinge, smaland: Småland, oland: Öland, gotland: Gotland, halland: Halland, bohuslan: Bohuslän, dalsland: Dalsland, vastergotland: Västergötland, ostergotland: Östergötland |
| Svealand | narke: Närke, varmland: Värmland, sodermanland: Södermanland, uppland: Uppland, vastmanland: Västmanland, dalarna: Dalarna |
| Norrland | gastrikland: Gästrikland, halsingland: Hälsingland, harjedalen: Härjedalen, jamtland: Jämtland, medelpad: Medelpad, angermanland: Ångermanland, vasterbotten: Västerbotten, norrbotten: Norrbotten, lappland: Lappland |

- **43 land links.** Mira's trace of the picture gives the same 43; her order of the two names in `data/sweden.js` stands: skane-blekinge, skane-halland, skane-smaland, blekinge-smaland, halland-smaland, halland-vastergotland, smaland-vastergotland, smaland-ostergotland, bohuslan-dalsland, bohuslan-vastergotland, dalsland-vastergotland, dalsland-varmland, vastergotland-varmland, vastergotland-narke, ostergotland-narke, ostergotland-sodermanland, narke-varmland, narke-vastmanland, narke-sodermanland, sodermanland-vastmanland, sodermanland-uppland, uppland-vastmanland, uppland-gastrikland, vastmanland-varmland, vastmanland-dalarna, varmland-dalarna, dalarna-gastrikland, dalarna-halsingland, dalarna-harjedalen, gastrikland-halsingland, halsingland-harjedalen, halsingland-medelpad, harjedalen-medelpad, harjedalen-jamtland, jamtland-medelpad, jamtland-angermanland, jamtland-lappland, medelpad-angermanland, angermanland-lappland, angermanland-vasterbotten, vasterbotten-lappland, vasterbotten-norrbotten, norrbotten-lappland.
- **3 sea links** (`sea:true`, drawn as a dotted line only while previewing): oland-smaland, gotland-oland, gotland-smaland. A game rule ("the nearest landskap over the water"), not a claim about ferries.
- **To settle first**, too close to call in the picture and left out: vastergotland-ostergotland (meet only in a lake?), gastrikland-vastmanland and dalarna-uppland (one corner), halland-bohuslan. Thin but in: vastergotland-varmland, harjedalen-medelpad, dalsland-vastergotland, sodermanland-uppland.
## 2. The map (Mira's `map.js`; what the game needs from it)
- Tall, scrolls up and down only, with a soft stop at both ends. Opens on Uppland. A drag over 10 px is a scroll, never a tap.
- `R.map.hit` gives small landskap (Öland, Gotland, Blekinge, Bohuslän, Dalsland, Närke, Gästrikland, Medelpad) a tap area of at least 44×44; where two overlap, the nearest outline wins.
- With a card open the map uses the space above it. The landskap goes to its middle, and the map may still be dragged. Neighbours that don't fit show their preview arrow at the edge.
- Houses: as many as fit, one per 10 size where there is room, one per 20 in small ones, so all 25 stay readable.
- New calls: `R.map.scrollTo(id)`, `R.map.silhouette(id, w, h)` → canvas (the outline, for the card). `R.map.merge` may go.
## 3. The card
One tap on a landskap opens it. It takes the lower half: y 400–800, the map keeps 92–400.

| y | What |
|---|---|
| 400–496 | **Header band**, full width, in the landskap's own colours. Left (x 12): the shield, 64×76, standing 20 px up over the card's edge. Right of it: name (22 px, one line). Under it: people icon and number (or "–"), house icon and change since the start. Behind the text, right: the landskap's own silhouette, large and faint. Top right: ✕, 48×48 |
| 496–700 | Three lever rows, 68 px each, buttons at least 56×52, as in v0 |
| 700–776 | Small line graph, the preview's numbers, big ✓ |
| 776–800 | Free, for the phone's own bar |

- **Each card its own, colours from the emblem:** `colours:[band, accent]`, two of the blazon's own colours: gold `#e3b341`, silver `#f3e8d0`, red `#a63a2b`, blue `#3f7396`, black `#33261f`, green `#4f7f4a`. Band = the shield's field; accent = its figure, used for the band's lower edge and the pressed-in buttons. Text on them is ink or cream, whichever has contrast 4.5 or better. If the emblem has one colour, accent = cream.
- **The silhouette,** different for all 25 from day one, and **what stands there:** its finished projects as small landmarks along the band's lower edge.
- **While the emblem is unchecked:** an empty shield (cream, thin ink edge, nothing on it) with the small red stamp, and the band in the map colour of its part. No guess, no "coming soon", no letter. The silhouette still shows. A checked emblem turns on by data alone, no code.
- **Tap the shield:** it grows to the middle (200×236) with its blazon in English, since when, and the source icon that opens the fact paper. Unchecked: it opens the fact paper directly. A tap anywhere puts it back.
- **Opens:** card slides up 220 ms, then the shield drops in with one small bounce (120 ms), crown on the map. Reduced motion: no slide, no bounce. The clock holds.
- **Closes:** ✕, ✓, a tap on the sea, a swipe down on the card, or a speed button; 180 ms down, and the clock goes on as before. Tapping another landskap swaps the content and drops the new shield; the card stays up.
## 4. Emblem data and proof
- `emblem:{ blazon:null, since:null, colours:null, art:null, fact:'emblem-<id>' }`. `blazon` = our English wording, the official Swedish text is the source's `quote`; `since` = the date that blazon was set; `art` = name of Mira's drawing.
- Order of work, no shortcuts: blazon found → second person checks → Mira draws → `colours` and `art` filled in.
- The record's date is `'1950'`: it states what was valid then. If the emblem was set or changed inside the era, `since` decides: the shield stays empty before that date. Set after 1976 (said of Norrbotten, NEEDS SOURCE): see question 2; the build keeps the shield empty for good (`none:true`), without the stamp once that is checked.
- `tools/test/facts.js`: new kind `emblem`; fails if `blazon`, `colours` or `art` is filled while unchecked, and if checked with neither `blazon` nor `none:true`.
## 5. Rules for 25 (Step 1 numbers in `R.TUNE`)
| What | v0 | Step 1 | Why |
|---|---|---|---|
| State's bill a month | 15 | **95** | 25 × (10 − 6) − 95 = +5 a month at the start, so one lever (±2 to 3 coins) is still felt |
| Cooldown, tax and services | 6 | **12** | a choice is a promise; nobody flips 50 switches |
| A project lasts | 60 | **120** | no rebuilding rounds |
| Tax, points to each neighbour | ∓3 | **low −2, high +2** | a landskap has 3.7 neighbours on average, v0 had 2.3 |
| Project price | × weight | **× weight, 0.5 at least** | no bargain halls in tiny landskap to lift big neighbours |

- Weights: people ÷ the average of the 25, when all 25 figures are checked; until then all 1. The total is always 25.
- Everything keeps running as set; "normal" never needs a visit. **Taps:** three per change (landskap, choice, ✓). The careful ruler makes about 30 changes in Step 1 and 95 in Step 2: one every 40 seconds in an hour.
- **Ticker with 25 areas:** `R.ticker.filter(events, S)` runs before `push`, and `S.said` remembers months:
1. Replies to your own lever and chest lines always go through.
2. Everything else: one line a month at most, and none within 2 months of the last such line. Best first: real change, `ask`, `ask-no`, mood, `project-done`, `project-worn`, `ripple`, `grow`/`shrink`, `idle`.
3. The same landskap isn't named twice within 6 months, except as a reply.
4. If three or more grow (or shrink) in one month, one `grow-many` / `shrink-many` line (new, no `{area}`, 4 each, Wren). Dropped lines are gone.
## 6. Old areas and 1968 in code
- `data/sweden.js`, `facts.js`, `placeholders.js`: the six old areas, their links, names, borders and people records go; the 25 come in. Nothing was checked, so nothing is lost. `around` and `allChanges` stay.
- **1968** is a headline card without a map change (the Director is being asked): `changes:[{ date:'1968-01-01', type:'headline', fact:'merge-1968' }]`. Records `name-1968-…` and `border-1968-…` go. Until it is checked, the card's text is a stand-in in `placeholders.js` (`'merge-1968': { placeholder:true, text:'The City of Stockholm and Stockholm County become one' }`) under the red stamp.
- `event.js` stays. `main.js step()` queues **every** `change` event as a card, not only merges. `event.js standIn` reads the stand-in text for a headline.
- `merge()` in `rules.js` stays for other countries, tested on a tiny pack inside `tools/test/rules.js`. `tools/sim/v0sim.js` retires when `v02sim.js` runs on the real pack.
## 7. Step 1: who builds what
| File | Change | Who |
|---|---|---|
| `data/sweden.js`, `facts.js`, `placeholders.js` | 25 areas (in, by Mira) plus `part` and `emblem`, 46 links with `sea`; the headline change | Theo; outlines Mira |
| `rules.js`, `budget.js` | the numbers above, price floor, `headline` in `applyChanges` | Theo |
| `sheet.js`, `css/style.css` | the card; `R.sheet.theme(id)` → `{ band, accent, ink, stamped }`; `R.sheet.emblem(id)` → the big shield | Theo |
| `emblems.js` (new, after `map`) | `R.emblem.draw(id, w, h)` → canvas, empty shield when there is no art | Mira |
| `ticker.js`, `data/lines.js` | `filter`, `grow-many`, `shrink-many` | Theo, Wren |
| `map.js` | section 2 | Mira |
## 8. Step 1: checks
1. 25 landskap, 46 links, no link twice; `facts.js --draft` passes and lists 25 names, 25 borders, 25 people, 25 emblems and 46 links as open.
2. At 390×800 a thumb hits each of the 25, Öland and Gotland included; scrolling never opens a card; nothing scrolls sideways.
3. Card: y 400–800, everything visible without scrolling, "Västergötland" and "Södermanland" on one line. All five ways to close bring back the earlier speed.
4. No emblem, blazon or emblem colour anywhere while its record is open. A test record with a blazon, colours and art turns the shield and the card's colours on without a code change.
5. Preview equals result for all 8 choices in every landskap; Gotland's levers reach Öland and Småland.
6. January 1968: one card, the map unchanged, an open landskap card survives.
7. A full reign at fast: at most one unasked ticker line in any 2 months, no console errors.
8. `node tools/sim/v02sim.js 1` ends with OK on the real pack.

# STEP 2: the budget bites
v0's fault: standing still earned 9 coins a month and nothing asked for them. Three things fix it: landskap ask for things, the state's bill grows, and a full chest gets noticed.
## 9. Mood
Each landskap has a mood from 0 to 100, start 55. Each month it moves 12% towards:
`50 + tax (low +10, high −10) + services (lean −10, generous +10) + standing projects (small +4, big +8) + memory − debt (1 per 50 owed, 6 at most)`
- **Memory** = +16 when a request is granted, −18 when one runs out; it fades 4% a month (half gone after 17 months).

| Face | Mood from | Colour | Pays tax | Size target |
|---|---|---|---|---|
| Happy | 62 | gold | ×1.05 | +4 |
| Calm | 34 | none (map as it is) | ×1 | 0 |
| Grumpy | 20 | dull violet | ×0.85 | −6 |
| Sulking | 0 | dark violet with stripes | ×0.65 | −14 |

- One hard thing is bearable (high tax alone stays calm). Two at once, or one plus a forgotten request, is not. A sulking landskap still works, and there is no game over.
- **On the map:** calm shows nothing. The others get a 16 px face by the name and a tint at 25%, so the eye goes to the few that matter. Face shape carries the meaning, not colour alone. A face changes only when the mood is 2 past the line, so it never flickers (not in the sim yet).
- **On the card:** the face (28 px) stands in the header after the house number. Tap it: a row of icons with numbers (coins, heart, crane, request bubble, chest) shows what drives it. No words.
- **Preview** shows the face it moves towards, beside the present one.
## 10. Requests (the real choices)
- Every 3 to 5 months one landskap asks: a bubble on the map with the icon of what it wants, and a ring that empties over 12 months. At most 3 at once. The clock doesn't stop.
- Who: the lowest mood plus a little luck, and not one that asked in the last 24 months. What: a high-tax landskap asks for normal tax, a lean one for normal services; the others for a small project (2 in 6), a big one (2 in 6), generous services or low tax (1 in 6 each). Never something it can't get now because of a cooldown or a full building site.
- **Grant:** pull that lever (or a better one) there. On the card the asked button wears the same bubble. **Refuse:** let it run out; no button.
- Off the screen: the bubble waits at the top or bottom edge of the map, and a tap scrolls to it. Luck comes from `S.seed`, so a saved reign goes on the same way.
- New line types (Wren, 6 each): `ask`, `ask-yes`, `ask-no`, `mood-up`, `mood-down`, `debt-start`, `debt-out`, `bank-no`, `state-grows`, `streak`.
## 11. Money and debt
| What | Number |
|---|---|
| State's bill | 98 a month in 1950 (+2 at the start) |
| Each January | +0.5, and +1 more per 60 coins above 200 in the chest: hoarding feeds the state |
| Standing projects | small costs 0.4 a month, big 1, × weight (0.5 at least) |
| Debt | the chest goes below 0 by itself or by your choice; no service is ever cut for you |
| Interest | 1.5% of the debt a month, 10 at most |
| The bank's line, −200 | past it only levers that earn are open (tax up, services down); the others stay grey and the chest shakes |
| Past −200 in January | the state's bill shrinks by 6 (down to 70) instead of growing, so there is always a way back. Between 0 and −200 it stands still |

- The chest below 0 is red with a minus; the interest is its own line in the chest panel, and so is the state's bill with the step it will take in January. `rescueNet`, `rescueLock` and the forced service cuts go. The full chest (999) stays.
## 12. Streak
- +1 when you grant a request, or when you do something kind (lower tax, better services, a project) in a landskap that borders the last one you were kind to. Raising tax or cutting services never counts and never breaks it.
- It holds 12 months, then drops by 1 every 3 months. Only while the clock runs.
- A small crown and number by the date, from 2 up, with a ring for the time left. Tap: your best this reign and ever. It gives nothing but the right to brag.
## 13. Autosave
- One save, `localStorage['itr_save'] = { v:2, S }`, and `itr_best`. Written after each month, each ✓, each closed event card, and when the page hides. Every read and write in try/catch; without storage the game just runs.
- Opening the page goes straight back to the same month, paused. A save with another `v`, or one that can't be read, starts a new reign without a message.
- `S` holds only plain data. Event cards not yet closed live in `S.cards` (fact ids) and come back after a reload.
- New game in the middle of a reign: tap the date, a crown button shows; tapping it turns it into ✓ and ✕.
## 14. Data and functions
```js
S  += { v:2, seed, state, asks:[ { area, lever, choice, left } ], nextAsk, streak, streakLeft, best, last, cards:[], said:{} }
a  += { mood, face, memory, asked }            // one area; asked = month number of its last request
R.TUNE += { stateGrow, greed, upkeep, credit, interest, interestMax, belt, stateMin, mood, ask, streak }  // copy T2 from tools/sim/v02sim.js
```
| File | Functions |
|---|---|
| `mood.js` (new, before `rules`) | `R.mood.target(S, a)`, `.face(a)` → `{ id, pay, grow }`, `.why(S, a)` → `[{ icon, points }]`, `.tick(S)` → events |
| `asks.js` (new, before `rules`) | `R.asks.tick(S)` → events, `.granted(S, id, lever, choice)` → bool, `.at(S, id)` |
| `rules.js` | request, memory and streak are done inside `apply()`, so preview and pull can't differ; `R.preview` also returns `mood:{ from, to, face }`; `R.can` knows the bank's line (`why:'coins'`) |
| `budget.js` | `.interest(S)`, `.upkeep(a)`, `.january(S)`, `.settle(S)` without cuts |
| `save.js` (new, before `main`) | `R.save.write(S)`, `.read()` → S or null, `.clear()` |
| `map.js` | faces, tints, bubbles, edge bubbles from `S`; `R.map.hitEdge(x, y)` → id |

**Month order:** cooldowns and projects → sizes → money and interest → next month → January's bill → mood → requests → streak → real events → ticker filter → save.
`v02sim.js` holds a working copy of these rules in `patch()`; when `R.mood` exists it plays the game's own instead.
## 15. Balance: `node tools/sim/v02sim.js`
25 equal landskap, 324 months, 24 reigns each, one change every second month at most.

| Ruler (Step 2) | Country at the end | Coins after 45 months | At the end | Months in debt | Grumpy or worse | Requests granted | Must choose every |
|---|---|---|---|---|---|---|---|
| Careful | 105 | 88 | 104 | 0 | 0% | 54 of 80 | **4.3 months (52 s)** |
| Greedy (high tax, lean everywhere) | 58 | 740 | −383 | 220 | 81% | 0 | 14.9 |
| Generous (grants all, lives on loans) | 120 | −148 | −169 | 314 | 1% | 65 of 81 | 5.4 |
| Does nothing | 100 | 179 (v0: 517) | 106, after −923 at worst | 114 | 9% | 0 | 6.3 |

- "Must choose" = a new request, and yes to all that wait would leave under 60 coins or under +2 a month; or the month turns red. For careful the longest quiet stretch averages 15 months (3 minutes).
- Four reckless years (−900 coins), then careful: back above 0 in about 5 years. Then the same careless hand often gets into a second debt. Uneven weights (0.05 to 3) give the same picture.
- **Step 1 alone** has no such pressure: doing nothing still fills the chest (345 after 45 months), and greed fills it in three years. Careful ends at 120. So Step 2 should follow at once.
- **Known holes:** high tax everywhere with all of it spent on big projects reaches 134 and is rich for long stretches, so few choices press. Living on a small loan is a good plan. Requests cluster on whoever is in a bad mood. Bots don't measure fun, and real people figures will move all of it.
## 16. Step 2: checks
1. `v02sim.js` ends with OK on the game's own rules: careful meets a choice at least every 5 months, care beats greed and doing nothing, debt can be climbed out of within 10 years.
2. For all 8 choices, with and without a request, in debt and out: preview (price, coins a month, target, face) equals what happens.
3. All services stay as the player set them, whatever the debt. At −201 only earning levers work; at −199 tax and services all do, and a project only if its price keeps the chest at −200 or above.
4. Reload in the middle of a month, with an event card open, and after December 1976: same state, no card lost or shown twice, same requests afterwards.
5. A request off the screen is seen at the edge and found with one tap. Three at once don't cover names or faces.
6. Faces can be told apart in grey. No helper text anywhere. No console errors in a full reign at fast.
7. Play 5 minutes at normal as a careful ruler: count the times you hesitated. Under 4 means it isn't solved.
