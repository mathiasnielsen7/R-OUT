/*
 * R-OUT rutepakke: West Highland Way
 * ------------------------------------------------------------
 * Hver rute er én datafil med samme struktur, så Øhavsstien senere
 * blot bliver en ny fil i /routes.
 *
 * Datakilder
 *  - Live (hentes i appen ved første start og gemmes på telefonen):
 *      Rutegeometri, faciliteter, vandløb: OpenStreetMap via Overpass API
 *      Højdedata: Open-Meteo Elevation API (Copernicus DEM 90 m)
 *      Billeder: Wikimedia Commons (geosøgning omkring stedet) + Wikipedia
 *  - Kurateret (denne fil):
 *      Etaper og afstande: walkacrossscotland.co.uk/west-highland-way
 *      Tog: scotrail.co.uk (Glasgow Queen Street–Milngavie ca. 27 min)
 *      Waterbus: cruiselochlomond.co.uk (sæson 2026: 27. marts–1. nov.)
 *      Ardlui-færgen: westhighlandway.org + Wikipedia (Ardlui)
 *      Bus: Scottish Citylink 914/915/916 langs A82 (bustimes.org)
 *
 * VIGTIGT: "fallbackLine" og koordinaterne for kuraterede steder er
 * håndsatte tilnærmelser (typisk 50–300 m præcision). De bruges kun hvis
 * OSM-data ikke kan hentes. Tjek altid mod OSM-laget før brug i felten.
 */
