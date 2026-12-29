# I'm the Ruler: roadmap, v0 to v1.0

Written 28 Dec 2026. It builds on `pitch.md` and `room-notes.md`; the Director's decisions there are final.

**Rule number one, in every step: the history is correct.** See `history-rules.md`. The Director's later answers are in `decisions.md`.

Every step is a build the Director can play on a phone (390x800). The riskiest question comes first: is it fun to tap a county, pull a lever and watch the country react while the clock runs?

| Step | Name | The question it answers |
|---|---|---|
| v0 | First levers | Is the basic loop fun? |
| v0.2 | The 25 landskap | Can you read and tap 25 landskap on a phone? |
| v0.4 | The budget bites | Do your choices matter without a win screen? |
| v0.6 | Sweden talks back | Does the country feel alive? |
| v0.8 | The Ruler's look | Does it look and open like a real game? |
| v0.9 | Sound and first steps | Can a new player start without help? |
| v1.0 | Launch | Is it ready for everyone? |

## v0 · First levers
**Promise:** Tap a county, pull a lever, and watch it and its neighbours change.

- Six areas with their real 1950 borders, names and start numbers: the City of Stockholm, Stockholm County, Uppsala, Södermanland, Västmanland and Örebro
- The fact list and its test, from the first day
- A clock from January 1950, with pause, slow, normal and fast; tapping a county pauses it
- Three levers: tax, services and a project
- One national budget: money comes in each month, and levers change it
- Neighbours glow before you confirm. The same lever always has the same effect on them
- Counties visibly grow or shrink, and a simple ticker reports what you did

**Director judges:** Do you want to pull another lever? Is it clear what changed, and why? Do the speeds feel right?
**Roles:** Gus (short spec and first numbers), Theo (build), Mira (rough tiles), Bea (play-test)

## v0.2 · The 25 landskap
Shipped in Build 10, except the emblems: they wait for the official descriptions. The Director chose landskap over counties on 28 Dec 2026. Rules: `v02-spec.md`, step 1.

- All of Sweden as its 25 landskap, on a tall map you scroll
- Every landskap opens its own unique card
- The real emblem on each card, drawn from the official description
- Works for 25: less tapping, bigger choices
- Gotland and Öland join the ripples by sea
- Stockholm 1968 stays as a real event card

## v0.4 · The budget bites
Shipped in Build 11. Rules: `v02-spec.md`, step 2.

- Every landskap has a mood you can see on the map
- Landskap ask for things: up to 3 wishes at once, a year to answer
- Debt: overspend now, pay interest later
- Unhappy landskap pay less and grow slower, but no game over
- A real choice about once a minute
- A streak for good chained reforms, just for bragging rights
- Autosave: close the game and carry on later

## Pops and politics: the new core
The Director's order of 28 Dec 2026. Design: `pops-design.md`. These five steps come before everything below. The headlines of v0.6 move into Pops 5.

### Pops 1 · Meet the people
Shipped in Build 13, 29 Dec 2026.

- Eight kinds of people live in every landskap
- Tap a landskap to see its people, their faces and why they feel that way
- People move, change work and grow old as the years pass
- A People screen for the whole country, with its own map view
- Moods, wishes and size come from the people

### Pops 2 · Form a government
Shipped in Build 14, 29 Dec 2026.

- Five parties and five interest groups with clout
- Form a government in three taps, and see how much people trust it
- Nine laws: your partners decide which ones are open
- Laws go through three readings, with hearings: deal, promise, force or wait
- National tax, tax marks per landskap, plus homes, schools and clinics

### Pops 3 · Election night
Shipped in Build 15, 29 Dec 2026.

- Every group in every landskap votes on what you did
- A campaign with one pledge you must keep
- An election night you watch on the map, landskap by landskap
- Lose, and you must find new partners
- Old laws fade and need renewing

### Pops 4 · They push back
Shipped in Build 16, 29 Dec 2026.

- Movements that demand a law, and strikes if you ignore them
- Crowds and wagons on the map
- A strike costs trust and tax for half a year

### Up close
Shipped in Build 18, 29 Dec 2026.

- Give a kind of people in a landskap a hand: teach, move, homes or listen. Three at once
- People turn loyal or angry over the years, and it counts in votes, laws and crowds
- The real population of 1950 on every landskap, and prices that follow it
- 24 of 25 landskap names proven by two sources (Norrbotten is open)

Seen in the play-test and the simulations, for a later build: helping people move is the weakest hand (best in 8% of cases), and 1976 ends without a summary of the reign.

### Ideas for later
The Director picked A on 29 Dec 2026 (built, see above); B and C stay as ideas.

Pops 5 waits for official sources, so this build adds depth without any new historical claim. All numbers are first guesses, not simulated yet.

**A. Up close (recommended).** Today you read the pops; here you manage them.
- **You do:** tap a kind of people in a landskap and give it a helping hand for two years: teach them a new trade, help them move, help them with a home, or listen to them. Three hands in the whole country at once, so 25 landskap never become a chore. Those next door who got nothing notice.
- **They answer:** long good years make a people loyal, long bad ones make them angry, and you see how many of each. Loyal ones speak for you at hearings and elections; angry ones gather and strike where they live.
- **Why it is fun:** every pop has a story you caused, and you choose who gets the last hand. It fills the third or more of a reign that has no law on the table.
- **Costs:** the biggest. Rules for pops and movements, the pop card and the People screen, a map view, 4 icons and 2 small marks on the figures, words, both simulations, a full play-test. Old reigns restart.

