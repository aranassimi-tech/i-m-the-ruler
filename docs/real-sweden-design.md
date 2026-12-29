# Build 19: the real Sweden

Rule one holds (`history-rules.md`). Proof comes from `research-parties.md` ("P") and `research-landskap.md` ("L"). **Only a fact record with its second reader loses the red stamp.** Everything you cause is stamped *Your Sweden*. Real reforms stay out: no reform date and no law's place in 1950 is proven yet.

## 1. What is proven, and what it changes

| Fact | Rests on | State | What the player sees or decides |
|---|---|---|---|
| People per landskap, 31 Dec 1950 | L, census table 8 | in the game | The start of the last page (section 3) |
| 24 landskap names | L, "The 25 names" | in the game; Norrbotten open | Nothing new |
| Election days 1952, 56, 58, 60, 68, 70, 73, 76 | P, round two, "Election days" | two sources, read twice | You vote on the true dates |
| Election day 1964 | same table | **open: one source** | The night comes in September with the red stamp on its date |
| Seats after the 1948 election: 23 / 30 / 57 / 112 / 8 of 230 | P, "Seats" | official count, read twice | The half circle you start with |
| Seats after 1952, 56, 58, 60, 68, 70, 73, 76 | same table | official counts, read twice | The true result, apart from yours (question 2) |
| Seats after 1964 | same, "Contradictions" | **open: two official counts differ** | No true result for 1964 |
| The five names in 1950 | P, "Names" and round two "Party names" | two sources each, read twice; not in `facts.js` yet | Real names instead of Party A to E |
| New names: Centerpartiet 1957, Vänsterpartiet kommunisterna 1967, Moderata samlingspartiet 1969 | same tables | two sources, only the year | The name changes the January after, when the whole year is surely past |
| When Högern became Högerpartiet | P, "Names" | **open** | From 1957, where the new form is first seen, until the 1969 change its name wears the stamp |
| Who voted for whom, by kind of work | nothing found | **open** | Nobody gets a made-up voter (section 2) |
| Where each law stood in 1950 | not searched | **open** | The stamp on the laws stays |

**Party stances.** A stance needs two papers that say the same, and a second person who agrees which of our three steps they mean. That last check has not been done for any.
| Party and law | Rows in P | State |
|---|---|---|
| Communists, care | "fria sjukvården" 1952 + motion 1951 | ready for the step check |
| Communists, work week | manifesto 1952 + motions 1950 and 1952 | ready for the step check |
| Right, homes | programme 1946 + motion 1951 | ready for the step check |
| Liberals, care | manifesto 1952 + motion 1950 | ready for the step check |
| Liberals, pension | manifesto 1952 + motion 1950 | the two may mean different steps: settle first |
| Social Democrats, tax | programme 1944 + bill 1952:213 | the bill came from two parties; and "progressive" may be *as it is*: settle first |
| Social Democrats, care | manifesto 1952 against bill 1950:252 | contradiction in time: open |
| Right, care | programme 1946 against motion 1950 | contradiction: open |
| Liberals, land | motion 1952 | DIFFERS: open |
| All others | one paper or none | open, so silent |

So at most 6 of 45 stances are near. Today's rule (7 of 9 for every party, plus proven voters) would keep Party A to E for a long time.

## 2. The rules
**Election days.** The list lives in the data pack, one fact per date. The vote comes in the true month, the campaign 6 months before, nine elections instead of seven. The night shows the day when it is proven. Gaps run from 21 to 48 months, so 1958 comes soon after 1956. The game doesn't say why.

**Real parties (recommended answer to question 1), in new reigns only.**
- **Seats:** the five start with the seats of the 1948 election, as shares of our 100: **10, 13, 25, 49, 3** (largest remainder). A tap on the half circle opens the paper with the true 23 / 30 / 57 / 112 / 8 of 230.
- **From then on it is your Sweden.** Votes are simulated as today, and every seat after January 1950 carries the crown stamp. A true result never changes yours.
- **Voters:** unknown, so every kind of people starts out voting alike, in those same shares. The same answer the Director gave for the landskap: no made-up differences. Your deeds, tours and pledges pull them apart.
- **Stances:** proven ones count for and against. Unproven ones are silent, never against.
- **Room in a programme:** a party with fewer than two proven laws carries what *its voters in your Sweden* want most and nobody else carries yet. Such a law shows the **head of the people who ask**, never the party's sign, and it is chosen anew before each election. It is never listed as the party's opinion.
- **The gate:** all five need a proven name and first seats, or none is real. Seven stances and proven voters are no longer needed.
- **Same rule for all:** no rule names a slot, no logos, no party colours, no quotes, no real people.

**One change to trust.** With 49 seats at the start one party can nearly rule alone, and partners stop mattering. So a government of one gets **20 of the 25** points for unity instead of all.

| `lawsim.js`, 12 reigns (36 for "seldom low"); trust | Careful | Shared | Light | Rooted | Checks |
|---|---|---|---|---|---|
| Today (seven elections, Party A to E) | 60.1 | 54.9 | 52.2 | 52.0 | OK |
| True dates | 60.4 | 56.0 | 53.4 | 47.7 | fails: plans 8 apart, limit 6 |
| True dates, a government of one gets 20 | 59.0 | 53.2 | 51.0 | 47.6 | OK |
| The same with true first seats, alike voters, a few stances | 57.1 | 48.2 | 49.1 | 44.8 | OK |

The last row used a stand-in pattern of stances (6 laws), not a reading of any party. A pair of partners opens 4.6 steps there, and two pairs share 39%.
**Still weak:** a careful Ruler has 1.1 parties in government at the end, against 2.2 with Party A to E. The big party often passes half. Watch it in play.

