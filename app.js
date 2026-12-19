/* Prototyp: prielomová vlna VS Orava. Oficiálne hodnoty: data/official.js.
   Interpolované (odhad): poloha čela vlny medzi obcami, výška vlny medzi obcami.
   Odhad z terénu: data/flood_estimate.js. */
(function () {
  'use strict';
  const PLACES = window.ORAVA_PLACES;
  const RIVER = window.ORAVA_RIVER;
  const SOURCES = window.ORAVA_SOURCES;
  const DAM = window.ORAVA_DAM;
  const T_MAX = 540;       // 0–9 h, aby bolo vidieť kulmináciu až po Párnicu (8:38)
  const OBJECTS = window.ORAVA_OBJECTS;

  const fmt = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h + ':' + String(m).padStart(2, '0'); };
  const fmtH = (h) => h.toFixed(2).replace('.', ',') + ' m';
  const placesEndKm = PLACES[PLACES.length - 1].km[0];

  // Čas -> poloha čela vlny (km od hrádze). Oficiálne body: (km začiatku obce alebo objektu, čas dobehu).
  // Pod Oravskou Porubou sú body len z tabuliek ciest, trátí a objektov (DK s. 13–15).
  const front = [[0, 0]].concat(PLACES.map(p => [p.km[0], p.arr]),
    OBJECTS.filter(o => o.km[0] > placesEndKm).map(o => [o.km[0], o.arr])).sort((a, b) => a[0] - b[0]);
  const lastKm = front[front.length - 1][0];
  function frontKm(t) {
    if (t <= 0) return 0;
    for (let i = 1; i < front.length; i++) {
      const [k0, t0] = front[i - 1], [k1, t1] = front[i];
      if (t <= t1) return k0 + (k1 - k0) * (t - t0) / (t1 - t0);
    }
    return lastKm;
  }
  function isOfficialKm(km) {
    return PLACES.some(p => p.km[1] > p.km[0] ? (km >= p.km[0] && km <= p.km[1]) : Math.abs(km - p.km[0]) < 0.06);
  }

  // Úseky rieky (každý nesie km a interpolovanú výšku)
  const segs = [];
  for (let i = 1; i < RIVER.coords.length; i++) {
    const km = RIVER.km[i - 1], kmMid = (RIVER.km[i - 1] + RIVER.km[i]) / 2;
    const noh = RIVER.h[i - 1] < 0 || RIVER.h[i] < 0;
    segs.push({ type: 'Feature', properties: { km: RIVER.km[i], h: noh ? -1 : (RIVER.h[i - 1] + RIVER.h[i]) / 2, official: noh ? 2 : (isOfficialKm(kmMid) ? 1 : 0) },
      geometry: { type: 'LineString', coordinates: [RIVER.coords[i - 1], RIVER.coords[i]] } });
  }
  function pointAtKm(km) {
    const k = RIVER.km;
    if (km <= k[0]) return RIVER.coords[0];
    for (let i = 1; i < k.length; i++) {
      if (km <= k[i]) {
        const f = (km - k[i - 1]) / (k[i] - k[i - 1]); const a = RIVER.coords[i - 1], b = RIVER.coords[i];
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      }
    }
    return RIVER.coords[k.length - 1];
  }

  function status(p, t) {
    const peak = p.peak[0] === p.peak[1] ? fmt(p.peak[0]) : fmt(p.peak[0]) + '–' + fmt(p.peak[1]);
    if (t < p.arr) return { wet: false, text: 'voda ešte neprišla' };
    if (t < p.peak[0]) return { wet: true, text: 'voda stúpa, kulminácia o ' + peak };
    if (t <= p.peak[1]) return { wet: true, text: 'kulminácia (' + peak + ')' };
    if (p.fall && t >= p.fall) return { wet: true, text: 'prietok klesol na Q100 o ' + fmt(p.fall) };
    if (p.fall === null && p.hText !== undefined) return { wet: true, text: 'po kulminácii (' + peak + '), pokles na Q100: nedosiahne' };
    return { wet: true, text: 'po kulminácii (' + peak + ')' + (p.fall ? ', pokles na Q100 o ' + fmt(p.fall) : '') };
  }

  // Panel
  document.getElementById('scenario').innerHTML =
    '<b>Scenár podľa dokumentov:</b> ' + DAM.scenario + ' Hladina v nádrži ' + DAM.level + ' (OÚ Dolný Kubín). ' +
    'Či ide o úplné alebo čiastočné porušenie hrádze, dokumenty neuvádzajú. Obce sú v dokumentoch po Oravskú Porubu (47 km); ' +
    'ďalej OÚ Dolný Kubín uvádza len cesty, trate a objekty po úsek cesty Párnica – Kraľovany (56,7–60,5 km). ' +
    'V prípade skutočného ohrozenia sa riaďte sirénami a pokynmi obce.';
  document.getElementById('sources').innerHTML =
    Object.entries(SOURCES).map(([k, s]) => '<div>[' + k + '] <a href="' + s.url + '" target="_blank" rel="noopener">' + s.title + '</a></div>').join('') +
    '<div>Rieka, obce, podklad: © prispievatelia OpenStreetMap (ODbL), mapa OpenFreeMap.</div>' +
    '<div>Odhad územia: DMR 5.0 © ÚGKK SR (CC BY 4.0), vlastný výpočet – nie oficiálne údaje.</div>';
  const tbody = document.getElementById('places');
  PLACES.forEach((p, i) => {
    const tr = document.createElement('tr'); tr.id = 'pl' + i;
    tr.innerHTML = '<td>' + p.name + ' <span class="tag">' + p.src + '</span></td><td>' + fmt(p.arr) + '</td><td>' + fmtH(p.h) + '</td><td class="st"></td>';
    tr.title = 'Vzdialenosť od hrádze ' + (p.km[0] === p.km[1] ? p.km[0] : p.km[0] + '–' + p.km[1]) + ' km · rýchlosť ' + p.v + ' m/s · ' + p.flooded + ' · ' + p.threatened;
    tbody.appendChild(tr);
  });
  const obody = document.getElementById('objects');
  OBJECTS.forEach((o, i) => {
    const tr = document.createElement('tr'); tr.id = 'ob' + i;
    tr.innerHTML = '<td>' + o.name + ' <span class="tag">' + o.src + ' s. ' + o.page + '</span></td><td>' + fmt(o.arr) + '</td><td>' + o.hText + '</td><td class="st"></td>';
    tr.title = 'Vzdialenosť od hrádze ' + (o.km[0] === o.km[1] ? o.km[0] : o.km[0] + '–' + o.km[1]) + ' km · rýchlosť ' + o.v + ' m/s · ' + o.effect;
    obody.appendChild(tr);
  });

  // Mapa
  const map = new maplibregl.Map({
    container: 'map',
    style: 'https://tiles.openfreemap.org/styles/liberty',
    bounds: [[19.12, 49.13], [19.62, 49.40]],
    fitBoundsOptions: { padding: 30 },
    attributionControl: { customAttribution: 'Vlna: OÚ Tvrdošín 2025, OÚ Dolný Kubín 2026 · Terén: © ÚGKK SR CC BY 4.0' }
  });
  map.addControl(new maplibregl.NavigationControl(), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');

  let t = 0;
  const heightColor = ['interpolate', ['linear'], ['get', 'h'], 0, '#ffe08a', 1.5, '#f59e0b', 3, '#dc2626', 4.5, '#7f1d1d'];

  map.on('load', () => {
    map.addSource('river', { type: 'geojson', data: { type: 'FeatureCollection', features: segs } });
    map.addLayer({ id: 'river-base', type: 'line', source: 'river', paint: { 'line-color': '#7aa7d9', 'line-width': 2 } });
    map.addLayer({ id: 'river-wet-est', type: 'line', source: 'river', filter: ['all', ['==', ['get', 'official'], 0], ['<=', ['get', 'km'], 0]],
      paint: { 'line-color': heightColor, 'line-width': 6, 'line-dasharray': [1.2, 0.8] } });
    map.addLayer({ id: 'river-wet-noh', type: 'line', source: 'river', filter: ['all', ['==', ['get', 'official'], 2], ['<=', ['get', 'km'], 0]],
      paint: { 'line-color': '#7c3aed', 'line-width': 6, 'line-dasharray': [0.6, 1.2] } });
    map.addLayer({ id: 'river-wet-off', type: 'line', source: 'river', filter: ['all', ['==', ['get', 'official'], 1], ['<=', ['get', 'km'], 0]],
      paint: { 'line-color': heightColor, 'line-width': 8 } });

    map.addSource('est', { type: 'geojson', data: window.ORAVA_FLOOD_ESTIMATE });
    map.addLayer({ id: 'est-fill', type: 'fill', source: 'est', filter: ['==', ['get', 'bank_m'], 0], layout: { visibility: 'none' },
      paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.28 } }, 'river-base');
    map.addLayer({ id: 'est-line', type: 'line', source: 'est', filter: ['==', ['get', 'bank_m'], 0], layout: { visibility: 'none' },
      paint: { 'line-color': '#2563eb', 'line-width': 1, 'line-dasharray': [2, 2] } }, 'river-base');

    map.addSource('places', { type: 'geojson', data: placesFC() });
    map.addLayer({ id: 'places-c', type: 'circle', source: 'places',
      paint: { 'circle-radius': 7, 'circle-color': ['case', ['get', 'wet'], '#dc2626', '#9aa3b2'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'places-l', type: 'symbol', source: 'places',
      layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-font': ['Noto Sans Bold'] },
      paint: { 'text-color': ['case', ['get', 'wet'], '#7f1d1d', '#4b5466'], 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });

    map.addSource('objects', { type: 'geojson', data: objectsFC() });
    map.addLayer({ id: 'objects-c', type: 'circle', source: 'objects',
      paint: { 'circle-radius': 5, 'circle-color': ['case', ['get', 'wet'], '#7c3aed', '#c4b5fd'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
    map.addLayer({ id: 'objects-l', type: 'symbol', source: 'objects',
      layout: { 'text-field': ['get', 'label'], 'text-size': 10, 'text-offset': [0.9, 0], 'text-anchor': 'left', 'text-font': ['Noto Sans Regular'] },
      paint: { 'text-color': '#5b21b6', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });
    map.on('click', 'objects-c', (e) => {
      const o = OBJECTS[e.features[0].properties.i];
      new maplibregl.Popup().setLngLat(e.lngLat).setHTML(
        '<b>' + o.name + '</b> <small>[' + o.src + ' s. ' + o.page + ']</small><br>príchod vlny ' + fmt(o.arr) + ' · max. výška: ' + o.hText + '<br>' +
        'rýchlosť ' + o.v + ' m/s · ' + o.effect + '<br><small>Vzdialenosť od hrádze ' + (o.km[0] === o.km[1] ? o.km[0] : o.km[0] + '–' + o.km[1]) +
        ' km; značka je na rieke na začiatku tohto úseku.</small>').addTo(map);
    });

    map.addSource('front', { type: 'geojson', data: frontFC() });
    map.addLayer({ id: 'front-c', type: 'circle', source: 'front', paint: { 'circle-radius': 9, 'circle-color': '#1d4ed8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'front-l', type: 'symbol', source: 'front',
      layout: { 'text-field': ['get', 'label'], 'text-size': 11, 'text-offset': [1.2, 0], 'text-anchor': 'left', 'text-font': ['Noto Sans Regular'] },
      paint: { 'text-color': '#1d4ed8', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });

    new maplibregl.Marker({ color: '#111827' }).setLngLat(DAM.osm)
      .setPopup(new maplibregl.Popup().setHTML('<b>' + DAM.name + '</b><br>' + DAM.volume + '<br>hladina v scenári ' + DAM.level)).addTo(map);

    map.on('click', 'places-c', (e) => {
      const p = PLACES[e.features[0].properties.i];
      new maplibregl.Popup().setLngLat(p.osm).setHTML(
        '<b>' + p.name + '</b> <small>[' + p.src + ']</small><br>príchod vlny ' + fmt(p.arr) + ' · max. ' + fmtH(p.h) + ' nad brehom<br>' +
        'rýchlosť ' + p.v + ' m/s · ' + p.flooded + '<br>' + p.threatened + '<br><small>Vzdialenosť od hrádze ' +
        (p.km[0] === p.km[1] ? p.km[0] : p.km[0] + '–' + p.km[1]) + ' km. Značka obce je stred obce z OSM.</small>').addTo(map);
    });
    update();
    window.__mapReady = true;
  });

  function placesFC() {
    return { type: 'FeatureCollection', features: PLACES.map((p, i) => {
      const s = status(p, t);
      return { type: 'Feature', properties: { i, wet: s.wet, label: s.wet ? p.label + '\n' + fmtH(p.h) + ' · ' + fmt(p.arr) : p.label },
        geometry: { type: 'Point', coordinates: p.osm } };
    }) };
  }
  function objectsFC() {
    return { type: 'FeatureCollection', features: OBJECTS.map((o, i) => ({ type: 'Feature',
      properties: { i, wet: t >= o.arr, label: o.label }, geometry: { type: 'Point', coordinates: pointAtKm(o.km[0]) } })) };
  }
  function frontFC() {
    const km = frontKm(t);
    if (t <= 0) return { type: 'FeatureCollection', features: [] };
    const end = km >= lastKm;
    return { type: 'FeatureCollection', features: [{ type: 'Feature',
      properties: { label: end ? 'koniec údajov o čele vlny (56,7 km)' : 'čelo vlny – ' + km.toFixed(1).replace('.', ',') + ' km (interpolované)' },
      geometry: { type: 'Point', coordinates: pointAtKm(km) } }] };
  }

  function update() {
    const km = frontKm(t);
    document.getElementById('tlabel').textContent = fmt(t);
    document.getElementById('front').textContent = t <= 0 ? 'Hrádza je neporušená.' :
      (km >= lastKm ? 'Čelo vlny dosiahlo posledný bod s údajmi (cesta Párnica – Kraľovany, 56,7 km, o 6:03).' :
        'Čelo vlny je asi ' + km.toFixed(1).replace('.', ',') + ' km pod hrádzou (medzi obcami interpolované).');
    PLACES.forEach((p, i) => {
      const s = status(p, t), tr = document.getElementById('pl' + i);
      tr.className = s.wet ? 'wet' : 'dry'; tr.querySelector('.st').textContent = s.text;
    });
    OBJECTS.forEach((o, i) => {
      const s = status(o, t), tr = document.getElementById('ob' + i);
      tr.className = s.wet ? 'wet' : 'dry'; tr.querySelector('.st').textContent = s.text;
    });
    if (!map.getSource('river')) return;
    map.setFilter('river-wet-est', ['all', ['==', ['get', 'official'], 0], ['<=', ['get', 'km'], km + 0.0001]]);
    map.setFilter('river-wet-off', ['all', ['==', ['get', 'official'], 1], ['<=', ['get', 'km'], km + 0.0001]]);
    map.setFilter('river-wet-noh', ['all', ['==', ['get', 'official'], 2], ['<=', ['get', 'km'], km + 0.0001]]);
    map.getSource('objects').setData(objectsFC());
    map.getSource('places').setData(placesFC());
    map.getSource('front').setData(frontFC());
    estFilter();
  }

  const slider = document.getElementById('slider');
  slider.addEventListener('input', () => { t = +slider.value; update(); });
  slider.max = T_MAX;
  let timer = null;
  document.getElementById('play').addEventListener('click', (e) => {
    if (timer) { clearInterval(timer); timer = null; e.target.textContent = '▶ Prehrať'; return; }
    if (t >= +slider.max) t = 0;
    e.target.textContent = '⏸ Pauza';
    timer = setInterval(() => {
      t = Math.min(+slider.max, t + 1); slider.value = t; update();
      if (t >= +slider.max) { clearInterval(timer); timer = null; e.target.textContent = '▶ Prehrať'; }
    }, 60);
  });
  const areaBox = document.getElementById('area');
  function setArea() {
    const on = areaBox.checked, b = +document.querySelector('input[name=bank]:checked').value;
    document.getElementById('arearow').style.display = on ? 'flex' : 'none';
    document.getElementById('areanote').style.display = on ? 'block' : 'none';
    ['est-fill', 'est-line'].forEach(id => {
      map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    });
    estFilter();
  }
  // Odhad územia sa kreslí len po čelo vlny (pásy po 1 km podľa najbližšieho bodu rieky).
  function estFilter() {
    if (!map.getLayer('est-fill')) return;
    const b = +document.querySelector('input[name=bank]:checked').value;
    const f = ['all', ['==', ['get', 'bank_m'], b], ['<', ['get', 'km'], t > 0 ? frontKm(t) : -1]];
    map.setFilter('est-fill', f); map.setFilter('est-line', f);
  }
  areaBox.addEventListener('change', setArea);
  document.querySelectorAll('input[name=bank]').forEach(r => r.addEventListener('change', setArea));

  // Pre testy: nastav čas z URL (?t=55)
  const q = new URLSearchParams(location.search);
  if (q.has('t')) { const v = Math.min(T_MAX, +q.get('t')); t = v; slider.value = v; update(); }
  if (q.get('area') === '0' || q.get('area') === '2') {
    areaBox.checked = true; document.querySelector('input[name=bank][value="' + q.get('area') + '"]').checked = true;
    map.once('load', setArea);
  }
  window.__setTime = (v) => { t = v; slider.value = v; update(); };
  window.__frontKm = frontKm;
})();