**B. Three more laws.** Laws that change the rules of the game, not only people's lives.
- **You do:** pass *Who is heard* (which groups are loud), *Who decides* (the state or the landskap: how many may have their own tax) and *Help in hard times* (how fast a people falls and gets angry).
- **Why it is fun:** today's law changes how strong you are at the next one. More pairs of partners, more to renew.
- **Costs:** the smallest. Mostly data, 3 icons, a 3 × 4 grid to fit on the phone, balance. But it adds 3 start positions and 15 party stances to the list of facts to prove.

**C. Twenty-five characters.** Landskap that start alike become different through what you do.
- **You do:** steer a landskap towards farms, towns or care with buildings, tax and laws until it takes on a character, with a strength, a weakness and its own look on the map.
- **Why it is fun:** you plan a country, and the map shows your reign at a glance. It is always a result of play, never a claim about the real landskap.
- **Costs:** in the middle. Rules for moving and work, map art for each character, the landskap card, balance.

### Pops 5 · The real Sweden
Shipped in Build 19, 29 Dec 2026.

- Nine elections on their true dates (1964 is stamped: one source)
- The five real parties with their real first seats; a wish without a proven stance comes from the people
- A true headline after your own election night, with its source
- At the end: your Sweden beside its start, with a line from the moose

Not in it, because the proof is missing: real reforms on their dates (moved to v0.6), party stances (at most 6 of 45 are near proof), the ages and jobs of 1950. For a later build: partners leave 7 to 9 times a reign under some plans, and in some seeds the same party leads at the end whatever you do.

## v0.6 · Sweden talks back
**Promise:** History rolls by, the paper teases you and the moose writes it all down.

- About 30 real reforms and headlines that appear on their true dates, each with two sources and a second check
- Tap a real headline to see its source. Jokes come from the moose, so you always know what is real
- Each lever gets its own family of wry headlines, spoken to "the Ruler"
- Gentle jokes about your budget when it is very good or very bad
- The moose turns up on the map and takes notes
- Tap the ticker to read past headlines and the moose's notes
- The era ends in 1976: the moose sums up your reign, and you pick a new game

**Director judges:** Did you smile? Are the headlines too many, too few or too repetitive? Is the tone wry and never mean?
**Roles:** Wren (headlines and fact check), Theo (dated events), Mira and Kai (moose), Bea (play-test)

## v0.8 · The Ruler's look
**Promise:** Pick your country, pick your era, put on the crooked crown.

- Start menu: choose a country, then an era, both read from the data pack
- Sweden and Folkhemmet are open; the rest wait in blue fog as "coming soon"
- Clothes, buildings and symbols checked against the period
- Final map art in Falu red, birch cream and Baltic blue
- Counties wear tiny felt hats, and a crooked crown marks the one you tap
- Colours brighten with each decade
- Small animations when counties grow, cheer or grumble

**Director judges:** Does it look like one game? Is the map still easy to read with the final art? Does the menu make you want to start?
**Roles:** Mira (art), Kai (animation), Uma (menu), Wren (era teasers), Theo (menu and data pack), Bea (play-test)

## v0.9 · Sound and first steps
**Promise:** Anyone can start ruling in their first minute.

- A short first-time tour that teaches by doing: tap, preview, pull, resume
- Sounds for levers, ripples, headlines, grumbles and the moose
- Calm background music that suits 1950s Sweden
- Settings for sound, music and replaying the tour

**Director judges:** Give the phone to someone new and say nothing. Do they get it? Do you leave the sound on?
**Roles:** Sol (sound), Uma and Wren (tour), Theo (build), Bea (test as a new player)

## v1.0 · Launch
**Promise:** The full game, balanced, tested and ready to share.

- Final balance, so careful, greedy and generous Rulers all have a good time
- Smooth on older phones, even at fast speed with the whole map
- A last check of every single fact against its sources, by someone who didn't write it
- "What's new" list: tap the version text to see each build's changes
- Fixes for everything found in earlier play-tests

**Director judges:** Play one long reign from the menu. Would you send this to a friend?
**Roles:** Bea (full test), Dex and Gus (balance), Wren (facts and "what's new"), Theo (speed and fixes), Mira (last art fixes)

## Not in v1
- More playable countries (they show as foggy silhouettes only)
- More Swedish eras, such as the Vasa era from 1523
- Wars, treaties and trade with other countries
- Win screens, scenarios and online leaderboards

## Assumptions
- **Counties:** the real map of each year (the Director: "Make it update"). Numbers follow the borders of their year.
- **Era length:** every era is its own game and ends in its own year. Folkhemmet runs from 1950 to 1976 (the Director's pick).
- **Saves:** saves from builds before v1.0 may be reset when the rules change.

## How we build it
- Plain static site with no build step, made for 390x800 first.
- Icons, with tap to drill down. No helper text; the v0.9 tour does the teaching.
- Small separate modules from v0: clock, rules, budget, map, county sheet, ticker, saving and sound. Several programmers can then work at once.
- Everything about Sweden (map, borders, numbers, headlines) sits in one data pack from v0, so the v0.8 menu only has to read it. The lever rules are the same for every country.
- Each step starts with a short spec from Gus. The next step starts from the Director's verdict on the last one.
