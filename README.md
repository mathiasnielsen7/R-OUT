# R-OUT v3.6.1 – vandrerute-app (West Highland Way og Øhavsstien)

En mobil webapp (PWA), der kan lægges på hjemmeskærmen som en app. Ingen byggetrin: rene HTML/CSS/JS-filer.

## Sådan prøver du den

**Adresse:** https://mathiasnielsen7.github.io/R-OUT/ (opdateres automatisk, når Claude lægger en ny version i repository'et `mathiasnielsen7/R-OUT`).

**På telefon (anbefalet: webadresse).** iPhone kan ikke køre en lokal HTML-fil med JavaScript fra Filer-appen, og GPS kræver https. Derfor:
1. På computeren: åbn https://app.netlify.com/drop og træk hele mappen `r-out` (fra r-out.zip) ind. Du får en adresse som `https://….netlify.app`.
2. Åbn adressen i Safari (iPhone) eller Chrome (Android).
3. Vælg Del → "Føj til hjemmeskærm". Så starter R-OUT i fuld skærm som en app.
4. Første gang spørger appen, om korridorkortet (ca. 100 MB) skal hentes. Gør det på wifi.

**På computer.** Dobbeltklik på `R-OUT.html`, eller brug samme webadresse.

**Android som fil.** Chrome kan ofte åbne `R-OUT.html` direkte, men uden GPS og uden offline-lager.

## Hvad den kan

| Funktion | Hvordan |
|---|---|
| I dag | Første fane: dagens etape med km og højdemeter tilbage, gåtid, ankomsttid eller solnedgang (advarsel hvis du ikke når frem før mørke), vejret ved målet, næste vand/toilet, mad og indkøb, post-hike pub, overnatning ved målet og steder hvor du kan afbryde med bus, tog eller båd. Fanerne er nu I dag, Rute, Steder og Mere. |
| Gør klar til turen | Under Mere: henter app, korridorkort, terræn, satellit- og kortdata langs ruten, steder og fotos, så appen virker uden signal. Markeres "Klar til offline" (kun hvis mindst 95 % blev hentet). |
| Færdigbygget korridorkort | GitHub bygger korridorkortet, steder, fotos og højder én gang (`.github/workflows/build-corridor.yml` + `tools/export-corridor.mjs`) og lægger dem i `pkg/<rute>/`. Telefonen henter dem færdige fra appens egen adresse i stedet for at bygge i 10–15 min. Esri-satellit ligger ikke i repository'et (vilkår) og gemmes kun på din telefon. |
| Kompas | Knap i højre side: kortet drejer med telefonen, og pilen på din position viser, hvor du kigger. iPhone spørger om tilladelse første gang. |
| Ruten på kort | Præcis linje fra OpenStreetMap-relation 16287 er bygget ind i `routes/west-highland-way.js` (`track`). |
| 3D og korridor | MapLibre med 3D-terræn (AWS Terrain Tiles). Satellit i fuld kvalitet overalt; korridoren (50 m på hver side) fremhæves med højdekurver og relief, mens omgivelserne dæmpes. Ruten tilpasses rigtige stier via OSRM (fod) på routing.openstreetmap.de. |
| Hældning | Ruten farves efter stigning (0–3, 3–8, 8–15, >15 %). Højdedata fra Open-Meteo (Copernicus DEM). |
| Vandløb | Floder og bække inden for korridoren hentes fra OSM og tegnes ovenpå. |
| Højdeprofil | Fanen "Højde": træk fingeren hen over profilen, så følger en markør på kortet. |
| Transport og billetter | Foldbart modul i fanen Logistik: billetkøb hos ScotRail, Citylink, Ember, McGill's, McColl's, Shiel Buses og Cruise Loch Lomond med links til app/hjemmeside. Ruteplanlægger, der kun foreslår påstigning hvor bus, tog eller båd rører ruten (standard 500 m, kan ændres), med spring-over-forslag, gåtid efter spring og tjek af bådsæson/ugedag for en valgt dato. |
| Afstikkere | Seværdigheder uden for ruten med vej dertil til fods og med offentlig transport, vist stiplet i lilla på kortet og som chip på etapekortet. Første: vandfaldet i Coe-kløften i Glencoe (56,6642 N, 4,9772 V), ca. 4 km fra ruten ved Altnafeadh. |
| Post-hike pubs | Egen kategori "Pubber" på kortet. Hvert etapekort anbefaler en pub ved målet (verificeret nov. 2026). Når du gennemfører en etape med GPS, foreslår appen puben med "Vis vej". Går du ind på puben (inden for 60 m), får du et pubkort i samlebogen. |
| Logistik | Tog (Glasgow–Milngavie, West Highland Line), Citylink-bus langs A82 og tre færge-/waterbusruter vises på kortet med beskrivelser. |
| Faciliteter | Overnatning, mad, indkøb, toiletter og drikkevand inden for 250 m af ruten (OSM) + 43 kuraterede steder. |
| Attraktioner med billeder | Tryk på et sted: billeder fra Wikimedia Commons (geosøgning) og Wikipedia. |
| GPS-følgning | Positionsknappen. Viser km gået, afstand til næste overnatning/mad/toilet og advarer, hvis du er over 200 m fra ruten. |
| Samlebog (Pokémon GO-element) | Seværdigheder registreres automatisk, når du kommer inden for 150 m. |
| Demo uden GPS | Afspil-knappen går ruten igennem i hurtig gang. |
| Offline | Appen og de kortfliser, du har set, gemmes (op til 4.000 fliser). |
| Planlæg egen rute | Øverst i fanen Rute. Del turen op i egne dage: hvert stykke er enten til fods (km, højdemeter og gåtid regnes ud) eller med offentlig transport, bus, tog, færge eller taxa (evt. "færge eller taxa"). Appen viser, hvor meget af ruten der springes over, og foreslår linjer, der kører mellem to punkter. "Vis" tegner en dag eller hele planen på kortet: gang i lilla, transport stiplet orange. Planer gemmes på telefonen. West Highland Way har et eksempel på 5 dage (Glasgow–Balmaha med offentlig transport, Balmaha–Rowardennan og Rowardennan–Inverarnan til fods, bus til Bridge of Orchy, Bridge of Orchy–Kings House, Kings House–Kinlochleven, bus til Fort William og hjem til Glasgow eller Edinburgh). |
| Startskærm | Vises, når appen åbnes, og via logoet øverst til venstre. Knappen "Del" deler linket til R-OUT. Rutekort med mørk, stemningsfuld fotopanorering, som man også selv kan stryge igennem eller styre langs rutelinjen. To ruter: West Highland Way og Øhavsstien. |
| Pakkeguide | Fra startskærmen eller Mere. Realistisk 3D-rygsæk (three.js) med en 3D-model af hver ting, der kan drejes og zoomes; tryk på en ting for at se den stort. "Åbn" viser rygsækken som en gennemskåret pakketegning, og "Zoner" tilføjer forklaringer med streger. Tyngdepunkt og målområde. Udstyr tilpasses overnatning, årstid, vejr og rygsæktype; tryk på en ting for at se hvorfor den ligger der, og flyt den. Vægt i forhold til kropsvægt, råd om balance og påklædning. |

