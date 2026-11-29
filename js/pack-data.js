// R-OUT pakkeguide: rygsæktyper, zoner, udstyr og påklædningsråd.
// Principperne bygger på de gængse pakkeguides (REI, MSR, MEC m.fl.):
// tungt og tæt tæt på ryggen i skulderbladshøjde, stort og let i bunden,
// det du skal bruge på dagen øverst og i yderlommerne, kun lette ting udenpå.

export const STAYS = [
  { id: 'tent', name: 'Telt hele vejen', short: 'Telt' },
  { id: 'mixed', name: 'Telt og vandrerhjem', short: 'Blandet' },
  { id: 'hut', name: 'Vandrerhjem / hytter', short: 'Hytter' },
  { id: 'hotel', name: 'Hotel / B&B', short: 'Hotel' },
  { id: 'baggage', name: 'Hotel + bagagetransport', short: 'Bagage sendes' }
];
export const SEASONS = [
  { id: 'spring', name: 'Forår', months: 'mar–maj' },
  { id: 'summer', name: 'Sommer', months: 'jun–aug' },
  { id: 'autumn', name: 'Efterår', months: 'sep–nov' },
  { id: 'winter', name: 'Vinter', months: 'dec–feb' }
];
export const WEATHER = [
  { id: 'rain', name: 'Regn og blæst' },
  { id: 'cold', name: 'Frost og sne' },
  { id: 'warm', name: 'Varmt og sol' },
  { id: 'midges', name: 'Knot (midges)' }
];

// Rygsæk: mål i meter (bredde, højde, dybde). Zoner som brøkdele af hovedrummet
// (x 0..1 venstre-højre, y 0..1 bund-top, z 0..1 ryg-front) eller som faste kasser udenpå.
export const PACKS = {
  trek: {
    name: 'Trekkingrygsæk', sub: '55–70 liter · låg, soveposerum, hoftebælte', W: 0.33, H: 0.68, D: 0.26, empty: 1900, lid: true, color: '#2463b0',
    zones: { bottom: { y: [0, 0.29] }, core: { y: [0.29, 0.74], z: [0, 0.5] }, mid: { y: [0.29, 0.74], z: [0.5, 1] }, top: { y: [0.74, 1] }, sleeve: { y: [0.48, 0.96], z: [0, 0.13], x: [0.18, 0.82] } },
    ext: ['lid', 'front', 'side', 'hip', 'shoulder', 'outside']
  },
  light: {
    name: 'Let rygsæk', sub: '40–50 liter · rulletop, stor netlomme, let ramme', W: 0.3, H: 0.62, D: 0.22, empty: 1000, lid: false, color: '#3f8a5a',
    zones: { bottom: { y: [0, 0.27] }, core: { y: [0.27, 0.72], z: [0, 0.55] }, mid: { y: [0.27, 0.72], z: [0.55, 1] }, top: { y: [0.72, 1] }, sleeve: { y: [0.45, 0.95], z: [0, 0.14], x: [0.18, 0.82] } },
    ext: ['front', 'side', 'hip', 'shoulder', 'outside']
  },
  day: {
    name: 'Dagrygsæk', sub: '20–30 liter · lynlåsåbning, toplomme', W: 0.28, H: 0.47, D: 0.17, empty: 650, lid: false, toppocket: true, color: '#c8442e',
    zones: { bottom: { y: [0, 0.34] }, core: { y: [0.34, 0.8], z: [0, 0.55] }, mid: { y: [0.34, 0.8], z: [0.55, 1] }, top: { y: [0.8, 1] }, sleeve: { y: [0.45, 0.95], z: [0, 0.16], x: [0.18, 0.82] } },
    ext: ['lid', 'side', 'hip', 'outside']
  }
};