window.ROUTES = window.ROUTES || {};
window.ROUTES["west-highland-way"] = {
  id: "west-highland-way",
  name: "West Highland Way",
  country: "Skotland",
  officialKm: 154,
  lead: "Fra Milngavie nord for Glasgow til Fort William, Gordon Square, langs Loch Lomond, over Rannoch Moor og gennem Glencoe.",
  introText: "fra Milngavie til Fort William, langs Loch Lomond, over Rannoch Moor og gennem Glencoe.",
  start: { name: "Milngavie", lat: 55.9410, lon: -4.3160 },
  end: { name: "Fort William, Gordon Square", lat: 56.8193, lon: -5.1121 },

  // Præcis rutelinje fra OpenStreetMap (superroute-relation 16287 og dens 8 delstrækninger, hentet 24. nov. 2026),
  // forenklet til ca. 3 m nøjagtighed. Kodet som Google polyline (præcision 5). © OpenStreetMap-bidragydere (ODbL).
  track: "y`mtInijYGRMUUj@Az@q@BU]OHeCzBKAyCxCwHpE?rAY`@yBbASCaAr@gC~@QG[NmG{Bi@GcBrAs@fAsEo@yDqBkBeCc@HcAt@iBjBeAtAs@tBqAtHaBvFqBhKsAfCs@~D[|@sChDyD`GUN]CeAaB]NmBrBuBvGcCtEaCdHmClFsAjHcDhM_EzJdAd@SbAYr@WP}A?[TiFzI}@`A{@`@cBV}BdAmBRa@j@WpCYpAiBxCg@HeD_@YVm@hCc@f@eALcAo@wErBm@Jwo@sBkA?mAf@m@m@u@qA}CaByAUcBqBcFiAu@e@yAgByAoCwEuB[Bi@f@DfLGdC{AxNAhDHbFwHmDeCSiD{CiEOqFqCYAa@XmAhEsDpAe@r@e@|A[zAkBpNItBN~CGv@_B~@_F|@oBjBiArBeChIqBhBgBdCs@~Dc@z@uBz@gA]gAw@iAyBmAsDyDgPcA_C{j@rr@yFvGgErDqCfB}EnBoDbA_Fr@mNx@gBVWR_IdAiAdAgG~BW~@cFnDsD|DwDpGQ@qGxNSTG\\eApB}Ytq@Dl@m@vAs@f@cFbLyEbIiAnAIUiAtAaBfAsBlAoFjBK^gAn@sF`AaMxDgAt@{HnHqBbCYt@gGnGg@Aa@dAcBlBq@PsB|BoDxCyChBSh@_@VwKpF_Ax@ZbGIt@NnEGr@_@xA@`BDR|A|@h@lBj@tGhAjKlCtKbArA`BfJPxBL|QShIWnEu@xHgAlFg@bBcAtAm@lC}@fAcAl@m@x@Yv@g@lC_B|DqR`WeBbAgA`Ae@N{N\\mGfA{JpEqPfKu@n@Wx@Cz@gA_@mA}@{A_@Mo@]KiAz@gCn@_AlCPxAOXu@oAq@eHiCy_@_C{@oEB]ScCRs@g@k@CgLY_BSkBAkA\\oEMy@]_BhCqAxC}B|CgBtDwDhE_@TmB`@sAdBeExA_Af@s@x@uBtG[nDg@|CMhDOzA_B~G^tAm@~@Ol@B|CaBxJYlCM~BDrDeAjPHfBb@|AXnBBvCHz@h@nAdAnAXn@TxA?jBMrCHfFSlDFjEYhBiCxIgDdQwC~KSdBM|EO`A_J|HgBnCg@jBYhNk@~C[tCL`Ja@nEDfA`BzJ`@lFYbBu@jAgCv@mCXwAOOn@e@|G]|@{GxIYRyAN{@^w@x@s@@QP[vAWpHuAhBwDRwA_@g@PsB?gA[kBK]Xi@pAuA`AS\\SdA]`M_@jEUnKEv@g@lBEfADz@OpACdAxAtElA`CPlAVVFzA\\tAMpCl@nIAb@YnAEjCw@|CEpBNnISbDs@tDQjDq@vB?hBg@rGq@tDAt@Mv@Sf@SzCVFFVQ|CJzAvDdQ`@lAdCtC`@fBpA`Dz@dBr@t@Tj@\\~A`AzAdC~Ih@lAPdBl@jBpBnC\\tA`A|Bn@lDpBpITVj@GnAr@T@`@d@z@\\`BgA~@cEdBm@Ru@j@w@bA[RJh@xAdAt@t@~@|ApE`AhA`Dr@fBjAZCjBsAnAR_@bEBfCrAjD|An@Nn@?zBZRLhCd@pAp@k@bB@`Au@t@?[zFyAhGOdB@|ALhAt@nC?XLRvAjFS`BBxAId@Of@WFw@|@s@VGURm@?eAo@{@OH?lAu@E@rCSr@IH_@S_At@_@IcAh@y@D_BgA}AKu@FgCbAeBxDm@zHc@xAuClFeBvA{@~Bm@zE?bALrBEzBeB~GMhASd@YFQKm@aAc@wA[i@]Cw@d@_@?{@m@g@u@g@WcCg@mA{@}AUwCKOo@sG~AkB~AsAjB{ApEuArFi@tCe@z@]|AyEtMgEdFEv@wMtUgA^IRyCpB_@|CeBdCOj@QrEp@vCbAdCJnAETw@b@iBhDc@bEKViAKkAXmAfAQb@IjAVfCKpAMJaA?gBo@eAh@aDMc@^_JlQa@Bi@Y}AnJi@pAOvAa@~@@b@Uj@Eh@s@x@e@vA[j@m@l@{B\\sAb@{@l@cIlIiDvFQFwDtGkHvHR`BdAz@MhAf@dAAfDF`@Zd@d@zBIfAi@xAw@f@s@~A_@`@_@BIYe@ICPJz@QZFr@EN_@Dg@s@e@Og@h@A|@I?Gn@UZ@d@i@pCi@nAQ?MXk@zCiArAG^Bb@j@~B?p@Qr@OzBOt@_BhEa@F_@j@_@AONe@GyCfAkAjBiBpBo@fB]nDo@bDYRGh@jApJDvDSd@UFq@[MDsB`De@zA@`BLt@|@nBH^@rAGd@ORqBzAi@~A}@hBAh@h@|CN|AMtB^nDy@xDa@~@yAtAa@pAuAxBULiBQ_Aj@{Ab@{AKi@Pg@|@CX\\rBCvA_@x@_DfEoAr@o@UgA@e@PyBtBcApCcAjA]Ds@o@m@?o@VsCrCcCxDcApCm@n@cAT]XG~@HtBExAB`Ba@fBuA`AoBc@aBr@]x@gArA_@jCs@zBGz@jAtBR`AAx@kArA_BXuBpAYb@UrAQ\\iA^e@`AaAYeA|Cs@|@k@Zs@hAkAb@}AoBk@IkATu@o@}@O}CsAm@b@sA`C_BdEcDjBaAXc@b@yAWaBH]P[Ik@~@qAuAgA[}@RiCjCe@Ri@O}AJ}A`@_AFgAGgFkCwCQ}AoAcHxB_BxBqFdFiFnCyBfBgBh@kBdCO|@gA`AqA~@mBRcKnJmAN{@`@yBpCkHjGoBtDkB`HW^WzAu@lBMjBgAzC[lBo@hBm@~@c@fBm@Ro@o@c@f@yAa@e@\\iAfEmA~AgAzBIlB{@zA{@V}@|BuAx@iAnA}@USXArBg@tBkAt@oApCiAvAwBzAwA|B{Aj@i@b@wAX_A~AmCd@uAn@cGfEsDdDaAvB]hDm@lC}DjGeCzCmAToDtDg@`BwBp@}@fBo@^_CbCsCh@_C~@gAJeA|@g@DyAWgNdBgBbAoBPgAr@_HhAg@d@Ah@h@x@Pv@Mj@g@p@aATeFKmAaCs@_@oA?{E`AeACiCsAuHmAmGk@mA}@}BwCuBsA}B_Aq@_BwByBsBcD_A_@oBIoBaBkAa@sB\\m@Au@o@eB{@mCbAqFuA{@EuCn@kCEqBZeCtAcAx@wAvBc@TaAHsAc@w@aCqEdAqAh@iInAk@^Q\\u@lCe@p@gBn@yAxAqD\\uAb@mCnAy@dAi@V{PbDYXo@dCwAhBiAb@kDc@w@JcBYsGRgArAkD|@{B|BqDj@o@l@i@jAm@h@}BhAkH~AiBGsB]}@L_CAW[SmBSc@OBWh@c@\\ATLhAUvA[h@eFt@sF~Bm@EkBb@gACsDbDcBbAO\\Gr@a@z@H~@Cj@i@bCkAdBoAZyAz@gAbA_AzDmAxBwBjA_AdAiEbDy@`@}@HSLQ`@}@b@u@MgALcDWq@m@kFsBeBgBm@MwAoBwAs@iBcBqAl@aBPw@cAsBK_B`@{@WoAA}AXcG`@kAOoC?u@J_Ab@yD_AgCh@oCGqCxAwARcAYoItAmCa@{BCiCTeEEaKqDgCU{CcAsCrAgD`@cFBaGpB}AHsBx@aDGsA~@qCn@wAr@eAzAoCfCiAQ_AaAg@UqA@{Bp@cAEmATk@EmCz@_GQsC~Ag@j@gElB_BPIOSLMYc@@q@^}@pA}@b@s@D{@l@[v@cAhAYnBq@^iD~Ci@~Ba@j@gCf@sApA}BlAgARoA?aA\\m@fAy@fCoB`Ao@nA}BRqCxDq@XsA@_CjAaAnA{AdAYbBY`@sA@i@NkBO{@w@eAr@m@Kc@h@QGYNCT]JcBtCuAlAs@a@q@@oAg@}AzAy@b@[A{@n@_Bf@q@EeAt@]DgAm@W]w@^e@bAc@CcAw@UNWOi@z@URW?sAfBkAT_BvA}@Rk@`@YE_A^q@x@}@Fw@bBgBJw@\\eASiAPgAfBE`@c@fAkARg@~@u@AGb@g@SeAbB}D|AeBdAgHrFm@?_A\\eDq@qBvAkFf@oFbBm@Ie@b@kClAoAhAYG_AHi@[s@oBiF]sJhCoAh@}ADs@Ay@c@oAS_FAwC_A{Ii@_EqAuEqCyAk@qB}AcA_BiEsI}AoBE{B[_C}AuGGsA_@mAK_BOu@e@gIk@_Eg@qI{AkCsA}AgCgE}AoASa@uBsHwAi@SYSyAeAuBW{BiAeBu@cCCqA^cBEgCu@eHSsDWcA_AkAi@gDoBiCQuAe@aHQw@IeBw@mB_@sB_DeFyAiA{@uCiAe@{AyBu@e@oAyAk@QO}@SY_@_B]m@kAi@Oa@c@iDE}@DcCcAsG[_E]aCgByHk@cAUGa@A{@\\iBCkAs@k@oCYkDs@k@eA}Au@{Ee@sAy@TDaEEgAa@kAmAyBy@_@_AgAQ@wBqB{@oAc@{AEo@s@qA_B}@{E_FkAk@Oe@wAuAaBiCoDuBg@iBU[o@yEc@uFcAaB_@EWl@i@Jo@pAcF_FkB}@s@j@{@?qBwAqARcA_Ak@qA{@aA{@kBu@gAcCeAuAqB_DwC{BkEa@wAmAGoBfAwC{@iEoGmAMgBgByAaCwFcF_@u@O}AuCwG_BoBgBKUSmByFWmDe@eDo@gCOeAg@w@m@iCSiBo@uBEwDP{AU{DkCgHe@o@sAu@_@Ea@i@eDaBw@gAcAEa@UW_@c@cBaA_AETaAx@y@Fi@\\aBWm@Hs@nBMt@FpEAhEm@vE{@jEItASV_AT]d@H`I]xBc@nAaAx@Uj@g@hGGrCRdIQtAc@zAkAfGs@|@GVEpARxEKv@OV_@Xm@Ck@PmAdBs@Nq@p@sBp@_AKILAn@OR_A_@O[WwAIG{Bf@aAy@w@tAo@nBkAxAmADeBu@c@ByBbDe@tAMNeAFsD~DUBw@e@wCt@]p@S`AkA`A_@bBk@`BgBpBeARkAUkAXg@G{Aq@a@LuDrCKjCu@bCi@PM^CxA`@~BBfBIZ}B|Cg@CMQ{@qC{CqFs@MuAn@wAcBa@t@eB`BEd@a@n@mCtCg@Vi@?Og@SPwDjFe@bAa@N[]_AEiAbAw@{BgAyA{@q@{Bo@gAmBqCcCSTKd@]VyAROlAOZyFnCq@hAqAhEoBlCw@tBgElRaBnBq@pAyAdEs@zDrAnFbEtHj@bB`@|ENpIl@n@Jd@@bCO|@|AxMCdDw@rJUjA{@z@h@hB@~@GpCe@vCHlE\\jDB|CIbA_DhNw@f@gAS}@n@kAlDZzAvAt@h@zBHdAKhCr@lCJvA?xCb@jBId@_Du@o@Dg@UMFGd@BvBGd@]xBw@dB_BHoA~AyAN{@bA}BjB}BdAYl@y@xC_BbBgApBy@n@k@t@m@lBaCfDkAlDu@vD}BrD{C~BmBrDSxE?|Bi@TL^D|@wAbGFj@\\t@CF_@O{A`@iDCoDpAQCYQgAgBgBoAeAMeA_@yDiCiCiCqHuEc@QiDM{Aj@a@O_@o@qAaAqGwDqAD{@ZuA@uEsCi@K{@BwAx@eDEgBkBW@mDrA_CXgGnBgDf@mExCcCN_Dl@mCdA_AbA_ANwAx@sCl@{C`BaJhBmAIeBLqAt@qAH{Ar@eAnACTi@t@AdAKLSjC{AdBk@T{CFyIhAmFtB_CfCe@XwAImOdD{G`@yD`CwEF{Aj@wAHwElAeFmCaC}BuBEa@k@}@{Ce@u@[SmCAiFZ_BRwBbAaBIw@dO}BvHoCbEeCtFeL~]kCfKyAfDc@hCiB~HsD`D_EtFcSvc@aBfEsAb@_BhCiAdAkGrMqT|ZmBlAmErE}@b@uG|GqFtD_Ad@mBLcHjFmIzCiCVgAl@cDpEgFfEeCrDeN~OD|BE^{Ah@u@t@e@lB]tKCrMYvCI\\YVQ~@o@l@sAjDc@tAEfA[Bu@`BqJxJ_AzA}DbAc@|@UbBeAfAgBrDyCpAmBvA]~@sAjGsAxBBj@bA~@`BvCn@h@|AHX\\?j@e@^sA^sAdCoEr@aBzB_GxDiA?m@S}@ZaArC_AnAe@lAg@`@Kl@LlBT`AElBmAzCsDdG{@jFChCsAHMLCl@`@jCAVu@Z_AFURGZNtCl@pDG`@w@TMt@dAxG?vBRTL~AnArEv@hMTbAM|B}DvHq@xB^nD`CzNH`ABvIGpBYzAs@~@eACoFmCgC]sALcDnC}@\\kBQsCaCm@KoBd@aJzDoAHgAi@sBuAqDkE_Aw@yEyIsFaJmDiH[eAqAkJk@}AeHsHiKoMkGaGmDmF_A{@eCyAaFsA{BcCqAcAcTkHuJq@iJ{FcFkCgQ{He@GmC|@cBF{EoA_BQkF@s@\\}@r@{@nAaOf[gAn@}Bp@yFhF}@h@eARqSdBwB@eExByEn@gCH}A^u@z@sFfJe@j@mo@j`@qKnCaDkAkD]cHbBmC_@uBm@kGbCaKSkD`@w@EmBcAiWcSaK{LmAkAaF{CqBo@wBiAsCeCuD@oDUaGJaAVgDdCiHfEgCn@sDd@yAa@cAZoAhAo@LgAr@wBfCeDdAeBbA{LtM{@pBmArJWlA{@nByB~CeEhLwCxJuFbT{Gn\\UVmCjAw@`A{@zBoDg@{CdAa@hASbBy@tAmElBwDvByCM_AVkAt@aCb@{GXYKkF|Cg@f@uI`N_EdI_DjFeAnA_P`c@uA|EqB_BaCg@iFn@[dPE`IFtR`@v_@cA|Ma@BWx@{DfHy@fCq@pGwB|FsCzDc@nAkArB]xA{D|H_BhJHpJp@tHQzBHp@OfB?nDe@xHFhCIxAMV`@dEPzFMxA{AnIa@|DPrDCpA{AfKm@rF]dAS`Di@pEFtEs@xDc@|EQj@YL}@zHcAzEcA`DmFtXBHo@pDy@~CGh@Fd@o@xDUtCSVk@nFYtD?hEKx@UHETe@Gm@_@Y@_AnAe@Sy@l@USm@VOOu@Ja@Z{@dBqAhAcAJq@g@UFwAzByAhAm@e@q@ES^i@\\YpCe@bA@x@qAlDQz@m@dAc@xAo@\\kAG_Av@Gh@Ht@CTWPg@OMhAo@g@_@DGh@UIEHFx@E\\w@_@e@d@Az@Hn@GPsBuCYKb@jE?h@Ml@O?C~@KRwCsAsC`@k@\\iDp@KRq@X]x@Kr@e@|@KFe@[Y?o@jAQ`A]De@v@sApAmCfAU^{@B_@T{B~BUdAOHeB]eB~@i@_Aq@uBOAYXa@M]RoEoDoB}@gBIeBe@iBmAeAgA}KAiCc@gANO|AZrEIf@YFYKM_@]yCUWm@rA_AnAw@rBGt@RxBIhAOJoB}AIDBr@~@fFCPyB_BWDo@n@u@NQSk@J{@W_BbBwCpEGn@ShNm@tD_AxD_BrP{@jBa@|As@bBg@lFaArCQxBCtCa@`CUL_AvBSxBo@jDYh@{A`BM~@k@~@q@`Ce@|@Ij@e@I_@eFMOOBi@z@eBzI[vCHfApCzFlAlA`Cr@vCvCxAz@Z`@LZG\\oA^O`@hB`Ef@lB?f@OVoAHeAx@wBRIT?p@HTh@f@?bCGVqAv@oCVi@TmHpJgAx@mAZk@C_Aa@yAEuCiA}A[oBC}@WuA{@wIcJgCuAk@HeArA{BB}At@sA|Be@dEc@fCSrDw@tH{A|Gk@fEg@S_AeBc@yBe@Yg@C[h@QjBBnCIbAeJjQFrGn@nBNlAG~@x@jEGTc@j@DRgDzDgHrJe@xAIpBFjBPdBn@`DVlDGrBYpBKjBq@|B^`FMh@y@v@}BrA_ChHKlAErEMrAExBLtAOXMIUf@eAAkBvAo@rCTpCChD{@nIRv@C`DS@}Aq@`@`D@p@O\\q@YOAENHLTxDYd@i@q@[BgAjCuA~Eo@rAk@pBGz@c@nAg@vDJdCu@tIAnBUzB\\pBYnC@`@XjAFv@KpDSbAs@b@UbAaAdMk@zBW|Bq@jDGpFkAhDaBbHW~F_AnGyCpK_G|XgAdH[nFe@zAa@fCy@`Oe@~EYlFg@rBsAfMQd@_Az@EVAdC[|B?nGGjAa@bCM~Oi@dDQ~Di@pDB`Fu@rLAnCQ`DRrEOzAOh@oB`DiAhMDpDPpBI`B^lF\\vMPnCEzFP~DPx@M^UDI~AVlCEhBXbFKzBB~DGbBHxC^xAd@dLfAzMXdBx@~ABdD\\~CfBvGnA~Bb@nCFdA[zACnA^vCTzI]tCC`Ht@nFzA~Ud@tBBjAf@pDhAhG|@rD\\|D@v@^nC?xAzAzKN~CApBm@xCKrAe@dBq@fEsAfBa@bAkCnEm@|Ak@p@Y`AiARwAt@cBrCuD`CqElEkMdSoCzFmA~DkDlGm@\\mABwEnBaBXgGhCuHb@qDr@gHfEkBhByALyFYmA]e@k@iAe@mDSy@_AaA[s@QsB@gCyAiBI{A_CiA}B]Ek@b@_ABOKq@TuC[We@{@k@uKeEq@OKL[Kw@HgDsAg@G_ByAiC?kC]sDyBkBNcAXcAK_@w@kCsCUw@iBiB_HaAiDeB{@aA]@kAo@w@JOU@oBgN_d@iC{Lk@_B}B{Mw@uCW_Cy@kC{AiDs@iCa@c@Qi@_@iBi@{As@iEi@c@eBmEuEiEEUk@WYFYW?Qd@W@Yq@kAGc@eAeCwHaOu@u@eAgBqCaGoCyCo@aEKSa@NkDoAaBBeBQeEcB{@Ea@FKReG[}CpC[j@UdAkAx@q@DuBc@yA_AU{@IoCW]SL_@hASLyAf@wBpAeCr@WI?e@j@iAHy@A}@O_A}AsAMw@D}@d@gAVwBpBuBdAgHhAqEI_@UCyBfDaBj@}@fBqCrBU`@_AlCeAhE_AjCQ|AMtJaB|Be@~AaCrFmGhCiHxD_DpAuCf@wAGoA\\uBdAoFJqAx@iCDo@PiBzBYFsChGk@v@s@d@}AN_CxAoBn@yDfD{@KaCcAUmAc@GMk@E_@Hi@\\gAVMHg@@{@q@sDI_AEyK}@BqDm@wAEuANiEhA_DQoCb@kAi@iAyAwBwA{D{@_ADi@Xi@z@cBxE}BhEq@t@_IzD}Dh@m@x@}@`DcAnCKxBHxCEnCSxDw@xHUfNc@`KGtMFnBkAnMEjABzAbKpk@J~@BdC`@~BMp@Hl@KlAHJnAzI?v@|LlWtB|F",

  // Overpass: navn på OSM-ruterelationen (route=hiking)
  osm: { relationName: "West Highland Way", routeTypes: "hiking|foot" },

  // Tilnærmet linje [lat, lon, højde m] – kun reserve
  fallbackLine: [
    [55.9410,-4.3160,50],[55.9480,-4.3175,60],[55.9560,-4.3215,90],[55.9640,-4.3270,110],
    [55.9705,-4.3335,120],[55.9790,-4.3430,130],[55.9860,-4.3530,110],[55.9935,-4.3640,90],
    [55.9985,-4.3720,80],[56.0080,-4.3850,70],[56.0170,-4.3990,60],[56.0280,-4.4130,50],
    [56.0400,-4.4300,30],[56.0500,-4.4420,70],[56.0600,-4.4480,80],[56.0660,-4.4490,90],
    [56.0730,-4.4620,130],[56.0790,-4.4790,160],[56.0850,-4.4960,200],[56.0910,-4.5100,250],
    [56.0975,-4.5210,330],[56.0960,-4.5300,300],[56.0900,-4.5350,150],[56.0835,-4.5370,20],
    [56.0880,-4.5440,20],[56.0960,-4.5560,15],[56.1040,-4.5680,30],[56.1110,-4.5770,20],
    [56.1210,-4.5870,40],[56.1300,-4.5970,25],[56.1400,-4.6150,60],[56.1470,-4.6300,30],
    [56.1530,-4.6420,10],[56.1620,-4.6450,20],[56.1750,-4.6550,40],[56.1880,-4.6650,60],
    [56.2010,-4.6730,40],[56.2150,-4.6800,30],[56.2280,-4.6850,20],[56.2400,-4.6880,20],
    [56.2510,-4.6930,15],[56.2650,-4.6990,20],[56.2790,-4.7050,30],[56.2920,-4.7090,120],
    [56.3000,-4.7130,80],[56.3120,-4.7180,130],[56.3230,-4.7200,40],[56.3300,-4.7190,15],
    [56.3420,-4.7080,60],[56.3540,-4.6990,100],[56.3650,-4.6900,120],[56.3740,-4.6720,170],
    [56.3820,-4.6500,200],[56.3870,-4.6280,230],[56.3960,-4.6330,250],[56.4050,-4.6440,180],
    [56.4140,-4.6680,190],[56.4180,-4.6930,200],[56.4270,-4.7030,230],[56.4350,-4.7110,250],
    [56.4480,-4.7260,280],[56.4600,-4.7390,300],[56.4760,-4.7480,260],[56.4920,-4.7550,230],
    [56.5050,-4.7610,200],[56.5160,-4.7660,180],[56.5240,-4.7790,320],[56.5300,-4.7920,180],
    [56.5360,-4.7950,170],[56.5480,-4.7990,230],[56.5600,-4.8010,290],[56.5750,-4.8020,320],
    [56.5900,-4.8020,330],[56.6050,-4.8000,320],[56.6200,-4.8120,400],[56.6350,-4.8300,350],
    [56.6440,-4.8400,280],[56.6510,-4.8480,250],[56.6560,-4.8800,270],[56.6590,-4.9100,280],
    [56.6600,-4.9290,290],[56.6680,-4.9310,420],[56.6750,-4.9310,548],[56.6880,-4.9400,450],
    [56.7000,-4.9500,300],[56.7080,-4.9580,150],[56.7130,-4.9650,10],[56.7210,-4.9760,200],
    [56.7260,-4.9950,320],[56.7300,-5.0250,330],[56.7340,-5.0550,300],[56.7420,-5.0850,260],
    [56.7560,-5.1080,220],[56.7700,-5.1210,230],[56.7850,-5.1250,250],[56.7950,-5.1150,200],
    [56.8060,-5.1050,120],[56.8110,-5.0990,40],[56.8150,-5.1060,20],[56.8193,-5.1121,15]
  ],

  // Officielle etaper (walkacrossscotland.co.uk). maxEle = etapens højeste punkt.
  stages: [
    { desc: 'Et blødt første døgn: fra forstaden gennem Mugdock-skoven og ud i det åbne landbrugsland under Campsie Fells. Stien følger en gammel jernbanedæmning forbi Glengoyne-destilleriet, og Loch Lomond-bjergene dukker op i horisonten.', from: "Milngavie", to: "Drymen", km: 19.5, maxEle: 140 },
    { desc: 'Gennem Garadhban-skoven og op over Conic Hill, hvor Highland Boundary Fault deler landskabet i to. Fra toppen ligger Loch Lomond og øerne lige under dig. Nedstigningen til Balmaha er stejl.', from: "Drymen", to: "Balmaha", km: 12.0, maxEle: 315, note: "Over Conic Hill. Alternativ rute uden om bakken ved lammesæson (april–maj)." },
    { desc: 'Langs Loch Lomonds østbred gennem egeskov og forbi små sandbugter. Korte, stejle stigninger over skovklædte næs, men ellers en rolig dag ved vandet med Ben Lomond tårnende over Rowardennan.', from: "Balmaha", to: "Rowardennan", km: 12.0, maxEle: 90 },
    { desc: 'Først en bred skovvej højt over søen, så smallere sti tæt på vandet. Dagen ender ved Inversnaid-vandfaldet, hvor bækken styrter ned lige ved hotellet.', from: "Rowardennan", to: "Inversnaid", km: 11.2, maxEle: 131 },
    { desc: 'Rutens mest uvejsomme stykke: rødder, sten og klippetrin langs søbredden forbi Rob Roys hule. Langsomt men smukt. Ved Ardleish kan man hejse kuglen og tage færgen til Ardlui.', from: "Inversnaid", to: "Inverarnan", km: 10.4, maxEle: 103, note: "Den mest teknisk krævende strækning: rødder og klipper langs Loch Lomond." },
    { desc: 'Op gennem Glen Falloch langs floden med vandfaldene Falls of Falloch. Dalen åbner sig, og man krydser under jernbanen og A82 på vej mod Crianlarich.', from: "Inverarnan", to: "Crianlarich", km: 10.0, maxEle: 250, note: "Crianlarich ligger ca. 1 km nede ad sidesti fra ruten." },
    { desc: "Gennem nåleskov med udsigt over Strathfillan, forbi ruinerne af St Fillan's Priory og Lochan of the Lost Sword. Tyndrum er det sidste sted med reelle indkøb i lang tid.", from: "Crianlarich", to: "Tyndrum", km: 10.0, maxEle: 335 },
    { desc: 'Den gamle militærvej fører gennem en bred dal mellem kegleformede bjerge med Beinn Dorain som det store blikfang. Let underlag og god fart.', from: "Tyndrum", to: "Bridge of Orchy", km: 11.2, maxEle: 330 },
    { desc: 'Over Mam Carraigh til Loch Tulla og videre ud på Rannoch Moor: øde højmose, søer og et enormt himmelrum. Ingen ly undervejs. Mod slutningen dukker Buachaille Etive Mòr op ved indgangen til Glencoe.', from: "Bridge of Orchy", to: "Kings House Hotel", km: 19.3, maxEle: 450, note: "Rannoch Moor: ingen faciliteter og ingen ly. Fyld vand op inden." },
    { desc: "Forbi Buachaille Etive Mòr og op ad Devil's Staircase til rutens højeste punkt med udsigt til Glencoe og Ben Nevis. En lang nedstigning bringer dig til Kinlochleven ved fjorden.", from: "Kings House Hotel", to: "Kinlochleven", km: 14.2, maxEle: 550, note: "Devil's Staircase er rutens højeste punkt." },
    { desc: 'Op ad den gamle militærvej til Lairigmor-dalen, forbi jernalderfortet Dùn Deardail og ned gennem Glen Nevis med Ben Nevis ved siden af. Målet er Gordon Square i Fort William.', from: "Kinlochleven", to: "Fort William", km: 24.2, maxEle: 330 }
  ],

  // Kuraterede steder. type: sleep | food | shop | toilet | attraction | viewpoint | memorial | water | camp | info
  // wiki: Wikipedia-titel (en) til tekst og billede. Koordinater er tilnærmede.
  places: [
    { name: "Startobelisken, Milngavie", type: "attraction", lat: 55.9410, lon: -4.3160, text: "Granitobelisken i Douglas Street markerer rutens officielle start.", wiki: "West_Highland_Way" },
    { name: "Milngavie centrum", type: "shop", lat: 55.9415, lon: -4.3150, text: "Supermarkeder, apotek og outdoorbutik. Sidste store indkøb før Drymen." },
    { name: "Mugdock Country Park", type: "attraction", lat: 55.9600, lon: -4.3250, text: "Skov og søer lige nord for byen, med ruiner af Mugdock Castle.", wiki: "Mugdock_Country_Park" },
    { name: "Dumgoyach Standing Stones", type: "memorial", lat: 55.9980, lon: -4.3700, text: "Bronzealder-stenrække tæt på stien, under Dumgoyach Hill.", wiki: "Dumgoyach" },
    { name: "Glengoyne Distillery", type: "attraction", lat: 56.0090, lon: -4.3830, text: "Whiskydestilleri ca. 300 m fra stien ved Dumgoyne. Rundvisninger.", wiki: "Glengoyne_distillery" },
    { name: "Drymen", type: "sleep", lat: 56.0660, lon: -4.4510, text: "Landsby med hoteller, B&B og The Clachan Inn, som regnes for en af Skotlands ældste licenserede pubber.", wiki: "Drymen" },
    { name: "Drymen: købmand og pub", type: "shop", lat: 56.0665, lon: -4.4525, text: "Købmand, apotek og flere spisesteder omkring The Square." },
    { name: "Conic Hill", type: "viewpoint", lat: 56.0989, lon: -4.5297, text: "361 m. Bakken ligger på Highland Boundary Fault og giver første store udsigt over Loch Lomond og øerne.", wiki: "Conic_Hill" },
    { name: "Balmaha", type: "food", lat: 56.0835, lon: -4.5370, text: "The Oak Tree Inn, lille butik og besøgscenter med toiletter.", wiki: "Balmaha" },
    { name: "Balmaha besøgscenter (toiletter)", type: "toilet", lat: 56.0845, lon: -4.5360, text: "Nationalparkens besøgscenter med offentlige toiletter." },
    { name: "Inchcailloch", type: "attraction", lat: 56.0790, lon: -4.5560, text: "Ø i Loch Lomond med gravplads og naturstier. Båd fra Balmaha.", wiki: "Inchcailloch" },
    { name: "Cashel Campsite", type: "camp", lat: 56.1110, lon: -4.5770, text: "Campingplads ved søbredden med bad og lille butik." },
    { name: "Rowardennan Hotel & vandrerhjem", type: "sleep", lat: 56.1530, lon: -4.6420, text: "Hotel med bar og SYHA-vandrerhjem. Toiletter ved parkeringspladsen. Waterbus til Tarbet og Luss i sæsonen.", wiki: "Rowardennan" },
    { name: "Rowardennan toiletter", type: "toilet", lat: 56.1515, lon: -4.6410, text: "Offentlige toiletter ved parkeringspladsen til Ben Lomond." },
    { name: "Ben Lomond", type: "viewpoint", lat: 56.1902, lon: -4.6326, text: "974 m. Valgfri afstikker fra Rowardennan (ca. 5 timer t/r). Ikke en del af ruten.", wiki: "Ben_Lomond" },
    { name: "Inversnaid Hotel", type: "sleep", lat: 56.2400, lon: -4.6880, text: "Stort hotel ved søen. Bar, toiletter og waterbus-mole.", wiki: "Inversnaid" },
    { name: "Inversnaid Falls", type: "viewpoint", lat: 56.2395, lon: -4.6870, text: "Vandfaldet lige ved hotellet, kendt fra Gerard Manley Hopkins' digt.", wiki: "Inversnaid" },
    { name: "Rob Roy's Cave", type: "attraction", lat: 56.2510, lon: -4.6930, text: "Klippehule i urene nord for Inversnaid, ifølge sagnet brugt af Rob Roy MacGregor.", wiki: "Rob_Roy_MacGregor" },
    { name: "Doune Byre Bothy", type: "sleep", lat: 56.2920, lon: -4.7090, text: "Simpel, gratis bothy uden faciliteter." },
    { name: "Beinglas Farm", type: "camp", lat: 56.3300, lon: -4.7190, text: "Campingplads, hytter og restaurant/bar." },
    { name: "Falls of Falloch", type: "viewpoint", lat: 56.3480, lon: -4.6930, text: "Vandfald tæt på stien, adgang fra A82 på den anden side af floden.", wiki: "Falls_of_Falloch" },
    { name: "Crianlarich", type: "sleep", lat: 56.3905, lon: -4.6170, text: "Vandrerhjem, hoteller, lille butik, offentlige toiletter og togstation. Ca. 1 km fra stien.", wiki: "Crianlarich" },
    { name: "Crianlarich toiletter", type: "toilet", lat: 56.3900, lon: -4.6190, text: "Offentlige toiletter ved busstoppestedet." },
    { name: "St Fillan's Priory", type: "memorial", lat: 56.4055, lon: -4.6450, text: "Ruin af middelalderpriorat ved Kirkton Farm.", wiki: "St_Fillan's_Priory" },
    { name: "Strathfillan Wigwams", type: "camp", lat: 56.4140, lon: -4.6680, text: "Hytter (wigwams) og camping på Auchtertyre Farm med lille butik." },
    { name: "Lochan of the Lost Sword", type: "memorial", lat: 56.4180, lon: -4.6930, text: "Ifølge sagnet kastede Robert the Bruces hær deres tunge våben i søen efter slaget ved Dalrigh i 1306.", wiki: "Battle_of_Dalrigh" },
    { name: "Tyndrum", type: "food", lat: 56.4350, lon: -4.7110, text: "The Green Welly Stop, The Real Food Café, købmand, hostels og to togstationer.", wiki: "Tyndrum" },
    { name: "Tyndrum: købmand og toiletter", type: "shop", lat: 56.4355, lon: -4.7120, text: "Købmand og offentlige toiletter ved hovedvejen. Sidste reelle indkøb før Kinlochleven." },
    { name: "Bridge of Orchy Hotel", type: "sleep", lat: 56.5160, lon: -4.7680, text: "Hotel med bar og bunkhouse ved stationen.", wiki: "Bridge_of_Orchy" },
    { name: "Mam Carraigh", type: "viewpoint", lat: 56.5240, lon: -4.7790, text: "Udsigtspunkt over Loch Tulla og Black Mount. Har en varde." },
    { name: "Inveroran Hotel", type: "sleep", lat: 56.5300, lon: -4.7920, text: "Gammel kro fra drivertiden. Begrænset antal værelser." },
    { name: "Rannoch Moor", type: "viewpoint", lat: 56.5900, lon: -4.8020, text: "Øde højmose på den gamle militærvej. Ingen ly eller faciliteter i ca. 15 km.", wiki: "Rannoch_Moor" },
    { name: "Glencoe Mountain Resort", type: "food", lat: 56.6350, lon: -4.8300, text: "Café og toiletter ved skiliften. Også hytter (pods).", wiki: "Glencoe_Mountain_Resort" },
    { name: "Kingshouse Hotel", type: "sleep", lat: 56.6510, lon: -4.8480, text: "Et af Skotlands ældste kroer, nyrenoveret med bunkhouse.", wiki: "Kingshouse_Hotel" },
    { name: "Buachaille Etive Mòr", type: "viewpoint", lat: 56.6460, lon: -4.9000, text: "Det klassiske Glencoe-motiv ses fra stien mellem Kingshouse og Altnafeadh.", wiki: "Buachaille_Etive_Mòr" },
    { name: "Devil's Staircase (toppen)", type: "viewpoint", lat: 56.6750, lon: -4.9310, text: "548 m – rutens højeste punkt. Udsigt til Glencoe og Ben Nevis-massivet.", wiki: "Devil's_Staircase_(Scotland)" },
    { name: "Vandfaldet i Coe-kløften", type: "viewpoint", lat: 56.664167, lon: -4.977222, text: "Skjult vandfald i kløften, hvor River Coe falder under A82 nær The Study og Allt-na-ruigh. Ligger mellem Glencoe Waterfall og Meeting of Three Waters, ca. 4 km fra ruten. Se afstikkeren i fanen Logistik." },
    { name: "Kinlochleven", type: "shop", lat: 56.7130, lon: -4.9650, text: "Co-op, hostels, hoteller, toiletter og The Ice Factor (indendørs klatring).", wiki: "Kinlochleven" },
    { name: "Dùn Deardail", type: "memorial", lat: 56.7930, lon: -5.1210, text: "Forglasset jernalderfort på en højderyg lige ved stien.", wiki: "Dun_Deardail" },
    { name: "Ben Nevis", type: "viewpoint", lat: 56.7969, lon: -5.0036, text: "Storbritanniens højeste bjerg, 1.345 m. Ses fra Glen Nevis.", wiki: "Ben_Nevis" },
    { name: "Glen Nevis Visitor Centre", type: "toilet", lat: 56.8120, lon: -5.0990, text: "Besøgscenter med toiletter og café i sæsonen." },
    { name: "Målet: Gordon Square", type: "attraction", lat: 56.8193, lon: -5.1121, text: "Rutens officielle afslutning med bænken og statuen af den ømme fodgænger.", wiki: "Fort_William,_Highland" }
  ],

  // Logistik: transport til/fra og langs ruten. path = [lat, lon] (skitse)
  transport: [
    {
      id: "rail-milngavie", kind: "train", name: "Tog: Glasgow Queen Street – Milngavie",
      text: "ScotRail. Ca. 27 min, mange daglige afgange. Milngavie station ligger få minutter fra startobelisken.",
      link: "https://www.scotrail.co.uk/train-times/glasgow-queen-street-to-milngavie",
      path: [[55.8623,-4.2510],[55.8720,-4.2900],[55.8880,-4.3120],[55.9050,-4.3350],[55.9230,-4.3260],[55.9414,-4.3146]],
      stops: [["Glasgow Queen Street",55.8623,-4.2510],["Westerton",55.9050,-4.3350],["Milngavie",55.9414,-4.3146]]
    },
    {
      id: "rail-whl", kind: "train", name: "Tog: West Highland Line (Glasgow – Fort William)",
      text: "ScotRail. Følger ruten med stationer i Ardlui, Crianlarich, Upper Tyndrum og Bridge of Orchy. Hjemrejse fra Fort William til Glasgow tager ca. 3¾ time. Caledonian Sleeper kører Fort William–London.",
      link: "https://www.scotrail.co.uk",
      path: [[55.8623,-4.2510],[55.9030,-4.4080],[55.9420,-4.5640],[56.0080,-4.7290],[56.0810,-4.8260],[56.1450,-4.8160],[56.2040,-4.7210],[56.2550,-4.7180],[56.3020,-4.7210],[56.3500,-4.7000],[56.3902,-4.6185],[56.4345,-4.7035],[56.4750,-4.7330],[56.5160,-4.7625],[56.5900,-4.6700],[56.6860,-4.5770],[56.7600,-4.6900],[56.8400,-4.7000],[56.8840,-4.7000],[56.8880,-4.8350],[56.8900,-4.9220],[56.8500,-5.0500],[56.8204,-5.1056]],
      stops: [["Arrochar & Tarbet",56.2040,-4.7210],["Ardlui",56.3020,-4.7210],["Crianlarich",56.3902,-4.6185],["Upper Tyndrum",56.4345,-4.7035],["Bridge of Orchy",56.5160,-4.7625],["Fort William",56.8204,-5.1056]]
    },
    {
      id: "bus-a82", kind: "bus", name: "Bus: Scottish Citylink 914/915/916 (A82)",
      text: "Glasgow Buchanan Bus Station – Fort William via Tarbet, Inverarnan, Crianlarich, Tyndrum, Bridge of Orchy og Glencoe. Godt til at springe en etape over eller komme hjem. Tjek køreplan på citylink.co.uk.",
      link: "https://www.citylink.co.uk",
      // Punkter som bussen skal forbi; appen henter vejens præcise forløb fra OpenStreetMap-ruteplanlæggeren (OSRM).
      via: [[55.8660,-4.2510],[56.2040,-4.7120],[56.3285,-4.7230],[56.3920,-4.6180],[56.4360,-4.7120],[56.5150,-4.7670],[56.8200,-5.1050]],
      path: [[55.8660,-4.2510],[55.9330,-4.4600],[56.0030,-4.5800],[56.0990,-4.6370],[56.2040,-4.7140],[56.3030,-4.7180],[56.3285,-4.7230],[56.3900,-4.6190],[56.4355,-4.7120],[56.5160,-4.7680],[56.6000,-4.7700],[56.6510,-4.8400],[56.6700,-4.9900],[56.6830,-5.1000],[56.7400,-5.2400],[56.8200,-5.1050]],
      stops: [["Glasgow Buchanan",55.8660,-4.2510],["Tarbet",56.2040,-4.7140],["Inverarnan",56.3285,-4.7230],["Crianlarich",56.3900,-4.6190],["Tyndrum",56.4355,-4.7120],["Bridge of Orchy",56.5160,-4.7680],["Kingshouse (A82)",56.6510,-4.8400],["Fort William",56.8200,-5.1050]]
    }
  ],

  ferries: [
    {
      id: "ferry-balmaha-luss", name: "Waterbus: Balmaha – Luss",
      text: "Cruise Loch Lomond. Direkte overfart på ca. 45 min fra pontonbroen i Balmaha (ca. 10 min gang fra p-pladsen, forbi The Oak Tree Inn) til Luss Pier. Sæson 2026: dagligt 27. marts – 1. november. Toiletter og bar om bord. Book gerne på forhånd.",
      link: "https://www.cruiselochlomond.co.uk/cruise/balmaha-luss-waterbus",
      path: [[56.0870,-4.5420],[56.0960,-4.5600],[56.1050,-4.5900],[56.1080,-4.6200],[56.1005,-4.6370]],
      ends: [["Balmaha ponton",56.0870,-4.5420],["Luss Pier",56.1005,-4.6370]]
    },
    {
      id: "ferry-ardlui", name: "Færge: Ardlui – Ardleish",
      text: "Lille færge drevet af Ardlui Hotel. Afgang fra Ardlui hver hele time og fra Ardleish 10 min over, sidste tur kl. 18. Fra Ardleish skal du hejse kuglen på stangen for at kalde færgen. Kører for alle i turistsæsonen, ellers kun for hotelgæster. Forbinder ruten med Ardlui station og hotel.",
      path: [[56.3046,-4.7075],[56.3040,-4.7140],[56.3035,-4.7205]],
      ends: [["Ardleish (ruten)",56.3046,-4.7075],["Ardlui Hotel/marina",56.3035,-4.7205]]
    },
    {
      id: "ferry-inversnaid", name: "Waterbus: Inversnaid – Tarbet",
      text: "Cruise Loch Lomond. Ca. 30 min, £15 enkelt (2026-pris). Sæson 2026: 27. marts – 1. november. Bruges til overnatning i Tarbet eller hvis stien nord for Inversnaid er spærret.",
      link: "https://www.cruiselochlomond.co.uk/cruise/inversnaid-tarbet-waterbus",
      path: [[56.2400,-4.6890],[56.2250,-4.7000],[56.2050,-4.7120]],
      ends: [["Inversnaid mole",56.2400,-4.6890],["Tarbet mole",56.2050,-4.7120]]
    },
    {
      id: "ferry-rowardennan", name: "Waterbus: Rowardennan – Tarbet / Luss",
      text: "Cruise Loch Lomond. Tarbet ca. 30 min, Luss ca. 45 min, £16 enkelt (2026-pris). Kun i sæsonen.",
      link: "https://www.cruiselochlomond.co.uk/cruise/tarbet-rowardennan-waterbus",
      path: [[56.1530,-4.6440],[56.1750,-4.6800],[56.2050,-4.7120]],
      path2: [[56.1530,-4.6440],[56.1250,-4.6600],[56.0990,-4.6370]],
      ends: [["Rowardennan mole",56.1530,-4.6440],["Tarbet",56.2050,-4.7120],["Luss",56.0990,-4.6370]]
    }
  ],

  // Byer og landsbyer langs ruten. r = omtrentlig radius på bebyggelsen i km (omridset er en tilnærmelse).
  // Ekstra steder til "Planlæg egen rute"
  planExtraPoints: [{ name: "Edinburgh", lat: 55.9521, lon: -3.1890 }],
  // Færdige eksempler på egne ruter (dage med stykker til fods eller med transport)
  examplePlans: [
    { name: "Eksempel: 5 dage med de bedste stykker", example: true, days: [
      { legs: [
        { mode: "public", from: { name: "Glasgow", lat: 55.8642, lon: -4.2518 }, to: { name: "Balmaha", lat: 56.084, lon: -4.538 }, note: "Tog fra Glasgow Queen Street til Balloch og bus 309 til Balmaha." },
        { mode: "ferry", alt: "taxi", from: { name: "Balmaha", lat: 56.084, lon: -4.538 }, to: { name: "Rowardennan", lat: 56.153, lon: -4.643 }, note: "Waterbus Balmaha–Luss og videre Luss–Rowardennan (Cruise Loch Lomond, kun i sæsonen 27. marts–1. november). Ellers taxa ad vejen langs søen; bestil i forvejen." }
      ] },
      { legs: [
        { mode: "walk", from: { name: "Rowardennan", lat: 56.153, lon: -4.643 }, to: { name: "Inverarnan", lat: 56.329, lon: -4.723 } },
        { mode: "bus", from: { name: "Inverarnan", lat: 56.329, lon: -4.723 }, to: { name: "Bridge of Orchy", lat: 56.516, lon: -4.767 }, note: "Citylink fra stoppestedet ved Drovers Inn." }
      ] },
      { legs: [
        { mode: "walk", from: { name: "Bridge of Orchy", lat: 56.516, lon: -4.767 }, to: { name: "Kings House", lat: 56.651, lon: -4.846 } }
      ] },
      { legs: [
        { mode: "walk", from: { name: "Kings House", lat: 56.651, lon: -4.846 }, to: { name: "Kinlochleven", lat: 56.713, lon: -4.964 } },
        { mode: "public", from: { name: "Kinlochleven", lat: 56.713, lon: -4.964 }, to: { name: "Fort William", lat: 56.819, lon: -5.105 }, note: "Bus 44 fra posthuset i Kinlochleven." }
      ] },
      { legs: [
        { mode: "public", from: { name: "Fort William", lat: 56.819, lon: -5.105 }, to: { name: "Glasgow", lat: 55.8642, lon: -4.2518 }, note: "Tog (West Highland Line) eller Citylink-bus. Skal du til Edinburgh i stedet: tog videre fra Glasgow Queen Street til Edinburgh Waverley, ca. 50 min." }
      ] }
    ] }
  ],
  towns: [
    { name: "Glasgow", lat: 55.8642, lon: -4.2518, r: 5.0, size: "city" },
    { name: "Milngavie", lat: 55.9410, lon: -4.3140, r: 1.3, size: "town" },
    { name: "Strathblane", lat: 55.9860, lon: -4.3050, r: 0.5, size: "village" },
    { name: "Killearn", lat: 56.0450, lon: -4.3700, r: 0.5, size: "village" },
    { name: "Drymen", lat: 56.0660, lon: -4.4520, r: 0.5, size: "village" },
    { name: "Balloch", lat: 56.0030, lon: -4.5800, r: 1.0, size: "town" },
    { name: "Balmaha", lat: 56.0840, lon: -4.5380, r: 0.3, size: "village" },
    { name: "Luss", lat: 56.1010, lon: -4.6380, r: 0.3, size: "village" },
    { name: "Rowardennan", lat: 56.1530, lon: -4.6430, r: 0.25, size: "village" },
    { name: "Tarbet", lat: 56.2040, lon: -4.7120, r: 0.35, size: "village" },
    { name: "Arrochar", lat: 56.1990, lon: -4.7440, r: 0.5, size: "village" },
    { name: "Inversnaid", lat: 56.2400, lon: -4.6880, r: 0.2, size: "village" },
    { name: "Ardlui", lat: 56.3020, lon: -4.7210, r: 0.25, size: "village" },
    { name: "Inverarnan", lat: 56.3290, lon: -4.7230, r: 0.25, size: "village" },
    { name: "Crianlarich", lat: 56.3910, lon: -4.6180, r: 0.45, size: "village" },
    { name: "Tyndrum", lat: 56.4350, lon: -4.7110, r: 0.5, size: "village" },
    { name: "Bridge of Orchy", lat: 56.5160, lon: -4.7670, r: 0.2, size: "village" },
    { name: "Kingshouse", lat: 56.6510, lon: -4.8460, r: 0.2, size: "village" },
    { name: "Glencoe", lat: 56.6820, lon: -5.1010, r: 0.5, size: "village" },
    { name: "Ballachulish", lat: 56.6800, lon: -5.1400, r: 0.6, size: "village" },
    { name: "Kinlochleven", lat: 56.7130, lon: -4.9640, r: 0.8, size: "town" },
    { name: "Fort William", lat: 56.8190, lon: -5.1050, r: 1.8, size: "town" }
  ],

  // Hovedveje (skitse af forløbet).
  roads: [
    { id: "road-0", via: [[55.8642,-4.2518],[56.2040,-4.7120],[56.3920,-4.6180],[56.4360,-4.7120],[56.5150,-4.7670],[56.8200,-5.1050]], ref: "A82", name: "Glasgow – Loch Lomond – Glencoe – Fort William", path: [
      [55.8642,-4.2518],[55.9000,-4.4000],[55.9460,-4.5650],[56.0030,-4.5800],[56.0300,-4.6000],[56.1000,-4.6400],
      [56.1300,-4.6650],[56.2030,-4.7110],[56.2500,-4.7150],[56.3020,-4.7180],[56.3300,-4.7240],[56.3600,-4.7000],
      [56.3920,-4.6180],[56.4100,-4.6600],[56.4360,-4.7120],[56.4700,-4.7300],[56.5150,-4.7670],[56.5500,-4.7500],
      [56.6000,-4.7600],[56.6400,-4.8000],[56.6470,-4.8350],[56.6610,-4.9200],[56.6680,-4.9900],[56.6820,-5.1000],
      [56.6800,-5.1400],[56.6900,-5.1900],[56.7100,-5.2200],[56.7250,-5.2400],[56.7700,-5.1800],[56.8200,-5.1050]] },
    { id: "road-1", via: [[55.8900,-4.2900],[55.9410,-4.3170],[55.9860,-4.3050],[56.1780,-4.3830]], ref: "A81", name: "Glasgow – Milngavie – Aberfoyle", path: [
      [55.8900,-4.2900],[55.9410,-4.3170],[55.9860,-4.3050],[56.0100,-4.3300],[56.0450,-4.3650],[56.1000,-4.3700],[56.1780,-4.3830]] },
    { id: "road-2", via: [[56.0030,-4.5800],[56.0660,-4.4520],[56.1150,-3.9400]], ref: "A811", name: "Balloch – Drymen – Stirling", path: [
      [56.0030,-4.5800],[56.0300,-4.5200],[56.0660,-4.4520],[56.0800,-4.3000],[56.1000,-4.1000],[56.1150,-3.9400]] },
    { id: "road-3", via: [[56.0660,-4.4520],[56.0840,-4.5380],[56.1530,-4.6430]], ref: "B837", name: "Drymen – Balmaha – Rowardennan", path: [
      [56.0660,-4.4520],[56.0700,-4.4900],[56.0840,-4.5380],[56.1110,-4.5770],[56.1300,-4.5970],[56.1530,-4.6430]] },
    { id: "road-4", via: [[56.3920,-4.6180],[56.3900,-4.2900]], ref: "A85", name: "Crianlarich – Lochearnhead", path: [
      [56.3920,-4.6180],[56.4000,-4.4500],[56.3900,-4.2900]] },
    { id: "road-5", via: [[56.4360,-4.7120],[56.4000,-4.9700],[56.4120,-5.4700]], ref: "A85", name: "Tyndrum – Dalmally – Oban", path: [
      [56.4360,-4.7120],[56.4200,-4.8500],[56.4000,-4.9700],[56.4120,-5.4700]] },
    { id: "road-6", via: [[56.6820,-5.1000],[56.7130,-4.9640]], ref: "B863", name: "Glencoe – Kinlochleven", path: [
      [56.6820,-5.1000],[56.6950,-5.0400],[56.7130,-4.9640],[56.7200,-5.0200],[56.7050,-5.1200],[56.6950,-5.1900]] },
    { id: "road-7", via: [[56.8200,-5.1050],[56.8720,-5.4400]], ref: "A830", name: "Fort William – Glenfinnan – Mallaig", path: [
      [56.8200,-5.1050],[56.8500,-5.2000],[56.8700,-5.4400]] }
  ],

  // ---------- Billetter og påstigning (modulet "Transport og billetter") ----------
  // Operatører og hvor man køber billet. Kilder: scotrail.co.uk, bustimes.org (BODS/TNDS-køreplaner),
  // cruiselochlomond.co.uk, nov. 2026.
  operators: [
    { id: "scotrail", name: "ScotRail", kind: "train", covers: "Tog Glasgow–Milngavie og West Highland Line (Glasgow–Crianlarich–Tyndrum–Bridge of Orchy–Fort William).",
      how: "Køb i appen 'ScotRail New Official App' (den gamle app sælger ikke længere billetter). Vælg mobilbillet, aktivér den før du stiger på. Ingen bookinggebyr. En telefon kan bære billetter til hele gruppen.",
      links: [["ScotRail-appen", "https://www.scotrail.co.uk/app"], ["scotrail.co.uk", "https://www.scotrail.co.uk"]] },
    { id: "citylink", name: "Scottish Citylink", kind: "bus", covers: "Bus 914/915/916 langs A82: Glasgow–Tarbet–Ardlui–Inverarnan–Tyndrum–Bridge of Orchy–Glencoe–Fort William.",
      how: "Forudbestil i Citylink-appen eller på hjemmesiden. Ikke alle afgange stopper alle steder, så tjek stoppet i køreplanen.",
      links: [["citylink.co.uk", "https://www.citylink.co.uk"]] },
    { id: "ember", name: "Ember", kind: "bus", covers: "Elbusser E4 (Edinburgh–Fort William) og E5 (Glasgow–Fort William) med stop ved bl.a. Inverarnan, Tyndrum, Bridge of Orchy og Glencoe.",
      how: "Book på ember.to eller i Ember-appen.",
      links: [["ember.to", "https://www.ember.to"]] },
    { id: "mcgills", name: "McGill's (Midland Bluebird)", kind: "bus", covers: "X10/X10A Glasgow–Milngavie–Strathblane–Dumgoyne (Glengoyne Distillery)–Killearn–Balfron.",
      how: "Betal ved påstigning.",
      links: [["mcgillsscotlandeast.co.uk", "https://www.mcgillsscotlandeast.co.uk"]] },
    { id: "mccolls", name: "McColl's Travel", kind: "bus", covers: "Bus 309 Alexandria–Balloch–Gartocharn–Drymen–Balmaha (forbinder med toget i Balloch).",
      how: "Betal ved påstigning, eller køb mobilbillet i MyTrip-appen.",
      links: [["mccolls.org.uk", "https://www.mccolls.org.uk"]] },
    { id: "shiel", name: "Shiel Buses", kind: "bus", covers: "Bus 44 Fort William–Ballachulish–Glencoe–Kinlochleven.",
      how: "Betal ved påstigning, eller køb mobilbillet i MyTrip-appen.",
      links: [["shielbuses.co.uk", "https://www.shielbuses.co.uk"]] },
    { id: "cruise", name: "Cruise Loch Lomond (waterbus)", kind: "ferry", covers: "Waterbus Rowardennan–Tarbet, Inversnaid–Tarbet og Balmaha–Luss. Kun i sæsonen og ikke alle ugedage.",
      how: "Book online på forhånd. Der kan være billetter om bord, men bådene kan være fyldt i højsæsonen.",
      links: [["cruiselochlomond.co.uk", "https://www.cruiselochlomond.co.uk"]] },
    { id: "ardlui", name: "Ardlui-færgen", kind: "ferry", covers: "Lille færge Ardleish (ruten) – Ardlui (station og busstop).",
      how: "Betales om bord. Fra Ardleish hejser du kuglen på stangen for at kalde færgen.",
      links: [] }
  ],
  ticketTips: [
    ["Omio", "Ét sted at sammenligne og købe både ScotRail-tog og Citylink-bus (ikke færgerne).", "https://www.omio.com"],
    ["Traveline Scotland", "Officiel rejseplanlægger for al offentlig transport i Skotland.", "https://www.travelinescotland.com"]
  ],

  // Linjer. hub: hvordan linjen forbinder til Glasgow / Fort William.
  lines: {
    "rail-milngavie": { kind: "train", op: "scotrail", name: "Tog Glasgow Queen Street – Milngavie", glasgow: "tog til/fra Glasgow Queen Street (direkte)" },
    "rail-whl": { kind: "train", op: "scotrail", name: "West Highland Line (Glasgow – Fort William)", glasgow: "tog til/fra Glasgow Queen Street (direkte)", fw: "tog til/fra Fort William (direkte)" },
    "rail-oban": { kind: "train", op: "scotrail", name: "Oban-linjen (Glasgow – Oban)", glasgow: "tog til/fra Glasgow Queen Street (direkte)" },
    "bus-a82": { kind: "bus", op: "citylink", ops: ["citylink", "ember"], name: "Citylink 914/915/916 · Ember E5", glasgow: "bus til/fra Glasgow Buchanan Bus Station (direkte)", fw: "bus til/fra Fort William (direkte)" },
    "bus-x10": { kind: "bus", op: "mcgills", name: "Bus X10/X10A", glasgow: "bus til/fra Glasgow Buchanan Bus Station via Milngavie" },
    "bus-309": { kind: "bus", op: "mccolls", ops: ["mccolls", "scotrail"], name: "Bus 309 (Balloch – Drymen – Balmaha)", glasgow: "bus 309 til/fra Balloch og tog Balloch–Glasgow" },
    "bus-44": { kind: "bus", op: "shiel", name: "Bus 44 (Kinlochleven – Fort William)", fw: "bus til/fra Fort William (direkte)" }
  },

  // Påstigningssteder, hvor offentlig transport krydser eller rører ruten. Koordinater for busstop fra
  // bustimes.org; stationer og moler er tilnærmede. Appen måler selv afstanden til ruten og viser kun
  // dem inden for den valgte grænse. feeder = færge/båd der skal til først (fx fra molen til Tarbet).
  access: [
    { place: "Milngavie", name: "Milngavie station", kind: "train", lat: 55.9414, lon: -4.3146, lines: ["rail-milngavie", "bus-x10"], note: "Rutens start. X10-bussen kører også gennem Milngavie." },
    { place: "Dumgoyne", name: "Dumgoyne, Glengoyne Distillery (bus)", kind: "bus", lat: 56.013916, lon: -4.363651, lines: ["bus-x10"], note: "Stop på A81 ved destilleriet, hvor ruten krydser A81 ved Beech Tree Inn." },
    { place: "Drymen", name: "Drymen, opp. Ardmore Gardens (bus)", kind: "bus", lat: 56.067087, lon: -4.448829, lines: ["bus-309"], note: "Ruten går uden om landsbyen; stoppet ligger på Stirling Road." },
    { place: "Balmaha", name: "Balmaha, parkeringspladsen (bus)", kind: "bus", lat: 56.084637, lon: -4.539654, lines: ["bus-309"], note: "Stoppet ligger på ruten ved besøgscentret." },
    { place: "Balmaha", name: "Balmaha ponton (waterbus til Luss)", kind: "ferry", lat: 56.0870, lon: -4.5420, lines: [], feeder: { op: "cruise", text: "Waterbus Balmaha–Luss (ca. 45 min)", season: { out: { from: "2026-03-27", to: "2026-11-01" }, in: { from: "2026-03-27", to: "2026-11-01" } } }, note: "Til Luss på vestbredden. Ikke en vej videre ad ruten." },
    { place: "Rowardennan", name: "Rowardennan mole (waterbus til Tarbet)", kind: "ferry", lat: 56.1530, lon: -4.6440, lines: ["bus-a82", "rail-whl", "rail-oban"], feeder: { op: "cruise", hub: "Tarbet", short: "waterbus til/fra Tarbet (ca. 30 min)", text: "Waterbus Rowardennan–Tarbet (ca. 30 min); i Tarbet bus på A82 eller tog fra Arrochar & Tarbet (ca. 1 km gang)",
        season: { out: { from: "2027-04-30", to: "2027-09-25", days: [5, 6] }, in: { from: "2027-05-01", to: "2027-09-26", days: [6, 0] } } }, note: "Ingen bus til Rowardennan. Båden er eneste offentlige forbindelse." },
    { place: "Inversnaid", name: "Inversnaid mole (waterbus til Tarbet)", kind: "ferry", lat: 56.2400, lon: -4.6890, lines: ["bus-a82", "rail-whl", "rail-oban"], feeder: { op: "cruise", hub: "Tarbet", short: "waterbus til/fra Tarbet (ca. 30 min)", text: "Waterbus Inversnaid–Tarbet (ca. 30 min); i Tarbet bus på A82 eller tog fra Arrochar & Tarbet (ca. 1 km gang)",
        season: { out: { from: "2026-03-27", to: "2026-11-01" }, in: { from: "2026-03-27", to: "2026-11-01" } } }, note: "Ingen bus til Inversnaid." },
    { place: "Ardleish", name: "Ardleish (færge til Ardlui)", kind: "ferry", lat: 56.3046, lon: -4.7075, lines: ["bus-a82", "rail-whl", "rail-oban"], feeder: { op: "ardlui", text: "Ardlui-færgen over søen; i Ardlui station og busstop på A82" }, note: "Færgen sejler i turistsæsonen, sidste tur ca. kl. 18." },
    { place: "Inverarnan", name: "Inverarnan, Drovers Inn (bus)", kind: "bus", lat: 56.327982, lon: -4.721876, lines: ["bus-a82"], note: "Fra Beinglas Farm over broen til A82." },
    { place: "Crianlarich", name: "Crianlarich (bus og station)", kind: "train", lat: 56.392985, lon: -4.619238, lines: ["bus-a82", "rail-whl", "rail-oban"], note: "Landsbyen ligger ca. 1 km nede ad en sidesti." },
    { place: "Tyndrum", name: "Tyndrum, offentlige toiletter (bus)", kind: "bus", lat: 56.435595, lon: -4.710423, lines: ["bus-a82"], note: "Midt i Tyndrum ved hovedvejen." },
    { place: "Tyndrum", name: "Tyndrum Lower station", kind: "train", lat: 56.4335, lon: -4.7148, lines: ["rail-oban"], note: "Oban-linjen mod Glasgow." },
    { place: "Tyndrum", name: "Upper Tyndrum station", kind: "train", lat: 56.4344, lon: -4.7042, lines: ["rail-whl"], note: "West Highland Line mod Fort William og Glasgow." },
    { place: "Bridge of Orchy", name: "Bridge of Orchy station", kind: "train", lat: 56.5158, lon: -4.7627, lines: ["rail-whl"], note: "Ruten går gennem stationen." },
    { place: "Bridge of Orchy", name: "Bridge of Orchy Hotel (bus)", kind: "bus", lat: 56.5176, lon: -4.7690, lines: ["bus-a82"], note: "Ikke alle Citylink-afgange stopper her." },
    { place: "Glencoe Mountain", name: "Glencoe, Chairlift Road End (bus)", kind: "bus", lat: 56.64302, lon: -4.82708, lines: ["bus-a82"], note: "Hvor ruten krydser A82 ved skicentret, ca. 1 km før Kingshouse." },
    { place: "Kinlochleven", name: "Kinlochleven, posthuset (bus)", kind: "bus", lat: 56.71306, lon: -4.96757, lines: ["bus-44"], note: "Midt i byen." },
    { place: "Fort William", name: "Fort William busstation", kind: "bus", lat: 56.82102, lon: -5.10474, lines: ["bus-a82", "bus-44"], note: "Rutens mål." },
    { place: "Fort William", name: "Fort William station", kind: "train", lat: 56.8204, lon: -5.1058, lines: ["rail-whl"], note: "Tog til Glasgow og nattog (Caledonian Sleeper) til London." }
  ],

  // Post-hike pubs. stage = index på den etape, hvis mål puben hører til. pick = appens anbefaling.
  // Verificeret nov. 2026 (CAMRA WhatPub, pubbernes egne sider, westhighlandway.org, vandrerberetninger).
  // Koordinater er tilnærmede; match = navn i OpenStreetMap, som appen bruger til at rette positionen.
  pubs: [
    { name: "The Beech Tree Inn", stage: 0, lunch: true, lat: 56.0095, lon: -4.3672, match: /beech tree/i, text: "Den første pub på ruten, ca. 12 km fra Milngavie ved foden af Dumgoyne. Café-bar med stor have og mange vegetariske retter; oplagt frokoststop." },
    { name: "The Clachan Inn", stage: 0, pick: true, lat: 56.0664, lon: -4.4530, match: /clachan/i, text: "På torvet i Drymen. Fik bevilling i 1734 og kalder sig Skotlands ældste registrerede pub. Den første licenshaver siges at have været Rob Roys søster.", alt: "Også i Drymen: The Drymen Inn og Ptarmigan Bar i Winnock Hotel." },
    { name: "The Oak Tree Inn", stage: 1, pick: true, lat: 56.0842, lon: -4.5364, match: /oak tree/i, text: "Familiedrevet kro i Balmaha lige efter Conic Hill. Øl fra Loch Lomond Brewery, mad hele dagen og stor udeservering under det store egetræ. Flere gange kåret som Skotlands bedste pub." },
    { name: "Rowardennan Hotel (Clansman Bar)", stage: 2, pick: true, lat: 56.1515, lon: -4.6430, match: /rowardennan hotel|clansman/i, text: "Hotel på stedet for en kro fra 1696. Clansman Bar har mad hele dagen og ølhave ned mod søen; vandrere bruger sideindgangen til baren. Tjek åbningstider uden for sæsonen." },
    { name: "Inversnaid Hotel (vandrerbaren)", stage: 3, pick: true, lat: 56.2430, lon: -4.6860, match: /inversnaid hotel/i, text: "Det eneste sted lige på ruten her. Vandrere har et separat område med mad og drikke; det er ikke hyggeligt, men det er det, der er. Hotellet lukker om vinteren.", alt: "Alternativ: baren i Inversnaid Bunkhouse, ca. 800 m op ad vejen." },
    { name: "The Drovers Inn", stage: 4, pick: true, lat: 56.3283, lon: -4.7230, match: /drovers/i, text: "Kvægdrivernes kro fra 1705 i Inverarnan, knirkende, mørk og fuld af udstoppede dyr. Siges at spøge. Ca. 400 m fra ruten over floden Falloch.", alt: "Lige på ruten: baren på Beinglas Farm." },
    { name: "Beinglas Farm (bar)", stage: 4, lat: 56.3309, lon: -4.7196, match: /beinglas/i, text: "Campingplads med bar og restaurant direkte på ruten i Inverarnan. Godt alternativ til Drovers Inn." },
    { name: "Rod & Reel", stage: 5, pick: true, lat: 56.3907, lon: -4.6186, match: /rod (&|and) reel/i, text: "Familiedrevet landsbypub i Crianlarich, længe et mødested for klatrere og vandrere. Ligger ca. 1 km nede ad sidestien fra ruten. Åben hver dag fra påske til oktober; om vinteren kun i weekenden.", alt: "Også: baren i Crianlarich Hotel." },
    { name: "The Tyndrum Inn", stage: 6, pick: true, lat: 56.437555, lon: -4.711699, match: /tyndrum inn/i, text: "Kro midt i Tyndrum med bar, pool og dart og store portioner til sultne vandrere." },
    { name: "Bridge of Orchy Hotel", stage: 7, pick: true, lat: 56.5176, lon: -4.7690, match: /bridge of orchy hotel/i, text: "Bar med brændeovn og skotske øl og whisky lige ved broen. Ruten går forbi døren." },
    { name: "Kingshouse Hotel (Way Inn)", stage: 8, pick: true, lat: 56.6535, lon: -4.8470, match: /kings ?house/i, text: "Et tilflugtssted for rejsende siden 1750'erne med Buachaille Etive Mòr lige udenfor. Vandrerne holder til i den afslappede Way Inn med øl og tærter; kronhjorte græsser ofte ved hotellet." },
    { name: "The Tailrace Inn", stage: 9, pick: true, lat: 56.7135, lon: -4.9665, match: /tailrace/i, text: "Travl bar midt i Kinlochleven, populær overnatning på ruten. Mad hele dagen.", alt: "Også: Bothy Bar i MacDonald Hotel, en rigtig highland-pub." },
    { name: "The Grog & Gruel", stage: 10, pick: true, lat: 56.8185, lon: -5.1118, match: /grog/i, text: "Træpanelet alehouse midt på High Street, få hundrede meter fra målet ved Gordon Square. Seks skiftende fadøl og malt whisky; traditionel livemusik torsdag.", alt: "Også: The Great Glen (Wetherspoon) og Black Isle Bar på High Street." },
    { name: "Clachaig Inn (Boots Bar)", stage: 9, detour: "coe-gorge", lat: 56.6740, lon: -5.0560, match: /clachaig/i, text: "Glencoes legendariske klatrerpub med tre barer; vandrere og klatrere samles i Boots Bar ved brændeovnen. Ligger ved den gamle Glencoe-vej på afstikkeren til vandfaldet." }
  ],

  // Afstikkere: seværdigheder uden for ruten med vej dertil (gang + offentlig transport).
  // Gangstierne er håndtegnede skitser efter kort og beretninger, ikke målte spor.
  detours: [
    {
      id: "coe-gorge", name: "Vandfaldet i Coe-kløften", lat: 56.664167, lon: -4.977222, stage: 9,
      text: "River Coe skærer sig ned i en smal kløft under A82 og falder i flere trin. Stedet ligger mellem Glencoe Waterfall (Allt Lairig Eilde) og Meeting of Three Waters, lavere end vejen, så det er let at køre forbi.",
      warn: "Kløften er stejl og glat. Se vandfaldet fra kanten. Busserne stopper ikke i passet, og A82 har intet fortov mellem Altnafeadh og Three Sisters-parkeringen.",
      plans: [
        { id: "via-glencoe", title: "Som alternativ til Devil's Staircase",
          summary: "Gå fra Kingshouse som normalt til Altnafeadh, drej mod vest ned gennem passet til vandfaldet, fortsæt på stien til Glencoe og tag bus 44 til Kinlochleven (dagens mål).",
          legs: [
            { kind: "route", text: "West Highland Way fra Kingshouse til Altnafeadh, hvor ruten drejer op ad Devil's Staircase." },
            { kind: "walk", text: "Mod vest langs A82. Det første stykke er vejkant; derefter et svagt spor på nordsiden af vejen forbi The Study og Allt-na-ruigh til vandfaldet.",
              path: [[56.6647,-4.9049],[56.6638,-4.9100],[56.6620,-4.9250],[56.6608,-4.9400],[56.6610,-4.9540],[56.6622,-4.9656],[56.6636,-4.9720],[56.664167,-4.977222]] },
            { kind: "walk", text: "Videre forbi Meeting of Three Waters til Three Sisters-parkeringen. Herfra er der god sti på sydsiden af A82 og den gamle Glencoe-vej langs Loch Achtriochtan til Glencoe Visitor Centre og landsbyen Glencoe.",
              path: [[56.664167,-4.977222],[56.66322,-4.98086],[56.6677,-4.9864],[56.6695,-5.0000],[56.6705,-5.0200],[56.6722,-5.0400],[56.6720,-5.0600],[56.67069,-5.07994],[56.6765,-5.0895],[56.6825,-5.0985]] },
            { kind: "bus", ops: ["shiel"], text: "Bus 44 fra Glencoe (Invercoe) til Kinlochleven. Få afgange om dagen, så tjek køreplanen." }
          ] },
        { id: "rest-day", title: "Som hviledagstur med bus",
          summary: "Tag bussen til Glencoe Visitor Centre og gå op gennem dalen til vandfaldet og tilbage.",
          legs: [
            { kind: "bus", ops: ["citylink", "ember", "shiel"], text: "Citylink 913/915 eller Ember E4/E5 til Glencoe Visitor Centre (fra Fort William eller fra stoppet ved Glencoe Mountain). Fra Kinlochleven: bus 44 til Glencoe og ca. 1,5 km gang til besøgscentret." },
            { kind: "walk", text: "Fra besøgscentret mod øst ad stien langs Loch Achtriochtan til Three Sisters-parkeringen og videre til vandfaldet. Samme vej tilbage.", back: true,
              path: [[56.67069,-5.07994],[56.6720,-5.0600],[56.6722,-5.0400],[56.6705,-5.0200],[56.6695,-5.0000],[56.6677,-4.9864],[56.66322,-4.98086],[56.664167,-4.977222]] }
          ] }
      ]
    }
  ],

  logistics: {
    toStart: "Fly til Glasgow (GLA). Tag lufthavnsbussen til Glasgow centrum og toget fra Glasgow Queen Street til Milngavie (ca. 27 min). Fra Milngavie station går du gennem gågaden til obelisken.",
    fromEnd: "Fra Fort William: tog (West Highland Line) eller Citylink-bus til Glasgow, ca. 3¾ og 3 timer. Nattoget Caledonian Sleeper kører til London Euston.",
    notes: [
      "Maj er populær: book overnatning i Drymen, Rowardennan, Inversnaid, Bridge of Orchy og Kingshouse tidligt.",
      "Bagagetransport (fx AMS, Travel-Lite) kan bestilles mellem overnatningsstederne.",
      "Fri camping er lovligt i Skotland, men ikke ved østbredden af Loch Lomond i camping management zones 1. marts–30. sept. uden tilladelse.",
      "Midges (småmyg) er værst fra slutningen af maj. Tag myggenet med."
    ]
  }
};
