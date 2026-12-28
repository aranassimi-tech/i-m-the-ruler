# Room notes: I'm the Ruler

Exported from the Creative Room on 28 Dec 2026. **The Director's decisions are final: build on them, never re-ask.**

## Decisions the Director made in the forms

- **Map** (Which kind of map should the game be played on?): Okay, lets do one country with each of its county? So lets start with one country, sweden
- **Scope** (How big should the first playable version be?): What i said in the first question
- **Core goal** (What should the player be trying to do in Sweden?): 1+3
- **Ripples** (How should neighbour ripples behave when you pull a lever?): Predictable ripples
- **Time** (How should time move forward in v1?): Real-time ticking
- **Population** (How detailed should the simulated population be?): Pop groups
- **Goal 1+3** (What should 1+3 mean as the win condition in Sweden?): I dont know what that means, delete it
- **Clock speed** (How fast should the real-time clock tick by default?): Player picks speed
- **Sweden goal** (What should the Ruler be aiming for in Sweden now that 1+3 is gone?): Sandbox, no win
- **Start year** (Which year should the Ruler's clock start in Sweden?): The plan is for each country to have its own history, with Sweden, lets go with a time that suits Sweden for Sweden, do you have suggestions?
- **Start year** (Which start year suits Sweden's clock best?): 1950 sounds best! Also its most easy to get research and geography right

## The conversation

**Director:** I want to make a game thats like a map game, like a paradox game. A political simulator where you can play like any country on the map

**Penny (Producer):** Ooh, a grand strategy map! Lovely, and also the fastest way to eat a small studio alive. Every country is a lot of content. We must start tiny and phone-friendly.  
  _Note:_ Start small: one region, few countries

**Gus (Game Designer):** Tap a country, pull a few levers, watch the world wobble! Treaties, budgets, rivalries. I want a tension meter. And a combo meter. Okay, mostly the combo meter.  
  _Note:_ Few levers, big ripple effects per turn

**Mira (Artist):** A phone-sized world map needs chunky readable borders. Fictional lands in bold palettes, each with its own tiny flag hat. Real-world shapes get fiddly at thumb size.  
  _Note:_ Chunky pixel provinces, bold readable colours

**Director:** Map: Okay, lets do one country with each of its county? So lets start with one country, sweden
Scope: What i said in the first question

**Penny (Producer):** Sweden and its 21 counties: a map small enough to finish and real enough to be fun. One country, one ruler, one thumb. My clipboard approves. It is nearly purring.  
  _Note:_ v1: Sweden, 21 counties, one playable

**Mira (Artist):** Sweden is a tall skinny noodle, so I'll make it scroll vertically with chunky counties in bold colours. Each county gets a tiny emblem hat. Gotland gets a very small, very proud hat.  
  _Note:_ Vertical scrolling map, chunky county tiles

**Gus (Game Designer):** Counties become our levers! Tap one, set taxes, services or projects, and neighbours react. I'm adding a combo meter for chain reforms. Penny, don't look at me like that.  
  _Note:_ Tap county, set policy, neighbours react

**Director:** Core goal: 1+3

**Gus (Game Designer):** Goal 1+3 is locked, so every county tap should feed it! Reforms in one county ripple to neighbours, and the combo meter rewards chains. Penny, it's a small combo meter. Tiny. Pocket-sized.  
  _Note:_ Reform chains ripple across neighbouring counties

**Penny (Producer):** Good, a clear goal means we can cut everything that doesn't serve it. Sweden, 21 counties, one ruler. Let's build the tap-county-set-policy loop first and call it done.  
  _Note:_ Build first: county tap, policy, ripple

**Wren (Writer):** Sweden's politics deserve wry little headlines. 'Moose Committee Demands Review.' Each turn ends with a newspaper ticker reacting to your decisions. Tiny news, big laughs.  
  _Note:_ Turn-end news ticker with wry headlines

**Director:** Whats the gameplay like? Whats the mechanics?

**Gus (Game Designer):** Each turn: tap a county, pull one lever (tax, services, or a project), end turn. Neighbours react, chained reforms fill the combo meter, and the ticker reports the fallout. Small meter. Pocket-sized. Still a meter.  
  _Note:_ Turn: tap, one lever, end turn, ripple

**Penny (Producer):** Three levers, 21 counties, one ruler, one thumb. Ripples only touch bordering counties, so we need an adjacency list, not a miracle. Clipboard says: ship the loop, then decorate.  
  _Note:_ Ripples only hit bordering counties

**Wren (Writer):** Every lever gets a headline family. Raise taxes in Dalarna and the ticker might grumble, 'Horse Statue Files Formal Complaint.' Cosy, wry, never mean.  
  _Note:_ Each lever gets its own headline family

**Director:** Ripples: Predictable ripples

**Gus (Game Designer):** Predictable ripples means a clear rule: a lever nudges every bordering county the same way, every time. Players can plan chains on purpose, and the combo meter rewards smart planning. Pocket-sized, still glorious.  
  _Note:_ Same lever, same neighbour effect, always

**Penny (Producer):** Predictable is a gift to our schedule: one adjacency list, one small rules table, easy testing. Also, '1+3' still needs writing out in plain words before we build the win screen.  
  _Note:_ Write out goal 1+3 as win condition

**Mira (Artist):** Predictable means the map must show it! Tiny arrows and a soft glow on bordering counties before you commit. Thumb taps, no guessing, and Gotland gets an island-sized sparkle.  
  _Note:_ Preview glow on neighbours before confirming

**Director:** Im the ruler its the title of the game, so it works for other countries

**Penny (Producer):** Ah, 'Riksdag Rumble' means you're the ruler, so other countries can come later! Sweden ships first. After that, each new country is just a new map and adjacency list. Clipboard approves, cautiously.  
  _Note:_ Country = data pack: map, adjacency, headlines

**Gus (Game Designer):** Rules table stays the same everywhere, only the map changes. Swap Sweden for another country and the combo meter still works. Pocket-sized meter, world-sized future.  
  _Note:_ Same lever rules for every country

**Wren (Writer):** Every country gets its own headline pack and local quirks. Sweden has moose and horse statues, so the next one needs equally dramatic wildlife. Ruler of the world, one pun at a time.  
  _Note:_ Each country gets its own headline pack

**Director:** The title of the game is "im the ruler"

**Penny (Producer):** Ah, so the title 'Riksdag Rumble' is 'I'm the ruler'! Noted, the pitch card name needs a fix. Good news: renaming costs zero pixels. Clipboard approves, with a tiny confetti.  
  _Note:_ Rename game: I'm the Ruler

**Wren (Writer):** I'm the Ruler! A title that talks back. The ticker can address you directly: 'The Ruler has spoken. The moose has notes.' Every headline reminds you who's in charge, wryly.  
  _Note:_ Ticker addresses 'the Ruler' directly

**Mira (Artist):** A crown for the title screen! Tiny, slightly crooked, deeply confident. Pixel crown sits on whichever county you tap, so you always feel like the ruler.  
  _Note:_ Tiny crown marks the tapped county

**Director:** I like it more to be like a paradox game, pop is simulated, the time moves on "historically", you have a budget to manage, you develop counties

**Gus (Game Designer):** Paradox-lite! Each turn is a month, citizens are simulated as a few population groups, and a budget funds your levers. Predictable ripples stay, now with money attached. Tiny combo meter still invited.  
  _Note:_ Monthly turns, budget funds every lever

**Penny (Producer):** Love it, but full pop simulation eats studios. Keep it to a few pop groups per county and a calendar that ticks. Also, 1+3 still needs writing out. Clipboard insists.  
  _Note:_ Few pop groups per county, not individuals

**Wren (Writer):** Historical time means the ticker gets eras! 'The Ruler Discovers Meatballs, Year 1700.' Each year can bring a headline event, and counties grow their own tiny legends.  
  _Note:_ Dated events and eras feed the ticker

**Director:** Time: Real-time ticking
Population: Pop groups

**Penny (Producer):** Real-time ticking with monthly turns means one clock, not two. Each month passes every few seconds, and levers just spend budget. Also, 1+3 is still unwritten, so the win screen is waiting. Clipboard taps foot.  
  _Note:_ Real-time clock: one month per few seconds

**Gus (Game Designer):** Real-time means pause is sacred! Tap a county, the clock freezes, preview the glow, pick a lever. Predictable ripples stay. Combo meter now decays if you dawdle. Tiny. Pocket-sized. Ticking.  
  _Note:_ Pause when a county is tapped

**Wren (Writer):** A ticking calendar means the ticker never sleeps. 'Year 1523: The Ruler Blinks, a Moose Takes Notes.' Dated events pop up as the months roll by.  
  _Note:_ Dated events fire as the clock passes

**Director:** Goal 1+3: I dont know what that means, delete it
Clock speed: Player picks speed

**Penny (Producer):** Goal 1+3 is deleted, so the win screen is off the build list. Clipboard is relieved. Now we need some goal, or Sweden is just a very pretty spreadsheet. Gus, over to you.  
  _Note:_ Cut goal 1+3, win screen on hold

**Gus (Game Designer):** Player picks speed, so we get pause, slow, normal and fast buttons. Pause stays automatic on county tap. The combo meter decays only while the clock runs. Tiny. Ticking. Fair.  
  _Note:_ Pause, slow, normal, fast speed buttons

**Wren (Writer):** A ticker with no goal can still tease. 'The Ruler has no plan. The moose approves.' Meanwhile I'm drafting dated headlines so the calendar always has something to gossip about.  
  _Note:_ Dated headline list for each era

**Director:** Sweden goal: Sandbox, no win

**Gus (Game Designer):** Sandbox, no win! So the fun is in the tinkering. Counties get tiny moods, the combo meter becomes a bragging-rights streak, and the budget is your only boss. Pocket-sized freedom.  
  _Note:_ Sandbox: combo streak is bragging rights

**Penny (Producer):** No win screen means one less thing to build. Clipboard cheers. Now the first build is clock, speed buttons, county tap, three levers, budget and ticker. Everything else waits in line.  
  _Note:_ Build order: clock, tap, levers, budget, ticker

**Wren (Writer):** A sandbox ticker can be the whole story. 'The Ruler has no plan. The moose approves.' Each era gets a dated headline, and bad budgets get gentle, wry roasts.  
  _Note:_ Ticker comments on budget health, never mean

**Director:** Update the pitch card

**Penny (Producer):** Pitch card updated! Goal 1+3 is gone, sandbox is in, real-time clock with player-picked speed, pop groups, and the title is I'm the Ruler. Clipboard approves, with a tiny confetti.  
  _Note:_ Pitch card: sandbox, real-time, no win screen

**Gus (Game Designer):** Card now says: pause on county tap, slow/normal/fast buttons, and the combo meter is a bragging-rights streak that decays only while the clock runs. Tiny. Ticking. Fair.  
  _Note:_ Streak decays only while clock runs

**Wren (Writer):** The ticker now owns the story: 'The Ruler has no plan. The moose approves.' Dated era headlines and gentle budget roasts fill the sandbox. Never mean, always wry.  
  _Note:_ Budget-health roasts, gentle and wry

**Director:** So, what more before we greenlit?

**Penny (Producer):** Before greenlight: a one-page v1 checklist. Clock, speed buttons, 21 tiles, three levers, budget, ticker, save game. Sandbox needs saving, or the Ruler's empire vanishes with the tab. Clipboard insists.  
  _Note:_ Add autosave to v1 build list

**Gus (Game Designer):** Sandbox needs pressure or it's a spreadsheet nap. Let's make debt and county mood the soft failure: no game over, just grumpier counties and louder moose. Tiny meter, tiny consequences.  
  _Note:_ Soft pressure: debt and county mood

**Wren (Writer):** The Director's call on the one thing we can't fudge: Sweden's real history. I'll draft 30 dated headlines, kept gentle and checked against facts, so the calendar always has gossip.  
  _Note:_ Draft 30 fact-checked era headlines

**Director:** Start year: The plan is for each country to have its own history, with Sweden, lets go with a time that suits Sweden for Sweden, do you have suggestions?

**Wren (Writer):** Suggestion: start in 1523, when Gustav Vasa becomes king. Sweden gets a fresh start, a broke treasury and plenty of grumbling. Perfect sandbox soil, and the moose can take notes from day one.  
  _Note:_ Start Sweden in 1523, Vasa era

**Gus (Game Designer):** A broke 1523 treasury gives the budget real bite from month one. Counties start small and moody, and every lever feels meaningful. Pocket-sized kingdom, pocket-sized debts. Your call, Director!  
  _Note:_ Start with small treasury, tight budget

**Mira (Artist):** 1523 means earthy, candlelit colours: moss green, rust red, wool cream. Tiny fur hats on counties, and the palette can brighten as eras roll on. Dramatic, yes, but readable.  
  _Note:_ Palette shifts brighter with each era

**Director:** Start year: 1950 sounds best! Also its most easy to get research and geography right

**Wren (Writer):** 1950 it is! Postwar Sweden: Folkhemmet, rationing ending, Volvo dreams. Ticker line: 'The Ruler Builds the People's Home. The moose requests a window.' I'll redraft headlines from 1950 onward, gently and fact-checked.  
  _Note:_ Redraft headlines from 1950, Folkhemmet era

**Mira (Artist):** Swap the candlelit 1523 palette! 1950 gets crisp Falu red, birch cream and Baltic blue. Tiny felt hats on counties, and colours brighten by decade. Dramatic, yet readable.  
  _Note:_ 1950 palette: Falu red, birch, Baltic blue

**Penny (Producer):** 1950 means real county data and easy research, so scope shrinks. Start year is locked, so the pitch card needs updating. Next: autosave, then greenlight. Clipboard beams.  
  _Note:_ Pitch card: Sweden starts 1950

**Director:** There is also a menu before you start the game where you can choose the country, then the era to start! Build it in v1 even if we just start with Sweden and folkhemmet

**Penny (Producer):** Menu in v1, got it! Country screen, then era screen, both reading from the data pack. Only Sweden and Folkhemmet are unlocked at first. Other slots show 'coming soon'. Clipboard approves, with confetti.  
  _Note:_ Start menu: country, then era, v1

**Mira (Artist):** The menu gets the crooked crown and a felt-hatted map. Locked countries are silhouettes in Baltic blue fog, so the choices still read nicely on a small phone screen.  
  _Note:_ Locked countries as foggy silhouettes

**Wren (Writer):** Each era card gets a one-line teaser. Folkhemmet: 'Build the People's Home. Mind the moose.' Locked ones tease gently: 'Coming soon. The moose is negotiating.'  
  _Note:_ Era cards with wry one-line teasers