export const ZONES = {
  lid: { name: 'Låg', dayName: 'Toplomme', access: 3, desc: 'Hurtig adgang uden at åbne hovedrummet: førstehjælp, pandelampe, kort, myggenet, regnjakke.' },
  top: { name: 'Øverst', access: 2, desc: 'Det du skal bruge i løbet af dagen: ekstra varmt lag, frokost, toilettaske. Hold det let, så rygsækken ikke bliver toptung.' },
  core: { name: 'Midt ved ryggen', access: 0, desc: 'Kraftcentret. De tungeste og tætteste ting (mad, køkken, telt) helt ind mod ryggen i skulderbladshøjde. Så trækker vægten nedad i stedet for bagud.' },
  mid: { name: 'Midt, ude foran', access: 1, desc: 'Mellemtunge og bløde ting, der fylder hullerne og holder det tunge på plads.' },
  bottom: { name: 'Bund', access: 0, desc: 'Store, lette ting, du først skal bruge om aftenen: sovepose, sovetøj, liggeunderlag. Bunden virker også som støddæmper.' },
  sleeve: { name: 'Vandreservoir', access: 1, desc: 'Lommen langs ryglisten. Vand er tungt, så det skal sidde tæt på ryggen.' },
  front: { name: 'Frontlomme', access: 2, desc: 'Til vådt og hurtigt: regntøj, et vådt telt om morgenen, toiletpose. Ikke til tunge ting – de vipper rygsækken bagover.' },
  side: { name: 'Sidelommer', access: 3, desc: 'Vandflasker, som du kan nå uden at tage rygsækken af. Fordel vægten ligeligt i begge sider.' },
  hip: { name: 'Hoftebæltelommer', access: 3, desc: 'Det du bruger hele tiden: snacks, telefon, solcreme, myggenet.' },
  shoulder: { name: 'Skulderremslomme', access: 3, desc: 'Telefonen lige ved hånden – til R-OUT, kort og fotos.' },
  outside: { name: 'Udvendigt', access: 1, desc: 'Kun lette ting, der tåler vejr og grene: skumunderlag, sandaler. Tungt udenpå får rygsækken til at svaje.' }
};

export const CATS = {
  sleep: { name: 'Søvn', color: '#7aa6d6' },
  shelter: { name: 'Ly', color: '#8fd18a' },
  kitchen: { name: 'Køkken', color: '#e8a25a' },
  food: { name: 'Mad', color: '#f2dc5d' },
  water: { name: 'Vand', color: '#55d6f5' },
  clothes: { name: 'Tøj', color: '#c59bd6' },
  rain: { name: 'Regntøj', color: '#4fb3a0' },
  safety: { name: 'Sikkerhed og navigation', color: '#ef6b62' },
  tech: { name: 'Elektronik', color: '#b9c6cf' },
  hygiene: { name: 'Hygiejne', color: '#f0c3a0' },
  misc: { name: 'Andet', color: '#d9d0b8' }
};

const camp = (s) => s.stay === 'tent' || s.stay === 'mixed';
const bed = (s) => camp(s) || s.stay === 'hut';
const coldish = (s) => s.season !== 'summer' || s.wx.has('cold');
const lug = (s) => s.stay === 'baggage';

