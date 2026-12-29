# Træer til R-OUT

3D-træer overført fra bevogtningsdelen af MOSAIC. Kun selve træerne er med: modeller, teksturer og koden, der bygger, placerer og tegner dem. Der er ingen kort, steder, terræn eller trædata (positioner) fra MOSAIC.

## Filer

| Fil | Indhold |
|---|---|
| `traeer.js` | ES-modul: `indlaesTraeer`, `placerTraeer` og `enkleTraeer`. Tager `THREE` som parameter. |
| `modeller/traeer.json` | De 13 træmodeller som geometri (position, normal, uv, indeks). Hver er normaliseret til højde 1 og kroneradius ca. 1. |
| `teksturer/tex_0.webp` … `tex_6.webp` | Bark- og bladteksturer (WebP med alfakanal). |
| `byg/mk_traeer.py` | Bygger `modeller/` og `teksturer/` igen ud fra de to GLB-filer (se Kilder). |

## Brug

```js
import * as THREE from '../../js/vendor/three.module.min.js';
import { indlaesTraeer, placerTraeer, enkleTraeer } from './traeer.js';

const kit = await indlaesTraeer(THREE, new URL('./', import.meta.url));
const liste = [ { x: 0, z: 0, h: 12, r: 3, naal: false }, { x: 6, z: 0, h: 18, r: 3, naal: true } ];
scene.add(placerTraeer(THREE, kit, liste, { jord: (x, z) => 0 }));   // modeltræer
scene.add(enkleTraeer(THREE, liste));                                  // enkle træer uden modelfiler
```

`x` og `z` er three.js-koordinater i meter, `h` er højden og `r` kroneradius i meter. `naal` vælger nåletræ. `jord(x, z)` giver terrænhøjden under træet.

## three.js

- I MOSAIC kørte koden på three.js r128.
- Her er den skrevet som modul, der får `THREE` udefra. Den er prøvet med R-OUTs `js/vendor/three.module.min.js` (r160): alle 13 modeller og de enkle træer tegnes uden fejl.
- Fra r152 sættes teksturernes `colorSpace` til sRGB. I r128 springes det over.

## Modeller

Højden i appen er altid træets egen højde (`h`), fordi modellerne er normaliseret til højde 1. Kildehøjden er modellens højde i kildefilens enheder, typisk meter.

| Navn | Art (sat efter udseende) | Type | Flader | Kildehøjde | Kilde |
|---|---|---|---|---|---|
| birk0 | løvtræ (birk) | løv, dobbelt vægt | 813 | 8,5 m | Tree low poly |
| birk1 | løvtræ (birk) | løv, dobbelt vægt | 816 | 9,0 m | Tree low poly |
| birk_lp | løvtræ | løv | 285 | 11,9 m | Low Poly Forest Tree Pack |
| birk_lp2 | løvtræ (enkel) | løv | 101 | 29,3 m | Low Poly Forest Tree Pack |
| gran_B | nåletræ (gran) | nål | 624 | 18,5 m | Low Poly Forest Tree Pack |
| gran_C | nåletræ (gran) | nål | 630 | 25,4 m | Low Poly Forest Tree Pack |
| gran_D | nåletræ (gran) | nål | 624 | 10,3 m | Low Poly Forest Tree Pack |
| aedelgran | nåletræ (ædelgran) | nål | 108 | 26,0 m | Low Poly Forest Tree Pack |
| gran | nåletræ (gran, enkel) | nål | 36 | 18,2 m | Low Poly Forest Tree Pack |
| fyr | nåletræ (fyr) | nål | 109 | 26,0 m | Low Poly Forest Tree Pack |
| fyr2 | nåletræ (fyr) | nål | 109 | 33,3 m | Low Poly Forest Tree Pack |
| aedelgran2 | nåletræ (ædelgran) | nål | 113 | 25,8 m | Low Poly Forest Tree Pack |
| fyr3 | nåletræ (fyr) | nål | 109 | 26,0 m | Low Poly Forest Tree Pack |

- Artsnavnene er sat ud fra modellernes udseende. Kildefilerne angiver ingen træarter.
- De enkle træer i `enkleTraeer` er bygget i koden og bruger ingen filer. Et løvtræ har 104 flader (stamme og kugle), et nåletræ 78 flader (stamme og tre kegler).

## Kilder og licens

Begge modelpakker er fra Sketchfab under **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Navngivning af ophavsmanden skal følge med, når de bruges.

- "Tree low poly lowpoly" af **00amza** – https://sketchfab.com/3d-models/tree-low-poly-lowpoly-73201f05280d48dcb10ed4ca362d69f8 (modellerne birk0 og birk1).
- "Low Poly Forest Tree Pack" af **99.Miles** – https://sketchfab.com/3d-models/low-poly-forest-tree-pack-5ff5a51e74324845a4e4905f182dfb2b (de øvrige 11 modeller).

Ændringer i forhold til originalerne:

- Modellerne er skilt ud enkeltvis, flyttet så foden står i origo og normaliseret i størrelse.
- Teksturerne er nedskaleret til højst 1024 px og gemt som WebP.
- I løvtræerne fra Low Poly Forest Tree Pack er de gule efterårsblade farvet grønne.

Koden i `traeer.js` og `byg/mk_traeer.py` er skrevet til MOSAIC og R-OUT.
