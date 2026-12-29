/*
 * R-OUT rutepakke: Øhavsstien (Det Sydfynske Øhav)
 * ------------------------------------------------------------
 * Samme struktur som routes/west-highland-way.js.
 *
 * Datakilder
 *  - Rutelinje: OpenStreetMap, superroute-relation 1202410 og dens 7 delstrækninger
 *    (4591923–4591928 og 4589243), hentet 29. nov. 2026. Hver strækning er stykket sammen
 *    som korteste sti langs rutens egne veje mellem endepunkterne, så alternativer og
 *    sidegrene ikke kommer med. Faaborg ligger på en 4,3 km sidegren (se afstikkere).
 *    © OpenStreetMap-bidragydere (ODbL).
 *  - Etaper, regler og faciliteter: friefodspor.dk, visitfyn.dk (Øhavsstien-folderkort 1–7).
 *  - Færger: aeroe-ferry.dk (Ærøfærgerne), aeroexpressen.dk (ÆrøXpressen).
 *  - Bus og tog: FynBus, DSB, Rejseplanen; Ærøs busser er gratis (aeroe-ferry.dk).
 *  - Stedkoordinater: OpenStreetMap (Nominatim-opslag), nov. 2026.
 *
 * Ruten er en ottetal-formet sti fordelt på Fyn, Tåsinge, Langeland og Ærø. I appen
 * er den lagt ud som én gennemgående tur med uret. Mellem nogle strækninger skal man
 * med bus eller færge; de stykker er "spring" i linjen (jumpKm) og tæller ikke som gang.
 */
