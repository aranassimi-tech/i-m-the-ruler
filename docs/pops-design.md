# Pops and politics: the new core

The Director, 28 Dec 2026: "more of a political simulator like Victoria 3 but without the wars and industries. Mostly that i manage pops."
`decisions.md` and `history-rules.md` win over this file. **NEEDS SOURCE** = a claim about the real Sweden with no checked record. Every number here is a game number.
**Built in Builds 13 to 16.** This file says what the game does; the numbers live in `R.POPRULES`, `R.LAWTUNE`, `R.VOTETUNE`, `R.MOVETUNE` and `R.TUNE`, and the code wins if they differ.

**The game in one breath:** Eight kinds of people live in 25 landskap. They work, move, grow up, get used to what they have and want more. You change their lives with laws. Every law has friends and enemies, takes months, and changes who your people are, and so who holds power the next time.

## 1. The pops
Pops are kinds of work, plus those outside it. Each landskap has all eight, in its own mix.

| Pop | Lives on | Cares most about | Grows when | Shrinks when |
|---|---|---|---|---|
| Farmers | own land | land, trade, tax | small farms are protected | farms merge, the young leave |
| Farm and forest hands | a wage on the land | pay, homes, care | farms stay many | machines, town work |
| Workers | a wage in town | hours, homes, pay | people leave the land | school leads to desks |
| Office people | a salary | school, pension, tax | more schooling | – |
| Care and school staff | the common purse | school, care, nurseries | you pass common services | you cut them |
| Shop owners | own business | trade, tax, hours | free trade | heavy rules, tax on wealth |
| At home | another's income | care, homes, child money | a home allowance | nurseries, jobs |
| Old | savings or a pension | pension, care | years pass | years pass |

Children are a number, not a pop: they have no say, but they grow up at 18 and pick work from what their landskap and its schools offer. Town and country come from the mix (much farm work = country). Class comes from living standard. Neither needs a tag of its own.

**What a pop has** (one per landskap and kind)
- **People:** drawn as small figures and a share, never as a head count until the census figures are checked.
- **Living standard, 0 to 100:** pay after tax, plus what laws give or take, plus the buildings in its landskap. It glides, about half a change in a year.
- **What it is used to:** follows living slowly (half in 5 years) and creeps up every year. This is the engine: yesterday's gift is today's normal, so standing still slowly becomes a problem.
- **Mood, 0 to 100, as a face:** 54 + how much better life is than it is used to + memory of what you did to it. The four faces we have.
- **Wishes in politics:** each pop likes or dislikes each step of each law (−4 to +4). Always the same, so you can plan. Never hidden: one tap shows it.

**How pops change** (every month, quietly)
- **Work:** people leave the land, school leads to desks, new nurseries let people at home take jobs. Laws set the speed, the times set the direction. **Move:** people go to a neighbouring landskap with more town work and more buildings. Your ripples, now with real reasons. **Age:** children grow up, the working grow old, the old die. A pension law passed early costs more each year.

**From Victoria 3:** pops with interests, groups with clout, laws that take time and split the country, movements, legitimacy, a country that ends up as you shaped it. **Left out:** war, diplomacy, building industries, goods and prices, trade routes, colonies, technology trees. We say "work" but nobody builds a factory.

## 2. Politics
Three layers, each with one job. **Pops** live and vote. **Groups** are loud: clout, every day. **Parties** hold seats: laws, between elections. You are the Ruler, above them all, and you rule through a government you put together.

**Five groups** (game groups, not real organisations): the Countryside (farmers, half the hands), the Works (workers, half the hands), the Offices (office people, staff), the Shops (shop owners), the Homes (at home, old).
- **Clout** = people × how loudly that kind is heard (shop owner 2.5; farmer, office person 1.3; staff 1.1; worker 1; hand, old 0.7; at home 0.6). Your laws change the mix, and clout follows.
- **Approval** = the mood of its pops, weighted by clout. One of the four faces.