**Reigns under way go on** (save version stays 5). They keep Party A to E and their seats. The next election already set or in campaign is held as planned; after it, the true dates take over.

**Move, the weakest hand.** In `R.HANDTUNE.move`: `gift` 1 → **1.5**, `per` 25 → **15**; `more` 6, `a` 0.010 and the price stay. It gives more, and sooner when next door is only a little better.
| Best hand for 168 peoples | Teach | Move | Home | Listen |
|---|---|---|---|---|
| Today | 27% | **8%** | 31% | 33% |
| New | 24% | **19%** | 26% | 32% |

All checks in `handsim.js` hold: careful trust 57 with no hands, 66 with thought, 61 by dice, as today. `hands.js`, `handrules.js` and `rules.js` tests pass on a copy with the new numbers.

## 3. The last page: December 1976
Today the clock just stops. Now the month ends, dusk falls over the map as on election night, and one page rises. No score, no win, no verdict. One screen at 390×800, no scrolling:

| Height | What | Then → now | A tap opens |
|---|---|---|---|
| 56 | **1950 → 1976**, the crown stamp *Your Sweden*, trust in the crown | | the reasons for trust |
| 290 | **Two small maps** side by side. Houses grow with the people, colour is the mood | all calm, true people of 1950 → your landskap | a landskap: its people then and now, its face |
| 32 | People in all of Sweden: figure, number, arrow, number | the census → yours, stamped | the paper with the census page |
| 118 | **Eight people** in a row: head, face now, one bar for the share now with a line where it began | start mix (red stamp) → now | that people's curve since 1950 |
| 96 | **Nine laws** in a row: icon and three dots, a ring where it began, filled where it is | start (red stamp) → now | when it passed, and who cheered or sulked |
| 112 | **The half circle**, thin inner ring for the first seats, outer ring for the last | first seats → last | all nine elections, small, one after another |
| 72 | The moose with one line about your reign; a round crown button for a new reign | | |

- Order is by size of change: the people and the law that changed most shine once, then rest.
- **No real 1976 beside it,** with one exception: with the real parties in, a small paper on the half circle opens the true seats of 19 September 1976 (P, "Seats": 55 / 86 / 39 / 152 / 17 of 349). No population, law or mood of the real 1976 is shown, because none is proven.
- The moose's line comes from what changed most in *your* reign. It never mentions the real Sweden.
- The new reign button wakes after 1.2 seconds, as today, so no thumb hits it by mistake. A closed page opens on the last page again.
- **Older reigns:** what was not recorded (when laws passed, earlier elections) is left out, never guessed. The rest is in every save already.

## 4. Who builds what, by file
| Who | Files | What |
|---|---|---|
| Facts (Dex writes, Bea reads) | `data/facts.js`, `data/parties.js` | 10 days, 10 seat counts, 5 names and 3 changes, stances that pass the step check. No one checks their own |
| Rules | `data/sweden.js`, `vote.js`, `parties.js`, `govern.js`, `data/laws.js`, `data/pops.js`, `save.js` | dates, first seats, the gate, wishes of the people, unity alone, Move, older reigns; `S.tale` |
| Last page | new `end.js`, `css/end.css`; `main.js`, `hud.js`, `index.html`, `tools/load.js` | the page and its taps |
| Night and house | `night.js`, `house.js`, `event.js` | the day and its stamp, the people's head on a wish, the papers |
| Map and art | `map.js`, `figures.js`, `figures-law.js` | `R.map.mini`, the ring on a dot, the moose if he isn't drawn yet |
| Words | `data/lines.js`, `ticker.js` | moose lines, true results as short headlines |
| Tests and sims | `tools/test/`, `tools/sim/` | below |

**Shared shapes, written first by Rules.** Pack: `elections:[{ date:'1952-09-21', fact:'election-1952' }]`. Save: `S.tale = { laws:[{ law, to, y, m }], votes:[{ y, seats, held }], first:{ p1:… } }`, may be missing. `S.parties[p].ask = { law:{ step, pop } }`. New: `R.vote.dates(S)`, `R.parties.first(S)`, `R.gov.asker(S, p, law)` → pop or null, `R.end.open(S)`, `R.end.data(S)`, `R.map.mini(S, w, h, 'start' | 'now')`.

**Checks**
1. Every date, name and count on screen has a checked record or a stamp. Taking one party's name away brings all five back to Party A to E.
2. A new reign votes nine times, in the listed months, and its first seats are 10, 13, 25, 49, 3. A Build 18 save plays on to December 1976 with its own parties.
3. A silent stance never counts against a law. No people's wish appears among a party's stances.
4. The last page fits 390×800 without scrolling (on 360×640 the maps shrink to 130); every number on it equals the save's; it survives a reload.
5. `lawsim.js` and `handsim.js` OK, Move best in 15 to 25%.

**Two balance calls**
- **Greed costs, no number changed.** `popsim.js` compared chests, but a careful Ruler's is low because it paid for laws and buildings (about 1100 coins in six years). It now asks what came in: the higher tax brings 19,917 against 20,773, less and with less trust in 32 of 36 reigns (limit 27). Average chest and trust must still be worse too.
- **Partners still wait 42 months.** At 48, walkouts fall (shared 9.2 to 7.9, light 9.2 to 7.2), but one party leads at the end under all three plans in 33 of 40 seeds, against 22 at 42 and 28 at 38. **Weak spot:** `vote.js` allows half; it passes on its 20 seeds (8) but 22 of 40 would fail. The cause is not found; it needs its own look.