## Filer

```
index.html               skal og layout
css/app.css              udseende
js/app.js                al logik (kort, korridor, GPS, profil, steder)
routes/west-highland-way.js   rutepakke: etaper, kuraterede steder, transport, færger
routes/oehavsstien.js    rutepakke for Øhavsstien (samme struktur)
pkg/<rute>/              færdigbygget korridorkort, højder, steder, fotos og forsidefotos
tools/osm-track.mjs      henter rutelinjen fra OpenStreetMap og slår stednavne op
tools/snap.mjs           skærmbilleder til kontrol (workflowet "Skærmbilleder")
sw.js, manifest.webmanifest, icon.svg   PWA/offline
```

## Sådan lægges en ny rute ind

1. Find rutens OSM-relationer med workflowet "Rutelinje" (mode `list`), og byg linjen med mode `path` (korteste sti mellem endepunkterne for hver strækning, uden alternativer og sidegrene).
2. Skriv `routes/<id>.js` med samme felter som de to eksisterende ruter, og tilføj filen i index.html, sw.js og listen i js/home.js.
3. Kør "Byg korridorkort" og "Find forsidefotos" med input `route=<id>`. Fotos kan håndplukkes i `pkg/<id>/hero/pick.json` (kør med `sheet=1` for et gennemsynsark).
4. Ruter med bus eller færge mellem strækningerne sætter `jumpKm`: spring i linjen længere end det tæller ikke som gang og tegnes ikke.

## Kendte begrænsninger i v0.1

