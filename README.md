# Prielomová vlna VS Orava – prototyp mapy

Interaktívna mapa cez celú obrazovku: 3 s po otvorení sa sama prehrá časová os od prielomu hrádze (0–9 h) a posúva čelo
prielomovej vlny dolu Oravou a pri každej obci ukazuje oficiálny čas príchodu a maximálnu
výšku vlny nad brehom.

## Spustenie

Stránka potrebuje internet (knižnica MapLibre GL JS z unpkg.com, podkladová mapa OpenFreeMap).
Žiadna registrácia ani API kľúč.

```
cd C:\Source\oravska
python -m http.server 8765
```

Potom otvoriť http://127.0.0.1:8765/ . Ide to aj dvojklikom na `index.html`.

Parametre v adrese (na testy a snímky): `?t=55` nastaví čas na 0:55 (a vypne automatické prehrávanie),
`&place=1` otvorí kartu obce s daným poradím (0 = Štefanov, 1 = Tvrdošín, …), `&area=0` alebo `&area=2` vyberie výšku brehu pre odhad zaplaveného územia, `&area=none` odhad vypne.
Karta obce počas prehrávania ukazuje obec, ktorú vlna práve zasiahla; klik na obec to vypne, tlačidlo prehrávania to zapne znova.
Na počítači mapa predvolene ukazuje celú dolinu; na mobile a v nízkych oknách sa posúva za čelom vlny.
Tlačidlo „približovať k vlne“ (na mobile „sledovať“) to prepína, pohyb mapou to vypne, tlačidlo ⤢ vráti celú dolinu.

## Čo je oficiálne a čo odhad

| Na mape | Zdroj |
|---|---|
| Čas príchodu, max. výška nad brehom, kulminácia, rýchlosť, rozsah, počty obyvateľov pri obciach | **Oficiálne.** Tvrdošín, Štefanov, Nižná, Podbiel: OÚ Tvrdošín, Informácie pre verejnosť (COO), 26. 9. 2025, s. 9. Krivá až Oravská Poruba: OÚ Dolný Kubín, Výpis z Analýzy možného vzniku MU, 10. 4. 2026, s. 12. Prepis v `data/official.js`. |
| Cesty, trate a objekty pod Oravskou Porubou (fialové body, ich karty a tabuľka v okne „i“): čas príchodu, kulminácie, výška nad vozovkou / koľajnicou / terénom, rozsah | **Oficiálne.** OÚ Dolný Kubín, tamže, s. 13–15. Body sú na rieke na začiatku úseku podľa vzdialenosti od hrádze. |
| Plná čiara rieky (úsek obce, pre ktorý dokument dáva rozsah km) | Oficiálna výška; poloha úseku podľa vzdialenosti od hrádze na línii rieky z OSM |
| Prerušovaná čiara rieky a jej farba | **Odhad:** výška lineárne interpolovaná medzi susednými obcami; od hrádze po Štefanov prevzatá hodnota Štefanova |
| Fialová prerušovaná čiara rieky (pod Oravskou Porubou) | Úsek, kam vlna podľa časov prišla; výšku nad brehom dokument pre tento úsek neuvádza |
| Modrý bod „čelo vlny“ | **Odhad:** poloha lineárne interpolovaná v čase medzi oficiálnymi časmi príchodu obcí a objektov; posledný bod s údajmi je 56,7 km (cesta Párnica – Kraľovany, 6:03) |
| Značky obcí | Stred obce z OpenStreetMap. Oficiálna vzdialenosť od hrádze ukazuje na iné miesto (dokumenty nehovoria, na ktoré; niekedy leží ešte v susednej obci proti prúdu), preto značka obce sčervenie v oficiálnom čase príchodu, aj keď čelo vlny je na mape ešte o 0,2–3,3 km vyššie. |
| Modrá plocha (predvolene zapnutá, dá sa vypnúť v ľavom hornom rohu) | **Hrubý odhad z terénu, nie oficiálna mapa.** Hladina = hladina rieky v DMR + výška brehu (0 m alebo 2 m, neznáma) + oficiálna výška. S oficiálnymi údajmi sa v niektorých obciach nezhoduje (napr. Sedliacka Dubová „nezatopená“). |

Scenár podľa dokumentov: náhle rozrušenie hrádze, hladina v nádrži 601,84 m n. m., bežné
hydrologické podmienky (simulácia Hydroconsult, a.s.). Či ide o úplné alebo čiastočné porušenie,
dokumenty neuvádzajú. Obce sú v dokumentoch po Oravskú Porubu (47,2 km od hrádze); ďalej OÚ Dolný Kubín
uvádza len cesty, železničné trate a objekty, posledný úsek je cesta č. 70 Párnica – Kraľovany (56,66–60,51 km,
príchod 6:03, kulminácia 8:36). Odhad zaplaveného územia končí v Oravskej Porube.

## Súbory

- `index.html`, `app.js` – stránka.
- `data/official.js` – oficiálne hodnoty so zdrojmi: obce (s. 9 TS, s. 12 DK) a cesty, trate a objekty pod Oravskou Porubou (DK s. 13–15); ručný prepis, overený proti textu PDF.
- `data/river.js` – línia rieky Orava od hrádze po 60,6 km (OSM), km od hrádze, interpolovaná výška (pod Oravskou Porubou bez výšky).
- `data/flood_estimate.js` – odhad územia z DMR 5.0 v pásoch po 1 km, dve varianty brehu.


## Licencie údajov

- Údaje o vlne: verejné dokumenty okresných úradov (minv.sk).
- Rieka, obce, podkladová mapa: © prispievatelia OpenStreetMap, ODbL; dlaždice OpenFreeMap.
- Terén (len odhad): DMR 5.0 © ÚGKK SR, CC BY 4.0.
