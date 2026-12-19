/* Prielomová vlna Oravskej priehrady. Oficiálne hodnoty: data/official.js.
   Dopočítané (odhad): poloha čela vlny medzi obcami, výška vlny medzi obcami.
   Odhad zaplaveného územia z terénu: data/flood_estimate.js. */
(function () {
  'use strict';
  const PLACES = window.ORAVA_PLACES;
  const RIVER = window.ORAVA_RIVER;
  const SOURCES = window.ORAVA_SOURCES;
  const DAM = window.ORAVA_DAM;
  const OBJECTS = window.ORAVA_OBJECTS;
  const T_MAX = 540;       // 0–9 h, aby bolo vidieť kulmináciu až po Párnicu (8:38)
  const SPEEDS = [{ label: '1×', minPerSec: 4 }, { label: '2×', minPerSec: 8 }, { label: '4×', minPerSec: 16 }];
  const AUTOPLAY_DELAY_S = 3;
  const VALLEY = [[19.19, 49.17], [19.58, 49.385]];
  window.__log = [];
  const PHONE_MQ = window.matchMedia('(max-width: 700px), (max-height: 560px)');
  const isPhone = () => PHONE_MQ.matches;

  const fmt = (min) => { const m = Math.floor(min + 1e-9); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const fmtH = (h) => h.toFixed(2).replace('.', ',') + ' m';
  const fmtKm = (k) => String(k).replace('.', ',');
  const kmRange = (k) => k[0] === k[1] ? fmtKm(k[0]) + ' km' : fmtKm(k[0]) + '–' + fmtKm(k[1]) + ' km';
  const peakText = (p) => p.peak[0] === p.peak[1] ? fmt(p.peak[0]) : fmt(p.peak[0]) + '–' + fmt(p.peak[1]);
  function dur(min) {
    const m = Math.ceil(min - 1e-9);
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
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

  // Úseky rieky (každý nesie km a dopočítanú výšku)
  const segs = [];
  for (let i = 1; i < RIVER.coords.length; i++) {
    const kmMid = (RIVER.km[i - 1] + RIVER.km[i]) / 2;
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
    const peak = peakText(p);
    if (t < p.arr) return { wet: false, text: 'Voda príde o ' + dur(p.arr - t) };
    if (t < p.peak[0]) return { wet: true, text: 'Voda stúpa, vrchol vlny o ' + peak };
    if (t <= p.peak[1] + 1) return { wet: true, text: 'Vrchol vlny (' + peak + ')' };
    if (p.fall && t >= p.fall) return { wet: true, text: 'Voda opadla na úroveň storočnej povodne (o ' + fmt(p.fall) + ')' };
    return { wet: true, text: 'Po vrchole vlny (' + peak + ')' };
  }

  // ---------- Info okno ----------
  document.getElementById('scenario').textContent =
    DAM.scenario + ' Hladina v nádrži ' + DAM.level + ' (OÚ Dolný Kubín). ' +
    'Či ide o úplné alebo čiastočné porušenie hrádze, dokumenty neuvádzajú. Obce sú v dokumentoch po Oravskú Porubu (47 km); ' +
    'ďalej OÚ Dolný Kubín uvádza len cesty, trate a objekty po úsek cesty Párnica – Kraľovany (56,7–60,5 km).';
  document.getElementById('sources').innerHTML =
    Object.entries(SOURCES).map(([k, s]) => '<div>[' + k + '] <a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a></div>').join('') +
    '<div>Rieka, obce, podklad: © prispievatelia OpenStreetMap (ODbL), mapa OpenFreeMap.</div>' +
    '<div>Odhad územia: DMR 5.0 © ÚGKK SR (CC BY 4.0), vlastný výpočet – nie oficiálne údaje.</div>';
  document.getElementById('infoPlaces').innerHTML = PLACES.map(p =>
    '<tr><td>' + esc(p.name) + '</td><td class="n">' + kmRange(p.km).replace(' km', '') + '</td><td class="n">' + fmt(p.arr) + '</td><td class="n">' + fmtH(p.h) + '</td><td>' + p.src + '</td></tr>').join('');
  document.getElementById('infoObjects').innerHTML = OBJECTS.map(o =>
    '<tr><td>' + esc(o.name) + '</td><td class="n">' + fmt(o.arr) + '</td><td>' + esc(o.hText) + '</td><td>' + o.src + ' s. ' + o.page + '</td></tr>').join('');
  const info = document.getElementById('info');
  document.getElementById('infoBtn').addEventListener('click', () => { cancelStart(); pause(); info.showModal(); });
  document.getElementById('closeInfo').addEventListener('click', () => info.close());
  info.addEventListener('click', (e) => { if (e.target === info) info.close(); });

  // ---------- Stav ----------
  let t = 0, lastMinute = -1, selected = null;   // selected = { kind: 'place' | 'object', i }
  let follow = true;               // karta ukazuje obec, ktorú vlna práve zasiahla
  let camFollow = isPhone();       // mapa sa posúva za čelom vlny (predvolene len na mobile)
  let mapReady = false;

  // ---------- Mapa ----------
  function padding() {
    const phone = isPhone();
    const card = document.getElementById('placeCard'), open = card.classList.contains('open');
    const tl = document.getElementById('timeline').getBoundingClientRect();
    const title = document.getElementById('title').getBoundingClientRect();
    const chip = document.getElementById('areaChip').getBoundingClientRect();
    const H = window.innerHeight;
    if (phone) {
      const lowest = open ? card.getBoundingClientRect().top : chip.top;
      return { top: title.bottom + 8, right: 52, left: 16, bottom: Math.max(60, H - lowest + 8) };
    }
    const cr = card.getBoundingClientRect();
    return { top: title.bottom + 10, right: 60, bottom: H - Math.min(tl.top, chip.top) + 10, left: open ? Math.min(cr.right + 16, window.innerWidth * 0.4) : 30 };
  }
  const map = new maplibregl.Map({
    container: 'map',
    style: 'https://tiles.openfreemap.org/styles/liberty',
    bounds: VALLEY,
    fitBoundsOptions: { padding: { top: 60, bottom: 130, left: 30, right: 50 } },
    attributionControl: { compact: true, customAttribution: 'Vlna: OÚ Tvrdošín 2025, OÚ Dolný Kubín 2026 · Terén: © ÚGKK SR CC BY 4.0' }
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  class ValleyControl {
    onAdd() {
      const div = document.createElement('div'); div.className = 'maplibregl-ctrl maplibregl-ctrl-group';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'valleyBtn'; b.textContent = '⤢';
      b.title = 'Celá dolina'; b.setAttribute('aria-label', 'Zobraziť celú dolinu');
      b.addEventListener('click', () => { setCam(false); fitValley(); });
      div.appendChild(b); return div;
    }
    onRemove() {}
  }
  map.addControl(new ValleyControl(), 'top-right');
  function fitValley(instant) { map.fitBounds(VALLEY, { padding: padding(), duration: instant ? 0 : 1200 }); }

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
    map.addLayer({ id: 'est-fill', type: 'fill', source: 'est', filter: ['==', ['get', 'bank_m'], 2], layout: { visibility: 'none' },
      paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.4 } }, 'river-base');
    map.addLayer({ id: 'est-line', type: 'line', source: 'est', filter: ['==', ['get', 'bank_m'], 2], layout: { visibility: 'none' },
      paint: { 'line-color': '#2563eb', 'line-width': 1, 'line-dasharray': [2, 2] } }, 'river-base');

    map.addSource('places', { type: 'geojson', data: placesFC() });
    map.addLayer({ id: 'places-sel', type: 'circle', source: 'places', filter: ['==', ['get', 'sel'], true],
      paint: { 'circle-radius': 15, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#1d4ed8', 'circle-stroke-width': 3 } });
    map.addLayer({ id: 'places-c', type: 'circle', source: 'places',
      paint: { 'circle-radius': 8, 'circle-color': ['case', ['get', 'wet'], '#dc2626', '#9aa3b2'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'places-l', type: 'symbol', source: 'places',
      layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-font': ['Noto Sans Bold'] },
      paint: { 'text-color': ['case', ['get', 'wet'], '#7f1d1d', '#4b5466'], 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });

    map.addSource('objects', { type: 'geojson', data: objectsFC() });
    map.addLayer({ id: 'objects-c', type: 'circle', source: 'objects',
      paint: { 'circle-radius': 6, 'circle-color': ['case', ['get', 'wet'], '#7c3aed', '#c4b5fd'], 'circle-stroke-color': ['case', ['get', 'sel'], '#1d4ed8', '#fff'], 'circle-stroke-width': ['case', ['get', 'sel'], 3, 1.5] } });
    map.addLayer({ id: 'objects-l', type: 'symbol', source: 'objects', minzoom: 10.5,
      layout: { 'text-field': ['get', 'label'], 'text-size': 10, 'text-offset': [0.9, 0], 'text-anchor': 'left', 'text-font': ['Noto Sans Regular'] },
      paint: { 'text-color': '#5b21b6', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });

    map.addSource('front', { type: 'geojson', data: frontFC() });
    map.addLayer({ id: 'front-c', type: 'circle', source: 'front', paint: { 'circle-radius': 9, 'circle-color': '#1d4ed8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'front-l', type: 'symbol', source: 'front',
      layout: { 'text-field': ['get', 'label'], 'text-size': 11, 'text-offset': [1.2, 0], 'text-anchor': 'left', 'text-font': ['Noto Sans Bold'] },
      paint: { 'text-color': '#1d4ed8', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });

    new maplibregl.Marker({ color: '#111827' }).setLngLat(DAM.osm)
      .setPopup(new maplibregl.Popup().setHTML('<b>' + esc(DAM.name) + '</b><br>' + esc(DAM.volume) + '<br>hladina v scenári ' + esc(DAM.level))).addTo(map);

    map.on('click', 'places-c', (e) => openCard('place', e.features[0].properties.i, isPhone()));
    map.on('click', 'objects-c', (e) => openCard('object', e.features[0].properties.i, isPhone()));
    ['places-c', 'objects-c'].forEach(id => {
      map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
    });
    map.on('movestart', (e) => { if (e.originalEvent) setCam(false); });
    if (window.innerWidth < 700) document.querySelectorAll('.maplibregl-ctrl-attrib').forEach(el => el.classList.remove('maplibregl-compact-show'));
    mapReady = true;
    window.__mapReady = true;
    fitValley(true);
    setArea();
    lastMinute = -1;
    update();
    if (autoplay) startCountdown();
  });

  function placesFC() {
    return { type: 'FeatureCollection', features: PLACES.map((p, i) => {
      const wet = t >= p.arr;
      return { type: 'Feature', properties: { i, wet, sel: !!(selected && selected.kind === 'place' && selected.i === i),
        label: wet ? p.label + '\n' + fmtH(p.h) : p.label },
        geometry: { type: 'Point', coordinates: p.osm } };
    }) };
  }
  function objectsFC() {
    return { type: 'FeatureCollection', features: OBJECTS.map((o, i) => ({ type: 'Feature',
      properties: { i, wet: t >= o.arr, label: o.label, sel: !!(selected && selected.kind === 'object' && selected.i === i) },
      geometry: { type: 'Point', coordinates: pointAtKm(o.km[0]) } })) };
  }
  function frontFC() {
    const km = frontKm(t);
    if (t <= 0) return { type: 'FeatureCollection', features: [] };
    return { type: 'FeatureCollection', features: [{ type: 'Feature',
      properties: { label: km >= lastKm ? 'koniec údajov' : 'čelo vlny' },
      geometry: { type: 'Point', coordinates: pointAtKm(km) } }] };
  }

  // ---------- Kamera ----------
  const camBtn = document.getElementById('camBtn');
  function setCam(on) {
    camFollow = on; camBtn.setAttribute('aria-pressed', String(on));
    if (on) followCamera(true);
  }
  camBtn.addEventListener('click', () => setCam(!camFollow));
  camBtn.setAttribute('aria-pressed', String(camFollow));
  // Mapa sa posunie za čelom vlny, keď čelo vyjde zo stredu viditeľnej plochy.
  function followCamera(force) {
    if (!camFollow || !mapReady || t <= 0) return;
    if (!force && map.isMoving()) return;
    const pt = pointAtKm(frontKm(t)), pad = padding(), Z = isPhone() ? 11.5 : 12;
    const p = map.project(pt), W = window.innerWidth, H = window.innerHeight;
    const x0 = pad.left, x1 = W - pad.right, y0 = pad.top, y1 = H - pad.bottom;
    const mx = (x1 - x0) * 0.2, my = (y1 - y0) * 0.2;
    const inside = p.x > x0 + mx && p.x < x1 - mx && p.y > y0 + my && p.y < y1 - my;
    if (force || map.getZoom() < Z - 0.3 || !inside) map.easeTo({ center: pt, zoom: Math.max(map.getZoom(), Z), padding: pad, duration: 900 });
  }
  function flyToSelected() {
    if (!mapReady || !selected) return;
    const pt = selected.kind === 'object' ? pointAtKm(OBJECTS[selected.i].km[0]) : PLACES[selected.i].osm;
    map.easeTo({ center: pt, zoom: 13, padding: padding(), duration: 1200 });
  }

  // ---------- Karta obce ----------
  const card = document.getElementById('placeCard'), cardBody = document.getElementById('pcBody');
  document.getElementById('closeCard').addEventListener('click', (e) => { e.stopPropagation(); closeCard(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && card.classList.contains('open') && !info.open) closeCard(); });
  card.addEventListener('click', (e) => {
    if (isPhone() && !card.classList.contains('expanded') && !e.target.closest('a,button')) setExpanded(true);
  });
  function setExpanded(on) {
    card.classList.toggle('expanded', on);
    const b = cardBody.querySelector('.moreBtn'); if (b) b.textContent = on ? 'menej údajov ▴' : 'viac údajov ▾';
  }
  function openCard(kind, i, fly) {
    cancelStart();
    setFollow(false);
    showCard(kind, i);
    if (fly) { setCam(false); flyToSelected(); }
  }
  function showCard(kind, i) {
    const changed = !selected || selected.kind !== kind || selected.i !== i || !card.classList.contains('open');
    selected = { kind, i };
    card.classList.add('open'); document.body.classList.add('card-open');
    if (changed) { if (isPhone()) card.classList.remove('expanded'); buildCard(); }
    updateCard();
    refreshSources();
  }
  function closeCard() {
    setFollow(false);
    selected = null; card.classList.remove('open', 'expanded'); document.body.classList.remove('card-open');
    refreshSources();
  }
  function followTarget() {
    let i = 0;
    PLACES.forEach((p, k) => { if (t >= p.arr) i = k; });
    return i;
  }
  function setFollow(on) {
    follow = on;
    if (on) showCard('place', followTarget());
  }
  function heightFigure(h) {
    // Mierka 0–6,5 m; 0 = breh rieky. Človek 1,75 m, dvojpodlažný dom (steny 6 m, strecha orezaná).
    const W = 300, TOP = 6.5, G = 132, S = (G - 6) / TOP, y = (m) => G - m * S;
    const water = Math.min(h, TOP), wy = y(water);
    const label = fmtH(h) + ' nad brehom';
    return '<svg viewBox="0 0 ' + W + ' 140" role="img" aria-label="Výška vlny ' + fmtH(h) + ' nad brehom v porovnaní s človekom a domom">' +
      '<rect x="168" y="' + y(6) + '" width="96" height="' + 6 * S + '" fill="#e8ebf0" stroke="#9aa3b2"/>' +
      '<polygon points="160,' + y(6) + ' 216,' + y(7.6) + ' 272,' + y(6) + '" fill="#d5dae3" stroke="#9aa3b2"/>' +
      '<rect x="182" y="' + y(5.2) + '" width="20" height="' + 1.3 * S + '" fill="#fff" stroke="#9aa3b2"/><rect x="232" y="' + y(5.2) + '" width="20" height="' + 1.3 * S + '" fill="#fff" stroke="#9aa3b2"/>' +
      '<rect x="182" y="' + y(2.3) + '" width="20" height="' + 1.3 * S + '" fill="#fff" stroke="#9aa3b2"/><rect x="228" y="' + y(2.2) + '" width="24" height="' + 2.2 * S + '" fill="#cfd5df" stroke="#9aa3b2"/>' +
      '<g fill="#4b5466"><circle cx="70" cy="' + (y(1.75) + 5) + '" r="5"/><rect x="64.5" y="' + (y(1.75) + 11) + '" width="11" height="' + (1.75 * S - 11) + '" rx="4"/></g>' +
      '<g class="water" style="transform-origin: 0 ' + G + 'px; transform: scaleY(0)">' +
        '<rect x="0" y="' + wy + '" width="' + W + '" height="' + water * S + '" fill="rgba(37,99,235,.38)"/>' +
        '<line x1="0" x2="' + W + '" y1="' + wy + '" y2="' + wy + '" stroke="#1d4ed8" stroke-width="2"/>' +
      '</g>' +
      '<line x1="0" x2="' + W + '" y1="' + G + '" y2="' + G + '" stroke="#4b5466" stroke-width="1.5"/>' +
      '<text x="64" y="' + (y(1.75) - 4) + '" font-size="10" fill="#1d2330" text-anchor="end">človek 1,75 m</text>' +
      '<text x="' + (W - 4) + '" y="' + Math.max(12, wy - 5) + '" font-size="13" font-weight="700" fill="#1d2330" text-anchor="end" paint-order="stroke" stroke="#fff" stroke-width="3">' + label + '</text>' +
      '</svg>';
  }
  function stat(label, value, unit) {
    return '<div class="stat"><div class="label">' + label + '</div><div class="value">' + value + (unit ? ' <span class="unit">' + unit + '</span>' : '') + '</div></div>';
  }
  function buildCard() {
    if (!selected) return;
    const s = SOURCES;
    let top, stats, more;
    if (selected.kind === 'place') {
      const p = PLACES[selected.i];
      top = '<div class="pc-top"><div class="pc-text"><div class="eyebrow"></div><h2 id="pcName">' + esc(p.name) + '</h2><div class="state"></div>' +
        '<div class="pc-line">príchod ' + fmt(p.arr) + ' · ' + fmtH(p.h) + ' nad brehom</div></div>' +
        '<div class="figure">' + heightFigure(p.h) + '</div></div>';
      stats = stat('Príchod vlny', fmt(p.arr), 'h:min') + stat('Najvyššia hladina nad brehom', fmtH(p.h).replace(' m', ''), 'm');
      more = '<dl><dt>Vrchol vlny</dt><dd>' + peakText(p) + '</dd><dt>Rýchlosť</dt><dd>' + esc(p.v) + ' m/s</dd>' +
        '<dt>Zaplavenie</dt><dd>' + esc(p.flooded) + '</dd>' +
        (p.pop ? '<dt>Obyvatelia</dt><dd>' + p.pop.toLocaleString('sk-SK') + '</dd>' : '') +
        '<dt>Ohrození</dt><dd>' + esc(p.threatened) + '</dd>' +
        '<dt>Od hrádze</dt><dd>' + kmRange(p.km) + ' po rieke</dd>' +
        (p.fall ? '<dt>Opadnutie</dt><dd>na úroveň storočnej povodne o ' + fmt(p.fall) + '</dd>' : '') + '</dl>' +
        '<div class="src">Zdroj: <a href="' + esc(s[p.src].url) + '" target="_blank" rel="noopener">' + esc(s[p.src].title) + '</a></div>';
    } else {
      const o = OBJECTS[selected.i];
      top = '<div class="pc-top"><div class="pc-text"><div class="eyebrow"></div><h2 id="pcName">' + esc(o.name) + '</h2><div class="state"></div>' +
        '<div class="pc-line">príchod ' + fmt(o.arr) + ' · ' + esc(o.hText) + '</div></div></div>';
      stats = stat('Príchod vlny', fmt(o.arr), 'h:min') + stat('Vrchol vlny', peakText(o), 'h:min');
      more = '<dl><dt>Max. výška</dt><dd>' + esc(o.hText) + '</dd><dt>Následok</dt><dd>' + esc(o.effect) + '</dd>' +
        '<dt>Rýchlosť</dt><dd>' + esc(o.v) + ' m/s</dd><dt>Od hrádze</dt><dd>' + kmRange(o.km) + ' po rieke</dd>' +
        '<dt>Opadnutie</dt><dd>' + (o.fall ? 'na úroveň storočnej povodne o ' + fmt(o.fall) : 'na úroveň storočnej povodne neklesne (podľa dokumentu)') + '</dd></dl>' +
        '<div class="src">Zdroj: <a href="' + esc(s[o.src].url) + '" target="_blank" rel="noopener">OÚ Dolný Kubín, Výpis z Analýzy možného vzniku MU, 10. 4. 2026, s. ' + o.page + '</a></div>';
    }
    cardBody.innerHTML = top + '<div class="stats">' + stats + '</div>' +
      '<button class="moreBtn" type="button">' + (card.classList.contains('expanded') ? 'menej údajov ▴' : 'viac údajov ▾') + '</button>' +
      '<div class="more">' + more + '</div>';
    cardBody.querySelector('.moreBtn').addEventListener('click', (e) => { e.stopPropagation(); setExpanded(!card.classList.contains('expanded')); });
    // Voda v obrázku vystúpi od brehu po oficiálnu výšku.
    const w = cardBody.querySelector('.water');
    if (w) requestAnimationFrame(() => requestAnimationFrame(() => { w.style.transform = 'scaleY(1)'; }));
  }
  function updateCard() {
    if (!selected) return;
    const p = selected.kind === 'place' ? PLACES[selected.i] : OBJECTS[selected.i], st = status(p, t);
    const stEl = cardBody.querySelector('.state'); if (stEl) { stEl.textContent = st.text; stEl.classList.toggle('wet', st.wet); }
    const eb = cardBody.querySelector('.eyebrow');
    if (eb) { eb.textContent = follow && selected.kind === 'place' ? (t < PLACES[0].arr ? 'Vlna zasiahne najprv' : 'Vlna práve zasiahla') : ''; eb.style.display = eb.textContent ? '' : 'none'; }
  }

  // ---------- Časová os ----------
  const track = document.getElementById('track'), fill = document.getElementById('fill'), knob = document.getElementById('knob');
  const ticks = document.getElementById('ticks');
  const pct = (m) => (m / T_MAX * 100) + '%';
  const LABELED = { 'Tvrdošín': 1, 'Nižná': 1, 'Podbiel': 1, 'Dolná Lehota': 1, 'Dolný Kubín': 1 };
  PLACES.forEach((p, i) => {
    const d = document.createElement('div'); d.className = 'tick'; d.id = 'tk' + i; d.style.left = pct(p.arr);
    const b = document.createElement('button'); b.title = p.name + ' – príchod vlny ' + fmt(p.arr); b.setAttribute('aria-label', b.title);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); openCard('place', i, true); });
    d.appendChild(b); ticks.appendChild(d);
    if (LABELED[p.name]) {
      const l = document.createElement('div'); l.className = 'tlab'; l.id = 'tl' + i;
      l.style.left = pct(p.arr); l.textContent = p.label;
      if (i === 1) l.style.transform = 'translateX(-20%)';
      ticks.appendChild(l);
    }
  });
  OBJECTS.forEach((o, i) => {
    if (o.km[0] <= placesEndKm) return;
    const d = document.createElement('div'); d.className = 'tick obj'; d.style.left = pct(o.arr);
    const b = document.createElement('button'); b.title = o.name + ' – príchod vlny ' + fmt(o.arr); b.setAttribute('aria-label', b.title);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); openCard('object', i, true); });
    d.appendChild(b); ticks.appendChild(d);
  });
  { const l = document.createElement('div'); l.className = 'tlab'; l.style.left = pct(OBJECTS[OBJECTS.length - 1].arr); l.textContent = 'Párnica'; ticks.appendChild(l); }
  for (let h = 0; h <= 9; h++) {
    const l = document.createElement('div'); l.className = 'hour'; l.style.left = pct(h * 60); l.textContent = h + ' h';
    if (h === 0) l.style.transform = 'none';
    if (h === 9) l.style.transform = 'translateX(-100%)';
    ticks.appendChild(l);
  }

  function setTime(v) { t = Math.max(0, Math.min(T_MAX, v)); update(); }
  function timeFromX(x) { const r = track.getBoundingClientRect(); return (x - r.left) / r.width * T_MAX; }
  let dragging = false;
  track.addEventListener('pointerdown', (e) => { dragging = true; cancelStart(); pause(); track.setPointerCapture(e.pointerId); setTime(timeFromX(e.clientX)); });
  track.addEventListener('pointermove', (e) => { if (dragging) setTime(timeFromX(e.clientX)); });
  track.addEventListener('pointerup', () => { dragging = false; });
  track.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { pause(); setTime(Math.floor(t) + step); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { pause(); setTime(Math.ceil(t) - step); e.preventDefault(); }
    else if (e.key === 'Home') { pause(); setTime(0); e.preventDefault(); }
    else if (e.key === 'End') { pause(); setTime(T_MAX); e.preventDefault(); }
    else if (e.key === ' ') { toggle(); e.preventDefault(); }
    else return;
    cancelStart();
  });
  // Predchádzajúca / ďalšia obec (mobil): čas skočí na príchod vlny do obce a otvorí jej kartu.
  function jumpPlace(dir) {
    cancelStart(); pause();
    const cur = Math.floor(t);
    let idx = -1;
    if (dir > 0) idx = PLACES.findIndex(p => p.arr > cur);
    else { for (let k = PLACES.length - 1; k >= 0; k--) if (PLACES[k].arr < cur) { idx = k; break; } }
    if (idx < 0) return;
    setTime(PLACES[idx].arr);
    openCard('place', idx, true);
  }
  document.getElementById('prevBtn').addEventListener('click', () => jumpPlace(-1));
  document.getElementById('nextBtn').addEventListener('click', () => jumpPlace(1));

  // ---------- Prehrávanie ----------
  const playBtn = document.getElementById('play'), speedBtn = document.getElementById('speed');
  let playing = false, speedIx = 0, lastTs = 0;
  function frame(ts) {
    if (!playing) return;
    const dt = lastTs ? (ts - lastTs) / 1000 : 0; lastTs = ts;
    setTime(t + dt * SPEEDS[speedIx].minPerSec);
    if (t >= T_MAX) { pause(); return; }
    requestAnimationFrame(frame);
  }
  function play() {
    cancelStart();
    if (playing) return;
    if (t >= T_MAX) setTime(0);
    if (!follow) setFollow(true);
    window.__log.push(['play', Math.round(performance.now())]);
    playing = true; lastTs = 0; playBtn.textContent = '❚❚'; playBtn.setAttribute('aria-label', 'Pozastaviť');
    requestAnimationFrame(frame);
  }
  function pause() { playing = false; playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Prehrať'); }
  function toggle() { playing ? pause() : play(); }
  playBtn.addEventListener('click', () => { cancelStart(); toggle(); });
  speedBtn.addEventListener('click', () => { speedIx = (speedIx + 1) % SPEEDS.length; speedBtn.textContent = SPEEDS[speedIx].label; });

  // Odpočítavanie pred automatickým spustením
  const toast = document.getElementById('startToast'), toastText = document.getElementById('startText');
  let startTimer = null;
  function startCountdown() {
    window.__log.push(['countdown', Math.round(performance.now())]);
    let left = AUTOPLAY_DELAY_S;
    toast.classList.add('show'); toastText.textContent = 'Vlna sa spustí o ' + left + ' s';
    startTimer = setInterval(() => {
      left--;
      if (left <= 0) { cancelStart(); play(); return; }
      toastText.textContent = 'Vlna sa spustí o ' + left + ' s';
    }, 1000);
  }
  function cancelStart() { if (startTimer) { clearInterval(startTimer); startTimer = null; } toast.classList.remove('show'); }
  document.getElementById('startNow').addEventListener('click', () => { cancelStart(); play(); });

  // ---------- Prekreslenie ----------
  function refreshSources() {
    if (!mapReady) return;
    map.getSource('places').setData(placesFC());
    map.getSource('objects').setData(objectsFC());
  }
  function update() {
    const km = frontKm(t), minute = Math.floor(t);
    fill.style.width = pct(t); knob.style.left = pct(t);
    track.setAttribute('aria-valuenow', String(minute)); track.setAttribute('aria-valuetext', fmt(t) + ' od pretrhnutia hrádze');
    if (minute !== lastMinute) {
      lastMinute = minute;
      document.getElementById('tlabel').textContent = fmt(t);
      PLACES.forEach((p, i) => {
        const wet = t >= p.arr;
        document.getElementById('tk' + i).classList.toggle('wet', wet);
        const l = document.getElementById('tl' + i); if (l) l.classList.toggle('wet', wet);
      });
      if (follow) showCard('place', followTarget()); else updateCard();
      refreshSources();
      followCamera(false);
    }
    if (!mapReady) return;
    map.setFilter('river-wet-est', ['all', ['==', ['get', 'official'], 0], ['<=', ['get', 'km'], km + 0.0001]]);
    map.setFilter('river-wet-off', ['all', ['==', ['get', 'official'], 1], ['<=', ['get', 'km'], km + 0.0001]]);
    map.setFilter('river-wet-noh', ['all', ['==', ['get', 'official'], 2], ['<=', ['get', 'km'], km + 0.0001]]);
    map.getSource('front').setData(frontFC());
    estFilter();
  }

  // ---------- Odhad územia ----------
  const areaBox = document.getElementById('area');
  function setArea() {
    const on = areaBox.checked;
    if (!mapReady) return;
    ['est-fill', 'est-line'].forEach(id => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
    estFilter();
  }
  // Odhad územia sa kreslí len po čelo vlny (pásy po 1 km podľa najbližšieho bodu rieky).
  function estFilter() {
    if (!mapReady) return;
    const b = +document.querySelector('input[name=bank]:checked').value;
    const f = ['all', ['==', ['get', 'bank_m'], b], ['<', ['get', 'km'], t > 0 ? frontKm(t) : -1]];
    map.setFilter('est-fill', f); map.setFilter('est-line', f);
  }
  areaBox.addEventListener('change', setArea);
  document.querySelectorAll('input[name=bank]').forEach(r => r.addEventListener('change', setArea));

  // ---------- Parametre v adrese (?t=55, &area=none|0|2, &place=1) ----------
  const q = new URLSearchParams(location.search);
  const autoplay = !q.has('t') && !q.has('place');
  if (q.get('area') === '0' || q.get('area') === '2') document.querySelector('input[name=bank][value="' + q.get('area') + '"]').checked = true;
  if (q.get('area') === 'none') areaBox.checked = false;
  if (q.has('t')) setTime(+q.get('t'));
  if (q.has('place')) openCard('place', Math.max(0, Math.min(PLACES.length - 1, +q.get('place'))), false);
  update();

  window.__setTime = setTime;
  window.__frontKm = frontKm;
  window.__map = map;
  window.__state = () => ({ t, playing, selected, follow, camFollow, speed: SPEEDS[speedIx].label, area: areaBox.checked,
    bank: document.querySelector('input[name=bank]:checked').value, countdown: !!startTimer, expanded: card.classList.contains('expanded') });
})();
