# Rule number one: the history is correct

The Director, 28 Dec 2026: "Very important thing about this game! The history! I want the history to be 100% correct so write that in!"

This rule beats every other wish in the project: a fact we can't prove does not go in, however good the headline is.

## What counts as history
Names and borders of counties, the numbers a county starts with, dates, laws, people, events, headlines about real events, clothes, buildings, flags, and anything else shown as real.

## The rules
1. **Every fact has a record** in the data pack: `{id, date, text, kind, sources: [{title, url, quote}], checked: {by, on}}`. No record, no fact.
2. **At least one primary or official source** (Statistics Sweden (SCB), the Riksdag, laws and bills, the National Archives, county boards, the newspaper of the day), plus a second independent source. Wikipedia can point the way but never counts as a source. If two good sources disagree, we use neither until it is settled.
   - **Exception: official counts** (the Director, 29 Dec 2026). A census or election number from the state's own printed books may stand on that one source, once a second person has read the same page. In `facts.js` the source carries `official: true`. Everything else still needs two.
3. **Exact dates only as exact as the source.** If the source says 1951, the game says 1951, never a made-up day.
4. **Numbers belong to their year and their borders.** Use the 1950 figures for the 1950 borders. Never split or add up numbers without writing down how.
5. **The map changes when it really changed.** Borders and names come with a "from" date. Known so far: the City of Stockholm and Stockholm County became one on 1 January 1968 (government bills 1967:77 and 1967:162).
6. **Facts and jokes never mix.** A real headline carries its date and opens its source when tapped. A joke or a reaction to the player always comes from the moose or the ticker's own voice and never invents a real event, person, quote or number.
7. **The player's Sweden is the player's.** The start is true and real events come on their true dates. What grows or shrinks because of the player's levers is the game, and is never shown as history.
8. **Two people check.** The one who writes a fact never checks it. A test fails the build if a fact has no sources, no second check, or a date outside its era.
9. **Mistakes are fixed first.** A wrong fact is treated like a crash: fixed before anything else, and listed in "What's new".

What we can promise: nothing goes in without proof, and everyone can see the proof. Sources can be wrong too, so rule 9 matters.
