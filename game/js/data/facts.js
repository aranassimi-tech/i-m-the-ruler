var R = globalThis.R = globalThis.R || {};
// One record per historical claim (docs/history-rules.md). Open until a second person has checked it.
//   kind: 'name' | 'border' | 'number' | 'change' | 'era' | 'emblem'      date: only as exact as the sources
//   text: our own short line      writer: who wrote it      checked: { by, on }, never the writer
//   sources: at least two, one of them primary: { title, url, quote, primary: true }
//   official: true = a census or election number from the state's own printed book: that one source is enough, once a second person has read the page (the Director, 29 Dec 2026)
//   lead: true = where an emblem was read (Wikipedia); it never counts towards the two
R.facts = (() => {
  const open = (id, date, kind) => ({ id, date, text: null, kind, writer: null, sources: [], checked: null });
  const areas = [
    'skane', 'blekinge', 'smaland', 'oland', 'gotland', 'halland', 'bohuslan',
    'dalsland', 'vastergotland', 'ostergotland', 'narke', 'varmland', 'sodermanland', 'uppland',
    'vastmanland', 'dalarna', 'gastrikland', 'halsingland', 'harjedalen', 'jamtland', 'medelpad',
    'angermanland', 'vasterbotten', 'norrbotten', 'lappland',
  ];
  const links = [ // read off a picture, see sweden.js
    'skane-blekinge', 'skane-smaland', 'skane-halland', 'blekinge-smaland',
    'smaland-halland', 'smaland-vastergotland', 'smaland-ostergotland', 'halland-vastergotland',
    'bohuslan-dalsland', 'bohuslan-vastergotland', 'dalsland-vastergotland', 'dalsland-varmland',
    'vastergotland-narke', 'vastergotland-varmland', 'ostergotland-narke', 'ostergotland-sodermanland',
    'narke-varmland', 'narke-sodermanland', 'narke-vastmanland', 'varmland-vastmanland',
    'varmland-dalarna', 'sodermanland-uppland', 'sodermanland-vastmanland', 'uppland-vastmanland',
    'uppland-gastrikland', 'vastmanland-dalarna', 'dalarna-gastrikland', 'dalarna-halsingland',
    'dalarna-harjedalen', 'gastrikland-halsingland', 'halsingland-harjedalen', 'halsingland-medelpad',
    'harjedalen-jamtland', 'harjedalen-medelpad', 'jamtland-medelpad', 'jamtland-angermanland',
    'jamtland-lappland', 'medelpad-angermanland', 'angermanland-vasterbotten', 'angermanland-lappland',
    'vasterbotten-norrbotten', 'vasterbotten-lappland', 'norrbotten-lappland',
    'oland-smaland', 'gotland-oland', 'gotland-smaland', // over the sea
  ];
  // The emblems: what Swedish Wikipedia says, word for word (docs/research-emblems.md, 29 Dec 2026). It points the way but proves nothing: until somebody has
  // checked the National Archives' register, each stays open and its drawing keeps the stamp. Härjedalen: the text valid 1935-2013. The others: today's text;
  // what differed in 1950 (Östergötland and Ångermanland without coloured claws and fins, Jämtland's own wording of 1935) is in the research file.
  const blazons = {
    skane: ['Skånes_landskapsvapen', 'I fält av guld ett rött, avslitet griphuvud med blå krona och med blå beväring, därest dylik skall komma till användning.'],
    blekinge: ['Blekinges_landskapsvapen', 'I blått fält en ek med tre kronor uppträdda på stammen, allt i guld.'],
    halland: ['Hallands_landskapsvapen', 'I blått fält ett upprest lejon av silver med röd beväring, därest dylik skall komma till användning.'],
    smaland: ['Smålands_landskapsvapen', 'I gyllene fält ett rött lejon med blå beväring och hållande i tassarna ett uppåtvänt rött armborst med pilspets av silver samt båge och strängar svarta.'],
    oland: ['Ölands_landskapsvapen', 'I blått fält en gående hjort av guld med rött halsband och röd beväring.'],
    gotland: ['Gotlands_landskapsvapen', 'I blått fält en stående vädur av silver med beväring av guld, bärande på en korsprydd stång av guld ett rött baner med bård och fem flikar av guld.'],
    vastergotland: ['Västergötlands_landskapsvapen', 'I av svart och guld ginstyckat fält ett lejon av motsatta tinkturer med röd beväring, därest dylik skall komma till användning, i övre vänstra och i nedre hörnet av fältets svarta del åtföljt av en stjärna av silver.'],
    ostergotland: ['Östergötlands_landskapsvapen', 'I rött fält en gyllene grip med drakvinge och draksvans samt med blå draktunga och beväring, i vart av sköldens hörn åtföljd av en ros av silver.'],
    bohuslan: ['Bohusläns_landskapsvapen', 'I fält av silver en krenelerad röd fästning, försedd med ett krenelerat rött torn och två portar av guld med svarta gångjärn och lås samt åtföljd till höger av ett blått svärd och till vänster av ett mot fästningen upprest blått lejon med tunga, tänder och klor av guld.'],
    dalsland: ['Dalslands_landskapsvapen', 'I fält av silver en gående röd tjur med beväpning av guld, därest dylik skall komma till användning'],
    sodermanland: ['Södermanlands_landskapsvapen', 'I fält av guld en upprest svart grip med röd beväring.'],
    narke: ['Närkes_landskapsvapen', 'I rött fält två korslagda pilar av guld med spetsar av silver, i varje vinkel åtföljda av en ros av silver.'],
    uppland: ['Upplands_landskapsvapen', 'I rött fält ett riksäpple av guld.'],
    vastmanland: ['Västmanlands_landskapsvapen', 'I fält av silver ett blått, uppskjutande treberg med tre röda lågor.'],
    varmland: ['Värmlands_landskapsvapen', 'I fält av silver en blå örn med röd beväring.'],
    dalarna: ['Dalarnas_landskapsvapen', 'I blått fält två korslagda dalpilar av guld med silverspetsar och mellan dessa en öppen krona av först nämnda metall.'],
    gastrikland: ['Gästriklands_landskapsvapen', 'I ett med blå kulor bestrött fält av silver en röd älg med gyllene beväring.'],
    halsingland: ['Hälsinglands_landskapsvapen', 'I svart fält en gyllene bock med röd beväring.'],
    harjedalen: ['Härjedalens_landskapsvapen', 'I fält av silver en framifrån sedd svart räckhammare med röd skaftända, åtföljd till höger av en svart smidestång och till vänster av två stolpvis ordnade och ställda svarta smideshammare med röda skaft, den övre störtad.'],
    medelpad: ['Medelpads_landskapsvapen', 'Medelst vågskuror fyra gånger delat av blått, silver, rött, silver och blått.'],
    jamtland: ['Jämtlands_landskapsvapen', 'I blått fält en gående älg av silver med en lyftande falk på ryggen och i posten åtföljd av en vänstervänd, upprest hund, båda av guld.'],
    angermanland: ['Ångermanlands_landskapsvapen', 'I blått fält tre bjälkvis ställda laxar av silver över varandra, den mellersta vänstervänd, samtliga med röd beväring.'],
    vasterbotten: ['Västerbottens_landskapsvapen', 'I med sexuddiga stjärnor av guld bestrött blått fält en springande ren av silver med röd beväring.'],
    norrbotten: ['Norrbottens_landskapsvapen', 'Åtta gånger medelst vågskuror av blått och guld styckat fält med en blå vänstersnedstam.'],
    lappland: ['Lapplands_landskapsvapen_(Sverige)', 'I fält av silver en stående röd vildman med grön björklövskrans på huvudet och kring länderna, hållande i höger hand en på axeln vilande klubba av guld.'],
  };
  const emblem = id => ({ ...open('emblem-' + id, '1950', 'emblem'), writer: 'Penny', sources: [{ title: 'Swedish Wikipedia: ' + blazons[id][0].replace(/_/g, ' '), url: 'https://sv.wikipedia.org/wiki/' + encodeURI(blazons[id][0]), quote: blazons[id][1], lead: true }] });
  // People on 31 December 1950: the census, part I, table 8, printed page 153. Read by Dex, read again by Bea; the 25 rows add up to the printed 7 044 039.
  const census = 'https://share.scb.se/ov9993/data/historisk%20statistik//SOS%201911-/Folk-%20och%20bostadsr%C3%A4kningarna/Folkr%C3%A4kningen%201910-1960/Folkr%C3%A4kningen%201950%20(SOS)/Folkrakningen-1950_1.pdf';
  const count = id => ({ ...open('people-1950-' + id, '1950-12-31', 'number'), text: 'People on 31 December 1950: ' + R.census1950[id], writer: 'Dex', checked: { by: 'Bea', on: '2026-12-29' },
    sources: [{ title: 'Statistics Sweden, Folkräkningen den 31 december 1950, part I, table 8, page 153', url: census, quote: 'Areal, folkmängd och folkmängdstäthet i landskapen den 31 december 1950: ' + R.census1950[id], primary: true, official: true }] });
  // The names: the census, and one line each from the Riksdag's own papers where the word means the landskap (docs/research-landskap.md). Read by Dex and Penny,
  // read again by Bea. Norrbotten stays open: no line was found that can only mean the landskap and not the county.
  const said = {
    skane: ['ec301b1', 'the budget bill of 1951', 'sydvästra Skåne'],
    smaland: ['e99p34', 'paper e99p34', 'landskapet Småland'],
    oland: ['e910ju10', 'paper e910ju10', 'landskapet Öland'],
    gotland: ['ec301b1', 'the budget bill of 1951', 'jämväl på Gotland'],
    ostergotland: ['ec301b1', 'the budget bill of 1951', 'Smalspåriga järnvägar i östra Småland och Östergötland'],
    dalsland: ['eb9o24', 'paper eb9o24', 'delar av landskapet Dalsland'],
    bohuslan: ['ec301b1', 'the budget bill of 1951', 'inomskärsfarleden i Bohuslän'],
    uppland: ['ea9o17', 'paper ea9o17', 'landskapet Uppland'],
    narke: ['ed2o366', 'paper ed2o366', 'Bygderna i södra Närke'],
    dalarna: ['ec301b1', 'the budget bill of 1951', 'odlingsvägar i Norrland och Dalarna'],
    gastrikland: ['ed2o627', 'paper ed2o627', 'inom Norrland utom Gästrikland'],
    harjedalen: ['ea2o337', 'paper ea2o337', 'inom Lappland och Härjedalen'],
    lappland: ['ea2o337', 'paper ea2o337', 'inom Lappland och Härjedalen'],
    jamtland: ['ec301b1', 'the budget bill of 1951', 'angränsande delar av Jämtland'],
    sodermanland: ['eg9p32', 'Second Chamber, 17 December 1955', 'En jämförelse mellan jordbrukarnas inkomst i Skåne och i Södermanland visar'],
    vastmanland: ['ee9c21', 'First Chamber, 20 May 1953', 'också i norra Västmanland, på gränsen mot Uppland, ett stort område'],
    halland: ['ee9o11', 'Second Chamber, 25 March 1953', 'både i Halland och i Västergötland'],
    vastergotland: ['ee9o11', 'Second Chamber, 25 March 1953', 'både i Halland och i Västergötland'],
    blekinge: ['eh9o18', 'Second Chamber, 15 May 1956', 'både i Skåne och i Blekinge'],
    varmland: ['eh9d29', 'First Chamber, 13 November 1956', 'kommunikationerna i norra Värmland'],
    vasterbotten: ['e640rber', 'a report to the Riksdag of 1945', 'De sakkunniga ha vidare bedrivit studier i Skåne, Östergötland, Närke, Medelpad, Ångermanland och Västerbotten.'],
    medelpad: ['ef9o12', 'Second Chamber, 31 March 1954', 'landsbygdspolisen i Medelpad var placerad i 15 lönegraden medan polisen på landsbygden söder därom, alltså i Hälsingland, befann sig i 14 och polisen i Ångermanland alltså norr om Medelpad'],
    halsingland: ['ef9o12', 'Second Chamber, 31 March 1954', 'landsbygdspolisen i Medelpad var placerad i 15 lönegraden medan polisen på landsbygden söder därom, alltså i Hälsingland, befann sig i 14 och polisen i Ångermanland alltså norr om Medelpad'],
    angermanland: ['ef9o12', 'Second Chamber, 31 March 1954', 'landsbygdspolisen i Medelpad var placerad i 15 lönegraden medan polisen på landsbygden söder därom, alltså i Hälsingland, befann sig i 14 och polisen i Ångermanland alltså norr om Medelpad'],
  };
  const name = id => !said[id] ? open('name-' + id, '1950', 'name') : { ...open('name-' + id, '1950', 'name'), text: 'The name of the landskap', writer: 'Dex and Penny', checked: { by: 'Bea', on: '2026-12-29' },
    sources: [{ title: 'Statistics Sweden, Folkräkningen den 31 december 1950, part I, table 8, page 153', url: census, quote: 'Areal, folkmängd och folkmängdstäthet i landskapen den 31 december 1950', primary: true },
      { title: 'The Riksdag: ' + said[id][1], url: 'https://data.riksdagen.se/dokument/' + said[id][0] + '.text', quote: said[id][2], primary: true }] };
  return [
    open('era-start', '1950', 'era'),
    open('era-end', '1976', 'era'),
    ...areas.map(name),
    ...areas.map(count),
    ...areas.map(id => open('mix-1950-' + id, '1950', 'number')), // how many of each kind of work, children and old: until then all start alike
    ...areas.map(id => open('border-' + id, '1950', 'border')),
    ...areas.map(emblem), // what was valid in 1950; the pack's since says from when
    ...links.map(id => open('link-' + id, '1950', 'border')),
    open('around-1950', '1950', 'border'),
    open('all-changes-1950-1976', '1950', 'change'),
    open('merge-1968', '1968-01-01', 'change'),
  ];
})();