- Reserveskitsen og koordinaterne for kuraterede steder er tilnærmede (50–300 m). Live OSM-data er præcise.
- Tog-, bus- og færgelinjer er skitser, ikke de præcise spor. Køreplaner linkes, men hentes ikke live.
- Offline-kort gemmes kun for fliser, du allerede har set. Næste skridt: "Download korridoren" før turen.
- Gratis tile-servere (OpenTopoMap, Esri) er fine til test, men en udgivet app bør bruge en betalt eller egen tile-server (fx MapTiler).

## Ændringer
- v3.6.1: Solknap øverst til højre: altid dag (grøn), eller lys efter klokken og vejret. Valget huskes.
- v3.6: Levende natur i 3D. Lys og himmel følger klokken, solens rigtige plads og vejret lige nu (skyer, regn, tåge, stjerner), og sne på toppene beregnes ud fra temperaturen; et andet tidspunkt kan prøves under Kortlag. Søer, hav og bække har bølger, spejling og solglimt. Skovbund med bregner, lyng, græs, sten og stammer (bregnerne skifter farve efter årstid). Træer og vandrer kaster skygge. En vandrer med rygsækken fra pakkeguiden går på stien i gå-visningen "Følg vandreren" og viser din plads med GPS. Bevægelsen holder pause efter 45 sek. uden berøring. Øhavsstien har nu skov-, vand- og stidata (en fejl med delte korridorer gjorde pakken tom). Filer: js/nature3d.js, js/walker3d.js, js/trees3d.js. Kun kortdata kan genbygges med workflowet "Byg korridorkort" og route=<id>:vectors.
- v3.5.1: Træer tones kun væk dér, hvor de dækker selve ruten på skærmen. Uden rute i billedet står skoven hel.
- v3.5: 3D-træer i skoven langs ruten (prøve). Når man er helt tæt på i 3D, står der træer dér, hvor OpenStreetMap har skov i korridoren: fine modeller tæt på, enkle længere væk, højst 1100 ad gangen, og færre hvis telefonen er presset. Stier, vand og huse holdes fri, og træer foran stien tones væk. Ny gå-visning "Mellem træerne". Slås fra under Kortlag. Rettet: kameraet fulgte ikke terrænets højde i gå-visning (fejl i MapLibre 4.7). Filer: js/trees3d.js, trees/ (modeller, CC BY 4.0, se trees/KILDER.md). Øhavsstien har endnu ingen skovdata i sin pakke.
- v3.4: Pakkeguiden pakker nu som i virkeligheden. Hver ting lægges ned, til den hviler på det, der ligger under; bløde ting trykkes sammen og lægger sig ned over de hårde, tunge ting ligger tæt på ryggen, vægten fordeles mellem højre og venstre, og flasker står op i sidelommerne. Nye modeller i rigtige mål: sovepose i kompressionspose, telt, tørposer med rullelukning, foldet tøj, frysetørret mad, gasbrænder, titangryde, madkasse, vandfilter, powerbank, isbrodder, kort og kompas, hue og handsker m.m. Let rygsæk (rulletop) og dagrygsæk (lynlås i bue, toplomme, elastiksnor) er bygget om som trekkingrygsækken. Rådene passer bedre til situationen, og guiden siger til, når rygsækken er for lille. Filer: js/pack-layout.js (pakningen), js/pack-items.js (tingene), js/pack-bags.js (rygsækkene), js/pack-cloth.js (stof-værktøj).
- v3.3: Ny blå trekkingrygsæk i pakkeguiden: syede paneler med kantsnore og trækfolder, remme og klikspænder der følger stoffet, side- og frontlommer med elastisk kant, polstret bæresystem med rygpuder og bærehank. Når rygsækken er lukket, skjules tingene indeni, så intet stikker ud gennem stoffet. Vægt og tyngdepunkt beregnes som før. Modellen ligger i js/pack-trek.js; let rygsæk og dagrygsæk har stadig den gamle model.
- v3.2: Pænere pakkeguide. Rygsækken er i glat nylon med let glans i stedet for krøllet stof, har sidelommer i stræknet med skrå overkant tæt ind til siden, en tonet frontlomme, et fladere låg med elastiksnor i kryds på toppen, polstrede skulderremme og hoftebælte med kantbånd, og orange trækkere og R-OUT-mærke som accent. Blødere studielys med fyldlys forfra, et svagt lyst podie under rygsækken og en større 3D-scene. Indstillingerne er foldet sammen, når guiden åbnes, så rygsækken ses med det samme. Tyngdepunktsmarkøren vises kun, når rygsækken er åbnet eller zonerne vises.
- v3.1.1: Eksemplet går nu Balmaha–Rowardennan til fods (69 km til fods). "Sprunget over" tæller hele den del af ruten, man ikke går, også stykket fra Milngavie til Balmaha (85 km), og transportstykker fra eller til en by uden for ruten viser, hvor meget af ruten de springer over.
- v3.1: "Planlæg egen rute" øverst i fanen Rute med eget eksempel for West Highland Way (5 dage, 56 km til fods, 67 km sprunget over). Kan rettes, og man kan lave flere planer.
- v3.0.2: Rettet: færgelinjer blev skåret over midt på vandet, fordi reglen for spring i vandreruten (over 5 km mellem to punkter) også ramte færgernes lange lige stræk. Nu deles kun selve vandreruten. Kortets kildeangivelse for terræn følger ruten (Danmarks Højdemodel på Øhavsstien).
- v3.0.1: Øhavsstien har nu alle 13 færgeruter i Det Sydfynske Øhav med sejllinjer fra OpenStreetMap (før var der 3 håndtegnede): ÆrøXpressen, Ærøfærgerne Søby–Faaborg, Ærøskøbing–Svendborg og Søby–Fynshav, Alslinjen Bøjden–Fynshav, Langelandslinjen Spodsbjerg–Tårs, M/S Helge i Svendborgsund samt småøfærgerne til Strynø, Birkholm, Skarø/Drejø, Hjortø, Avernakø/Lyø og Bjørnø. M/S Helge er med i ruteplanlæggeren. Byer, som ruten passerer to gange (Svendborg, Rudkøbing), har nu hver sin plads på ruten, så planlæggeren ikke længere foreslår spring på over 100 km.
- v3.0: Øhavsstien er åben med samme indhold som West Highland Way: 7 etaper (212 km) lagt ud som én tur med uret fra Faldsled til Søby, præcis rutelinje fra OpenStreetMap, korridorkort med terræn, 33 kuraterede steder, bryggerier og kroer, tog (Odense–Svendborg), FynBus 141/852/900A/912/913, flextur fra Lundeborg, gratis bus på Ærø, ÆrøXpressen og Ærøfærgerne på kortet, ruteplanlægger med Odense og Svendborg som knudepunkter, afstikker til Faaborg og 15 håndplukkede forsidefotos med danske billedtekster. Appen kan nu håndtere ruter med transport undervejs (bus/færge-stykker tæller ikke som gang), danske Wikipedia-artikler og rutespecifikke tekster. Rettet: knapperne Højdeprofil, Strækning A–B, Transport og Samlebog under Mere sendte siden v2.1 til en tom side.
- v2.7: Købsforslag i pakkeguiden: tryk på en ting, og der vises 3–6 konkrete forslag (fx pandelampe: Petzl Actik Core, Black Diamond Spot 400, Nitecore NU25, Petzl Tikkina, Ledlenser MH5) med en kort begrundelse og et link til en søgning på nettet (Amazon blokerede automatisk kontrol af, om varerne findes der). Forslagene ligger i js/pack-shop.js. Når R-OUT får et partner-ID fra Amazons partnerprogram, sættes det i SHOP.TAG; så får linkene ID'et på, markeres som "Reklamelinks" og får en kort forklaring om provision.
- v2.6: Pakkeguidens udstyr vises i virkelig størrelse (tingene gøres kun mindre, hvis de ikke kan være på deres plads). Liggeunderlaget er nu et rullet skumunderlag (55 cm), der sidder spændt fast under bunden med to remme, ligesom på en klassisk pakketegning; et oppusteligt underlag kan slås til og ligger så i bunden. Udvendige ting under bunden udløser ikke længere advarslen om tunge ting yderst, når de er lette.
- v2.5: Startskærmens fotos: stryg selv frem og tilbage (billedet følger fingeren), tryk i venstre/højre side for at bladre, eller træk langs rutelinjen for at springe til billedet nærmest det sted (prikker på linjen viser, hvor billederne er taget, og billedteksten viser fx 3/14). Den automatiske visning holder pause, når man selv bladrer. Billederne er gjort mørkere og mere magiske: kold-varm farvning, vignet, varmt lys der bevæger sig, drivende dis og svævende lyspartikler.
- v2.4: Knappen "Del" på startskærmen åbner telefonens delemenu med linket til R-OUT (eller kopierer linket). Pakkeguiden: yderlommerne er nu uigennemsigtigt stræknet. Røntgen er erstattet af "Åbn", der skærer fronten af rygsækken væk som på en pakketegning, så man ser indholdet, det lyse for og skillevæggen over soveposerummet. "Zoner" åbner rygsækken og viser forklaringer med streger ud til hver zone (navn og indhold); tryk på en forklaring for at se zonen. Nye farver: blå trekkingrygsæk, grøn let rygsæk, rød dagrygsæk.
- v2.3: Røntgen er altid slået fra, når pakkeguiden åbnes. Bedre 3D: stof med glans og fin vævning, strik på hue og fleece, folder og rynker i stof og pakposer, rigtige skygger fra solen, lynlåse med tænder og trækkere, stikninger, daisy chain, stavholdere, hydreringsport og logo på siden. Pakposer har flade kompressionsremme med spænder, snøre og mærkat; jakker har ærme, manchet og lynlås; flasken har målestreger og riflet låg.
- v2.2: Mere realistisk 3D-rygsæk: syet stof med ripstop-struktur, svulmende hovedrum med mørk bund, polstrede skulderremme og hoftebælte uden snoning, brystrem, kompressionsremme med spænder, lynlåse, netlommer og R-OUT-mærke på låget. Hver ting har nu sin egen 3D-model (fx pandelampe med elastikbånd og lys, gasdåse med brænder, Nalgene-flaske med vand, kort med kompas, sovepose i kompressionspose). Tryk på en ting, så tages den ud og vises stort foran rygsækken, langsomt roterende, mens resten tones ned. Blødt omgivelseslys og skygge under rygsækken. Modellerne ligger i js/pack-models.js.
- v2.1: Startskærm med logo og rutevælger. Hver rute vises med en langsom fotopanorering i rutens rækkefølge: 14 håndplukkede landskabsbilleder i høj opløsning fra Wikimedia Commons (fra Commons' kårede billeder, Wikidatas hovedbilleder og søgning efter landskabsfotos over 3000 px), vist med fotograf og licens. Øhavsstien står klar som "kommer snart". Ny pakkeguide med 3D-rygsæk: vælg overnatning (telt, blandet, hytter, hotel, bagagetransport), årstid, vejr og rygsæktype, se hvor tingene skal ligge, flyt dem selv og følg vægt, tyngdepunkt og råd om påklædning. Fotos findes af workflowet "Find forsidefotos" (tools/curate-hero.mjs); en håndplukket liste kan lægges i pkg/<rute>/hero/pick.json.
- v2.0.5: Mere stabilt satellitkort: hver flise har en tidsgrænse, en langsom kilde får hurtigt følgeskab af den anden Esri-server, og mens en skarp flise mangler, vises en forstørret udgave af en flise, der allerede er hentet. Den gemte flisecache rydder op i baggrunden i stedet for ved hver ny flise.
- v2.0.4: Steder (overnatning, mad, pubs, toiletter, attraktioner) samt busstoppesteder og påstigningspunkter vises først ved ca. 500 m-målestok (zoom 12,1). Vejrsymbolerne er stadig et oversigtslag, når man er zoomet ud.
- v2.0.3: Foto-ikoner vises først, når kortet er zoomet ind til ca. 200 m-målestok (zoom 13,8), så ruten ikke drukner i kameraer.
- v2.0.2: Ingen sorte huller i kortet: satellitfliser prøves igen, falder tilbage fra Esri Clarity til Esri World Imagery og derefter til et forstørret udsnit af en grovere flise. Under satellitten ligger et naturfarvet reservekort (skov, græs, vand), som ses, hvis en flise slet ikke kan hentes. Billetknapper for alle linjer på et spring.
- v2.0: Kun til telefon. "I dag"-skærm, faner samlet til I dag/Rute/Steder/Mere, "Gør klar til turen" (offline), færdigbygget korridorkort fra GitHub, kompas. Service worker: korridorkortet hentes fra cache først, og appfiler venter højst 4 sek. på dårligt net. Steder fra OpenStreetMap gemmes på enheden.
- v1.9: Etaperne vises altid øverst i fanen Rute som en vandret række (også når bundarket er nede), med markering af gåede etaper og den etape, du er på. Tryk på en etape for at se den på kortet. "Udforsk ruten" åbner nu Rute-panelet. Rettet: knapperne "Rute-info" og fastgør var skjult på computer.
- v1.8: Post-hike pubs. 14 pubber langs ruten, én anbefalet pr. etapemål, plus Beech Tree Inn (frokost), Beinglas Farm og Clachaig Inn (afstikker). Pubkort i samlebogen, invitation ved etapemål, pubber som pausesteder og i GPS-panelet. Appen registrerer nu også sig selv til offline brug, når den åbnes fra webadressen. Ligger på https://mathiasnielsen7.github.io/R-OUT/.
- v1.7: Afstikkere. Vandfaldet i Coe-kløften med to planer: alternativ til Devil's Staircase (Altnafeadh → vandfaldet → Glencoe → bus 44 til Kinlochleven) og hviledagstur med bus til Glencoe Visitor Centre. Gangstier er skitser.
- v1.6: Modulet "Transport og billetter" og ruteplanlægger. Påstigningssteder med præcise stopkoordinater (bustimes.org), afstand til ruten måles i appen. Fx Glasgow → Balmaha (tog til Balloch + bus 309), Inverarnan → Tyndrum (Citylink), Kinlochleven → Fort William (bus 44).
- v1.5: Tilpasset telefon: bundark der kan trækkes med fingeren, større trykflader, layout til smalle skærme, skærmen holdes tændt under GPS-følgning, korridorkortet (ca. 100 MB) hentes først efter accept på telefon, app-ikon til hjemmeskærm.
- v1.4: Præcis rutelinje fra OpenStreetMap (relation 16287, 152,8 km, ca. 3 m nøjagtighed) bygget ind i rutefilen. Ingen lige stykker over vand længere, og appen er ikke afhængig af at kunne hente ruten.
- v1.3: Oprydning (ingen 3D-træer, rolige veje og stier, ingen blå vandflade). Fotos langs ruten fra Wikimedia Commons/Geograph med lysboks og billedstribe i gå-visning og flyvetur. Etaper som fortællinger med foto, beskrivelse, profil, højdepunkter, pauser og vejr. Startside. Samlekort med sjældenhed, fund-animation og etapestempler. Vejr (Open-Meteo) ved etapebyerne. Malet oversigtskort ved lav zoom.
- v1.2: Rettet: træ-laget blev afvist af kortmotoren (forkert størrelsesudtryk); det tomme billede uden for korridoren fejlede. Baggrundstråden gemmer ikke længere selv; hovedprogrammet gemmer, og kan browseren ikke gemme (fx fil åbnet direkte), holdes korridorkortet i hukommelsen. Fejl vises nu på skærmen.
- v1.1: Hurtigere: ingen konstant gentegning (striben er statisk; animation kan slås til i 2D), ingen skift af opløsning under bevægelse, to maskelag i stedet for fire, normal flisecache, korridorbygning bruger færre samtidige beregninger. Træer større og synlige fra målestok ca. 500 m.
- v1.0: Korridorkortet bygges i en baggrundstråd (web worker) og indeholder nu også satellitbilleder (z15–17) og stiliserede træer i skov. Blød korridorkant, himmel og dis i 3D, lysstemninger (dag, aften, gråvejr) med farvejustering, glød og bevægende stribe på ruten, gået strækning i lilla, steder og stoppesteder tegnet af grafikkortet, lavere opløsning under bevægelse, flyvetur over etaper.
- v0.9: Korridorpakke: LiDAR-relief og højdekurver (10 m) skåret præcist til korridoren, plus stier, bække, broer, terræntyper og bygninger fra OpenStreetMap klippet til korridoren. Bygges én gang (5–10 min) og gemmes i IndexedDB. Skarpere satellitbilleder (Esri Clarity). Globalt relief og højdekurve-plugin fjernet (hurtigere).
- v0.8: Hurtigere: terrænfliser sendes uændret videre (kun huller udfyldes), navne tegnes af grafikkortet, færre HTML-markører, lavere maks. hældning og opløsning. 3D-bygninger fjernet igen (gav ingen værdi uden rigtige højder).
- v0.7: LiDAR-terræn (Mapterhorn, op til ca. 0,6 m pr. pixel) i højeste opløsning kun inden for 500 m af ruten; 3D-bygninger inden for 300 m af ruten; stier, broer, vandløb, søer, sønavne og bjergtoppe fra OpenStreetMap (OpenFreeMap).
- v0.4–0.6: Strækningsmåling A–B med pauseforslag, zoomniveauer for hvad der vises, gå-visning.
- v0.3: Ét kort i stedet for to (ingen hop), satellit i korridoren, højdekurver beregnet fra terrændata, ruten tilpasset stier, ruten tyndere ved høj zoom.
- v0.2: 3D-terræn, færge Balmaha–Luss, bus og hovedveje langs rigtige veje (OSRM), knap "Vis veje".
- v0.1: Første version (Leaflet).