// use(s): 'on' (med som standard), 'off' (kan slås til), 'bag' (ligger i kufferten ved bagagetransport), null (ikke relevant)
// L = rumfang i liter, g = vægt i gram, shape: box | cyl (liggende) | bottle (stående)
export const ITEMS = [
  // ly og søvn
  { id: 'tent', n: 'Telt (1–2 personer)', c: 'shelter', g: 1500, L: 4, shape: 'cyl', z: ['core', 'mid', 'outside'], use: (s) => camp(s) ? 'on' : null,
    why: 'Tungt og kompakt: midt i rygsækken tæt på ryggen. Stangposen kan stå lodret langs siden. Er teltet vådt om morgenen, så læg det i frontlommen eller en pose udenpå, så resten forbliver tørt.' },
  { id: 'bag', n: 'Sovepose', c: 'sleep', g: (s) => (s.season === 'winter' || s.wx.has('cold') ? 1500 : s.season === 'summer' ? 800 : 1100), L: (s) => (s.season === 'winter' || s.wx.has('cold') ? 10 : 7), shape: 'cyl', z: ['bottom', 'mid'],
    use: (s) => camp(s) ? 'on' : null, why: 'Stor og let, og du skal først bruge den om aftenen. I bunden danner den et blødt fundament, som det tunge kan hvile på. Pak den i en vandtæt pose.' },
  { id: 'mat', n: 'Liggeunderlag (skum)', c: 'sleep', g: 400, L: 9, shape: 'cyl', z: ['outside', 'bottom'], use: (s) => camp(s) ? 'on' : null,
    why: 'Et rullet skumunderlag er for stort til at være inde i rygsækken. Det spændes fast under bunden med to remme, hvor det er let og ikke vipper rygsækken. Det tåler regn og grene, så det gør ikke noget, at det sidder udenpå.' },
  { id: 'airmat', n: 'Liggeunderlag (oppusteligt)', c: 'sleep', g: 480, L: 1.5, shape: 'cyl', z: ['bottom', 'mid', 'core'], use: (s) => camp(s) ? 'off' : null,
    why: 'Pakket sammen fylder det lidt, så det kan ligge i bunden ved soveposen. Hold det inde i rygsækken – et hul ødelægger natten.' },
  { id: 'pillow', n: 'Hovedpude', c: 'sleep', g: 80, L: 0.6, shape: 'box', z: ['bottom', 'mid'], use: (s) => camp(s) ? 'off' : null, why: 'Let – fyld i bunden.' },
  { id: 'liner', n: 'Lagenpose', c: 'sleep', g: 160, L: 0.6, shape: 'box', z: ['bottom', 'mid'], use: (s) => s.stay === 'hut' ? 'on' : s.stay === 'mixed' ? 'off' : null,
    why: 'Mange vandrerhjem og bunkhouses kræver eller sælger lagen. Let og blødt, så den hører til i bunden.' },
  // køkken og mad
  { id: 'stove', n: 'Brænder og gasdåse', c: 'kitchen', g: 380, L: 1, shape: 'bottle', z: ['core', 'mid'], use: (s) => camp(s) ? 'on' : null,
    why: 'Tungt og tæt: ind mod ryggen. Gasdåsen kan ligge inde i gryden, så den ikke trykker hul i noget.' },
  { id: 'pot', n: 'Gryde, ske og lighter', c: 'kitchen', g: 260, L: 1.2, shape: 'bottle', z: ['core', 'mid'], use: (s) => camp(s) ? 'on' : null, why: 'Midt i rygsækken. Fyld gryden med gas, lighter og tefilter, så der ikke er luft.' },
  { id: 'food', n: 'Mad til 1–2 dage', c: 'food', g: (s) => (s.stay === 'tent' ? 1500 : 800), L: (s) => (s.stay === 'tent' ? 3 : 1.6), shape: 'box', z: ['core', 'top', 'mid'], use: (s) => camp(s) ? 'on' : null,
    why: 'Ofte det tungeste i rygsækken. Helt ind mod ryggen i skulderbladshøjde – så føles vægten mindst.' },
  { id: 'filter', n: 'Vandfilter', c: 'water', g: 90, L: 0.3, shape: 'box', z: ['top', 'lid', 'front'], use: (s) => camp(s) ? 'on' : 'off', why: 'Langs ruten er der masser af bække. Øverst, så du kan fylde op uden at pakke ud.' },
  { id: 'lunch', n: 'Frokost', c: 'food', g: 350, L: 0.8, shape: 'box', z: ['top', 'lid', 'mid'], use: () => 'on', why: 'Øverst, så frokostpausen ikke kræver, at du pakker hele rygsækken ud.' },
  { id: 'snacks', n: 'Snacks og energibarer', c: 'food', g: 300, L: 0.6, shape: 'box', z: ['hip', 'lid', 'top'], use: () => 'on', why: 'Små, hyppige bidder holder energien oppe. I hoftebæltet kan du spise uden at stoppe.' },
  // vand
  { id: 'bottle1', n: 'Vandflaske 1 l', c: 'water', g: 1100, L: 1.1, shape: 'bottle', z: ['side', 'core'], use: () => 'on', why: 'I sidelommen kan du drikke undervejs uden at tage rygsækken af.' },
  { id: 'bottle2', n: 'Ekstra vandflaske 1 l', c: 'water', g: 1100, L: 1.1, shape: 'bottle', z: ['side', 'core'], use: (s) => (s.wx.has('warm') || s.season === 'summer' ? 'on' : 'off'),
    why: 'En i hver side holder rygsækken i balance.' },
  { id: 'bladder', n: 'Vandreservoir 2 l', c: 'water', g: 2150, L: 2.2, shape: 'flat', z: ['sleeve', 'core'], use: (s) => s.pack === 'day' ? null : 'off', why: '2 kg vand skal sidde helt ind mod ryggen – derfor den særlige lomme langs ryglisten.' },
  // tøj
  { id: 'jacket', n: 'Regnjakke', c: 'rain', g: 380, L: 1.2, shape: 'box', z: ['lid', 'front', 'top'], use: () => 'on', why: 'Skal kunne trækkes frem på 30 sekunder, når bygen kommer. Derfor låget eller frontlommen – aldrig dybt nede.' },
  { id: 'rainpants', n: 'Regnbukser', c: 'rain', g: 260, L: 0.8, shape: 'box', z: ['front', 'top', 'lid'], use: (s) => (s.wx.has('rain') || s.season !== 'summer' ? 'on' : 'off'), why: 'Lige så hurtigt fremme som jakken. Frontlommen er oplagt.' },
  { id: 'cover', n: 'Regnslag til rygsækken', c: 'rain', g: 120, L: 0.3, shape: 'box', z: ['lid', 'front', 'hip'], use: (s) => (s.wx.has('rain') ? 'on' : 'off'), why: 'Sidder ofte i sin egen lomme i bunden eller låget. Kombinér med en vandtæt inderpose.' },
  { id: 'fleece', n: 'Fleece / mellemlag', c: 'clothes', g: 350, L: 2, shape: 'box', z: ['top', 'mid'], use: () => 'on', why: 'Første lag, der kommer på i pauserne. Øverst i hovedrummet.' },
  { id: 'puffy', n: 'Dun- eller syntetjakke', c: 'clothes', g: (s) => (s.season === 'winter' || s.wx.has('cold') ? 600 : 380), L: (s) => (s.season === 'winter' || s.wx.has('cold') ? 4 : 2.5), shape: 'box', z: ['top', 'mid'],
    use: (s) => (coldish(s) ? 'on' : 'off'), why: 'Fylder meget, vejer lidt. Øverst, så den hurtigt kommer på, når du stopper og bliver kold.' },
  { id: 'hat', n: 'Hue og handsker', c: 'clothes', g: 110, L: 0.4, shape: 'box', z: ['lid', 'top', 'hip'], use: (s) => (coldish(s) ? 'on' : 'off'), why: 'Små og ofte brugt – i låget.' },
  { id: 'sun', n: 'Solhat og solbriller', c: 'clothes', g: 120, L: 0.4, shape: 'box', z: ['lid', 'hip', 'top'], use: (s) => (s.season === 'summer' || s.wx.has('warm') ? 'on' : 'off'), why: 'Lige ved hånden, når skyerne letter.' },
  { id: 'spare', n: 'Skiftetøj (sokker, undertøj, t-shirt)', c: 'clothes', g: 500, L: 3, shape: 'box', z: ['bottom', 'mid'], use: (s) => (lug(s) ? 'bag' : 'on'), why: 'Bruges først om aftenen. Pak det i en tørpose i bunden eller fyld hullerne ud med det.' },
  { id: 'camp', n: 'Aften- og sovetøj', c: 'clothes', g: 350, L: 2.5, shape: 'box', z: ['bottom', 'mid'], use: (s) => (lug(s) ? 'bag' : bed(s) ? 'on' : 'off'), why: 'Hold det tørt i bunden – det skal varme dig, når alt andet er vådt.' },
  { id: 'sandals', n: 'Lejrsko / sandaler', c: 'clothes', g: 300, L: 2, shape: 'box', z: ['outside', 'front'], use: (s) => (lug(s) ? 'bag' : camp(s) ? 'off' : null), why: 'Lette og uformelige – kan spændes udenpå eller i frontlommen.' },
  { id: 'gaiters', n: 'Gamacher', c: 'clothes', g: 200, L: 0.6, shape: 'box', z: ['front', 'top'], use: (s) => (s.wx.has('rain') || s.season === 'winter' ? 'off' : null), why: 'Mudrede stier efter regn. Frontlommen.' },
  { id: 'spikes', n: 'Isbrodder', c: 'safety', g: 350, L: 0.6, shape: 'box', z: ['front', 'top'], use: (s) => (s.season === 'winter' || s.wx.has('cold') ? 'on' : null), why: 'Til is på passene. Frontlommen, så de ikke stikker hul på noget.' },
  // sikkerhed og navigation
  { id: 'firstaid', n: 'Førstehjælpssæt', c: 'safety', g: 250, L: 0.8, shape: 'box', z: ['lid', 'top'], use: () => 'on', why: 'Altid samme sted, så også dine makkere kan finde det. Låget eller øverst.' },
  { id: 'lamp', n: 'Pandelampe', c: 'safety', g: 90, L: 0.2, shape: 'box', z: ['lid', 'hip', 'top'], use: () => 'on', why: 'Mørket kommer tidligt forår og efterår. Låget.' },
  { id: 'map', n: 'Kort og kompas', c: 'safety', g: 150, L: 0.3, shape: 'box', z: ['lid', 'hip', 'front'], use: () => 'on', why: 'Reserve, hvis telefonen dør. Låget eller hoftebæltet.' },
  { id: 'money', n: 'Pas, kort og kontanter', c: 'misc', g: 100, L: 0.1, shape: 'box', z: ['lid', 'hip'], use: () => 'on', why: 'Vandtæt pose i låget eller hoftebæltet – aldrig udenpå.' },
  { id: 'midge', n: 'Myggenet og knotmiddel', c: 'hygiene', g: 80, L: 0.2, shape: 'box', z: ['hip', 'lid'], use: (s) => (s.wx.has('midges') ? 'on' : (s.season === 'summer' ? 'on' : 'off')), why: 'Skotsk knot (midges) kommer, når vinden lægger sig. Netlet skal kunne komme på med det samme.' },
  { id: 'sunscreen', n: 'Solcreme og læbepomade', c: 'hygiene', g: 100, L: 0.15, shape: 'box', z: ['hip', 'lid'], use: (s) => (s.season === 'summer' || s.wx.has('warm') ? 'on' : 'off'), why: 'Hoftebæltet.' },
  // elektronik og hygiejne
  { id: 'phone', n: 'Telefon (med R-OUT)', c: 'tech', g: 200, L: 0.15, shape: 'box', z: ['shoulder', 'hip', 'lid'], use: () => 'on', why: 'Skulderrem eller hoftebælte, så du kan følge dig selv på kortet uden at stoppe.' },
  { id: 'power', n: 'Powerbank og kabel', c: 'tech', g: 330, L: 0.3, shape: 'box', z: ['top', 'lid'], use: (s) => (lug(s) ? 'off' : 'on'), why: 'Tæt og tung for sin størrelse: øverst ved ryggen, i en vandtæt pose.' },
  { id: 'toilet', n: 'Toilettaske', c: 'hygiene', g: 300, L: 1, shape: 'box', z: ['top', 'mid'], use: (s) => (lug(s) ? 'bag' : 'on'), why: 'Øverst – den skal bruges morgen og aften.' },
  { id: 'towel', n: 'Mikrofiberhåndklæde', c: 'hygiene', g: 150, L: 1, shape: 'box', z: ['mid', 'top', 'bottom'], use: (s) => (lug(s) ? 'bag' : bed(s) ? 'on' : null), why: 'Let fyld midt i rygsækken.' },
  { id: 'trowel', n: 'Toiletpapir, spade og pose', c: 'hygiene', g: 130, L: 0.5, shape: 'box', z: ['front', 'lid', 'top'], use: (s) => (camp(s) ? 'on' : 'off'), why: 'Frontlommen: hurtigt frem og holdt adskilt fra mad.' },
  { id: 'sitpad', n: 'Siddeunderlag', c: 'misc', g: 60, L: 0.8, shape: 'box', z: ['outside', 'front', 'sleeve'], use: () => 'off', why: 'Let og vandtæt – udenpå eller i frontlommen.' }
];