window.ROUTES = window.ROUTES || {};
window.ROUTES["oehavsstien"] = {
  id: "oehavsstien",
  name: "Øhavsstien",
  country: "Danmark",
  officialKm: 212,
  stageWord: "etaper",
  treeNeedles: 0.12, ground: 'grass', // 3D: mest løvskov, og græs hvor kortet ikke ved andet
  jumpKm: 5,
  boatWord: "Færge",
  demSource: "Danmarks Højdemodel, Klimadatastyrelsen",
  hubs: { glasgow: "Odense", fw: "Svendborg" },
  ferryTitle: "Færger",
  ferryLead: "ÆrøXpressen er en del af turen: den fører dig fra Rudkøbing til Marstal, hvor etape 7 begynder. Ærøfærgerne bringer dig hjem fra Ærø. De øvrige færger er til ankomst (Bøjden, Spodsbjerg), hviledage på småøerne og M/S Helge i Svendborgsund.",
  lead: "Fra Faldsled ved Helnæs Bugt gennem Svanninge Bakker og Svendborg, over Tåsinge til Langeland og videre med færge til Ærø. Hele turen går langs Det Sydfynske Øhav.",
  introText: "langs Det Sydfynske Øhav: Sydfyn, Tåsinge, Langeland og Ærø. Færger og busser binder strækningerne sammen.",
  start: { name: "Faldsled", lat: 55.1531, lon: 10.1486 },
  end: { name: "Søby, Ærø", lat: 54.9411, lon: 10.2590 },
  epic: /Svanninge Bakker|Egebjerg Mølle|Valdemars Slot|Tranekær Slot|Ærøskøbing|Voderup Klint|Broholm|Startstedet|Målet/,
  introPhoto: [/Ærøskøbing|Aeroskobing|Ærø/i, /Svanninge|Faaborg|Langeland/i],
  heroWords: "coast|kyst|strand|beach|harbour|havn|klint|cliff|island|ø|archipelago|øhav|skov|forest|mølle|mill|slot|castle|manor|herregård|bakker|hills|nor|view|udsigt|landscape|landskab|sunset|solnedgang|sunrise|panorama|church|kirke",

  // Præcis rutelinje fra OpenStreetMap, forenklet til ca. 3 m. Kodet som Google polyline (præcision 5).
  // Rækkefølge (med uret): 1 Faldsled–Fjællebroen, 2 –Svendborg, 3 Svendborg–Lundeborg, [bus tilbage],
  // 4 Svendborg–Rudkøbing, [bus 913], 5 Lohals–Stengade Strand, 6 –Rudkøbing–Henninge Nor, [ÆrøXpressen], 7 Marstal–Søby.
  track: "_bsoI{c}|@z@\\l@OvF_GfFcHtJ}E`@i@fHqOwCcGSQgAsBA[b@}Jr@cGr@oUxBuKVu@zBuDvFwL`B{INyAJsFnEzBf@cGn@}EvAeFhCcGb@cCPwFSkLKi@e@w@{AuAoC_BkA[eCJsA~@s@R{DiC_Fy@kC\\gAQ{CqCaBc@}AwBeAs@iAK{DNaDk@XsEeLpD}FfFcHrAyEf@dAsX`AwOZeMmH}AImM_FgB{FsDu@Ug`@aFMgFC{GHs@\\YV@lAsAd@gAJo@YmAReNlATZdA~AXZg@b@U~AX[cLdBq@bAIUgD|CiJ{H\\gA}WKc@yAkDcAXaINEZOBAgHD_AkGLkBSmIkEwBg@oFm@IQJgCKyAe@qAmAwAy@i@{@OaCU}BZ_@CQSiFoV|LgDHg@K{BFyAhBeNH{AByEQgAaBsIaB}JwBwDi@iCdBwQlCoGJqBAsDFs@^yAd@mAlLnPfB`B`DnHlDjJ|NcLp@aA^?`CiBPA`DlBThAUtBPr@rEfAr@r@Vt@h@`DTj@f@n@x@t@~@d@lBGDc@Pe@h@e@|DwBj@Bj@S\\e@z@wC|AgC|K}D`IsB~AMhFz@zBr@dAx@~@lA|@fBFt@rEz@xA~@rCnAr@e@d@KrFfB`AHlBl@`@`@t@hBdBSzD`@|BkA~BaGxDqHZAL`@zDZ^c@nBcEP}@JiEx@gKp@mFb@gBVkB`HoL\\mA~Bb@u@gFZkB?c@KWiBgAWe@hBeD|BQ\\]nDaS^qAp@uAn@eCjCxBHd@O`CB^f@bA|@bAhAPrAMr@Z\\j@XpCZ~@b@R\\Ad@xAR[v@~CNTpAN~BwAtAKGrCl@YJbAl@tCjB~HvAtCxEcD\\kB~AmA^@JZCzAF`AzCQJYNiCl@iB@U[mCq@gBI}@FoBh@eBH_AIeBU_Aw@aAi@YXmB^iHJ{@`@sAWc@Ck@n@d@hAwReBm@hAeHl@eIR_@T_BAy@UmAsA}BfCcEBuBh@oGBiDPaBA{BWaBFs@jA}ARoA|@k@ZaA|A~A`BnD|DbDtAI`Ag@HiCp@_JlDF|@z@n@o@h@oBB}@EaAe@}BhIaYPJr@@XUpAaNjAoGn@gBpA}Kd@eCh@kAfCsBb@cCf@{@`ASlADlBl@h@W|AaCfBuEtD_Ep@wA`AiDhAy@xCk@HgDMcAj@kELmFbBkALc@z@`@EmHb@eFCoCeAq@w@gAy@k@e@_Ag@mGa@{CiAoCW_B?eBf@cGUw@s@u@WeAm@aE`Bm@j@FvAlApD`EfDxArBd@`@_B`AeBjCsHZwBt@}OBwBI}BTgAZs@dBiCx@EfNbCA~CJf@vBfA`@`@^eA~AB~@cAjHkPdD{GrBD|@q@zAcCPGbGP`VuFpBsAI}@PsBbAyC|@s@j@iA`AeEvB{FrG}N`Cg@MeAqAi`@bE@lK]OkGZs@rHVl@af@dEcAR{CYmCFcCRcAn@iAl@_Ep@gCv@iAHa@rCXd@^Fe@VuOFY`AEBe@xGH|GYxYqFi@_]yAiWbPgQZA|@\\vAbAxA`@HIB[tBZlJiLCqIP}@xEiATkAVyEdAwBnBeCPGt@yBsBgEg@}B}@qCiBsCq@sBy@aKKg@TS^gBJu@DkAbFkACs@x@e@ZRtAaAxAqBMuCl@GLvBrBqB|EcH\\{@TqAWCKkKp@?b@{A~@dAl@}AYy@dC[Lm@M_AD]|A}Br@GpAkAfBBvAs@V[l@cFN_@VqCh@iBjBiBbB_A~BsD`DsBrCm@lLvAlG~Kr@LlBIn@Wj@y@zDyKbBsGfGoRVgAVqGLmHj@oIjDuTtEsV`AiEhKs[hCcHnDiLLaAAi@uAeDYaDc@kCsEmNOqCc@s@WoBKyBToLJqA^sBB{@_BuIu@fAyFf@RyU\\N~Da@RPFUHwH`@cIO@TiD\\yJKaWZeJf@}GRo@BaET}HDuGXcEOq@b@mHOkEJ_GTgEUQr@aL_GUmB_QoAh@uKvCgBqLcIxN_ChCsB~@GwBu@Ek@`@}A_IaCvDMz@HfBs@v@YtAi@^Md@u@jA_@REaAo@kAq@q@k@aBk@qCWmCm@mCq@aAUu@e@Vg@c@OBkD~DQ?kGyCqCfAmELo@r@c@dCKhAa@|Ag@?aAtA_FEwAuA{FA{E~FEdCYF]IE_@MMi@mB_G]OToCTsAh@}F[y@DcC[g@zAyB`BoBaBwLmIHkC@wKsGsDiBLDOiB}Uc@wOFkMv@eOAuD{B@QC@OgJM}a@qEUQw@Aw@Pc@OyAwBqAA{@RYOs@kA_CGe@FMJ@Ja@Py@Ie@l@]H]v@_B@GoAi@sC{AsBm@lAo@RaRm@BmIG{@cBkHI{@A_Ah@wOiBUkA@uA]k@FmEjDy@`AyDhJQwCMy@Um@i@k@gAUq@oBgAqAKi@B{AI}@@y@d@_Di@}FIiFPoCi@wDKyCoB_JkAkCuAsBUw@DgBpDg\\qG}Cy@yAcAe@cAkAa@cA?k@vD{VwD_CSq@xAgJzBgJJeAJiL^}Jv@NfKa@vBfAf@AzA_EX}BRGt@b@z@Ob@o@nDiJzB_EhBeH|@aFrAc@z@A|Cn@fABtA`@nDw@L]|CeQtCuRr@}C`E{NlK_^\\iF?sAGcBe@yBg@gAw@w@wAe@i@c@e@gAw@cEHI~GeDdDw@tJcHzKWtFkEbCaEhAaAbAg@b@Dd@p@vAzGb@`AfHrG`@bBp@tEBzAJPL@?YbBHdF_E^P`BlBtCuAnHcB`B\\x@MxBuBxB}@nCCvIyElGcGtF_Eg@eJA{EzMwA\\Z`@m@lFu@o@kSlU_DV|AhO}A`@fBiAlAN~@Y|AzArATlApDfHY|A`EdB~@FzBmANjANd@`D}GNw@FyBtEEdA[l@_@TiB`AAz@e@xCCpCn@|@GCgM_@_Qy@yOmAmOgCeSwMw{@|BoBMi@QsCHe@DR~Am@{AaPQwCp@I`ELdBbAZD]cDlGuCPQB]MeAMUiAmKWUqAt@W_BbBwAg@aDwBeGSHOyAe@cCeCaJs@qDc@e@y@NMI[iBo@{IXQN_@DeFeC}HuBcEiAgEMHIgAHiCMiAaCoDMAy@lA@hBgCjDwCsNwAyIw@qC|AwB}AaGoFvGgC_J|CcECgAaB{FA{@t@_Iv@Yl@w@V_AJaAGkCc@eDa@{@Ko@SPkAaCEa@}@_Ay@H}@dGiAg@u@EyKj@oCk@@yDOyCOQgAGcGjAsHZGSuBe@Y`@g@dCcBsC[sB}@_C[wA^MnAPT_CrKgg@PDH_Ax@}A^Bj@rALCp@}BX{BF{BGmH]mIHiEA_H[qECeF[uDVwNKaEHYIaBLcE~BgDzA{C\\\\GgIK}@FYNMJyAsAq@m@{@WKW_@@o@cEJFkBUgBg@}BSo@SMiH}P}@qF{@oDUwBA}@h@mFs@uJfAu@|D{D`BqCJq@Aq@u@gDGqDXkA@kByAwJaAaNQqJSoDo@oEa@NUcA_@o@KkAmFeGgA{CgAoFtAkUr@sDUQ{@ZEI@_@fAsD@iBFe@Zg@vAs@U_@L}@x@kAHk@hAwD^_CKgAYg@SgAQeFyAkN?gAM{A\\u@DgAWqCAgCq@}BYwBEsAw@q@Oo@@e@Is@F}BEWc@YCQh@aBFsAnAkBb@qERi@vAsIVwBFmCI}BOs@k@SuEj@kAk@eBqA}@iAe@WgGi@}A_@wBcCo@e@YF}CzEeI~G}@uHkFoYuH|G[eSCoJQmCuBzACOImTmEnDoAb@qDQeI|@iIk@TaCt@_BY}Np@}IkB{ZmJxF]ij@n@aD\\iFGy@oJ{DSS{@}BjJaRgJcGsEaCiGaCUq@?a@LmFAaDWq@aCoDy@gDAm@j@qBRcBs@c@e@k@iBUFdBg@tCKlDg@dCkBtDi@jBg@nCkAfBm@jDC|@k@tA_@tBu@zA]jCFxBMt@GjBUbCUrAQ`@B`BWhB_@fAe@BIXm@z@?nAYxB{BlJe@\\[v@{DhCm@pAi@nBMn@C`EWxBg@zAiAbGiAdBy@lGGfMKlAiA`D}AnA]tAKnBF|C`@~BEpALlA?dCc@~DiAlB_BrAg@dAsFNu@^Ex@vC`FmGvBs@^Y`@S`BlAnDTnAB`Fg@tFu@`AUr@E|@ZfDNb@?h@GPgBaA[C\\xNy@nGcCfZ[vECxA{JaFq@QuGAu@HaEpAq@Bq@cAIyDOcA{CqDm@qAcBwB[UgB[wDqCo@SiCKaEuB_MhQcHpKkBrA|AnXqAV_@pBeAXgBjAsNbHqGcMw@pBs@pE_ASMjBq@|@mCi@iF}BmACcCaH_EuB{IoDqEsAeFcC`AuPlCu^`C~@PeDlAc[[cn@cI\\}IGMoGQcDs@yEq@yBkCeFyAoAc@w@MoASm@cBaCY}@M_AAkAKc@wDM]t@Oc@Kk@?e@t@sDCq@uA{HoAuBmGc]Zs@TuA|@sBu@y@e@AaAR}B{AbA_GJ_@^]`@oAHoA^{@FaAe@QG[XuB^i@Fa@CcASeAXeBo@uBkDmHC}@q@mA}@s@[o@iAcFAeAVqAcIm\\yBjBo@AwM{EkB]yA{Aw@UaABgBz@m@sBYe@[cBgA_C]mB_AoA}@c@cBGqAp@W?w@IoAm@q@HwFvDeAb@DkC\\{BD_AQy@eAuBe@kCRaEf@eA\\yALuAeAmLA_BFgAZaAtB{Db@q@d@Yp@Cz@yi@^aFaNgJq@Q}BTeA{Aa@Yu@TiAxCkHvJWI{EuG[MDq@|A{FrAsEp@aBn@c@xCOrBcB`@s@tDyXb@mAv@a@xGcBrAsAtDuIz@oAfAgFpAgLPyCf@{ELsGh@gGl@Q~FhARFPl@VErCp@lI\\j@Ox@Jh@k@fDKfNmBXJ`GwAtnPbqc@xBfIkEfEYh@cA\\yBuEYd@HTMThA{Bnr@igA?f@Gb@KDs@a@UZRp@}DhGyBgDgAoDo@uMkAmM{@}BmAwE{BgG{AvAY?QUwBuH_@mDEeBP_En@iEPaECgEc@{FF}FFk@Z}@`Bu@IkDHgDZqFx@uI~CgJrE}^pCqCTe@vEeSP]pEI~FxEtGbELqAh@gAd@g@x@cDVa@~Ao@d@jHrAf@Hh@MbJ{AnBFJjDr@vGkALLw@jCDDxH\\`AGRK`FoHnA}BTM@UtAoClAcAs@uEf@qAtBIfDHDpEjFiCu@kG|BmFt@q@hAeDFk@IiAx@yBd@uBpEh@bGjBf@Ef@e@\\IbEv@jF`Bt@H\\j[Xj@vAv@jBLj@ThBu@`FQzArBZLj@[fB}BAeDRq@W{D?y@m@aE?m@MYS{BOk@IoA]y@_@iCg@qBX?tMn@tJtBdDhA~BvAtBtB~A`A~DpFbC`B`BXbBhApBj@fDxBzG`CpGxClFdBxBnBdBn@fB\\rNM~Ei@Ze@lAS\\d@NG^N^n@nAlAH`@i@xLBTr@lAmGli@k@tDCl@ZlDHbDG~FJl@r@nA^hBrOvy@?p@Rn@p@cAb@j@|CPXXhApCt@bA`@eAJaAj@oB~CwJTuBpAcCtEuMh@oDv@uC?U|OmVtBcC~CgCvW_RIiBNeBjDeM|A_IfAcH`By[xCet@NsBRcBnGk]ZsCIiE]gCj@MbCAnFBvARx@WRBv@v@h@KtB_B|Bs@f@Gl@\\x@ILLjBvGCpCFjAxAhJbAfAnAd@`CbChBxEZ^hCnAtj@}qAjByF~AyGfA{GYUMo@WcGBmETkFl@aHtBkL`AmEhCoQj@cC?YpAgFaEaP}@yAmA_De@sCLqDbCcQr@kEVs@X}CJoDb@kBBkAl@}C`C}QzAyHt@aDhDsI|DiGrAYPShBLrAb@V^VB|ApAp@Dl@Mt@i@bAAEr@yAzJgBzKK|ANhAXl@`FjDx@dBxk@m|Cygd@ywb@PlEZIPWH`@b@XJcClI|@@u@l@{@n@kHLiDd@Bf@WzAsBdCIb@`@\\BQtCl@`Ap@nCZt@`@^wA`HFVVPpEpArDtBxErBnChBtC|@JHB\\`BRdCrAx@v@~@Nj@\\xA~A\\C`@~@\\HJ|@h@EDKAUb@kAlBaBxB}FxD~@WrEjGzAAj@~@d@}B|REPYOSLfBpBRSjEtGXCAx@Lp@RFh@dA`@ZlFtKbBnCtG~FvF|@h@`@t@HbAIxAnAlDrAh@CDYl@u@~DhBpBrBMzBFVvCzAdJzHzDbGlC~GPOtAhD~BvCbGhFpAPfI|BfBQpAc@n@FHTSrCRNlExAlDt@nMjELmAj@@x]vDByB|H`Bz@KT`@d@P|KfBh@^rARrHjCb@Cp@R`@ZxAXn@f@HQfBlAxAb@t@t@fCv@b@I^d@|EbBjEdC`@BdA{OxE`BoBrPHb@xPxIfBvAvFhDt@PDSnCx@tD`CnALxDdAdCvAr@KnBP`EoA`Fa@vABDARcBB{CPqC~Cv@h@\\^l@X`AHz@DfD~@ZP\\|B`BnChAn@@LO~ChBrA|@pHhHpBp@`FvEpAp@zAnBnCx@fAp@tBrBdACRPDVTHVj@^`@VAt@`ATF\\OTHpAxAv@HI|@BHxLlFp@r@@ZlAf@RCf@vApC|E^`BZf@bG`DtCpDVDnASfBLz@d@~AZlEzCt@NrD_ArC?xC_AbAy@fCi@jBFd@aANRTBrAm@`CbDH|@RXjF~C|CnC`@Cl@`@fBlClBtBf@dAbAdAvBvEp@pDGb@\\~@`ApBxArEp@f@`@tBvAhDZ^bArClA|AtH|HlBvCXS|AjF~ApE|DtG^Nf@fAz@r@|@d@V?jBzANVFj@PPnFrD`@^pAxBfBxAfELNP`ACEu@ZcBR[f@Od@g@\\iBr@aBTsJgAwAWkBG_AFq@zAJ`F`BtBIbC}A`AwAHqBdFoBhCZnDQVLd@mApBkA|@Ot@_@jC{Cn@e@p@a@x@Hb@Kd@_@n@cB|A_@hCWzAu@vEaArAoA|@Cj@^fHzBnEpBTh@tF_Ll@_CvAaIt@lAx@v@hDpAnC]jABj@XhAtEFdBpNfIRyAd@CE_AXsPOiAs@}BuAkBo@_B_@oGfBgRv@sEU_G@cAw@_DCk@De@K}@rBqDE]u@s@eAWiA{@sAqBcAmFUe@cI_ByAo@WRIXsDwElAaFJaAX}L~UbEdZZl@SvAeCTOvJtDVGp@}BLwA~@wFXaAj@s@dAEbCdA`B@XJTgATwCh@sC|@oDbA_CZcBAiAMi@{A{DtK{i@fD_OjF|JlXha@nDpErJxOjF`GRx@r@j@`B~BvClCjDvEv@n@fGjI|DtEyEjStCvDnDtA`EfEhCpFfAbAnC|EfAhAvBjDByG\\sEAaG\\{MhFlAjAjCfCdDnHfHAfCJt@XXTOpIvGXBV}@VI~DfCPGhCzBvKhL|AhABM`@R\\n@hAdA?n@rAh@T^z@P|BfAPTCZhE`DzBv@lAt@tHfHfCbBhIvGlBr@POdItFpFrC`@^FZWp@cCzRYnAeA~J{DtYg@CcAe@qAdJq@pLKtEoD|De@xCi@dG?`Bc@fD}@xEe@r@mBpLgErFmJMsNmC}AGa@oFMo@Ua@[YqEmAW[_@n@i@vDc@xIl@~A\\hBAjK]vDoKQqA`J{CjKe@rIw@rGc@dBwAcAgBaCc@hCF^m@jOt@Z[tGlHbPhGfSzAlA}A|HSXCh@yLlm@{Br\\_Bv`@Eh@g@z@sApO~A`@Vb@~@bOk@rHe@Yc@AcDpGe@TyMyE{KkH{ChYMhCvAn@FPV`BNfCAPgBhCHtDsBbCUz@ExAb@jAjDpBf@fAt@Rd@Qb@PbAfBf@rAf{@v|@P@@h@I`@M`@w@|@Od@MxEc@lFKPyCw@{A~QaE~MeAxA[bArCtDzB|EvB~Gt@vELfBxAjFpAdCdC`GbDrF|BjBh@D~CuA`EgAdDJhAl@fA~@vBrCf@B~BfEt@|@Nh@d@`@~P~Hr@d@zCxCb@aBVDL`@OjBlD~BvClCr@~@pAhDtA~BfAs@jAxEhD~Hf@~AnC`OlGnRLfAErAJvDdApIXr@pAzB~@l@tEfBNCNc@b@t@`Aj@pAdBjHtF`@Jj@eDHIbDbDrAv@nGdJaAbDQbA?hBZzBx@tDr@`ChDfEbD`CXmBCkCoAyAdA{Cx@]v@wQJ]NCtAd@pDmRnB]^iAfDvDzCbGpBlBhAgC~HkMzEeRtIqZtCp@vBJx@d@dDfDd@dD\\b@`DK|Rt@nSxD\\H`@j@R]Hk@DuDDc@|AoBvAwCl@_@f@Mr@R`AD|Ct@hCrAzF_@r@NvAv@t@lAjAn@nBj@rCkBjCIhBw@d@F|ApAx@^tAZb@YpAkGL_DGW]Wx|Fxvc@p@h@l@dDgH`CsDt@}D`B_FpEmBtDAh@tDxCfGxCn@dAwAnCcCjGtEfTtAlEcCtKbDzIs@fCaCfG@xDh@vITVfTBR|HPn@Ov@UbFmKnA}Bu@_HsE}@EeBhAuI~J{B~AoHrBcE`e@pB|B_CbJlBlEhAnI~A`Bx@jAWFAPy@@StAiBWs@Nu@`BOvAa@nAKx@@pBSNs@fD_AxA{@lBQt@]l@m@d@{@FoA|CyBxC}AtEG?q@`By@n@Ib@D~@n@hMH`@p@HtBO|AiAhDk@vAd@D`@aBlGOjA@^dHfCrCzCwAlFE~@bB|DMpC@nAg@~BjAfKAb@oArDi@nDyFfEgCvEhDtPl@hBdK|M~GvQtFwKx@g@jD\\x@f@tFdHlOzWBTLBfChExDzDvB`BpAf@r@Ft@SvHoGt@a@lFw@N|GqFrCoGxGwAn@w@bC}A|As@zAgAdAuBtGiAbCkCzLmFfMa@rCmAbGg@tES~CsAnHCfAh@fAW`@Q@iCxSyEbPcKxb@zE~FaEpBwDdFa@hA]ZuA|EkCzGiDwA}CHcJg@oCsA}SsMcCq@cMeHuFsDQXaQs]GNyF`D_JrAq@^aBZs@p@c@KyDtAg@Xa@h@yAUeAZeAn@g@NKSeArDc@_Aa@G{Ah@wOzIk@wBiEt@a@hHI^qAyAEBa@iAWZW@oClDETK?h@|ByIlLMpDo@r@kBpDuCrDcAl@eBh@cBTaEjJdKzStCpHP@Pc@hJpKy@pEy@bCJb@dL~Fe@`ExMfHGzAvKrH\\y@NB`EhEAh@aD`KFbAn@|@Jp@AVa@tA?d@j@|@rAv@BTlFbHdArBhAxAQtaA}IvE{G\\}@VwCLeAr@sBxBoAzB]ViA`Cs@x@{BlDe@HmC|AiBe@_AB_FxBcB`CmAnDs@rGmDhRs@`FGnED`BVpAF`GNl@GpBLpGM`Gs@|LJzEGtCg@|JQr@g@hGeAjFBx@Yr@yArGUb@Y@sA`EJRwBnFgBtCk@xAaFxEs@vA}CpC{D`FkA|@Rl@vE`Hv@zA`BbFdAdAq@fBMt@l@rIDzCLbAjAzB|@vEH`AS`B{CfJoA~EGLsEk@cBZk@\\sCdGgC`HKAeBnFkKaRkCdIKz@NlBAd@iFpJ_GfMmBbCcHfNeAjDoD~JKwCcAeGeBqOg@iGKkK{JyIi@~@oEzM_@xIs@~CsCbE{@lB_@~AsApCgKnNuIhKu@jA?TxSz_@r@?r@b@zM`P}AbA}@xAu@rEwAfO{MbZhDbETp@?x@o@rEQ`CB~@Vd@nElCnAlEmAlBGb@TbAq@fFUpHm@nHWxJo@n@sArD]\\y@lCu@dAeCbHGhC{A`I{AjGkCZ[XUn@YjAWvBaApEDbEKhAU\\mBhAuAhBY|B_A~Ei@bFgADQNg@CkA~AoAOMLKtAFPjGvHaAtBk@fB[zCEnDiFj@a@ImDgDeBiAc@nAoB~CSjCUNyFiI{LlVYZc@eBaEkFg@_A]iAS{AsA{DaBwAPuAiCiDyA{@{BsB]G_Ab@qCJwCm@w@o@d@qFVgG",
  osm: { relationName: "Øhavsstien", routeTypes: "hiking|foot" },

  // Tilnærmet linje [lat, lon, højde m] – kun reserve
  fallbackLine: [[55.1531,10.1486,20],[55.1413,10.1815,20],[55.1606,10.1969,20],[55.1666,10.2141,20],[55.1741,10.2336,20],[55.1618,10.2341,20],[55.1459,10.2344,20],[55.1358,10.2539,20],[55.1278,10.2472,20],[55.1258,10.2603,20],[55.1195,10.2722,20],[55.1093,10.2942,20],[55.1060,10.3074,20],[55.0899,10.3211,20],[55.0765,10.3471,20],[55.0656,10.3736,20],[55.0578,10.3836,20],[55.0395,10.4149,20],[55.0413,10.4437,20],[55.0505,10.4562,20],[55.0623,10.4562,20],[55.0741,10.4733,20],[55.0910,10.4797,20],[55.0978,10.4928,20],[55.0917,10.5191,20],[55.0769,10.5445,20],[55.0594,10.5484,20],[55.0446,10.5510,20],[55.0450,10.5837,20],[55.0519,10.6021,20],[55.0582,10.6144,20],[55.0598,10.6318,20],[55.0630,10.6515,20],[55.0648,10.6768,20],[55.0646,10.6921,20],[55.0745,10.7063,20],[55.0872,10.7376,20],[55.0921,10.7307,20],[55.0977,10.7118,20],[55.1028,10.6916,20],[55.1224,10.6862,20],[55.1350,10.7154,20],[55.1389,10.7308,20],[55.1487,10.7465,20],[55.1513,10.7640,20],[55.1502,10.7821,20],[55.0438,10.6073,20],[55.0481,10.6297,20],[55.0337,10.6376,20],[55.0223,10.6396,20],[55.0111,10.6421,20],[54.9992,10.6236,20],[54.9809,10.6345,20],[54.9699,10.6499,20],[54.9588,10.6924,20],[55.1349,10.9021,20],[55.1250,10.8990,20],[55.1176,10.8914,20],[55.0994,10.8760,20],[55.0796,10.8698,20],[55.0628,10.8650,20],[55.0519,10.8557,20],[55.0376,10.8493,20],[55.0260,10.8340,20],[55.0184,10.8331,20],[55.0028,10.8373,20],[54.9955,10.8514,20],[54.9866,10.8618,20],[54.9667,10.8526,20],[54.9526,10.8450,20],[54.9459,10.8207,20],[54.9591,10.8016,20],[54.9674,10.7611,20],[54.9574,10.7404,20],[54.9445,10.7199,20],[54.9324,10.7011,20],[54.9198,10.7052,20],[54.9008,10.7070,20],[54.8579,10.5048,20],[54.8642,10.4818,20],[54.8660,10.4708,20],[54.8550,10.4438,20],[54.8586,10.4221,20],[54.8845,10.4158,20],[54.8969,10.4051,20],[54.8846,10.3817,20],[54.8962,10.3522,20],[54.9014,10.3284,20],[54.9141,10.3085,20],[54.9211,10.2831,20],[54.9257,10.2618,20],[54.9361,10.2515,20],[54.9411,10.2590,20]],

  // Strækninger i appens rækkefølge. km er målt på OSM-linjen (de officielle tal er afrundede og
  // regner Faaborg med på strækning 1).
  stages: [
    { desc: "Fra den gamle kro i Faldsled langs Helnæs Bugt og op i Svanninge Bakker, Fyns 'alper', med udsigt fra Lerbjerg (126 m) over hele Øhavet. Faaborg ligger på en sidegren mod syd; derefter går det ud gennem marker og skov til den lille havn ved Fjællebroen.", from: "Faldsled", to: "Fjællebroen", km: 34.3, note: "Faaborg (indkøb, færge til Søby) ligger 4,3 km ad sidegrenen fra Svanninge Bakker. Se afstikkeren." },
    { desc: "Langs kysten og ind i Egebjerg Bakkers dødislandskab med naturrummet ved Egebjerg Mølle. Forbi herregården Hvidkilde og dens sø, og til sidst ned gennem skovene til havnen i Svendborg.", from: "Fjællebroen", to: "Svendborg", km: 30.8, note: "Egebjerg Mølle Naturrum har vand og toilet." },
    { desc: "Mod øst ud af Svendborg langs Svendborgsund og videre gennem skov og herregårdslandskab forbi Broholm. Dagen ender i den lille havneby Lundeborg, hvor der var en stor handelsplads i jernalderen.", from: "Svendborg", to: "Lundeborg", km: 34.5, note: "Ingen fast bus fra Lundeborg. Bestil flextur (63 11 22 55) eller taxa tilbage til Svendborg." },
    { desc: "Over Svendborgsund-broen til Tåsinge, gennem skipperbyen Troense og forbi Valdemars Slot. Langs kysten og over dæmningen til den lille ø Siø og videre over broen til Rudkøbing på Langeland.", from: "Svendborg", to: "Rudkøbing", km: 25.4, note: "Fra Rudkøbing kører bus 913 op til Lohals, hvor strækning 5 begynder." },
    { desc: "Fra færgehavnen i Lohals ned langs Langelands vestkyst og ind til Tranekær med slot, slotsmølle og kunstparken TICKON. Videre over øen til Stengade Strand på østkysten.", from: "Lohals", to: "Stengade Strand", km: 28.6 },
    { desc: "Tværs over Langeland tilbage til Rudkøbing og ud langs kysten mod syd til fuglelivet ved Henninge Nor. Herfra går turen tilbage til Rudkøbing og med ÆrøXpressen til Marstal.", from: "Stengade Strand", to: "Henninge Nor", km: 22.1, note: "Ingen bus ved Henninge Nor. Gå de ca. 5 km tilbage til Rudkøbing eller ring efter taxa." },
    { desc: "Fra skipperbyen Marstal over dæmningen ved Gråsten Nor til eventyrbyen Ærøskøbing, Danmarks bedst bevarede købstad. Langs nordkysten forbi Borgnæs og Søbygaard til fiskerlejet Søby, hvor færgen sejler til Faaborg og lukker ottetallet.", from: "Marstal", to: "Søby", km: 35.9, note: "Busserne på Ærø er gratis og kører hele året." }
  ],

  // Kuraterede steder. type: sleep | food | shop | toilet | attraction | viewpoint | memorial | water | camp | info
  // wiki: 'da:Titel' giver dansk Wikipedia.
  places: [
    { name: "Startstedet, Faldsled Havn", type: "attraction", lat: 55.1527, lon: 10.1431, text: "Øhavsstien begynder ved den lille havn i Faldsled ved Helnæs Bugt.", wiki: "da:Faldsled" },
    { name: "Svanninge Bakker", type: "viewpoint", lat: 55.1270, lon: 10.2499, text: "Kuperet istidslandskab kaldet 'Fynske Alper'. Fra Lerbjerg (126 m) ses Faaborg, Øhavet og øerne.", wiki: "da:Svanninge_Bakker" },
    { name: "Faaborg", type: "shop", lat: 55.0971, lon: 10.2428, text: "Hyggelig købstad med supermarkeder, spisesteder, overnatning og færge til Søby på Ærø. Ligger 4,3 km ad sidegrenen.", wiki: "da:Faaborg" },
    { name: "Faaborg Museum", type: "attraction", lat: 55.0945, lon: 10.2477, text: "Kunstmuseum for De Fynske Malere i en bygning fra 1915. På sidegrenen til Faaborg.", wiki: "da:Faaborg_Museum" },
    { name: "Fjællebroen Havn", type: "camp", lat: 55.0595, lon: 10.3804, text: "Lille lystbådehavn med shelter og toilet. Strækning 1 slutter her." },
    { name: "Egebjerg Mølle Naturrum", type: "viewpoint", lat: 55.0962, lon: 10.5087, text: "Hollandsk vindmølle på toppen af Egebjerg Bakker med naturrum, drikkevand og toilet. Vid udsigt over Sydfyn.", wiki: "da:Egebjerg_Mølle" },
    { name: "Hvidkilde", type: "memorial", lat: 55.0727, lon: 10.5339, text: "Herregård i barokstil ved Hvidkilde Sø. Haven er privat, men stien går tæt forbi.", wiki: "da:Hvidkilde" },
    { name: "Svendborg", type: "shop", lat: 55.0637, lon: 10.6085, text: "Den største by på ruten: indkøb, apotek, outdoorbutik, togstation og færge til Ærøskøbing.", wiki: "da:Svendborg" },
    { name: "Svendborg station og færgehavn", type: "info", lat: 55.0597, lon: 10.6123, text: "Tog til Odense ca. hver halve time. Ærøfærgen til Ærøskøbing sejler fra kajen lige ved stationen." },
    { name: "Christiansminde", type: "camp", lat: 55.0569, lon: 10.6460, text: "Strandpark og camping øst for Svendborg ved Svendborgsund." },
    { name: "Broholm Slot", type: "memorial", lat: 55.1372, lon: 10.7282, text: "Renæssanceherregård, i dag hotel. Godset har en stor samling oldsager fra jernalderens Gudme. Eventyrsløjfen går rundt i skovene.", wiki: "da:Broholm" },
    { name: "Lundeborg", type: "attraction", lat: 55.1387, lon: 10.7864, text: "Lille havneby, hvor arkæologer har fundet en stor handels- og håndværksplads fra jernalderen, knyttet til Gudme.", wiki: "da:Lundeborg" },
    { name: "Svendborgsund-broen", type: "viewpoint", lat: 55.0505, lon: 10.6230, text: "Højbroen fra 1966 mellem Svendborg og Tåsinge. Fodgængerfelt med udsigt ud over sundet og Øhavet.", wiki: "da:Svendborgsundbroen" },
    { name: "Troense", type: "attraction", lat: 55.0343, lon: 10.6409, text: "Velbevaret skipperlandsby med stråtækte huse og Tåsinge Museum.", wiki: "da:Troense" },
    { name: "Valdemars Slot", type: "attraction", lat: 55.0223, lon: 10.6532, text: "Slot bygget af Christian 4. til sønnen Valdemar, senere givet til Niels Juel. Strand, café og museer.", wiki: "da:Valdemars_Slot" },
    { name: "Siø", type: "viewpoint", lat: 54.9558, lon: 10.6905, text: "Lille ø midt mellem Tåsinge og Langeland. Ruten følger dæmningen med vand på begge sider.", wiki: "da:Siø" },
    { name: "Rudkøbing", type: "shop", lat: 54.9378, lon: 10.7168, text: "Langelands købstad med indkøb, spisesteder, busterminal og ÆrøXpressen til Marstal.", wiki: "da:Rudkøbing" },
    { name: "Lohals", type: "food", lat: 55.1349, lon: 10.9053, text: "Havneby på Nordlangeland med købmand, røgeri, spisested og busstop. Start på strækning 5.", wiki: "da:Lohals" },
    { name: "Dageløkke Havn", type: "camp", lat: 55.0623, lon: 10.8632, text: "Lille havn med shelterplads og toilet ved vestkysten." },
    { name: "Tranekær Slot", type: "attraction", lat: 55.0016, lon: 10.8558, text: "Rødt slot over byen, der har tilhørt slægten Ahlefeldt-Laurvig siden 1600-tallet. Slotsparken med kunstparken TICKON er åben for alle.", wiki: "da:Tranekær_Slot" },
    { name: "Tranekær Slotsmølle", type: "memorial", lat: 55.0110, lon: 10.8598, text: "Hollandsk vindmølle fra 1846, i dag museum.", wiki: "da:Tranekær_Slotsmølle" },
    { name: "Stengade Strand", type: "camp", lat: 54.9589, lon: 10.8502, text: "Strand på Langelands østkyst med lejrplads. Strækning 5 slutter her." },
    { name: "Henninge Nor", type: "viewpoint", lat: 54.9010, lon: 10.7121, text: "Lavvandet nor syd for Rudkøbing med mange vadefugle. Strækning 6 slutter her." },
    { name: "Marstal", type: "shop", lat: 54.8558, lon: 10.5174, text: "Ærøs største by, en gammel søfartsby med havn, indkøb, spisesteder og ÆrøXpressen fra Rudkøbing.", wiki: "da:Marstal" },
    { name: "Marstal Søfartsmuseum", type: "attraction", lat: 54.8541, lon: 10.5211, text: "Stort søfartsmuseum med skibsmodeller og skippernes historie. Kendt fra Carsten Jensens roman 'Vi, de druknede'.", wiki: "da:Marstal_Søfartsmuseum" },
    { name: "Gråsten Nor", type: "viewpoint", lat: 54.8489, lon: 10.4550, text: "Inddæmmet nor vest for Marstal. Ruten følger dæmningen med fugleliv på begge sider." },
    { name: "Ærøskøbing", type: "attraction", lat: 54.8897, lon: 10.4112, text: "Eventyrbyen: brostensgader og farverige købmandshuse fra 1700-tallet. Fik Europa Nostra-prisen i 2002.", wiki: "da:Ærøskøbing" },
    { name: "Ærø Museum", type: "memorial", lat: 54.8889, lon: 10.4123, text: "Øens lokalhistoriske museum i Ærøskøbing." },
    { name: "Voderup Klint", type: "viewpoint", lat: 54.8660, lon: 10.3347, text: "Terrasseformede skrænter ned mod havet på Ærøs sydkyst. Ca. 3 km fra ruten.", wiki: "da:Voderup_Klint" },
    { name: "Borgnæs", type: "viewpoint", lat: 54.8943, lon: 10.3644, text: "Lille odde på nordkysten med udsigt over Ærøskøbing og øerne." },
    { name: "Søbygaard", type: "memorial", lat: 54.9198, lon: 10.2827, text: "Herregård fra 1580 med voldgrav, i dag museum og kunstudstillinger.", wiki: "da:Søbygård_(Ærø)" },
    { name: "Målet: Søby Havn", type: "attraction", lat: 54.9420, lon: 10.2563, text: "Fiskerleje og værftsby. Færgen sejler herfra til Faaborg og lukker ottetallet.", wiki: "da:Søby_(Ærø)" }
  ],

  // Logistik: transport til/fra og langs ruten. path = [lat, lon] (skitse)
  transport: [
    {
      id: "rail-svendborg", kind: "train", name: "Tog: Odense – Svendborg (Svendborgbanen)",
      text: "DSB/Arriva. Ca. 1 time, normalt to afgange i timen. Svendborg station ligger lige ved havnen og Ærøfærgen.",
      link: "https://www.rejseplanen.dk",
      path: [[55.4017,10.3870],[55.3750,10.3760],[55.3000,10.4300],[55.2365,10.4805],[55.1680,10.5090],[55.1200,10.5450],[55.0900,10.5850],[55.0597,10.6123]],
      stops: [["Odense",55.4017,10.3870],["Ringe",55.2365,10.4805],["Kværndrup",55.1680,10.5090],["Svendborg",55.0597,10.6123]]
    },
    {
      id: "bus-141", kind: "bus", name: "Bus 141: Odense – Faaborg",
      text: "FynBus. Ca. 50 min, mindst én afgang i timen. Herfra bus 852 videre til Faldsled.",
      link: "https://www.fynbus.dk",
      via: [[55.4017,10.3870],[55.0960,10.2475]],
      path: [[55.4017,10.3870],[55.3300,10.3500],[55.2500,10.3000],[55.1600,10.2700],[55.0960,10.2475]],
      stops: [["Odense banegård",55.4017,10.3870],["Faaborg rutebilstation",55.0960,10.2475]]
    },
    {
      id: "bus-852", kind: "bus", name: "Bus 852: Faaborg – Faldsled",
      text: "FynBus. Få afgange om dagen (stop Violstræde i Faldsled). Tjek Rejseplanen, eller tag taxa fra Faaborg.",
      link: "https://www.rejseplanen.dk",
      via: [[55.0960,10.2475],[55.1304,10.2158],[55.1515,10.1500]],
      path: [[55.0960,10.2475],[55.1150,10.2300],[55.1304,10.2158],[55.1450,10.1800],[55.1515,10.1500]],
      stops: [["Faaborg",55.0960,10.2475],["Millinge",55.1304,10.2158],["Faldsled",55.1515,10.1500]]
    },
    {
      id: "bus-900a", kind: "bus", name: "Bus 900A: Svendborg – Tåsinge – Rudkøbing",
      text: "FynBus. Ca. 25 min, normalt hver time. Kører videre mod Nyborg.",
      link: "https://www.fynbus.dk",
      via: [[55.0597,10.6123],[55.0400,10.6170],[54.9378,10.7120]],
      path: [[55.0597,10.6123],[55.0500,10.6230],[55.0400,10.6170],[55.0000,10.6500],[54.9600,10.6900],[54.9378,10.7120]],
      stops: [["Svendborg",55.0597,10.6123],["Vindeby (Tåsinge)",55.0400,10.6170],["Rudkøbing",54.9378,10.7120]]
    },
    {
      id: "bus-913", kind: "bus", name: "Bus 913: Rudkøbing – Tranekær – Lohals",
      text: "FynBus. Kører hele året; få afgange i weekenden. Bruges til at komme fra Rudkøbing til starten af strækning 5 i Lohals.",
      link: "https://www.rejseplanen.dk",
      via: [[54.9378,10.7120],[54.9975,10.8470],[55.1349,10.9053]],
      path: [[54.9378,10.7120],[54.9700,10.8000],[54.9975,10.8470],[55.0600,10.8900],[55.1349,10.9053]],
      stops: [["Rudkøbing",54.9378,10.7120],["Tranekær",54.9975,10.8470],["Lohals",55.1349,10.9053]]
    },
    {
      id: "bus-912", kind: "bus", name: "Bus 912: Rudkøbing – Humble – Bagenkop",
      text: "FynBus. Sydlangeland. Kører hele året.",
      link: "https://www.rejseplanen.dk",
      via: [[54.9378,10.7120],[54.8624,10.7290],[54.8284,10.6996],[54.7520,10.6740]],
      path: [[54.9378,10.7120],[54.9000,10.7250],[54.8624,10.7290],[54.8284,10.6996],[54.7520,10.6740]],
      stops: [["Rudkøbing",54.9378,10.7120],["Lindelse",54.8624,10.7290],["Humble",54.8284,10.6996],["Bagenkop",54.7520,10.6740]]
    },
    {
      id: "bus-790", kind: "bus", name: "Bus 790: Søby – Ærøskøbing – Marstal (gratis)",
      text: "Busserne på Ærø er gratis for alle, hele året. Ca. 50 min fra ende til ende, normalt hver time i dagtimerne.",
      link: "https://www.aeroe-ferry.dk",
      via: [[54.9410,10.2563],[54.8897,10.4112],[54.8558,10.5174]],
      path: [[54.9410,10.2563],[54.9200,10.3000],[54.9000,10.3600],[54.8897,10.4112],[54.8700,10.4600],[54.8558,10.5174]],
      stops: [["Søby Havn",54.9410,10.2563],["Ærøskøbing Havn",54.8918,10.4116],["Marstal Havn",54.8564,10.5216]]
    }
  ],

  ferries: [
    {"id":"ferry-aeroexpressen","name":"ÆrøXpressen: Rudkøbing – Marstal","text":"Hurtigfærge, ca. 50 min. Voksenbillet ca. 66 kr (2026). Book på aeroexpressen.dk, især i sommerferien. Forbinder Langeland (etape 6) med Ærø (etape 7).","link":"https://www.aeroexpressen.dk","path":[[54.9375,10.7033],[54.9385,10.7026],[54.9255,10.6737],[54.8922,10.6366],[54.8785,10.6058],[54.8724,10.5467],[54.8685,10.5221],[54.8613,10.5218],[54.8564,10.5215]],"ends":[["Rudkøbing Havn",54.9375,10.703],["Marstal Havn",54.8564,10.5216]]},
    {"id":"ferry-soeby-faaborg","name":"Ærøfærgen: Søby – Faaborg","text":"Ærøfærgerne. Ca. 1 time. Lukker ottetallet: fra målet i Søby tilbage til Faaborg, få kilometer fra starten. Book på aeroe-ferry.dk.","link":"https://www.aeroe-ferry.dk","path":[[54.9417,10.2597],[54.9438,10.2586],[54.9488,10.2568],[54.9742,10.2495],[55.0223,10.231],[55.0354,10.2246],[55.046,10.2332],[55.0585,10.232],[55.0697,10.2303],[55.0775,10.2418],[55.0842,10.2464],[55.0881,10.2444],[55.0928,10.2418]],"ends":[["Søby Havn",54.942,10.26],["Faaborg Havn",55.093,10.242]]},
    {"id":"ferry-aeroeskoebing-svendborg","name":"Ærøfærgen: Ærøskøbing – Svendborg","text":"Ærøfærgerne. Ca. 75 min, flere afgange om dagen. Hurtigste vej fra Ærø til toget i Svendborg.","link":"https://www.aeroe-ferry.dk","path":[[54.8915,10.4127],[54.8933,10.4164],[54.8994,10.4168],[54.9021,10.4192],[54.9568,10.4523],[54.9676,10.4589],[54.9701,10.4615],[54.9727,10.4657],[54.983,10.4808],[54.9906,10.4919],[54.9979,10.5022],[55.0007,10.5047],[55.0111,10.5083],[55.0363,10.563],[55.0399,10.5736],[55.0406,10.5826],[55.0425,10.5904],[55.0466,10.6033],[55.0497,10.6124],[55.0563,10.6162],[55.0578,10.6148]],"ends":[["Ærøskøbing Havn",54.8918,10.413],["Svendborg færgehavn",55.058,10.615]]},
    {"id":"ferry-soeby-fynshav","name":"Ærøfærgen: Søby – Fynshav (Als)","text":"Ærøfærgerne (elfærgen Ellen). Ca. 1 time. Til Als og Sønderjylland, hvis du skal hjem mod syd eller vest.","link":"https://www.aeroe-ferry.dk","path":[[54.9414,10.2591],[54.9438,10.2585],[54.949,10.2547],[54.9735,10.2297],[54.9765,10.2176],[54.9791,10.1929],[54.9822,10.132],[54.9895,10.0636],[54.9955,10.0061],[54.9967,9.9882],[54.9941,9.9855]],"ends":[["Søby Havn",54.941,10.259],["Fynshav",54.994,9.986]]},
    {"id":"ferry-boejden-fynshav","name":"Alslinjen: Bøjden – Fynshav","text":"Molslinjen. Ca. 50 min. Bøjden ligger ca. 7 km vest for startstedet i Faldsled; nem vej til ruten fra Als og Sønderjylland.","link":"https://www.molslinjen.dk","path":[[55.1048,10.0816],[55.1066,10.0757],[55.1022,10.066],[55.08,10.0485],[55.0294,10.0127],[54.9961,9.987],[54.9946,9.9853]],"ends":[["Bøjden Færgehavn",55.105,10.082],["Fynshav",54.995,9.985]]},
    {"id":"ferry-helge","name":"M/S Helge: Svendborg – Troense – Valdemars Slot","text":"Veteranbåd, der sejler i Svendborgsund om sommeren med stop ved bl.a. Christiansminde, Troense og Valdemars Slot. Fin genvej eller afslutning på etape 4. Tjek sejlplanen.","link":"https://www.visitsvendborg.dk","path":[[55.0596,10.6148],[55.0587,10.6241],[55.0568,10.6308],[55.0586,10.6348],[55.053,10.6405],[55.0457,10.6452],[55.042,10.6459],[55.0359,10.6461],[55.0351,10.6605],[55.0317,10.6679],[55.0289,10.6657],[55.0215,10.6619],[55.0201,10.6573],[55.0207,10.6564]],"ends":[["Svendborg Havn",55.06,10.615],["Valdemars Slot",55.021,10.656]]},
    {"id":"ferry-strynoe","name":"Strynøfærgen: Rudkøbing – Strynø","text":"Ca. 30 min. Lille ø med keramikere, gårdbutikker og stier. Oplagt hviledagstur fra Rudkøbing.","link":"https://www.langelandkommune.dk","path":[[54.9375,10.7029],[54.9262,10.6733],[54.9041,10.6345],[54.9038,10.6294]],"ends":[["Rudkøbing Havn",54.938,10.703],["Strynø",54.904,10.629]]},
    {"id":"ferry-birkholm","name":"Birkholmposten: Marstal – Birkholm","text":"Ca. 20 min. Postbåd til den bilfri ø Birkholm. Plads til få passagerer, så ring i forvejen.","path":[[54.8552,10.5221],[54.8561,10.5227],[54.8602,10.5221],[54.8894,10.5255],[54.906,10.5242],[54.9102,10.5216],[54.9165,10.5126],[54.9243,10.4982],[54.9273,10.4995]],"ends":[["Marstal Havn",54.855,10.522],["Birkholm",54.927,10.5]]},
    {"id":"ferry-skaroe-drejoe","name":"Højestene: Svendborg – Skarø – Drejø","text":"Svendborg Kommune. Ca. 40 min til Skarø og 1 t 10–20 min til Drejø. Udflugt fra Svendborg.","link":"https://www.svendborg.dk","path":[[55.0592,10.6149],[55.0584,10.6157],[55.0544,10.6156],[55.047,10.6038],[55.0435,10.5931],[55.0412,10.5846],[55.0402,10.5782],[55.0365,10.5628],[55.0117,10.4727],[55.0142,10.4883],[55.0053,10.5039],[54.9981,10.5021],[54.9907,10.4916],[54.9825,10.4799],[54.9728,10.4655],[54.9696,10.4604],[54.9656,10.4555],[54.966,10.437]],"ends":[["Svendborg",55.059,10.615],["Drejø",54.966,10.437]]},
    {"id":"ferry-hjortoe","name":"Hjortøboen: Svendborg – Hjortø","text":"Ca. 1 time. Meget lille båd (12 passagerer), så book i forvejen.","path":[[55.0578,10.6146],[55.0543,10.6161],[55.0467,10.6042],[55.0441,10.5963],[55.0416,10.5877],[55.0399,10.5785],[55.0363,10.5636],[55.0111,10.5089],[55.0001,10.5047],[54.9968,10.5013],[54.9831,10.4814],[54.9698,10.4881],[54.9669,10.4916],[54.9666,10.4918]],"ends":[["Svendborg",55.058,10.615],["Hjortø",54.967,10.492]]},
    {"id":"ferry-avernakoe-lyoe","name":"Ø-færgen: Faaborg – Avernakø – Lyø","text":"Ca. 35 min til Avernakø og 45–80 min til Lyø (afhængig af rækkefølgen). Udflugt fra Faaborg.","link":"https://www.fmk.dk","path":[[55.0931,10.2417],[55.092,10.2401],[55.0886,10.2417],[55.0834,10.2457],[55.0776,10.2413],[55.0729,10.2343],[55.0686,10.2291],[55.0555,10.2337],[55.0398,10.251],[55.0403,10.2507],[55.054,10.1904],[55.0545,10.1653],[55.0523,10.1586]],"ends":[["Faaborg Havn",55.093,10.242],["Avernakø",55.04,10.251],["Lyø",55.052,10.159]]},
    {"id":"ferry-bjoernoe","name":"Bjørnøfærgen: Faaborg – Bjørnø","text":"Ca. 17 min. Den korteste øtur fra Faaborg.","path":[[55.0943,10.2395],[55.0932,10.2387],[55.0906,10.2373],[55.088,10.2395],[55.0856,10.2414],[55.0827,10.2431],[55.0803,10.2445],[55.0758,10.2472],[55.0716,10.2498],[55.0675,10.2518]],"ends":[["Faaborg Havn",55.094,10.24],["Bjørnø",55.068,10.252]]},
    {"id":"ferry-langelandslinjen","name":"Langelandslinjen: Spodsbjerg – Tårs (Lolland)","text":"Ca. 45 min. Vejen til og fra Lolland og Sjælland via Langeland. Telebus kører mellem Spodsbjerg og Rudkøbing (bestil på 63 11 22 55).","link":"https://www.langelandslinjen.dk","path":[[54.935,10.8331],[54.9342,10.8403],[54.8761,10.9953],[54.8744,11.002],[54.875,11.016],[54.8762,11.0294]],"ends":[["Spodsbjerg",54.935,10.833],["Tårs",54.876,11.029]]}
  ],

  towns: [
    { name: "Odense", lat: 55.3959, lon: 10.3883, r: 4.0, size: "city" },
    { name: "Faldsled", lat: 55.1520, lon: 10.1500, r: 0.3, size: "village" },
    { name: "Millinge", lat: 55.1304, lon: 10.2158, r: 0.4, size: "village" },
    { name: "Faaborg", lat: 55.0971, lon: 10.2428, r: 1.2, size: "town" },
    { name: "Ollerup", lat: 55.0690, lon: 10.4976, r: 0.5, size: "village" },
    { name: "Svendborg", lat: 55.0637, lon: 10.6085, r: 2.2, size: "town" },
    { name: "Gudme", lat: 55.1494, lon: 10.7062, r: 0.4, size: "village" },
    { name: "Lundeborg", lat: 55.1387, lon: 10.7864, r: 0.3, size: "village" },
    { name: "Troense", lat: 55.0343, lon: 10.6409, r: 0.4, size: "village" },
    { name: "Vindeby", lat: 55.0400, lon: 10.6170, r: 0.5, size: "village" },
    { name: "Rudkøbing", lat: 54.9378, lon: 10.7168, r: 1.0, size: "town" },
    { name: "Lohals", lat: 55.1349, lon: 10.9053, r: 0.4, size: "village" },
    { name: "Tranekær", lat: 54.9974, lon: 10.8471, r: 0.4, size: "village" },
    { name: "Lindelse", lat: 54.8624, lon: 10.7290, r: 0.3, size: "village" },
    { name: "Marstal", lat: 54.8558, lon: 10.5174, r: 1.0, size: "town" },
    { name: "Ærøskøbing", lat: 54.8897, lon: 10.4112, r: 0.6, size: "town" },
    { name: "Søby", lat: 54.9393, lon: 10.2577, r: 0.5, size: "village" }
  ],

  roads: [
    { id: "road-0", via: [[55.3959,10.3883],[55.0971,10.2428]], ref: "43", name: "Odense – Faaborg", path: [[55.3959,10.3883],[55.3000,10.3300],[55.2000,10.2800],[55.0971,10.2428]] },
    { id: "road-1", via: [[55.0971,10.2428],[55.0637,10.6085]], ref: "44", name: "Faaborg – Svendborg", path: [[55.0971,10.2428],[55.0850,10.3500],[55.0700,10.4800],[55.0637,10.6085]] },
    { id: "road-2", via: [[55.3959,10.3883],[55.0637,10.6085],[55.0400,10.6170],[54.9378,10.7168]], ref: "9", name: "Odense – Svendborg – Tåsinge – Rudkøbing", path: [[55.3959,10.3883],[55.2365,10.4805],[55.0637,10.6085],[55.0400,10.6170],[54.9600,10.6900],[54.9378,10.7168]] },
    { id: "road-3", via: [[55.1349,10.9053],[54.9974,10.8471],[54.9378,10.7168],[54.8284,10.6996]], ref: "305", name: "Langelandsvejen: Lohals – Rudkøbing – Humble", path: [[55.1349,10.9053],[55.0600,10.8900],[54.9974,10.8471],[54.9600,10.7700],[54.9378,10.7168],[54.8624,10.7290],[54.8284,10.6996]] }
  ],

  operators: [
    { id: "dsb", name: "DSB / Arriva (tog)", kind: "train", covers: "Tog Odense–Svendborg og videre til hele landet fra Odense.",
      how: "Køb i DSB-appen eller brug Rejsekort. Billetten gælder også på FynBus i samme rejse, hvis den er købt som én rejse i Rejseplanen.",
      links: [["DSB-appen", "https://www.dsb.dk"], ["Rejseplanen", "https://www.rejseplanen.dk"]] },
    { id: "fynbus", name: "FynBus", kind: "bus", covers: "Bus 141 (Odense–Faaborg), 852 (Faaborg–Faldsled), 900A (Svendborg–Rudkøbing), 912/913 (Langeland) og flextur.",
      how: "Brug Rejsekort, FynBus-appen eller DOT-billetter i Rejseplanen. Flextur bestilles senest 1 time før på 63 11 22 55.",
      links: [["fynbus.dk", "https://www.fynbus.dk"]] },
    { id: "aeroexpressen", name: "ÆrøXpressen", kind: "ferry", covers: "Hurtigfærge Rudkøbing–Marstal.",
      how: "Book på aeroexpressen.dk. Gående kan som regel komme med uden booking uden for højsæsonen.",
      links: [["aeroexpressen.dk", "https://www.aeroexpressen.dk"]] },
    { id: "oefaerger", name: "Småøfærger og M/S Helge", kind: "ferry", covers: "Strynø, Birkholm, Skarø/Drejø, Hjortø, Avernakø/Lyø, Bjørnø og veteranbåden M/S Helge i Svendborgsund.",
      how: "Billet købes som regel om bord eller på kommunens side. Små både har få pladser; ring eller book i forvejen i højsæsonen.",
      links: [["Ø-hop i Øhavet", "https://www.visitsvendborg.com/island-hopping"]] },
    { id: "aeroe", name: "Ærøfærgerne", kind: "ferry", covers: "Færger Søby–Faaborg, Ærøskøbing–Svendborg og Søby–Fynshav, og de gratis busser på Ærø.",
      how: "Book på aeroe-ferry.dk. Busserne på Ærø er gratis og kræver ingen billet.",
      links: [["aeroe-ferry.dk", "https://www.aeroe-ferry.dk"]] }
  ],
  ticketTips: [
    ["Rejseplanen", "Officiel rejseplanlægger for tog, bus og færger i hele Danmark, inkl. flextur.", "https://www.rejseplanen.dk"],
    ["Rejsekort", "Ét kort til tog og bus i hele landet (ikke færgerne til Ærø).", "https://www.rejsekort.dk"]
  ],

  lines: {
    "rail-svendborg": { kind: "train", op: "dsb", name: "Tog Odense – Svendborg", glasgow: "tog til/fra Odense (direkte, ca. 1 time)" },
    "bus-141": { kind: "bus", op: "fynbus", name: "Bus 141 (Odense – Faaborg)", glasgow: "bus 141 til/fra Odense (direkte)" },
    "bus-852": { kind: "bus", op: "fynbus", name: "Bus 852 (Faaborg – Faldsled)", glasgow: "bus 852 til Faaborg og bus 141 til Odense" },
    "bus-900a": { kind: "bus", op: "fynbus", ops: ["fynbus", "dsb"], name: "Bus 900A (Svendborg – Rudkøbing)", glasgow: "bus 900A til Svendborg og tog til Odense", fw: "bus 900A til/fra Svendborg (direkte)" },
    "bus-913": { kind: "bus", op: "fynbus", ops: ["fynbus", "dsb"], name: "Bus 913 (Rudkøbing – Lohals)", glasgow: "bus 913 til Rudkøbing, bus 900A til Svendborg og tog til Odense", fw: "bus 913 til Rudkøbing og bus 900A til Svendborg" },
    "bus-912": { kind: "bus", op: "fynbus", name: "Bus 912 (Rudkøbing – Bagenkop)" },
    "flex": { kind: "bus", op: "fynbus", ops: ["fynbus", "dsb"], name: "Flextur (bestilles)", glasgow: "flextur til Svendborg station og tog til Odense", fw: "flextur til Svendborg (bestil senest 1 time før)" },
    "bus-790": { kind: "bus", op: "aeroe", name: "Bus 790 på Ærø (gratis)" },
    "ferry-aeroexpressen": { kind: "ferry", op: "aeroexpressen", ops: ["aeroexpressen", "fynbus", "dsb"], name: "ÆrøXpressen (Marstal – Rudkøbing)", glasgow: "ÆrøXpressen til Rudkøbing, bus 900A til Svendborg og tog til Odense", fw: "ÆrøXpressen til Rudkøbing og bus 900A til Svendborg" },
    "ferry-svendborg": { kind: "ferry", op: "aeroe", ops: ["aeroe", "dsb"], name: "Ærøfærgen (Ærøskøbing – Svendborg)", glasgow: "Ærøfærgen til Svendborg (75 min) og tog til Odense", fw: "Ærøfærgen til/fra Svendborg (75 min)" },
    "ferry-faaborg": { kind: "ferry", op: "aeroe", ops: ["aeroe", "fynbus"], name: "Ærøfærgen (Søby – Faaborg)", glasgow: "Ærøfærgen til Faaborg (1 time) og bus 141 til Odense" },
    "ferry-helge": { kind: "ferry", op: "oefaerger", ops: ["oefaerger", "dsb"], name: "M/S Helge (Svendborgsund, kun sommer)", glasgow: "M/S Helge til Svendborg og tog til Odense", fw: "M/S Helge til/fra Svendborg (kun sommer)" }
  },

  // Påstigningssteder ved ruten. Koordinater fra OpenStreetMap (tilnærmede for busstop).
  access: [
    { place: "Faldsled", name: "Faldsled, Violstræde (bus)", kind: "bus", lat: 55.1515, lon: 10.1500, lines: ["bus-852"], stage: 0, note: "Rutens start. Få afgange; ellers taxa fra Faaborg (ca. 10 km)." },
    { place: "Svendborg", name: "Svendborg station", kind: "train", lat: 55.0597, lon: 10.6123, lines: ["rail-svendborg", "bus-900a"], stage: 2, note: "Etape 2 slutter og etape 3 begynder ved havnen." },
    { place: "Lundeborg", name: "Lundeborg (flextur)", kind: "bus", lat: 55.1387, lon: 10.7864, lines: ["flex"], stage: 2, note: "Ingen fast bus. Bestil flextur på 63 11 22 55 senest 1 time før." },
    { place: "Svendborg (etape 4)", name: "Svendborg station", kind: "train", lat: 55.0597, lon: 10.6123, lines: ["rail-svendborg", "bus-900a"], stage: 3, note: "Etape 4 begynder ved Svendborgsund-broen." },
    { place: "Svendborg (etape 4)", name: "Svendborg færgehavn (Ærøfærgen og M/S Helge)", kind: "ferry", lat: 55.0585, lon: 10.6150, lines: ["ferry-svendborg", "ferry-helge"], stage: 3, note: "Færge til Ærøskøbing; om sommeren M/S Helge til Troense og Valdemars Slot." },
    { place: "Valdemars Slot", name: "Valdemars Slot, anløbsbro (M/S Helge)", kind: "ferry", lat: 55.0210, lon: 10.6560, lines: ["ferry-helge"], stage: 3, note: "Kun om sommeren. Ca. 500 m fra ruten." },
    { place: "Rudkøbing", name: "Rudkøbing busterminal", kind: "bus", lat: 54.9378, lon: 10.7120, lines: ["bus-900a", "bus-913", "bus-912"], stage: 3, note: "Etape 4 slutter her. Bus 913 til Lohals, hvor etape 5 begynder." },
    { place: "Lohals", name: "Lohals (bus 913)", kind: "bus", lat: 55.1349, lon: 10.9053, lines: ["bus-913"], stage: 4, note: "Start på etape 5." },
    { place: "Tranekær", name: "Tranekær (bus 913)", kind: "bus", lat: 54.9975, lon: 10.8470, lines: ["bus-913"], stage: 4, note: "Stoppet ligger ved slottet." },
    { place: "Rudkøbing (etape 6)", name: "Rudkøbing busterminal", kind: "bus", lat: 54.9378, lon: 10.7120, lines: ["bus-900a", "bus-913", "bus-912"], stage: 5, note: "Etape 6 går gennem byen." },
    { place: "Rudkøbing (etape 6)", name: "Rudkøbing Havn (ÆrøXpressen)", kind: "ferry", lat: 54.9375, lon: 10.7030, lines: ["ferry-aeroexpressen"], stage: 5, note: "Hurtigfærge til Marstal, hvor etape 7 begynder." },
    { place: "Marstal", name: "Marstal Havn", kind: "ferry", lat: 54.8564, lon: 10.5216, lines: ["ferry-aeroexpressen", "bus-790"], stage: 6, note: "ÆrøXpressen og gratis bus." },
    { place: "Ærøskøbing", name: "Ærøskøbing Havn", kind: "ferry", lat: 54.8918, lon: 10.4116, lines: ["ferry-svendborg", "bus-790"], stage: 6, note: "Færge til Svendborg og gratis bus." },
    { place: "Søby", name: "Søby Havn", kind: "ferry", lat: 54.9420, lon: 10.2563, lines: ["ferry-faaborg", "bus-790"], stage: 6, note: "Rutens mål. Færge til Faaborg og gratis bus." }
  ],

  // Bryggerier, kroer og ølbarer. Koordinater fra OpenStreetMap; match = navn i OSM.
  pubs: [
    { name: "Falsled Kro", stage: 0, lat: 55.1529, lon: 10.1477, match: /fal(d)?sled kro/i, text: "Den gamle kro ved startstedet. I dag fin restaurant; ring og hør om en øl i haven før eller efter turen." },
    { name: "Svendborgsund Bryghus", stage: 1, pick: true, lat: 55.0626, lon: 10.6210, match: /svendborgsund bryghus/i, text: "Lokalt bryggeri med tasting room og butik i Svendborg (Kastanie Allé). Godt sted at fejre to dage i benene." },
    { name: "Bogholderiet", stage: 2, pick: true, lat: 55.0591, lon: 10.6170, match: /bogholderiet/i, text: "Ølbar i det gamle pakhus på Frederiksø ved Svendborg Havn, med mange fadøl og udsigt over sundet." },
    { name: "Restaurant Generalen", stage: 4, pick: true, lat: 55.0014, lon: 10.8550, match: /generalen/i, text: "Restaurant i det gamle gæstgiveri ved Tranekær Slot. Frokost med lokale råvarer midt på strækning 5." },
    { name: "Den Gamle Købmandsgaard", stage: 6, pick: true, lat: 54.8882, lon: 10.4112, match: /gamle købmandsgaard/i, text: "Café og købmandsbutik på torvet i Ærøskøbing med øl, kaffe og lokale specialiteter." },
    { name: "Ærø Bryggeri", stage: 6, lat: 54.8511, lon: 10.3964, match: /ærø bryggeri/i, text: "Bryggeri i Store Rise med butik og ølstue (frokost i juli og til midten af august). Ca. 1,5 km fra ruten." }
  ],

  detours: [
    {
      id: "faaborg", name: "Sidegrenen til Faaborg", lat: 55.0944, lon: 10.2409, stage: 0,
      text: "Øhavsstien har en 4,3 km sidegren fra Svanninge Bakker ned til Faaborg. Mange starter eller slutter her, fordi byen har bus til Odense og færge til Søby.",
      plans: [
        { id: "start-faaborg", title: "Start i Faaborg i stedet for Faldsled",
          summary: "Tag bus 141 fra Odense til Faaborg og gå sidegrenen op til Svanninge Bakker, hvor du møder hovedruten.",
          legs: [
            { kind: "bus", ops: ["fynbus"], text: "Bus 141 fra Odense til Faaborg (ca. 50 min)." },
            { kind: "walk", text: "Sidegrenen fra Faaborg op til Svanninge Bakker (4,3 km).", path: [[55.09441,10.24094],[55.09434,10.24112],[55.09463,10.24133],[55.09532,10.24166],[55.09543,10.24111],[55.09749,10.24185],[55.09814,10.24174],[55.09854,10.24147],[55.09928,10.24451],[55.09945,10.24466],[55.09964,10.24469],[55.10088,10.24386],[55.10101,10.24388],[55.10118,10.24411],[55.1013,10.24477],[55.10129,10.24504],[55.10119,10.24546],[55.10118,10.2457],[55.1013,10.24629],[55.10133,10.24733],[55.10112,10.24812],[55.10073,10.25149],[55.10081,10.25175],[55.10121,10.25198],[55.10146,10.25236],[55.10185,10.25333],[55.10166,10.25539],[55.10178,10.25594],[55.10177,10.25614],[55.10164,10.25694],[55.10134,10.2581],[55.10156,10.25846],[55.10177,10.25865],[55.10219,10.25923],[55.10314,10.26011],[55.10382,10.26062],[55.10431,10.26087],[55.10473,10.26098],[55.10502,10.26118],[55.10574,10.26139],[55.10615,10.26141],[55.10669,10.26173],[55.10745,10.26201],[55.10825,10.26247],[55.10859,10.26287],[55.10893,10.26297],[55.10937,10.26332],[55.11036,10.26382],[55.11087,10.2648],[55.11117,10.26487],[55.11134,10.26527],[55.11153,10.26553],[55.11265,10.26612],[55.11341,10.26667],[55.11349,10.2668],[55.11352,10.2671],[55.11357,10.26715],[55.1136,10.26748],[55.11365,10.26759],[55.1139,10.26769],[55.11425,10.26762],[55.11452,10.26776],[55.11476,10.26805],[55.11494,10.26811],[55.11521,10.26845],[55.11528,10.26878],[55.11557,10.26945],[55.11603,10.2699],[55.11666,10.27037],[55.11694,10.27037],[55.11725,10.27063],[55.11767,10.27115],[55.11782,10.27146],[55.11806,10.27256],[55.11925,10.27428]] }
          ] },
        { id: "close-loop", title: "Luk ottetallet med færgen fra Søby",
          summary: "Fra målet i Søby sejler Ærøfærgen til Faaborg (ca. 1 time). Derfra bus 141 til Odense.",
          legs: [
            { kind: "route", text: "Strækning 7 ender i Søby Havn." },
            { kind: "bus", ops: ["aeroe", "fynbus"], text: "Ærøfærgen Søby–Faaborg, derefter bus 141 til Odense." }
          ] }
      ]
    }
  ],

  logistics: {
    toStart: "Tog til Odense. Bus 141 til Faaborg (ca. 50 min) og bus 852 eller taxa til Faldsled. Alternativt start i Faaborg og gå sidegrenen op til ruten.",
    fromEnd: "Fra Søby: Ærøfærgen til Faaborg og bus 141 til Odense. Eller gratis bus 790 til Ærøskøbing og færgen til Svendborg (75 min), hvor toget kører direkte til Odense.",
    notes: [
      "Mellem strækningerne skal du med bus eller færge: Lundeborg–Svendborg (flextur), Rudkøbing–Lohals (bus 913) og Rudkøbing–Marstal (ÆrøXpressen).",
      "Stien er åben fra kl. 6 til solnedgang. Telt må kun slås op på campingpladser, lejrpladser og shelterpladser eller med ejerens tilladelse.",
      "Shelterpladser kan bookes på friluftsliv-sider som udinaturen.dk; mange er gratis.",
      "Bagagetransport: Askeris B&B på Fyn (21 73 06 78) og Claus Nielsen på Ærø (20 33 09 71).",
      "Taxa: TaxaFyn Faaborg 62 61 88 00, Rudkøbing Taxa 62 51 12 58, Byens Taxa Langeland 62 51 10 80, Øens Taxa Ærø 20 20 82 02.",
      "Ved jagt kan dele af stien være lukket. Følg da den skiltede omvej.",
      "Fra Als/Sønderjylland: Alslinjen Fynshav–Bøjden, ca. 7 km fra Faldsled. Fra Lolland: Langelandslinjen Tårs–Spodsbjerg og telebus til Rudkøbing.",
      "Hviledage: småøfærgerne sejler fra Faaborg (Bjørnø, Avernakø, Lyø), Svendborg (Skarø, Drejø, Hjortø), Rudkøbing (Strynø) og Marstal (Birkholm)."
    ]
  }
};