**The parties are the real ones of the time,** and everything they do after January 1950 is stamped *Your Sweden* (the Director's pick). Who they were, what they wanted and who voted for them is history and needs proof (section 5); seats and governments after the start are yours.
- **Leaning, in shares.** Of each kind's voters, a share leans to each party: never one group, one party. Heads vote, clout talks: shop owners have few votes and a loud voice.
- **Stance.** For each of the nine laws: the step the party wanted, and how much (wanted it / one of its main things). No proof means **silent**: never for, never against. The game can never write a stance.
- **Programme: two laws** it has a stance on, chosen anew before each election: those its voters want most right now, and not one another party already pulls the same way if there is a choice. The step on offer is always the next one towards what it wanted. When that is reached, its next law comes at once; one that got nowhere for 3 years rests. So the times and your deeds choose *which* true wish comes first, never *what* it is.

**Government.** Pick any set of parties. Each expects one law from its programme within 42 months, or it walks out (a card warns 6 months before; while its law is on the table it waits). You may rebuild once a year for 5 trust, and at once after an election or when a partner has left. Without a government the three steps people want most are open.
**Trust** (0 to 100, legitimacy) glides 6% a month towards:
`22 × seats (full at half) + 8 × clout of its voters (full at half) + 25 × how close their stances are (from 0.4 up) + 30 × approval in the whole country (from 44, full at 90; below 44 it takes 1.7 a point, 30 at most) − 5 if the biggest party is left out − 6 for each partner you don't need for half the seats − debt (1 per 40 owed, 16 at most)`

**Laws.** Nine tracks of three steps, one dot lit; one step at a time, either way. The real position of each in 1950 is **NEEDS SOURCE**.

| Law | The three steps | Tends to please | Tends to anger |
|---|---|---|---|
| Work week | long · shorter · shortest | workers, hands | shop owners, farmers |
| Pension | none · same for all · by pay | old, office people | shop owners, farmers (last step) |
| School | short · longer · same for all | staff, workers | farmers |
| Care | you pay · shared · free | old, hands | shop owners, office people (last step) |
| Homes | market · help · built by the state | workers | shop owners, farmers |
| Land | protect small farms · as it is · let farms merge | farmers / shop owners, workers | workers, shop owners / farmers, hands |
| Children | home allowance · nothing · nurseries | at home, farmers / staff, office people | office people, staff / farmers, old |
| Who pays tax | same rate · as it is · the rich pay more | shop owners / workers, hands | hands, workers / shop owners |
| Trade | more rules · as it is · fewer rules | farmers, staff / shop owners | shop owners / workers, staff |

1. **Open or shut.** Only what stands in a governing party's **programme** is open, plus a law you have promised (if no partner is against it) and what a movement demands. Two partners open 3 to 6 steps, and another pair opens others. If all of that is empty, one step is open: what the loudest group wants and no partner opposes. Shut steps show the sign of the party that would open them.
2. **It costs up front:** a new law takes 9 months of its running cost when you lay it. Renewing is free. **Three readings** follow, about 3 months each at good trust, 5 to 8 below 35. One law at a time.
3. **The odds**, shown in % before you start: 60% from seats for and against (governing ones count double), 40% from clout for and against. At each reading the seed rolls. Through: the next reading. Not through: **a hearing**. Luck never kills a law; it decides if somebody stands up against it.
4. **The hearing** stops the clock and costs 3 trust. The loudest **group** against it speaks (never a party), and you pick: **Make up for it** (35 coins for those who lose by it), **Promise** (one of the laws that group wants, within 5 years; it is then open to you), **Force** (8 trust, and every opponent remembers) or **let it wait** (the reading starts over). Three waits and the law falls.
5. **It passes.** Friends are glad and enemies sulk for a while; living moves over the next years. A new government that doesn't want it drops it.

**Laws don't run out: they grow old.** From year 6 to 14 a law is taken for granted, and what it does to people's living fades by 40%. **Renew** it (three readings, half the noise) and it is whole again, 10% dearer to run each time.

**Elections.** Every pop in every landskap votes, each month's life behind it:
`leaning (log of its share) · the party's fixed first push · each programme law ±0.18 per point of like · if the party governs: (mood − 50) / 14, and −0.75 per election in a row; if not: −(mood − 50) / 28 · your pledge ±0.25 per point (governing parties) · habit up to +1 · the party toured here +1.1`
Those are weights; the shares follow (softmax). The first push is found on day one, so that the start gives exactly the seats of January 1950. 70 to 95% vote, the most when very glad or very angry. All votes are added up, and 100 seats are shared by largest remainder. Before each election the parties tour six landskap each, drawn by the seed.
- **When:** the real dates are **NEEDS SOURCE**. Until all are proven, every fourth year, the first in the middle of the third year, under the red stamp. Then the true dates replace the rhythm, by data alone.
- **Campaign,** half a year before: one card, one pledge out of the open laws. Its friends vote for your government. Now you owe it, like any promise (kept +4 trust, broken −8 and bad memory).
- **A lost election** means your government no longer has half the seats. You stay the Ruler (the Director's pick). You build a new one from what the country chose: new partners, other laws open, your bill perhaps dropped. Keep the old one and trust slides. That is the price: not an end, but ruling Sweden with people who want something else.

**Movements.** One at a time, the first after 18 months, 18 months of rest after each. A group with approval under 47 and less than half its voters behind the government gathers behind the law it wants most; both limits loosen with every year it has waited, so nobody is forgotten. It opens that law and adds 15% to its odds. A strike is 30 months away, with warnings at 20, 10 and 4. **Your answers:** lay the law (the crowd waits while it is on the table; +7 trust when it passes), promise it (it goes home, and now you owe it), talk it down (30 coins, up to 90 as it grows, half as much again each time; 5 trust instead when the bank says no) or wait. It also goes home when life gets better.
**A strike** lasts 6 months: 8 trust at once and 2.5 a month (not below 35), up to half the tax gone where the crowd is biggest, and they hold it against you.
**A real reform's date** (not built, needs proof): the true headline, and that law is open to any government for 2 years with +15% odds. You decide.

**Tax in two layers.** One national level: low, normal, high (±16% income). On a landskap's card, one step down or up from it (±10% there). **You have five marks:** at most five landskap differ from the nation at once, each for at least a year. Untouched means "as the nation", so there is nothing to tend. The five marks are where you help, reward or squeeze.

**How it goes wrong without a game over:** below 35 trust readings crawl and odds count 15% less; below 20 most laws are shut. **The way back:** below 35 one law is always open, the one people want most of those the whole government wants (else one no partner is against). It is free up front and 2½ times as quick, each reading won gives 6 trust, passing gives 8, and a kept promise counts double. **Only for bad luck:** trust you threw away yourself, by forcing a law or breaking a promise, is remembered as `S.guilt` and fades 6% a month. If you would stand at 35 without it, the law is still open and quick, but it costs what you have, up to its full price, and gives no extra trust. Below 20 a new government is free.

## 3. Buildings, wishes, debt
- **Buildings:** homes, school, clinic. Each helps some pops more and pulls people in. Four per landskap, 60 coins + 30 for each that stands (dearer where more people live), 9 months to build.
- **Wishes:** up to 3 at once, a year to answer. They come from the unhappiest pops and ask for a building, or an end to a tax above the nation's.
- **Streak** counts wishes and kind neighbours. **Debt:** 1.5% interest a month, 10 at most; the bank says no at −200.

## 4. Screens at 390×800
Words only for names (pops, laws, parties, landskap) and the ticker. Every tile is at least 56 px. Colour is never the only sign. Everything below opens over the map and holds the clock.

1. **The map** (home). Top: date, trust crown with number, chest. Two round 56 px buttons at the right thumb: **people**  and **the house** (laws and government; it wears the ring of the reading in progress). Bubbles for wishes; tour wagons before an election; a banner where a movement is strongest.
2. **A landskap's card.** Eight pop tiles and the pop detail. One row for tax (−, nation, +, and five pips for the marks in use) and one for the three buildings. ✓ as today.
3. **People,** plus a switch to the five groups: face, clout as width.
4. **The house.** Top: the half circle of 100 seats, the government's part lit, a line at half. Under it the law on the table: three dots, ring, odds. Under that the **nine laws as a 3 × 3 grid**: icon, name, three dots; open laws stand out, shut dots carry a small party sign, old laws look worn. It all fits without scrolling. **Tap a dot:** a scale with pop figures for and against, gains and losses per pop, coins a month, odds, months, ✓.
5. **Forming a government: three taps.** The half circle and one tile per party: sign, short name, seats, its two programme laws, and the two kinds of people who back it most. Partners who still fit are already in. **Tap a party** in or out: its seats light up, the trust needle swings to where trust would head, and the laws in the grid open and shut as you watch. **Tap another. ✓.** No list of combinations; the needle and the opening laws are the whole story. *Not built:* a party's nine stances with their sources, for when they are proven.
6. **Election night,** about 20 seconds. The clock stops, dusk falls over the map and every landskap goes dark. They report one by one, from the north: windows light up, the party that **gained most** there plants its sign, and its seats drop into the half circle above. A tap doubles the speed, another goes to the end. Last, a bracket reaches around your government: it closes over the half line, or it falls short. A tap on any landskap shows its shares, now and last time. ✓ leads straight to screen 5. The half circle has a crown stamp with *Your Sweden* drawn into it, always, so every picture of a result carries it. Hearing, campaign, movement and real event use the card system we have.

## 5. History (rule one)
**NEEDS SOURCE before it is shown as true**
- People, and people by kind of work, per landskap around 1950 (leads in `research-landskap.md`; adding up parishes must be written down). Later years, to compare.
- Children, old and at home, per landskap.
- Where each of the nine laws stood at the start. Real reforms 1950 to 1976: name, date, what they did.

**Game rules, never shown as history:** eight kinds, five groups, clout, approval, trust, living, moods, costs, odds, the steps of a law and their plain names, tours, movements, how votes become seats.
**The parties: facts to prove** (leads in `research-parties.md`; the Writer finds, someone else checks)
| Fact id | What must be proven | Count |
|---|---|---|
| `parliament-1950` | Which house or houses, how many seats, and which parties sat there in January 1950 (this decides how many slots) | 1 |
| `party-<p>-name` | Name and spelling in 1950, short name, and every change up to 1976 with its date | 1 each, plus changes |
| `party-<p>-seats-1950` | Its seats then; our share = seats ÷ all, written down | 1 each |
| `party-<p>-lean` | Who voted for it, by kind of work, near 1950, and how the source's kinds became our eight. A kind the source lacks uses the party's share in the whole country | 1 each |
| `party-<p>-<law>` | The step it wanted on that law, from its own programme, a motion or a vote, with dates if it changed its mind | up to 9 each |
| `law-<law>-1950` | Where the law stood on 1 January 1950, in our three steps | 9 |
| `election-dates`, `party-changes` | Election dates 1950 to 1976; parties that came, split, merged or left parliament | 2 |

**All or nothing.** A real name beside a made-up stance is a lie, so the real parties enter together, by data alone, in the first new reign after every party has its name, seats, lean and **at least 7 of 9 stances** proven. The rest stay silent. **Until then** the slots are "Party A" to "E" with plain signs, 20 seats each, and leanings and stances **dealt anew by every reign's seed** under the red stamp, so no slot can be taken for a real party. The whole game works that way.
**Fair to every party.** One formula for all: no rule may name a slot. No party speaks, is quoted, is paid or is given a motive. Ticker lines about parties come from one shared pool with `{party}` in them. No logos, no party colours. Real results come with *The real Sweden* as true headlines of their own, apart from yours.
**While it is unchecked:** all 25 landskap start with the same people. The red stamp stands on the pop tiles, the house and election night. Shares and figures, never head counts. **Real people** only in true headlines. **The player's Sweden is the player's:** a true headline says what really happened, never that you were wrong.

## 6. The simulation: `node tools/sim/lawsim.js` (the game's own files; 27 years, 12 reigns each)
**The parties are blank slots dealt by the seed. Nothing here says anything about a real party.**

| Ruler | Farmers | Staff | At home | Rich minus poor | Laws passed | Trust | Lowest | Elections lost | Partners walked out | Months with no law on the table |
|---|---|---|---|---|---|---|---|---|---|---|
| Careful | 5.4% | 10.0% | 8.0% | 30 | 17 | 59 | 42 | 1.5 | 2.6 | 91 of 324 |
| Shared | 5.1% | **10.4%** | 8.3% | 33 | 14 | 53 | 36 | 1.2 | 6.1 | 138 |
| Light | **3.1%** | 8.5% | 9.9% | **46** | 7 | 54 | 39 | 1.2 | 9.8 | **223** |
| Rooted | **9.2%** | 6.8% | **12.1%** | 28 | 9 | 49 | 30 | 1.4 | 9.6 | 186 |
| Forcer | 6.1% | 10.6% | 8.6% | 33 | 11 | 35 | 14 | 0.3 | 5.8 | 185 |
| Does nothing | 6.1% | 5.3% | 13.0% | 46 | 0 | 16 | 5 | 0 | 14 | 324 |

- **Works:** trust now tells good rule from bad (59 against 16 to 35). A pair of partners opens 4.3 steps on average, 3 to 6 in 98%; two pairs share 35%.
- **Thin:** a third to two thirds of a planned reign has no law on the table. A Ruler who answers movements hardly ever sees a strike (0.1 a reign). The biggest landskap ends at 173 to 180 and the smallest at 111 to 116, so they stay much alike.

## 7. What is left to build
Shipped: P1 (Build 13), P2a (14), P2b (15), P3 (16), but **not its three extra law tracks**. The next build is **Up close** (section 8) unless the Director picks another of the three in `roadmap.md`. *The real Sweden* (true figures, reforms, dates, headlines, the moose, a last page) waits for the sources in section 5.
**For the facts:** `game/js/data/parties.js` holds the empty slots and fact ids. `R.parties.start` switches all parties to the real ones by itself when section 5 is met. Rules read only `S.parties`, never `R.PARTIES`; no rule file may name a slot. Names come only from `R.parties.name`.
**Must stay true:** previews equal what happens; the same seed and choices give the same reign, also after a reload; the parts of trust add up; always 100 seats; a landskap left alone on tax costs nothing; *Your Sweden* is in every picture of seats, votes or governments.

## 8. Next build: Up close
You give a kind of people in one landskap **a helping hand** for two years. **Three hands at once** in the whole country. Paid once, dearer where more people live, never on credit. A hand stays its two years; then the same people wait two years for another. The same kind next door gets half of what it gives.

| Hand | What it does | Best for | Coins |
|---|---|---|---|
| **Teach** | 1.2% a month learn a new trade: farmers and hands → workers; workers, shop owners and staff → office people; office people and those at home → staff. Living +1, up to +5 the better the new trade lives | those whose work gives little (not the old) | 30 |
| **Move** | 1% a month go to the neighbour that draws most. Living +1, up to +7 the more it draws | a landskap people already want to leave (not farmers, shop owners, old) | 20 |
| **Home** | Living +1, up to +4.5 the more crowded it is (full at size 160), times how much that kind feels crowding | landskap that grow | 40 |
| **Listen** | Anger cools 8% a month, and memory gets better, faster the angrier they are | the angry, and the head of a crowd | 15 |

**Why this people and not that one**
- **Thanks.** When a hand is done and that people wears a better face than when you gave it, you gain **6 trust** (it fades as trust always does). Helping those who are fine already earns nothing.
- **The next law.** Each hand on a kind that would lose by a law adds 6% to its odds. If the group that stands up has a hand anywhere, making up for it costs half.
- **The crowd.** Listen to a kind of the movement's group where it first gathered, and its clock stands still for 12 months, once for each crowd. That buys time to pass the law, promise it or talk them down. The strike still comes if you do none of it.
- **The others see it.** If the saddest kind in that landskap is 8 or more points sadder than the one you help, it minds (−6 memory).

**Loyal and angry.** Each kind in each landskap has a loyal part and an angry part, 0 to 100% together; the rest wait and see. Above mood 66 people turn loyal, below 44 angry: up to 3% a month of those who wait, full at 20 points past the line. Both fade 1.2% a month, and up to 3% faster when times turn. So it takes good or bad *years*, not one gift.
- **Elections and movements:** mood counts as `mood + 14 × (loyal − angry)` when people vote and for a group's approval (so also for who gathers). Trust keeps using plain mood.
- **Hearings:** odds change by up to ±24%: the loyal and angry parts of the kinds that lose by the law, by clout.
- **Strikes:** crowds gather where the angry are, no longer where most live (not in the sim yet).

**Reigns of today go on (save version stays 5).** All new fields may be missing: `p.loyal`, `p.angry` = 0, no hand, no rest. Everybody starts at "wait and see"; the past is not judged. In the sim, switching it on after 160 months moves trust by 0.0 in the first quarter, and at most 3% of a kind has turned after a month.

**Screens, by tap**
1. **Tap a landskap:** its card with eight people, as today. A figure wears a **gold ribbon** (a third or more loyal) or a **red scarf** (a third or more angry), and a small hand while it has one.
2. **Tap a people:** its close-up. Its row of small figures shows the loyal in ribbons and the angry in scarves. Under it, new, **four hand buttons** of 56 px: icon, price, one to three arrows for how much it helps *here*. A hand that can't be given is pale. If the saddest kind would mind, its frowning head sits on the button. Beside them three pips: the heads of those who have a hand now; tap one to go there.
3. **Tap a hand: given.** No extra check, because everything is on the button. Until the card closes, the same tap takes it back with all coins.
- **Map:** a small hand on each landskap that has one, with a ring for the time left. In the People view a switch from faces to ribbons and scarves.
- **House:** on a law's scale, those who lose and have a hand hold it up, and the odds show it. In a hearing the halved price is on the button.

**Learned by playing.** The first wish after this build is for a hand: a bubble with the figure and an open hand. One tap on it opens that people's close-up with the asked button marked, the next tap gives it. Later one wish in four asks for a hand. When a hand is done, the figure waves on the map and one tap leads back to it. The first scarf and the first ribbon each get a line in the ticker. A crowd's banner shows the listening hand and a stopped clock while it holds.

**The simulation:** `node tools/sim/handsim.js` (one to two minutes, on the game's own rules). Careful Ruler, 27 years, 10 reigns each:
| Who gets the hands | Trust | Thanked | Hands | Hearings | Crowds held | Choices | Idle months |
|---|---|---|---|---|---|---|---|
| Nobody | 59.3 | 0 | 0 | 14.9 | 0 | 101 | 76 |
| **The saddest** | **65.1** | 24 | 38 | **9.8** | 1.3 | 119 | 7 |
| **The angry and the crowd** | **62.5** | 18 | 38 | 14.2 | **7.2** | 122 | 7 |
| **Those the next law hurts** | **61.9** | 22 | 37 | **10.9** | 4.1 | 120 | 8 |
| By dice | 59.0 | 7 | 35 | 12.6 | 0 | 121 | 9 |
| The loudest (most votes) | 59.3 | 8 | 33 | 16.7 | 0.7 | 125 | 13 |

- **Thought pays:** about 3 to 6 more trust, and a quarter to a third fewer hearings for those who look after the losers. The three planned Rulers of section 6 gain 2 to 7 trust. Dice and loudness land where nobody does. Elections lost do not change clearly.
- **Listen buys time only:** a Ruler who does nothing goes from 6 strikes to 5, and trust stays near 20.
- **No hand always wins.** Tried on 168 peoples on 12 days, the best hand over three years, prices left out, was Home 32%, Listen 31%, Teach 27%, Move 10%. Listen wins with the angry, Home in crowded landskap, Teach and Move in between.
- *Idle* = no law on the table, nothing to decide and no hand at work. A choice comes about every 32 seconds instead of 38. Ten reigns leave about ±1.5 trust of luck. Wishes for hands are not simulated.

**Debt: a floor (decided 29 Dec 2026; `node tools/sim/handsim.js debt`).** Overspending should cost you, not bury you. The changes now in `budget.js` (in debt, half of what a full chest added to the state's bill goes each January; deep debts pay back faster) soften the spiral but do not stop it: four wild years still reach −2,790. So **the bank holds the debt at −500**. Below −200 new spending is closed, as today. At −500 the chest falls no further, and each month there costs 1 trust, because bills go unpaid. No law is cut, nobody takes over, no game over. Four wild years then take 27 months to climb out of instead of 50, and trust while they last is 43 instead of 48, so it is no free ride. **A year ahead:** the chest shows an hourglass with the months left and the biggest reason; a tap shows the bills and the open laws that bring coins (being built in `hud.js`). It should play 12 months of today's course in secret, as previews do, so January's bill counts. It knows only today's course: a Ruler who keeps adding spending passed the bank's line 4 months after the first warning, not 12.

**Build parts, in parallel**
| Who | Files | What |
|---|---|---|
| Rules | new `hands.js`, `data/pops.js` (`R.HANDTUNE`, values as `H` in handsim.js); small hooks in `pops.js` (tick, merge: parts by number, the bigger one's hand stays), `govern.js` (approval), `laws.js` (odds, make up), `vote.js`, `movement.js`, `asks.js`; `index.html`, `tools/load.js`, tests | `R.hands.list(S)` → `[{ area, pop, kind, left }]`; `.can(S, area, pop, kind)` → `{ ok, why: 'full' \| 'rest' \| 'has' \| 'coins' \| 'kind' \| 'calm' \| null }`; `.preview(…)` → `{ cost, arrows: 1..3, to, minds: pop \| null }`; `.give(…)`, `.undo(S)`, `.side(p)` → `{ loyal, angry }`; events `hand-done`, `turn-loyal`, `turn-angry` |
| Screens | `people.js`, `sheet.js`, `house.js`, their css | the hand row, pips, ribbons in the crowd row, the law scale and the hearing |
| Map and art | `map.js`, `crowd.js`, `figures.js` | 4 hand icons, ribbon and scarf, hands on the map, the wave, the view switch |
| Words | `data/lines.js`, `ticker.js` | six lines per event, no history |

On a pop: `p.loyal`, `p.angry` (0..1), `p.hand` (`'teach'` …), `p.handLeft`, `p.handRest`, `p.handFace` (the face when it was given, 0 worst to 3); on `S.move`: `first` (where it gathered), `heard` (months its clock stood still, 12 at most). Flat values, so copies and old saves are safe. Rules writes `tools/test/fixtures/hands.js` first; the others build against it.
**Checks:** a v5 save plays on with the same trust; from map to given hand in 3 taps; never a fourth hand; undo gives back every coin; nobody appears or vanishes; the button's price and arrows are what happens; handsim.js OK on the real files.

## 9. Risks, honestly
1. **A spreadsheet on a phone.** Pops are read, not operated; you act through laws and partners. If forming a government feels like filling in a form, it has failed.
2. **It takes sides without meaning to.** Our numbers decide who likes what. Guards: the 6-point rule, every law with a loser, and someone other than Gus reading the tables for slant. The same goes for the parties: someone reads every proven stance and every shared line for slant before the real parties come in.
3. **Odds can feel unfair.** A 70% law that meets three hearings will annoy. That is why luck only calls a hearing and you always have an answer; watch it in play.
4. **Equal landskap are flat** until the census figures come. Counties replaced landskap long before 1950, so adding up parishes is real work. **Real law history is hard** too: two sources and a second reader for each reform: weeks, more than the code.
5. **Real parties are the biggest risk to rule one.** Up to 45 proven stances, and "who voted for whom by kind of work" may not exist for 1950. The game then stays with Party A to E, which is honest but plain. Some players will take a simulated result, or a stance, personally: the stamp, the sources one tap away and one formula for all are the answer.
6. **What we leave out says something too.** Pops by work leave out women's and men's different lives, the Sámi in Lappland and newcomers to Sweden. The Director should decide before launch how, or whether, to show them.
