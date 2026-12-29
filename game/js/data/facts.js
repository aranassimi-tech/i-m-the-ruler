var R = globalThis.R = globalThis.R || {};
// One record per historical claim (docs/history-rules.md). All are open: nobody has checked them yet.
//   kind: 'name' | 'border' | 'number' | 'change' | 'era' | 'emblem'      date: only as exact as the sources
//   text: our own short line      writer: who wrote it      checked: { by, on }, never the writer
//   sources: at least two, one of them primary: { title, url, quote, primary: true }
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
  return [
    open('era-start', '1950', 'era'),
    open('era-end', '1976', 'era'),
    ...areas.map(id => open('name-' + id, '1950', 'name')),
    ...areas.map(id => open('people-1950-' + id, '1950', 'number')),
    ...areas.map(id => open('mix-1950-' + id, '1950', 'number')), // how many of each kind of work, children and old: until then all start alike
    ...areas.map(id => open('border-' + id, '1950', 'border')),
    ...areas.map(emblem), // what was valid in 1950; the pack's since says from when
    ...links.map(id => open('link-' + id, '1950', 'border')),
    open('around-1950', '1950', 'border'),
    open('all-changes-1950-1976', '1950', 'change'),
    open('merge-1968', '1968-01-01', 'change'),
  ];
})();
