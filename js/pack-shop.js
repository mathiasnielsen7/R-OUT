// R-OUT pakkeguide: købsforslag til hver ting.
// Links går til en søgning på Amazon, så de virker, selv om en model bliver udskiftet.
// Når R-OUT er optaget i Amazons partnerprogram, sættes partner-ID'et i TAG (fx 'rout-21'),
// og så markeres linkene automatisk som "Reklamelink" (påkrævet efter markedsføringsloven).
export const SHOP = { store: 'www.google.com', storeName: 'Søg', TAG: '' }; // Amazon kunne ikke kontrolleres automatisk, så linkene er en almindelig søgning

export function shopUrl(q) {
  if (SHOP.TAG) { const u = new URL('https://www.amazon.de/s'); u.searchParams.set('k', q); u.searchParams.set('tag', SHOP.TAG); return u.toString(); }
  const u = new URL('https://www.google.com/search'); u.searchParams.set('q', `${q} køb`); return u.toString();
}

// [navn, kort note, søgeord (valgfrit – ellers bruges navnet)]
export const SUGGEST = {
  tent: [['MSR Hubba Hubba 2', 'Fritstående klassiker, 2 indgange'], ['Nordisk Telemark 2.2 LW', 'Dansk ultralet tunneltelt'], ['Big Agnes Copper Spur HV UL2', 'Meget let og rummeligt'], ['Vaude Hogan SUL 2P', 'Let og stabilt i blæst'], ['Naturehike Cloud Up 2', 'Budgetvalget']],
  bag: [['Sea to Summit Spark', 'Dun, ultralet'], ['Mountain Equipment Helium 400', 'Varm dunpose til forår og efterår'], ['Rab Ascent 500', 'Ekstra varm dun'], ['Snugpak Softie Elite 3', 'Syntetisk – tåler fugt'], ['Vaude Sioux 800', 'Billig syntetisk pose']],
  mat: [['Therm-a-Rest RidgeRest SOLite', 'Rullet skum, uopslideligt'], ['Therm-a-Rest Z Lite Sol', 'Foldes som en harmonika'], ['Exped FlexMat Plus', 'Tykt og komfortabelt skum'], ['Nemo Switchback', 'Foldbart skum med god isolering']],
  airmat: [['Therm-a-Rest NeoAir XLite NXT', 'Let og varmt'], ['Sea to Summit Ether Light XT', 'Tykt og stille'], ['Nemo Tensor', 'Behagelig og varm'], ['Exped Ultra 3R', 'Let til tre årstider'], ['Klymit Static V', 'Budgetvalget']],
  pillow: [['Sea to Summit Aeros Premium Pillow', 'Oppustelig og blød'], ['Nemo Fillo Elite', 'Ultralet'], ['Therm-a-Rest Compressible Pillow', 'Skumfyld – ingen luft at puste'], ['Exped AirPillow UL', 'Vejer næsten ingenting']],
  liner: [['Sea to Summit Silk Liner', 'Silke – let og lille'], ['Sea to Summit Reactor Liner', 'Giver ekstra varme'], ['Cocoon Silk MummyLiner', 'Mumieform i silke']],
  stove: [['MSR PocketRocket 2', 'Lille, robust og pålidelig'], ['Soto WindMaster', 'God i blæst'], ['Jetboil Flash', 'Koger vand meget hurtigt'], ['Primus Lite Plus', 'Alt-i-et med gryde'], ['BRS-3000T', 'Ultralet budgetbrænder'], ['Gaspatron 230 g', 'Kan ikke flyves med – køb i Skotland', 'gas kartusche 230g schraubventil']],
  pot: [['Toaks Titanium 750 ml', 'Let titangryde'], ['MSR Titan Kettle', 'Gryde og kedel i ét'], ['Sea to Summit Alpha Pot', 'Gryde med god hældetud'], ['Light My Fire Spork', 'Ske og gaffel i ét'], ['Snow Peak Titanium Spork', 'Holder evigt']],
  food: [['Real Turmat', 'Norsk frysetørret mad'], ['Adventure Food', 'Stort udvalg, også vegetar'], ['Mountain House', 'Klassisk frysetørret'], ['Expedition Foods 800 kcal', 'Mange kalorier pr. pose']],
  filter: [['Sawyer Squeeze', 'Holder i årevis'], ['Katadyn BeFree', 'Hurtigt flow, sammenfoldelig flaske'], ['LifeStraw Peak Squeeze', 'Robust og enkelt'], ['Grayl GeoPress', 'Renser også mod virus']],
  lunch: [['Sistema To Go madkasse', 'Tæt og let'], ['Stasher genanvendelig pose', 'Fylder intet, når den er tom'], ['Light My Fire Lunchkit', 'Madkasse med bestik']],
  snacks: [['Kendal Mint Cake', 'Britisk vandreklassiker'], ['Clif Bar', 'Mættende energibar'], ['Trek Protein Flapjack', 'Havre og protein'], ['Trail mix nødder og rosiner', 'Studenterhavre til lommen', 'trail mix nüsse']],
  bottle1: [['Nalgene Wide Mouth 1 l', 'Uopslidelig, tåler kogende vand'], ['Platypus SoftBottle 1 l', 'Kan rulles sammen'], ['SIGG Traveller 1 l', 'Aluminium, let'], ['Katadyn BeFree 1 l', 'Flaske med indbygget filter']],
  bladder: [['Platypus Big Zip EVO 2 l', 'Let at fylde og rengøre'], ['Osprey Hydraulics 2,5 l', 'Stiv ryg, nem at putte i'], ['CamelBak Crux 2 l', 'Stor slange og ventil'], ['Source Widepac 2 l', 'Smager ikke af plast']],
  jacket: [['Rab Downpour Eco', 'Let og pakbar'], ['Berghaus Paclite 2.0', 'Gore-Tex, meget let'], ['Patagonia Torrentshell 3L', 'Holdbar treslags'], ['Marmot PreCip Eco', 'Godt budgetvalg'], ['Mountain Equipment Odyssey', 'Robust til skotsk vejr']],
  rainpants: [['Rab Downpour Eco Pants', 'Lette regnbukser'], ['Berghaus Paclite Pant', 'Gore-Tex'], ['Marmot PreCip Eco Full Zip Pant', 'Lynlås hele vejen – kan tages på med støvler'], ['Patagonia Torrentshell 3L Pants', 'Holdbare']],
  cover: [['Osprey Raincover', 'Passer til de fleste rygsække'], ['Deuter Rain Cover II', 'Til 30–50 l'], ['Sea to Summit Pack Liner', 'Vandtæt pose indeni – det sikreste'], ['Exped Pack Liner', 'Robust inderpose']],
  fleece: [['Patagonia R1 Pullover', 'Varm og åndbar'], ['The North Face 100 Glacier', 'Klassisk fleece'], ['Montane Protium', 'Let og strækbar'], ['Columbia Fast Trek II', 'Budgetvalget']],
  puffy: [['Rab Microlight Alpine', 'Dun, tåler lidt fugt'], ['Patagonia Nano Puff', 'Syntetisk – varm selv når våd'], ['Montbell Superior Down', 'Meget let dun'], ['Arc\'teryx Cerium', 'Let og varm']],
  hat: [['Smartwool Merino hue', 'Varm uden at klø'], ['Buff Merino Lightweight', 'Hue og halsedisse i ét'], ['Sealskinz vandtætte handsker', 'Til skotsk regn'], ['Rab Power Stretch handsker', 'Tynde og varme']],
  sun: [['Outdoor Research Helios Sun Hat', 'Bred skygge, let'], ['Sunday Afternoons Adventure Hat', 'Nakkeskærm'], ['Julbo solbriller', 'Til lys og sne', 'julbo sonnenbrille wandern'], ['Polaroid polariserede solbriller', 'Billigt og godt']],
  spare: [['Darn Tough Hiker Micro Crew', 'Livstidsgaranti'], ['Smartwool Hike Light Crew', 'Merino – lugter ikke'], ['Icebreaker Anatomica boxers', 'Merino-undertøj'], ['Icebreaker Tech Lite T-shirt', 'Kan bruges flere dage']],
  camp: [['Icebreaker 200 Oasis', 'Merino-sæt til aften og nat'], ['Smartwool Classic Thermal', 'Varmt basislag'], ['Helly Hansen Lifa', 'Budgetvalget']],
  sandals: [['Crocs Classic', 'Lette lejrsko'], ['Teva Hurricane XLT2', 'Også til at vade over vand'], ['Xero Shoes Z-Trail', 'Meget lette'], ['Birkenstock Arizona EVA', 'Vejer næsten ingenting']],
  gaiters: [['Outdoor Research Rocky Mountain High Gaiters', 'Mod mudder og våd lyng'], ['Sea to Summit Quagmire eVent', 'Vandtætte og høje'], ['Rab Latok Gaiter', 'Robuste']],
  spikes: [['Kahtoola MICROspikes', 'Standarden til is på stier'], ['Snowline Chainsen Pro', 'Let alternativ'], ['Hillsound Trail Crampon', 'Godt greb']],
  firstaid: [['Lifesystems Mountain Leader First Aid Kit', 'Komplet til fjeldet'], ['Adventure Medical Kits Ultralight .7', 'Let og lille'], ['Compeed vabelplaster', 'Det vigtigste på en vandretur'], ['Lifesystems Trek First Aid Kit', 'Godt basissæt']],
  lamp: [['Petzl Actik Core', 'Genopladelig, 600 lumen'], ['Black Diamond Spot 400', 'Vandtæt og robust'], ['Nitecore NU25', 'Ultralet'], ['Petzl Tikkina', 'Budgetvalget'], ['Ledlenser MH5', 'Kraftig og fokuserbar']],
  map: [['Harvey West Highland Way kort', 'Vandfast kort over hele ruten', 'harvey west highland way map'], ['Cicerone West Highland Way guidebog', 'Etaper, overnatning og kort'], ['Silva Ranger kompas', 'Klassisk kompas med spejl'], ['Silva Expedition 4', 'Præcist sigtekompas'], ['Suunto MC-2', 'Spejlkompas']],
  money: [['Sea to Summit TPU Guide Zip Pouch', 'Vandtæt pose til papirer'], ['Lifeventure RFID pung', 'Let rejsepung'], ['Loksak vandtætte poser', 'Genlukkelige og tætte', 'aloksak']],
  midge: [['Smidge Insect Repellent', 'Skotternes eget middel mod knot'], ['Lifesystems Midge & Mosquito Head Net', 'Myggenet over hatten'], ['Sea to Summit Head Net', 'Behandlet mod insekter'], ['Jungle Formula Maximum', 'Stærkt middel']],
  sunscreen: [['Riemann P20 SPF 50', 'Holder hele dagen'], ['La Roche-Posay Anthelios SPF 50', 'Til sart hud'], ['Blistex læbepomade SPF 30', 'Mod sprukne læber i vind']],
  phone: [['Vandtæt telefonpose', 'Til regn og vadesteder', 'wasserdichte handyhülle'], ['OtterBox Defender', 'Robust cover'], ['Telefonholder til skulderrem', 'Telefonen lige ved hånden', 'rucksack handyhalterung schultergurt']],
  power: [['Anker PowerCore 10000', 'Lille og pålidelig'], ['Nitecore NB10000', 'Ultralet'], ['Anker Nano Power Bank 10000', 'Indbygget kabel'], ['Kort USB-C-kabel', 'Spar vægt og plads', 'usb c kabel kurz']],
  toilet: [['Sea to Summit Hanging Toiletry Bag', 'Kan hænges op'], ['Lifeventure Wash Holdall', 'Let toilettaske'], ['Humble Brush tandbørste', 'Bambus'], ['Dr. Bronner\'s sæbe', 'Til krop, opvask og tøj']],
  towel: [['Sea to Summit DryLite Towel', 'Tørrer hurtigt'], ['Lifeventure SoftFibre', 'Blødt mikrofiber'], ['PackTowl Personal', 'Let og kompakt']],
  trowel: [['The Deuce of Spades', 'Ultralet spade'], ['Sea to Summit Pocket Trowel', 'Robust'], ['Biologisk nedbrydeligt toiletpapir', 'Til naturen', 'biologisch abbaubares toilettenpapier outdoor']],
  sitpad: [['Therm-a-Rest Z Seat', 'Foldbart skumsiddeunderlag'], ['Nemo Chipper', 'Let og varmt'], ['Exped Sit Pad', 'Lille og let']]
};
SUGGEST.bottle2 = SUGGEST.bottle1;
