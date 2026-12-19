// Oficiálne údaje o prielomovej vlne VS Orava, prepísané z dvoch verejných dokumentov.
// Každý riadok nesie odkaz na svoj zdroj (src). Nič v tomto súbore nie je odhad.
//
// TS = Okresný úrad Tvrdošín, odbor krízového riadenia:
//      "Informácie pre verejnosť vyplývajúce z plnenia povinností podľa §14 ods. 1 písm. p)
//      a § 15 ods. 1 písm. a) zákona č. 42/1994 Z. z. o COO", 26. 9. 2025, kap. 5.2, s. 9.
// DK = Okresný úrad Dolný Kubín, odbor krízového riadenia:
//      Výpis z dokumentu "Analýza možného vzniku mimoriadnej udalosti v územnom obvode
//      Dolný Kubín", 10. 4. 2026, s. 12 (tabuľka "Mestá a obce ohrozené pri prietrži
//      hrádze VS ORAVA pri hladine v nádrži 601,84 m.n.m.").
//
// Polia: km = vzdialenosť od hrádze [od, do] (riečne km od hrádze),
//        h = max. výška prielomovej vlny nad brehom (m), v = rýchlosť (m/s, text),
//        arr = čas dobehu (min od prielomu), peak = kulminácia [od, do] (min),
//        fall = pokles prietoku na Q100 (min, len DK), flooded = text o rozsahu,
//        pop = počet obyvateľov, threatened = ohrození / evakuovaní,
//        osm = poloha značky obce [lon, lat] z OpenStreetMap (len na kreslenie).

window.ORAVA_SOURCES = {
  TS: {
    title: 'OÚ Tvrdošín – Informácie pre verejnosť (COO), 26. 9. 2025, s. 9',
    url: 'https://www.minv.sk/?okresne-urady-klientske-centra&urad=38&odbor=4&sekcia=uradna-tabula&subor=551834'
  },
  DK: {
    title: 'OÚ Dolný Kubín – Výpis z Analýzy možného vzniku MU, 10. 4. 2026, s. 12',
    url: 'https://www.minv.sk/?okresne-urady-klientske-centra&urad=30&odbor=4&sekcia=dokumenty-na-stiahnutie&subor=507323'
  }
};

window.ORAVA_DAM = {
  name: 'Hrádza VS Orava',
  osm: [19.5552586, 49.3757202],
  riverKm: 63.565,           // DK s. 12
  level: '601,84 m n. m.',   // DK s. 12
  volume: 'objem 345 mil. m³ (TS), max. objem 375 mil. m³ (DK)',
  scenario: 'Náhle rozrušenie hrádze (TS). Simulácia firmy Hydroconsult, a.s.: bežné hydrologické podmienky, prítok = dlhodobý priemerný ročný prietok Qa, maximálna prevádzková hladina (DK s. 11).'
};

