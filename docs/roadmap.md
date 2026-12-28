# I'm the Ruler: roadmap, v0 to v1.0

Written 28 Dec 2026. It builds on `pitch.md` and `room-notes.md`; the Director's decisions there are final.

**Rule number one, in every step: the history is correct.** See `history-rules.md`. The Director's later answers are in `decisions.md`.

Every step is a build the Director can play on a phone (390x800). The riskiest question comes first: is it fun to tap a county, pull a lever and watch the country react while the clock runs?

| Step | Name | The question it answers |
|---|---|---|
| v0 | First levers | Is the basic loop fun? |
| v0.2 | All of Sweden | Can you read and tap 25 counties on a phone? |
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

## v0.2 · All of Sweden
**Promise:** The whole country is under your thumb, from Skåne to Norrbotten.

- All 24 counties of 1950 and the City of Stockholm on a tall map you scroll with your thumb
- The map follows history: borders and names change on their real dates (Stockholm city and county become one on 1 January 1968)
- Chunky shapes, clear borders and tap areas big enough for a thumb
- Gotland has no land border, so it gets fixed ferry links and joins in the ripples
- A few pop groups in each county, and levers affect each group differently
- Tap a county for its key icons, then tap an icon for the detail

**Director judges:** Can you find and tap any county, even the small ones? Do the counties feel different from each other?
**Roles:** Mira (map), Uma (county sheet), Theo (map and pop groups), Gus (borders and county numbers), Dex (1950 county data), Bea (play-test)

## v0.4 · The budget bites
**Promise:** Spend too much and Sweden grumbles, but your reign never ends.

- Debt: you can overspend, but interest eats into later months
- Every county has a mood, shown on the map with a small face as well as a colour
- Unhappy counties pay less and grow slower; there is no game over
- A streak for good chained reforms. It fades only while the clock runs
- Autosave: close the game and carry on later

**Director judges:** Did you ever hesitate before spending? Could you climb out of debt? Is the streak worth chasing?
**Roles:** Gus (numbers), Theo (rules and saving), Dex (simulated reigns), Uma (budget and mood icons), Bea (play-test)

## v0.6 · Sweden talks back
**Promise:** History rolls by, the paper teases you and the moose writes it all down.

- About 30 real headlines that appear on their true dates, each with two sources and a second check
- Tap a real headline to see its source. Jokes come from the moose, so you always know what is real
- Each lever gets its own family of wry headlines, spoken to "the Ruler"
- Gentle jokes about your budget when it is very good or very bad
- The moose turns up on the map and takes notes
- Tap the ticker to read past headlines and the moose's notes
- The era ends in its own year: the moose sums up your reign, and you pick a new game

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
- Elections, parties and a parliament
- Win screens, scenarios and online leaderboards
- More than three levers

## Assumptions
- **Counties:** the real map of each year (the Director: "Make it update"). Numbers follow the borders of their year.
- **Era length:** every era is its own game and ends in its own year. Suggested for Folkhemmet: 1950 to 1976. Waiting for the Director's pick.
- **Saves:** saves from builds before v1.0 may be reset when the rules change.

## How we build it
- Plain static site with no build step, made for 390x800 first.
- Icons, with tap to drill down. No helper text; the v0.9 tour does the teaching.
- Small separate modules from v0: clock, rules, budget, map, county sheet, ticker, saving and sound. Several programmers can then work at once.
- Everything about Sweden (map, borders, numbers, headlines) sits in one data pack from v0, so the v0.8 menu only has to read it. The lever rules are the same for every country.
- Each step starts with a short spec from Gus. The next step starts from the Director's verdict on the last one.