// det der ligger i kufferten ved bagagetransport (vises som liste, ikke i rygsækken)
export const LUGGAGE_EXTRA = ['Opladere', 'Ekstra sko til aftenen', 'Tøjvask (pose og sæbe)', 'Bog eller e-bogslæser', 'Ekstra mad og snacks til de kommende dage'];

export const CLOTHING = {
  base: 'Klæd dig i lag: uld eller syntetisk nærmest kroppen (aldrig bomuld – det bliver koldt, når det er vådt), et varmt mellemlag og en vandtæt, åndbar skal. Tag lag af, før du sveder, og på, før du fryser.',
  spring: 'Forår: ofte 3–13 °C og hyppige byger. Sne på toppene er almindeligt i marts og april. Tag hue, tynde handsker og en let dunjakke med. Fra sidst i maj begynder knotten.',
  summer: 'Sommer: typisk 10–20 °C og lange, lyse aftener, men regn kan komme hver dag. Pak tyndt, men tag stadig fuldt regntøj med. Knotten er værst i juni–august, når det er stille og fugtigt – myggenet er et must.',
  autumn: 'Efterår: 5–14 °C, mere regn og blæst og kortere dage. Pandelampe, varmere mellemlag og hue. Knotten forsvinder i løbet af september.',
  winter: 'Vinter: 0–7 °C, is og sne på passene og kun 7–8 timers dagslys. Mange overnatningssteder holder lukket. Kun for erfarne: varme lag, gamacher, isbrodder og ekstra mad.',
  rain: 'Regn og blæst: vandtæt jakke og bukser, regnslag og en vandtæt inderpose (en kraftig affaldssæk virker også). Pak sovepose og skiftetøj i tørposer.',
  cold: 'Frost: ekstra varmt lag, varme handsker og hue. Sov med gasdåsen og telefonen i soveposen – kulde dræner dem.',
  warm: 'Varme: let, lyst tøj, solhat, solcreme og mere vand. Gå tidligt og hold pause i skyggen midt på dagen.',
  midges: 'Knot: myggenet over hatten, lange ærmer, og et middel med DEET eller picaridin (fx Smidge). Slå lejr, hvor vinden kan komme til.'
};