window.ORAVA_PLACES = [
  { name: 'Štefanov nad Oravou', label: 'Štefanov', src: 'TS', km: [2.57, 2.57], h: 2.00, v: '5,5', arr: 7, peak: [70, 70], fall: null,
    flooded: '15 % obce zaplavených', pop: 694, threatened: '100 ohrozených', osm: [19.5435666, 49.3610769] },
  { name: 'Tvrdošín', label: 'Tvrdošín', src: 'TS', km: [4.886, 6.610], h: 4.20, v: '1,3 – 5,6', arr: 12, peak: [77, 165], fall: null,
    flooded: '10 % obce zaplavených', pop: 8958, threatened: '2000 ohrozených', osm: [19.5554346, 49.3341474] },
  { name: 'Nižná', label: 'Nižná', src: 'TS', km: [10.010, 12.695], h: 2.50, v: '1,4 – 4,4', arr: 55, peak: [190, 214], fall: null,
    flooded: '8 % obce zaplavených', pop: 4021, threatened: '2100 ohrozených', osm: [19.5211633, 49.3108177] },
  { name: 'Podbiel', label: 'Podbiel', src: 'TS', km: [14.890, 14.890], h: 1.00, v: '4,6', arr: 92, peak: [222, 222], fall: null,
    flooded: '17 % obce zaplavených', pop: 1300, threatened: '200 ohrozených', osm: [19.4858145, 49.3072819] },
  { name: 'Krivá', label: 'Krivá', src: 'DK', km: [18.400, 18.400], h: 2.30, v: '3,7', arr: 116, peak: [242, 242], fall: 326,
    flooded: '35 % zástavby pri toku – zatopené', pop: 808, threatened: '100 evakuovaných', osm: [19.4791415, 49.2825832] },
  { name: 'Dlhá nad Oravou', label: 'Dlhá n. O.', src: 'DK', km: [22.185, 22.185], h: 0.50, v: '5,6', arr: 134, peak: [262, 262], fall: 341,
    flooded: 'lokálne vybreženie', pop: 1433, threatened: '0 evakuovaných', osm: [19.4468308, 49.2661834] },
  { name: 'Sedliacka Dubová', label: 'Sedl. Dubová', src: 'DK', km: [24.075, 24.075], h: 2.30, v: '3,9', arr: 146, peak: [276, 276], fall: 353,
    flooded: 'lokálne vybreženie, obec nezatopená', pop: 542, threatened: '0 evakuovaných', osm: [19.4293502, 49.2610647] },
  { name: 'Horná Lehota', label: 'Horná Lehota', src: 'DK', km: [27.800, 27.800], h: 0.70, v: '3,8', arr: 170, peak: [298, 298], fall: 370,
    flooded: 'územie pri toku a poľ. družstvo zatopené', pop: 557, threatened: '80 evakuovaných', osm: [19.400865, 49.2550234] },
  { name: 'Dolná Lehota', label: 'Dolná Lehota', src: 'DK', km: [29.714, 29.714], h: 0.80, v: '2,8', arr: 181, peak: [310, 310], fall: 380,
    flooded: '80 % zástavby – zatopené', pop: null, threatened: 'spolu s Oravským Podzámkom 1353 obyv., 300 evakuovaných', osm: [19.3806028, 49.2635134] },
  { name: 'Oravský Podzámok', label: 'Or. Podzámok', src: 'DK', km: [32.055, 32.055], h: 1.90, v: '3,2', arr: 198, peak: [326, 326], fall: 384,
    flooded: 'územie pri toku – zatopené', pop: null, threatened: 'spolu s Dolnou Lehotou 1353 obyv., 300 evakuovaných', osm: [19.3570525, 49.2610972] },
  { name: 'Medzibrodie nad Oravou', label: 'Medzibrodie', src: 'DK', km: [36.345, 36.345], h: 1.00, v: '3,9', arr: 223, peak: [354, 354], fall: 414,
    flooded: 'územie pri toku – zatopené', pop: 572, threatened: '60 evakuovaných', osm: [19.3444637, 49.2343511] },
  { name: 'Záskalie (Dolný Kubín)', label: 'Záskalie', src: 'DK', km: [42.010, 42.010], h: 2.30, v: '2,6', arr: 260, peak: [390, 390], fall: 438,
    flooded: 'územie pri toku – zatopené', pop: null, threatened: 'spolu s Dolným Kubínom 18095 obyv., 1500 evakuovaných', osm: [19.2967129, 49.2244504] },
  { name: 'Dolný Kubín', label: 'Dolný Kubín', src: 'DK', km: [42.640, 44.160], h: 1.50, v: '2,3 – 4,3', arr: 263, peak: [394, 402], fall: 446,
    flooded: '30 % zástavby pri toku – zatopené', pop: null, threatened: 'spolu so Záskalím 18095 obyv., 1500 evakuovaných', osm: [19.2953168, 49.2145239] },
  { name: 'Oravská Poruba', label: 'Or. Poruba', src: 'DK', km: [47.225, 47.225], h: 0.30, v: '3,3', arr: 295, peak: [423, 423], fall: 461,
    flooded: 'územie pri toku – zatopené', pop: 1079, threatened: '0 evakuovaných', osm: [19.2612162, 49.1958754] }
];

// Pod Oravskou Porubou dokument DK nemá obce, len cesty, trate a objekty (s. 13–15).
// hText = max. výška vlny, ako ju tabuľka meria (nad hlavou koľajnice / nad vozovkou /
// nad niveletou mosta / nad terénom); '-' = v tabuľke pomlčka. fall: null = "nedosiahne Q100".
window.ORAVA_OBJECTS = [
  { name: 'Veličná – cestný most (miestna komunikácia)', label: 'most Veličná', src: 'DK', page: 14, km: [47.735, 47.735], hText: '–', v: '3,9',
    arr: 303, peak: [496, 496], fall: 470, effect: 'zatopené po mostovku' },
  { name: 'Veličná – Hrádok, kúpalisko', label: 'kúpalisko Hrádok', src: 'DK', page: 15, km: [49.310, 49.310], hText: '1,00 m nad terénom', v: '3,6',
    arr: 314, peak: [448, 448], fall: 461, effect: 'zatopené budovy' },
  { name: 'Cesta č. 70 Istebné – Párnica', label: 'cesta 70 Istebné – Párnica', src: 'DK', page: 15, km: [53.210, 54.910], hText: '1,20 m nad vozovkou', v: '1,5 – 2,9',
    arr: 344, peak: [478, 494], fall: null, effect: 'preliata – lokálne poškodené' },
  { name: 'Železničná trať Lúčky – Párnica', label: 'trať Lúčky – Párnica', src: 'DK', page: 13, km: [53.810, 54.910], hText: '1,10 m nad hlavou koľajnice', v: '2,3 – 3,1',
    arr: 347, peak: [485, 495], fall: null, effect: 'preliata, čiastočne rozobratá' },
  { name: 'Železničná trať Párnica – Dierová', label: 'trať Párnica – Dierová', src: 'DK', page: 13, km: [55.510, 57.410], hText: '0,50 m nad hlavou koľajnice', v: '2,0 – 2,4',
    arr: 360, peak: [508, 518], fall: null, effect: 'preliata, poškodená' },
  { name: 'Cesta č. 70 Párnica – Kraľovany', label: 'cesta 70 Párnica – Kraľovany', src: 'DK', page: 15, km: [56.660, 60.510], hText: '–', v: '2,0 – 4,9',
    arr: 363, peak: [516, 516], fall: null, effect: 'obmýva cestné teleso' }
];
