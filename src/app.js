// ---------- State ----------
const icon = k => h('svg', { class: 'ic', viewBox: '0 0 20 20', 'aria-hidden': 'true', style: `--c:var(--${k})` }, h('path', { d: LAY[k].i || (LAY[k].line ? 'M1.500 9h17v2.500h-17z' : 'M4 4h12v12H4z'), 'fill-rule': 'evenodd' }));
const saved = store.get('settings') || {};
const S = { theme: saved.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'), accent: /^#[0-9a-f]{6}$/i.test(saved.accent) ? saved.accent : '', dom: DOMAINS[saved.dom] ? saved.dom : 'overview', com: IX.has(saved.com) ? IX.get(saved.com) : null, tab: saved.tab === 'com' ? 'com' : 'fr', on: {}, over: { info: 1, grat: 0, labels: 1, mask: 1, ...saved.over }, half: saved.half || {}, base: BASES[saved.base] ? saved.base : '', leg: saved.leg ?? innerWidth >= 1100, rec: (saved.rec || []).filter(c => IX.has(c)), era: null, fade: 100, play: 0, pt: null, more: 0 };
for (const [d, v] of Object.entries(DOMAINS)) S.on[d] = { ...Object.fromEntries([...v.on.map(k => [k, 1]), ...v.more.map(k => [k, 0])]), ...Object.fromEntries(Object.entries(saved.on?.[d] || {}).filter(q => LAY[q[0]])) };
const savePrefs = () => store.set('settings', { theme: S.theme, accent: S.accent, dom: S.dom, com: S.com == null ? null : C.c[S.com], tab: S.tab, on: S.on, over: S.over, half: S.half, base: S.base, leg: S.leg, rec: S.rec });
const shows = k => !!S.on[S.dom][k], curInd = () => Object.keys(S.on[S.dom]).find(k => shows(k) && LAY[k].ind), indNow = () => { const k = curInd(); return IND[k] ? k : null; };
const code = () => S.com == null ? null : C.c[S.com];
let pend; const later = () => { clearTimeout(pend); pend = setTimeout(() => { if (S.shopAfter != null) { const i = S.shopAfter, e = GET.outline(C.c[i]); if (e.v) { S.shopAfter = null; delete L['sho' + C.c[i]]; GET.shop(C.c[i], e.v.r); } else if (e.s === 'err') { S.shopAfter = null; Object.assign(L['sho' + C.c[i]], { s: 'err' }); } } render(); }, 120); };

// ---------- Map ----------
let map, styleOK = false; const ZC = 8; // commune outlines exist from this zoom level
const PANEL = () => innerWidth > 820 ? { right: innerWidth > 1180 ? 404 : 352, bottom: 128, left: innerWidth > 1000 ? 240 : 0, top: 50 } : { right: 0, left: 0, top: 50, bottom: innerHeight * .52 + 70 };
const none = { visibility: 'none' }, zoomed = (...s) => ['interpolate', ['linear'], ['zoom'], ...s];
const DEPFC = { type: 'FeatureCollection', features: FR.dep.features };
const GRID = fc(FR.grid.map(([c, l]) => ({ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: l } })));
const PTK = Object.keys(LAY).filter(k => LAY[k].pt);
const ramp = k => { const land = S.theme === 'dark' ? '#2b2f33' : '#f4efdf', c = css(k); return IND[k].dv ? [mix(land, S.theme === 'dark' ? '#ff9a5a' : '#c25a12', .85), mix(land, S.theme === 'dark' ? '#ff9a5a' : '#c25a12', .42), land, mix(land, c, .35), mix(land, c, .65), c] : [.06, .24, .42, .6, .8, 1].map(v => mix(land, c, v)); };
function buildStyle() {
  const dark = S.theme === 'dark', sea = css('sea'), land = css('land'), text = css('text'), ln = dark ? '#7d765c' : '#a08d58', road = dark ? '#5a543f' : '#d8c68f', halo = dark ? '#171c1d' : '#fff9e6', ac = css('accent'), F = ['Noto Sans Regular'], edge = dark ? '#0b141c' : '#ffffff', big = PTK.filter(k => LAY[k].big);
  return { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' }, dep: { type: 'geojson', data: DEPFC, promoteId: 'code', tolerance: .2 }, adm: { type: 'vector', tiles: ['https://openmaptiles.data.gouv.fr/data/decoupage-administratif/{z}/{x}/{y}.pbf'], minzoom: 3, maxzoom: 12, promoteId: { communes: 'code' } },
      grid: { type: 'geojson', data: GRID }, mask: { type: 'geojson', data: fc([]) }, pts: { type: 'geojson', data: fc([]) }, hl: { type: 'geojson', data: fc([]) }, notes: { type: 'geojson', data: notesFC() }, grat: { type: 'geojson', data: gridFC() } },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': land } },
      { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', minzoom: 7, filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': dark ? '#2b3326' : '#e2e2b4', 'fill-opacity': .7 } },
      { id: 'cdep', type: 'fill', source: 'dep', maxzoom: ZC, layout: none, paint: { 'fill-opacity': .88 } },
      { id: 'ccom', type: 'fill', source: 'adm', 'source-layer': 'communes', minzoom: ZC, layout: none, paint: { 'fill-opacity': zoomed(8, .88, 10.500, .6, 13, .22), 'fill-antialias': false } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': sea } },
      { id: 'river', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 7, filter: ['in', ['get', 'class'], ['literal', ['river', 'canal']]], paint: { 'line-color': dark ? '#28455c' : '#9cc4d8', 'line-width': zoomed(7, .6, 12, 2) } },
      { id: 'a_images', type: 'background', layout: none },
      { id: 'road', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 7, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]], paint: { 'line-color': road, 'line-width': zoomed(7, .6, 12, 2.500, 15, 6) } },
      { id: 'road2', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary', 'minor', 'service']]], paint: { 'line-color': road, 'line-width': zoomed(11, .7, 15, 2.500) } },
      { id: 'build', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': dark ? '#454031' : '#ddcb9b' } },
      { id: 'lcom', type: 'line', source: 'adm', 'source-layer': 'communes', minzoom: 9, paint: { 'line-color': ln, 'line-width': .6, 'line-opacity': .6 } },
      { id: 'ldep', type: 'line', source: 'dep', maxzoom: ZC, paint: { 'line-color': ln, 'line-width': .7 } }, { id: 'ldep2', type: 'line', source: 'adm', 'source-layer': 'departements', minzoom: ZC, paint: { 'line-color': ln, 'line-width': 1.500 } },
      { id: 'border', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': ln, 'line-width': 1.300 } },
      { id: 'grid', type: 'line', source: 'grid', layout: { ...none, 'line-join': 'round' }, paint: { 'line-color': dark ? '#8fa9f5' : '#3a56a8', 'line-width': zoomed(5, 1, 10, 3), 'line-opacity': .8 } },
      { id: 'mask', type: 'fill', source: 'mask', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': dark ? '#000a12' : '#23343f', 'fill-opacity': dark ? .42 : .26, 'fill-antialias': false } },
      { id: 'cs', type: 'line', source: 'mask', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': ac, 'line-width': 2.500 } },
      ...gridLayers(F),
      { id: 'city', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 4.500, filter: ['any', ['==', ['get', 'class'], 'city'], ['all', ['==', ['get', 'class'], 'town'], ['>=', ['zoom'], 8]], ['all', ['==', ['get', 'class'], 'village'], ['>=', ['zoom'], 11]], ['all', ['in', ['get', 'class'], ['literal', ['hamlet', 'suburb', 'neighbourhood', 'quarter']]], ['>=', ['zoom'], 13]]], layout: { visibility: S.over.labels ? 'visible' : 'none', 'text-field': ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name']], 'text-font': F, 'text-size': zoomed(5, 11, 12, 15), 'symbol-sort-key': ['get', 'rank'], 'text-max-width': 8 }, paint: { 'text-color': text, 'text-halo-color': halo, 'text-halo-width': 1.500 } },
      { id: 'hl', type: 'circle', source: 'hl', paint: { 'circle-radius': 17, 'circle-opacity': 0, 'circle-stroke-width': 3, 'circle-stroke-color': ac } },
      { id: 'pts', type: 'circle', source: 'pts', layout: { 'circle-sort-key': ['get', 's'] }, paint: { 'circle-color': ['get', 'c'], 'circle-radius': zoomed(4, ['case', ['==', ['get', 'k'], 'quake'], ['get', 's'], ['==', ['get', 'b'], 1], 5, 1.500], 8, ['case', ['==', ['get', 'k'], 'quake'], ['*', 1.500, ['get', 's']], ['==', ['get', 'b'], 1], 10, 4], 11, ['case', ['==', ['get', 'k'], 'quake'], ['*', 2, ['get', 's']], 10]), 'circle-opacity': ['match', ['get', 'k'], 'quake', .65, .95], 'circle-stroke-color': edge, 'circle-stroke-width': zoomed(5, .4, 9, 1.300) } },
      { id: 'pti', type: 'symbol', source: 'pts', minzoom: 6.500, filter: ['all', ['!=', ['get', 'k'], 'quake'], ['any', ['==', ['get', 'b'], 1], ['>=', ['zoom'], 10]]], layout: { 'icon-image': ['concat', 'w_', ['get', 'k']], 'icon-size': zoomed(7, .19, 11, .24), 'icon-allow-overlap': true, 'icon-ignore-placement': true } },
      { id: 'ptl', type: 'symbol', source: 'pts', minzoom: 11.500, filter: ['has', 'l'], layout: { 'text-field': ['get', 'l'], 'text-font': F, 'text-size': 12, 'text-offset': [0, 1.300], 'text-anchor': 'top' }, paint: { 'text-color': text, 'text-halo-color': halo, 'text-halo-width': 1.500 } },
      ...noteLayers(F),
    ] };
}
function addIcons() { for (const k of PTK) { if (map.hasImage('w_' + k)) map.removeImage('w_' + k); const c = document.createElement('canvas'); c.width = c.height = 56; const x = c.getContext('2d'); x.translate(4, 4); x.scale(2.4, 2.4); x.fillStyle = S.theme === 'dark' ? '#0b141c' : '#fff'; x.fill(new Path2D(LAY[k].i), 'evenodd'); map.addImage('w_' + k, x.getImageData(0, 0, 56, 56)); } }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fly = (x, y, z) => map && x != null && map.flyTo({ center: [x, y], zoom: z, duration: calm() ? 0 : 1400 });
// Keep the whole of France above the legend, or Corsica ends up behind it.
const framed = () => ({ top: 4, left: 4, right: 4, bottom: innerWidth > 820 && innerHeight > 700 ? 160 : 4 });
const fit = (b, pad = 30, z = 14.5) => map?.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: pad, maxZoom: z, duration: calm() ? 0 : 1200 });
function initMap() {
  try { map = new maplibregl.Map({ container: 'map', style: buildStyle(), center: [2.4, 46.5], zoom: 5, minZoom: 2, maxZoom: 18.900, attributionControl: false, pitchWithRotate: false, fadeDuration: 0 }); }
  catch (e) { console.info('[map]', e.message); map = null; $('#nogl').hidden = false; $('#nogl').textContent = 'La carte a besoin de WebGL, que ce navigateur ne propose pas. Les fiches restent consultables.'; return; }
  window.eogisMap = map; map.setPadding(PANEL()); map.touchZoomRotate.disableRotation(); map.getCanvas().setAttribute('aria-label', 'Carte de France'); if (S.com == null) map.fitBounds([[-5.1, 41.3], [9.6, 51.1]], { duration: 0, padding: framed() }); else map.jumpTo({ center: [C.x[S.com], C.y[S.com]], zoom: 11 });
  mapTools(); let z0 = map.getZoom();
  map.on('zoomend', () => { const z = map.getZoom(); if ([6, 7, ZC, 9, 9.500, 13].some(b => (z < b) !== (z0 < b))) { renderSide(); renderEra(); if ((z < ZC) !== (z0 < ZC)) paintInd(); } z0 = z; });
  map.on('style.load', () => { styleOK = true; painted = ''; imgs = {}; drawGrid(); addIcons(); drawMap(); });
  map.on('error', e => { const m = e.error?.message || ''; if (e.sourceId?.startsWith('im_') && e.error?.name !== 'AbortError') S.imgErr = Date.now(); if (!/tile|Failed to fetch|AbortError|404|NetworkError/i.test(m)) console.info('[map]', m); });
  const at = (p, r = 6, layers = ['pti', 'pts']) => map.queryRenderedFeatures([[p.x - r, p.y - r], [p.x + r, p.y + r]], { layers })[0];
  const comAt = p => { const f = map.getZoom() >= ZC && map.queryRenderedFeatures([p.x, p.y], { layers: ['zcom'] })[0]; return f ? IX.get(f.properties.code) : null; };
  map.on('click', e => { if (!styleOK || toolClick(e)) return; const f = at(e.point); if (f) return openPt(findPt(f.properties.id), false); const i = comAt(e.point); if (i != null) return i === S.com ? null : openCom(i, false); const d = map.getZoom() < ZC && depAt(e.lngLat.lng, e.lngLat.lat); if (d) goDep(d); });
  map.on('mousemove', e => {
    if (!styleOK) return; if (N.tool) return drawMove(e); const f = at(e.point), p = f && findPt(f.properties.id); map.getCanvas().style.cursor = p ? 'pointer' : ''; if (p) return tip(e.originalEvent, p.nm, ptSub(p), ptVal(p));
    const k = curInd(), i = comAt(e.point); if (i != null) return i === S.com && map.getZoom() > 11 ? tip() : tip(e.originalEvent, C.n[i], ...(k ? [LAY[k].n + ' : ' + terr(k, C.d[i], i)] : []));
    const d = map.getZoom() < ZC && depAt(e.lngLat.lng, e.lngLat.lat); if (d) tip(e.originalEvent, DEP[d].nom, ...(k ? [LAY[k].n + ' : ' + terr(k, d)] : [])); else tip();
  });
  map.on('mouseout', () => tip()); addEventListener('resize', () => map.setPadding(PANEL()));
}
function tip(ev, a, ...b) { const n = $('#tip'); if (!ev) { n.hidden = true; return; } n.replaceChildren(h('b', null, a), b.filter(Boolean).join(', ')); n.hidden = false; n.style.left = Math.min(ev.clientX + 14, innerWidth - 285) + 'px'; n.style.top = Math.min(ev.clientY + 14, innerHeight - 110) + 'px'; }
// Text value of an area for the coloured layer.
function terr(k, d, i) {
  if (IND[k]) return fmt(k, i != null ? IND[k].v(i) : DEP[d]?.idx.length ? depVal(k, d) : null);
  if (k === 'drought') { const v = GET.drought().v; return v && d in v ? DROUGHT_LEVELS[v[d]][0] + (i != null ? ' au plus, dans le département' : '') : '–'; }
  if (k === 'warnings') { const v = GET.warnings().v; return !v || v.old ? 'non disponible' : WARN_NAMES[v.o[d]?.c || 1]; }
  const r = GET.regionMix().v?.[DEP[d]?.reg]; return r ? num(r.v) + ' % de la consommation, ' + r.n : '–';
}
let painted = '';
function paintInd() {
  if (!map || !styleOK) return; const k = curInd(), near = map.getZoom() >= ZC, live = k && !IND[k] ? { drought: GET.drought, warnings: GET.warnings, regionPower: GET.regionMix }[k]() : null, key = [k, S.theme, live?.at].join();
  for (const l of ['cdep', 'ccom']) { map.setLayoutProperty(l, 'visibility', k && (l === 'cdep' || IND[k] || live?.v) ? 'visible' : 'none'); }
  if (!k) { painted = ''; return; } const op = S.base ? .5 : 1; map.setPaintProperty('cdep', 'fill-opacity', .88 * op); map.setPaintProperty('ccom', 'fill-opacity', IND[k] ? zoomed(8, .88 * op, 10.500, .6 * op, 13, .22 * op) : zoomed(8, .88 * op, 9.500, 0));
  if (painted !== key) { painted = key; comIn = false; const land = 'rgba(0,0,0,0)';
    if (IND[k]) { const R = ramp(k), ex = ['match', ['coalesce', ['feature-state', 'k'], -1], ...R.flatMap((c, i) => [i, c]), land]; for (const d in DEP) map.setFeatureState({ source: 'dep', id: d }, { k: DEP[d].idx.length ? IND[k].cl(depVal(k, d)) : -1 }); map.setPaintProperty('cdep', 'fill-color', ex); map.setPaintProperty('ccom', 'fill-color', ex); }
    else { const m = {}; for (const d in DEP) { const v = live.v; let c = ''; if (v) c = k === 'drought' ? DROUGHT_LEVELS[v[d] || '']?.[1] : k === 'warnings' ? !v.old && v.at && WARN_COLOURS[v.o[d]?.c || 1] : v[DEP[d].reg] && powerColour(v[DEP[d].reg].v); if (c) (m[c] ||= []).push(d); }
      const E = p => Object.keys(m).length ? ['match', p, ...Object.entries(m).flatMap(([c, l]) => [l, c]), land] : land; map.setPaintProperty('cdep', 'fill-color', E(['get', 'code'])); map.setPaintProperty('ccom', 'fill-color', E(['get', 'departement'])); } }
  if (near && IND[k] && !comIn) { comIn = true; for (const i of ALL) map.setFeatureState({ source: 'adm', sourceLayer: 'communes', id: C.c[i] }, { k: IND[k].cl(IND[k].v(i)) }); }
}
let comIn = false; const POWER_STEPS = [25, 50, 100, 150, 250], powerColours = () => { const l = S.theme === 'dark' ? '#2b2f33' : '#f4efdf', a = S.theme === 'dark' ? '#ff9a5a' : '#c25a12', g = css('regionPower'); return [mix(l, a, .9), mix(l, a, .6), mix(l, a, .28), mix(l, g, .3), mix(l, g, .62), g]; }, powerColour = v => powerColours()[POWER_STEPS.filter(b => v >= b).length];
// Images: background, layers and eras, each at its own place in the stack.
let imgs = {};
function images() {
  const want = {}, put = (id, tiles, o = {}) => want[id] = { tiles, ...o };
  if (S.base) put('base', S.base === 'photo' ? WMTS('ORTHOIMAGERY.ORTHOPHOTOS', 'jpeg') : WMTS('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2'), { max: S.base === 'photo' ? 19 : 18, before: 'cdep', op: 1 });
  for (const k in LAY) if (LAY[k].ras && shows(k)) put(k, LAY[k].ras, { min: LAY[k].z, max: LAY[k].max, size: LAY[k].size, before: LAY[k].under ? 'a_images' : 'road', op: S.half[k] ? .5 : 1 });
  if (S.era != null) { const e = ERAS[S.era]; put('era' + S.era, e[3], { min: e[4], max: e[5], before: 'lcom', op: S.fade / 100 }); }
  for (const id in imgs) if (!want[id]) { map.removeLayer('im_' + id); map.removeSource('im_' + id); delete imgs[id]; }
  for (const [id, w] of Object.entries(want)) { if (imgs[id]) { map.setPaintProperty('im_' + id, 'raster-opacity', w.op); continue; } imgs[id] = 1; map.addSource('im_' + id, { type: 'raster', tiles: [w.tiles], tileSize: w.size || 256, minzoom: w.min || 0, maxzoom: w.max || 18, bounds: [-64, -22, 56, 51.6] }); map.addLayer({ id: 'im_' + id, type: 'raster', source: 'im_' + id, minzoom: w.min || 0, paint: { 'raster-opacity': w.op, 'raster-fade-duration': 0 } }, w.before); }
  const pic = !!S.base || S.era != null; for (const l of ['road', 'road2', 'build']) map.setLayoutProperty(l, 'visibility', pic ? 'none' : 'visible'); for (const l of ['water', 'river']) map.setLayoutProperty(l, 'visibility', S.base ? 'none' : 'visible');
}
const listOf = k => { const q = LAY[k]; if (q.com && S.com == null) return []; return q.pt === 1 ? PLACES[k] : q.pt(code())?.v || []; };
const findPt = id => { for (const k of PTK) { const p = (LAY[k].com && S.com == null ? [] : LAY[k].pt === 1 ? PLACES[k] : listOf(k)).find(p => p.id === id); if (p) return p; } return S.pt?.id === id ? S.pt : null; };
function fuelScale() { const l = (GET.fuel().v || []).map(p => p.p.find(q => q[0] === 'Gazole')?.[1]).filter(Boolean).sort((a, b) => a - b); return l.length ? [l[Math.floor(l.length / 3)], l[Math.floor(l.length * 2 / 3)]] : null; }
const FUEL_COLOURS = ['#3aa564', '#e3b52f', '#e2604a'];
let drawn = '';
function drawMap() {
  if (!map || !styleOK) return; images(); paintInd(); map.setLayoutProperty('grid', 'visibility', shows('grid') ? 'visible' : 'none'); map.setLayoutProperty('city', 'visibility', S.over.labels ? 'visible' : 'none');
  if (!map.getLayer('zcom')) map.addLayer({ id: 'zcom', type: 'fill', source: 'adm', 'source-layer': 'communes', minzoom: ZC, paint: { 'fill-color': '#000', 'fill-opacity': 0 } }, 'lcom');
  const cs = shows('fuel') && fuelScale(), F = PTK.filter(shows).flatMap(k => { const col = css(k); return listOf(k).filter(p => p.x != null && !isNaN(p.x)).map(p => { const g = k === 'fuel' && p.p.find(q => q[0] === 'Gazole')?.[1]; return { type: 'Feature', properties: { id: p.id, k, b: LAY[k].big ? 1 : 0, s: k === 'quake' ? Math.max(2, (p.mag - .5) * 2.4) : 1, c: g && cs ? FUEL_COLOURS[g < cs[0] ? 0 : g < cs[1] ? 1 : 2] : col, ...(g && { l: num(g, 3) + ' €' }), ...((LAY[k].big || k === 'station') && k !== 'quake' && { l: p.k === 'station' ? FR.station[+p.id.slice(1)][0] : p.nm.replace(/^Centrale nucléaire de /, '') }) }, geometry: { type: 'Point', coordinates: [p.x, p.y] } }; }); });
  const sig = PTK.filter(shows).map(k => k + listOf(k).length).join() + S.theme + (S.com ?? '') + (cs || ''); if (sig !== drawn || !map.getSource('pts')._eo) { drawn = sig; const s = map.getSource('pts'); s._eo = 1; s.setData(fc(F)); }
  map.getSource('hl').setData(fc(S.pt?.x != null ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [S.pt.x, S.pt.y] } }] : []));
  const e = S.com != null && GET.outline(code()), g = e?.v?.g, P = g ? g.type === 'Polygon' ? [g.coordinates] : g.coordinates : [], mk = code() + !!g + S.over.mask, m = map.getSource('mask'); if (m._eo !== mk) { m._eo = mk; m.setData(fc(g ? [...(S.over.mask ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]], ...P.map(p => p[0])] } }] : []), ...P.flat().map(r => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: r } }))] : [])); }
  if (g && S.fit === code()) { S.fit = null; const q = e.v.r.flat(); fit([Math.min(...q.map(a => a[0])), Math.min(...q.map(a => a[1])), Math.max(...q.map(a => a[0])), Math.max(...q.map(a => a[1]))], 40); }
}

// ---------- Navigation ----------
function openCom(i, go = true) { S.com = i; S.tab = 'com'; S.pt = null; S.more = 0; S.rec = [C.c[i], ...S.rec.filter(c => c !== C.c[i])].slice(0, 8); savePrefs(); if (go) { if (GET.outline(C.c[i]).v) S.fit = C.c[i]; else { S.fit = C.c[i]; fly(C.x[i], C.y[i], 11); } } render(); $('.body').scrollTop = 0; }
function closeCom() { S.com = null; S.tab = 'fr'; S.pt = null; S.more = 0; savePrefs(); render(); }
function goDep(d) { const b = DEP[d].box, c = map?.cameraForBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 20 }); if (c) fly(c.center.lng, c.center.lat, Math.min(10, Math.max(ZC + .05, c.zoom))); }
function openPt(p, go = true) { if (!p) return; S.pt = p; if (go && map) fly(p.x, p.y, Math.max(map.getZoom(), 12)); renderPanel(); drawMap(); }
function closePt() { S.pt = null; renderPanel(); drawMap(); }
function setDom(d) { S.dom = d; S.pt = null; S.more = 0; savePrefs(); render(); $('.body').scrollTop = 0; }
function showInd(k) { for (const o in S.on[S.dom]) if (LAY[o].ind) S.on[S.dom][o] = 0; S.on[S.dom][k] = 1; savePrefs(); render(); if (map?.getZoom() > 11) map.easeTo({ zoom: 9.500, duration: calm() ? 0 : 900 }); }
function toggleLayer(k) { S.on[S.dom][k] = shows(k) ? 0 : 1; if (shows(k) && LAY[k].ind) for (const o in S.on[S.dom]) if (o !== k && LAY[o].ind) S.on[S.dom][o] = 0; savePrefs(); if (k === 'shop' && shows(k) && S.com != null && !L['sho' + code()]) return loadShops(S.com); render(); }

// ---------- Panel ----------
function renderPanel() {
  const P = $('#panel'), key = [S.dom, S.tab, S.com, S.pt?.id].join(), top = P._key === key ? $('.body')?.scrollTop || 0 : 0, had = P.contains(document.activeElement) && document.activeElement.dataset.f, D = DOMAINS[S.dom]; P._key = key;
  const flat = l => [l].flat(9).filter(Boolean);
  if (S.pt) P.replaceChildren(h('div', { class: 'dh' }, h('button', { class: 'back', onclick: closePt }, h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: 'M12 4 6 10l6 6' })), 'Retour'), h('h2', null, S.pt.nm), h('p', null, ptSub(S.pt))), h('div', { class: 'body ctry' }, flat(ptBody(S.pt))));
  else {
    const i = S.com, tab = (k, n) => h('button', { role: 'tab', 'data-f': 't' + k, 'aria-selected': String(S.tab === k), onclick: () => { S.tab = k; S.more = 0; savePrefs(); renderPanel(); } }, n), own = S.tab === 'com';
    const head = own && i != null ? h('div', { class: 'place' }, h('h2', null, C.n[i]), h('p', null, [DEP[C.d[i]]?.nom, DEP[C.d[i]]?.regn].filter((v, n, l) => v && l.indexOf(v) === n).join(', ')), h('p', null, `${C.pop[i] != null ? num(C.pop[i]) + ' habitants, ' : ''}${C.cp[i].split(' ').slice(0, 2).join(', ')}${C.cp[i].split(' ').length > 2 ? '…' : ''}, code INSEE ${C.c[i]}`)) : h('div', { class: 'place' }, h('h2', null, D.t || D.n));
    const body = !own ? FRANCE[S.dom]() : i == null ? [note('Cherchez votre commune, ou zoomez et cliquez dessus.'), h('div', { class: 'acts' }, h('button', { class: 'btn p', onclick: openSearch }, 'Chercher une commune')), S.rec.length > 0 && sec('Vues récemment', null, S.rec.map(c => IX.get(c)).map(comRow))] : [COMMUNE[S.dom](i), h('div', { class: 'acts', style: 'margin-top:26px' }, h('button', { class: 'btn', onclick: () => { S.fit = C.c[i]; drawMap(); } }, 'Recentrer la carte'), h('button', { class: 'btn', onclick: closeCom }, 'Quitter la commune'))];
    P.replaceChildren(h('div', { class: 'tabs', role: 'tablist' }, tab('fr', 'France'), tab('com', i != null ? C.n[i] : 'Ma commune')), head, h('div', { class: 'body', role: 'tabpanel', style: 'padding-top:0' }, own && i != null && h('p', { class: 'day', style: 'margin-top:8px;font-weight:700' }, D.t || D.n), flat(body)));
  }
  $('.body').scrollTop = top; if (had) P.querySelector(`[data-f="${had}"]`)?.focus({ preventScroll: true });
}
const comRow = i => h('button', { class: 'ln', style: 'width:100%', onclick: () => openCom(i) }, h('span', null, C.n[i], h('small', null, DEP[C.d[i]]?.nom || C.d[i])), h('b', null, C.pop[i] != null ? num(C.pop[i]) : ''));

// ---------- Topics and layers ----------
const EYE = 'M10 4.500c4 0 7 2.900 8.500 5.500-1.500 2.600-4.500 5.500-8.500 5.500S3 12.600 1.500 10C3 7.400 6 4.500 10 4.500z', PUPIL = 'M10 7.300a2.700 2.700 0 1 1 0 5.400 2.700 2.700 0 0 1 0-5.400z';
const eye = on => h('svg', { class: 'ic eye', viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: EYE }), h('path', { d: on ? PUPIL : 'M3.500 16.500l13-13', class: on ? 'pu' : '' }));
const over = k => h('button', { class: 'lay', 'data-f': 'o' + k, 'aria-pressed': String(!!S.over[k]), onclick: () => { S.over[k] = S.over[k] ? 0 : 1; savePrefs(); renderSide(); lookUI(); toolUI(); if (!map || !styleOK) return; if (k === 'info') scaleUI(); else if (k === 'grat') { for (const l of ['grat', 'gratl']) map.setLayoutProperty(l, 'visibility', S.over.grat ? 'visible' : 'none'); drawGrid(); } else drawMap(); } }, t(k), h('i', { class: 'sw' }));
const basePick = () => h('div', { class: 'chips' }, Object.keys(BASES).map(k => h('button', { 'data-f': 'b' + k, 'aria-pressed': String(S.base === k), onclick: () => { S.base = k; savePrefs(); credits(); renderSide(); lookUI(); drawMap(); } }, BASES[k])));
const goto = () => h('div', { class: 'goto' }, LANDS.map(([n, b]) => h('button', { onclick: () => fit(b, b[3] > 50 ? framed() : 30) }, n)));
function renderSide() {
  const D = DOMAINS[S.dom], z = map?.getZoom() || 5, had = $('#side').contains(document.activeElement) && document.activeElement.dataset.f, top = $('#side').scrollTop;
  $('#doms').replaceChildren(...Object.entries(DOMAINS).map(([k, v]) => h('button', { 'data-f': 'd' + k, 'aria-pressed': String(S.dom === k), onclick: () => setDom(k) }, v.n))); if (innerWidth <= 820) { const b = $('#doms [aria-pressed=true]'), box = $('#side'); box.scrollLeft += b.getBoundingClientRect().left - box.getBoundingClientRect().left - 12; }
  const row = k => { const q = LAY[k], on = shows(k), far = on && q.z > z;
    if (q.ras) return h('div', { class: 'img' }, h('button', { class: 'lay', 'data-f': 'l' + k, 'aria-pressed': String(on), title: q.n, onclick: () => toggleLayer(k) }, eye(on), h('span', null, q.n), far && h('em', null, 'zoomez')), on && !far && h('button', { class: 'half', 'data-f': 'h' + k, 'aria-pressed': String(!!S.half[k]), 'aria-label': q.n + ' : demi-transparence', title: 'Demi-transparence', onclick: () => { S.half[k] = S.half[k] ? 0 : 1; savePrefs(); renderSide(); drawMap(); } }, S.half[k] ? '50 %' : '100 %'));
    const off = q.com && S.com == null, n = on && q.pt && !off ? listOf(k).length : null; return h('button', { class: 'lay', 'data-f': 'l' + k, disabled: off, 'aria-pressed': String(on && !off), title: off ? 'Choisissez d’abord une commune' : q.n, onclick: () => toggleLayer(k) }, icon(k), h('span', null, q.n), off ? h('em', null, 'commune') : n != null && h('b', null, num(n))); };
  const l = S.dom === 'view' ? Object.keys(LAY).filter(k => S.on.view[k]) : [...D.on, ...D.more];
  $('#layers').replaceChildren(h('h2', null, 'Fond de carte'), basePick(), h('h2', null, 'Couches'), ...(l.length ? l.map(row) : [h('p', { class: 'note', style: 'padding:2px 8px 8px' }, 'Choisissez des couches dans le panneau de droite.')]), h('h2', null, 'Affichage'), over('labels'), over('mask'), h('h2', null, 'Aller à'), goto());
  $('#side').scrollTop = top; if (had) $('#side').querySelector(`[data-f="${had}"]`)?.focus({ preventScroll: true }); renderLegend();
}
function legendItems() {
  const out = [], add = (n, u, ...b) => out.push(h('section', null, h('h3', null, n, u && h('small', null, u)), ...b)), k = curInd(), key = l => h('div', { class: 'keys' }, l.map(([c, n]) => h('span', null, h('i', { style: 'background:' + c }), n))), steps = (c, tk) => [h('i', { class: 'ramp seg' }, c.map(x => h('b', { style: 'background:' + x }))), h('div', { class: 'tks' }, tk.map((v, i) => h('span', { style: `left:${(i + 1) / c.length * 100}%;transform:translateX(-50%)` }, v)))];
  if (IND[k]) add(IND[k].n, IND[k].u, steps(ramp(k), IND[k].br.map(v => num(v, v % 1 ? 1 : 0))), h('p', { class: 'ends' }, (map?.getZoom() || 5) < ZC ? 'Par département. Zoomez pour les communes.' : 'Par commune. Sans couleur : non publié.'));
  if (k === 'regionPower') add('Production régionale', '% de la consommation', steps(powerColours(), POWER_STEPS), h('p', { class: 'ends' }, 'Sans couleur : non publié pour le moment.')); if (k === 'drought') add('Restrictions d’eau', 'maximum du département', (map?.getZoom() || 5) >= 9.500 ? h('p', { class: 'ends' }, 'Non affichées de près : voir la fiche de la commune.') : key(Object.values(DROUGHT_LEVELS).slice(1).map(q => [q[1], q[0]])));
  if (k === 'warnings') { const v = GET.warnings().v; add('Vigilance météo', '', v?.old ? h('p', { class: 'ends' }, 'Données périmées, non affichées') : key([1, 2, 3, 4].map(i => [WARN_COLOURS[i], WARN_NAMES[i]]))); }
  if (shows('fuel') && fuelScale()) { const s = fuelScale(); add('Gazole', '€ par litre', key([[FUEL_COLOURS[0], 'moins de ' + num(s[0], 3)], [FUEL_COLOURS[1], 'entre les deux'], [FUEL_COLOURS[2], 'plus de ' + num(s[1], 3)]])); }
  if (shows('quake')) add('Séismes', '', h('p', { class: 'ends' }, 'Plus le cercle est grand, plus la magnitude est forte.'));
  for (const q in LAY) if (LAY[q].ras && shows(q) && !(LAY[q].z > (map?.getZoom() || 5))) { if (LAY[q].leg) add(LAY[q].n, '', key(LAY[q].leg)); else if (LAY[q].img) add(LAY[q].n, '', h('img', { src: LAY[q].img, alt: 'Légende : ' + LAY[q].n, onerror: e => e.target.replaceWith(h('p', { class: 'ends' }, 'Légende indisponible')) })); }
  if (S.era != null && out.length && (k || Object.keys(LAY).some(q => LAY[q].ras && shows(q)))) out.unshift(h('section', null, h('p', { class: 'ends' }, 'Les couleurs sont sous l’image ancienne : baissez « Fondu » pour les revoir.')));
  return out;
}
let legSig = '';
function renderLegend() {
  const P = $('#legend'), l = legendItems(); P.hidden = !l.length; if (!l.length) { legSig = ''; return; } const sig = l.map(n => n.outerHTML).join('') + S.leg; if (sig === legSig) return; legSig = sig; const had = P.contains(document.activeElement);
  P.replaceChildren(h('button', { 'aria-expanded': String(!!S.leg), onclick: () => { S.leg = !S.leg; savePrefs(); renderLegend(); } }, 'Légende', h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: S.leg ? 'M5 8l5 5 5-5' : 'M5 12l5-5 5 5' }))), S.leg ? h('div', { class: 'lgb' }, l) : ''); if (had) P.querySelector('button').focus();
}

// ---------- Time travel ----------
let timer; const stopEra = () => { clearInterval(timer); S.play = 0; };
function setEra(n, auto) { if (!auto) stopEra(); S.era = S.era === n && !auto ? null : n; renderEra(); drawMap(); renderLegend(); credits(); if (S.era != null && map && map.getZoom() < 6) map.easeTo({ zoom: 6.200, duration: calm() ? 0 : 700 }); }
function playEra() { if (S.play) { stopEra(); return renderEra(); } S.play = 1; let n = S.era == null || S.era === ERAS.length - 1 ? 0 : S.era; setEra(n, 1); timer = setInterval(() => { n++; if (n >= ERAS.length) { stopEra(); return renderEra(); } setEra(n, 1); }, 3500); }
function renderEra() {
  const e = ERAS[S.era], had = $('#time').contains(document.activeElement) && document.activeElement.dataset.f, x = $('.eras')?.scrollLeft || 0, inp = h('input', { type: 'range', min: 10, max: 100, step: 5, 'data-f': 'fade', 'aria-label': 'Intensité de l’image ancienne', oninput: v => { S.fade = +v.target.value; if (map && styleOK) images(); } }); inp.value = S.fade;
  $('#time').replaceChildren(h('button', { class: 'play', 'data-f': 'play', 'aria-label': S.play ? 'Arrêter le défilement' : 'Faire défiler les époques', title: S.play ? 'Arrêter' : 'Faire défiler les époques', onclick: playEra }, h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: S.play ? 'M5 4h3.500v12H5zM11.500 4H15v12h-3.500z' : 'M6 3.500 16.500 10 6 16.500z' }))),
    h('div', { class: 'era' }, h('div', { class: 'erah' }, h('b', null, e ? e[1] : 'Remonter le temps'), h('span', null, e ? e[2] : 'Choisissez une époque pour voir le même endroit autrefois'), e && h('label', null, 'Fondu', inp), e && h('button', { class: 'link', 'data-f': 'eraoff', onclick: () => { stopEra(); S.era = null; renderEra(); drawMap(); credits(); } }, 'Revenir à la carte')),
      h('div', { class: 'eras', role: 'group', 'aria-label': 'Époques' }, ERAS.map((q, i) => h('button', { 'data-f': 'e' + i, 'aria-pressed': String(S.era === i), title: q[1] + ', ' + q[2], onclick: () => setEra(i) }, q[0])))));
  $('.eras').scrollLeft = x; if (S.era != null) { const b = $('.eras [aria-pressed=true]'), box = $('.eras'); if (b.offsetLeft < box.scrollLeft || b.offsetLeft + b.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = b.offsetLeft - box.clientWidth / 2; } if (had) $('#time').querySelector(`[data-f="${had}"]`)?.focus({ preventScroll: true });
}

// ---------- Sources ----------
function srcUI() {
  const V0 = Object.values(ST), ld = V0.some(s => s.busy), bad = V0.filter(s => s.s === 'err').length; $('#srcBtn .dot').className = 'dot ' + (ld ? '' : bad ? 'warn' : 'ok'); $('#srcBtn').title = ld ? 'Chargement des sources' : bad ? plural(bad, 'source') + ' sans réponse' : 'Sources à jour'; const P = $('#srcPop'); if (P.hidden) return; const top = P.scrollTop;
  P.replaceChildren(h('h2', null, 'Sources'), h('p', null, 'Votre navigateur interroge directement ces services ouverts, sans compte ni clé. Ils ne sont contactés que lorsqu’un thème en a besoin.'), h('div', { class: 'acts', style: 'margin:0 0 14px' }, h('button', { class: 'btn p', onclick: () => { retry(); for (const e of Object.values(L)) if (e.s === 'ok') e.at = 0; render(); } }, 'Actualiser')),
    ...Object.entries(SOURCES).map(([k, s]) => { const q = ST[k], [c, l] = q.busy ? ['', 'Chargement'] : q.s === 'in' ? ['ok', 'Intégré'] : q.s === 'ok' ? ['ok', 'À jour, ' + hm(q.at)] : q.s === 'err' ? ['err', 'Sans réponse'] : ['', 'Pas encore utilisé']; return h('div', { class: 'src' }, h('i', { class: 'dot ' + c }), h('span', null, ext(s[1], s[0]), h('br'), h('small', null, `${cap1(s[3])}. ${s[2]}`)), h('small', null, l)); }), h('p', null, 'Lignes électriques : © contributeurs OpenStreetMap, ODbL. Contours : data.gouv.fr et IGN.')); P.scrollTop = top;
}

// ---------- Search ----------
let hits = [], cur = 0; const FOLD = C.n.map(fold);
function doSearch() {
  const raw = $('#q').value.trim(), q = fold(raw), R = $('#res'), out = []; hits = []; cur = 0; const cp = /^\d{4,5}$/.test(raw);
  const grp = (n, l, f) => { if (l.length) { out.push(h('h2', null, n)); l.forEach(x => { const [b, go] = f(x), i = hits.length; hits.push(go); b.setAttribute('role', 'option'); b.addEventListener('click', () => { $('#search').close(); go(); }); b.addEventListener('pointermove', () => { if (cur !== i) { cur = i; mark(); } }); out.push(b); }); } };
  const com = i => [h('button', null, h('span', null, C.n[i], h('br'), h('small', null, DEP[C.d[i]]?.nom || C.d[i])), h('small', null, C.pop[i] != null ? num(C.pop[i]) + ' hab.' : '')), () => openCom(i)];
  if (q.length < 2) { grp('Vues récemment', S.rec.map(c => IX.get(c)), com); return R.replaceChildren(...(out.length ? out : [h('p', { class: 'empty' }, 'Tapez le nom d’une commune, un code postal, un département, une gare ou une couche.')])), mark(); }
  const W = q.split(/ +/).map(w => new RegExp('(^| )' + w.replace(/[^\w]/g, '.'))), word = { test: s => W.every(w => w.test(s)) }, r = []; for (const i of ALL) { const s = cp ? C.cp[i].split(' ').some(p => p.startsWith(raw)) || C.c[i] === raw ? 1 : 9 : FOLD[i] === q ? 0 : FOLD[i].startsWith(q) ? 1 : word.test(FOLD[i]) ? 2 : 9; if (s < 9) r.push([s, i]); }
  r.sort((a, b) => a[0] - b[0] || (C.pop[b[1]] || 0) - (C.pop[a[1]] || 0)); grp('Communes', r.slice(0, 8).map(x => x[1]), com);
  grp('Départements', Object.values(DEP).filter(d => fold(d.nom).startsWith(q) || d.code.toLowerCase() === q).slice(0, 4), d => [h('button', null, d.nom, h('small', null, d.code)), () => goDep(d.code)]);
  grp('Thèmes et couches', [...Object.entries(DOMAINS).filter(([, d]) => fold(d.t || d.n).includes(q)).map(([k, d]) => [d.t || d.n, 'Thème', () => setDom(k)]), ...Object.entries(LAY).filter(([, l]) => fold(l.n).includes(q)).map(([k, l]) => { const d = Object.keys(DOMAINS).find(x => x !== 'overview' && (DOMAINS[x].on.includes(k) || DOMAINS[x].more.includes(k))); return [l.n, DOMAINS[d].n, () => { if (!S.on[d][k]) { S.dom = d; toggleLayer(k); } else setDom(d); }]; })].slice(0, 6), x => [h('button', null, x[0], h('small', null, x[1])), x[2]]);
  grp('Lieux', [...PLACES.station, ...PLACES.airport, ...PLACES.nuclear].filter(p => fold(p.nm).includes(q) || p.iata?.toLowerCase() === q).slice(0, 6), p => [h('button', null, icon(p.k), h('span', null, p.nm)), () => openPt(p)]);
  R.replaceChildren(...(out.length ? out : [h('p', { class: 'empty' }, `Rien trouvé pour « ${raw} ».`)])); mark();
}
const mark = () => $('#res').querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-selected', String(i === cur)); if (i === cur) b.scrollIntoView({ block: 'nearest' }); });
const openSearch = () => { if ($('#search').open) return; $('#q').value = ''; $('#search').showModal(); doSearch(); };

// ---------- Appearance ----------
const lum = c => { const [r, g, b] = hex(c).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
function readable(c, bg, to) { for (let i = 0; i < 50 && contrast(c, bg) < 4.6; i++) c = mix(c, to, .06); return c; } // keep the chosen colour readable
function tone() { const st = document.documentElement.style; if (!S.accent) { st.removeProperty('--accent'); st.removeProperty('--on-accent'); return; } const c = S.theme === 'dark' ? readable(S.accent, '#1e2f3d', '#ffffff') : readable(S.accent, '#eef3f6', '#000000'); st.setProperty('--accent', c); st.setProperty('--on-accent', contrast(c, '#ffffff') >= contrast(c, '#0b141c') ? '#ffffff' : '#0b141c'); }
function restyle() { savePrefs(); document.documentElement.dataset.theme = S.theme; tone(); toolUI(); legSig = ''; if (map) { styleOK = false; map.setStyle(buildStyle(), { diff: false }); } render(); lookUI(); }
function lookUI() {
  const P = $('#lookPop'); if (P.hidden) return; const own = S.accent && !COLOURS.some(c => c[1] === S.accent), had = P.contains(document.activeElement) && document.activeElement.dataset.f, inp = h('input', { type: 'color', id: 'own', 'data-f': 'own', oninput: e => { S.accent = e.target.value; tone(); }, onchange: e => { S.accent = e.target.value; restyle(); } }); inp.value = S.accent || '#a8176f';
  P.replaceChildren(h('h2', null, 'Thème'), h('div', { class: 'chips' }, [['light', 'Clair'], ['dark', 'Sombre']].map(([k, n]) => h('button', { 'data-f': k, 'aria-pressed': String(S.theme === k), onclick: () => { S.theme = k; restyle(); } }, n))), h('h2', null, 'Couleur principale'), h('div', { class: 'sws' }, COLOURS.map(([n, c]) => h('button', { 'data-f': n, 'aria-label': n, title: n, 'aria-pressed': String(S.accent === c), style: `--s:${c || '#a8176f'}`, onclick: () => { S.accent = c; restyle(); } }))), h('label', { class: 'own' + (own ? ' on' : ''), for: 'own' }, inp, 'Autre couleur'), h('p', { class: 'note' }, 'La teinte est ajustée au besoin pour rester lisible.'),
    h('div', { class: 'mob' }, h('h2', null, 'Fond de carte'), basePick(), h('h2', null, 'Couches'), S.dom === 'view' ? note('À choisir dans « Ma vue ».') : [...DOMAINS[S.dom].on, ...DOMAINS[S.dom].more].filter(k => !(LAY[k].com && S.com == null)).map(k => h('button', { class: 'lay', 'data-f': 'm' + k, 'aria-pressed': String(shows(k)), onclick: () => { toggleLayer(k); lookUI(); } }, h('span', null, LAY[k].n), h('i', { class: 'sw' }))), h('h2', null, 'Aller à'), goto())); if (had) P.querySelector(`[data-f="${had}"]`)?.focus();
}
function toggleLook(v = $('#lookPop').hidden) { $('#lookPop').hidden = !v; $('#themeBtn').setAttribute('aria-expanded', String(v)); lookUI(); }
function toggleSrc(v = $('#srcPop').hidden) { $('#srcPop').hidden = !v; $('#srcBtn').setAttribute('aria-expanded', String(v)); srcUI(); }
function credits() { const pic = S.base || S.era != null; $('#credits').classList.toggle('on', !!pic); $('#credits').replaceChildren(ext('https://www.openstreetmap.org/copyright', '© OpenStreetMap'), ', ', ext('https://openfreemap.org', 'OpenFreeMap'), ', © OpenMapTiles, ', ext('https://www.data.gouv.fr', 'data.gouv.fr'), ', INSEE', ...(pic || Object.keys(LAY).some(k => LAY[k].src === 'ign' && shows(k)) ? [', ', ext('https://geoservices.ign.fr', '© IGN'), S.era === 0 ? ', BnF' : ''] : [])); }

// ---------- Start ----------
function render() { credits(); renderSide(); renderPanel(); drawMap(); srcUI(); }
document.documentElement.dataset.theme = S.theme; tone(); document.querySelectorAll('[data-t]').forEach(n => n.textContent = { searchPh: 'Commune, code postal, lieu', sources: 'Sources' }[n.dataset.t]);
const lab = (s, k) => { const n = $(s); n.setAttribute('aria-label', k); n.title = k; }; lab('#themeBtn', 'Apparence'); lab('#compass', 'Remettre le nord en haut'); lab('#toolBtn', 'Mesurer et annoter'); lab('[data-z=in]', 'Zoomer'); lab('[data-z=out]', 'Dézoomer'); lab('[data-z=home]', 'Voir la métropole');
$('#q').placeholder = 'Commune, code postal, département, gare…'; $('#q').setAttribute('aria-label', 'Rechercher'); $('#res').setAttribute('aria-label', 'Résultats'); $('#side').setAttribute('aria-label', 'Thèmes'); $('#srcPop').setAttribute('aria-label', 'Sources'); $('#toolPop').setAttribute('aria-label', 'Mesurer et annoter');
$('#searchBtn').onclick = openSearch; $('#q').oninput = doSearch; $('#search').addEventListener('click', e => { if (e.target === $('#search')) $('#search').close(); });
$('#q').onkeydown = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && hits.length) { e.preventDefault(); cur = (cur + d + hits.length) % hits.length; mark(); } if (e.key === 'Enter' && hits[cur]) { e.preventDefault(); $('#search').close(); hits[cur](); } };
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || e.key === '/' && !/INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); } else if (!$('#search').open && $('#lookPop').hidden && $('#srcPop').hidden && toolKey(e)) e.preventDefault(); else if (e.key === 'Escape' && !$('#search').open) { if (!$('#lookPop').hidden) toggleLook(false); else if (!$('#srcPop').hidden) toggleSrc(false); else if (S.pt) closePt(); else if (S.era != null) { stopEra(); S.era = null; renderEra(); drawMap(); credits(); } } });
$('#srcBtn').onclick = () => toggleSrc(); $('#themeBtn').onclick = () => toggleLook();
addEventListener('pointerdown', e => { if (!$('#srcPop').hidden && !e.target.closest('#srcPop,#srcBtn')) toggleSrc(false); if (!$('#lookPop').hidden && !e.target.closest('#lookPop,#themeBtn')) toggleLook(false); });
$('#zoom').onclick = e => { const z = e.target.closest('button')?.dataset.z; if (!map || !z) return; z === 'in' ? map.zoomIn() : z === 'out' ? map.zoomOut() : fit(LANDS[0][1], 10); };
$('#wait').remove(); initTools(); initMap(); if (S.com != null) S.fit = code(); render(); renderEra();
setInterval(() => { if (!document.hidden) render(); }, 5 * MIN);
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
addEventListener('online', () => { for (const ms of [1000, 10000]) setTimeout(() => { retry(); render(); }, ms); });
window.eogis = { S, C, L, IND, LAY, DOMAINS, openCom: c => openCom(IX.get(c)), setDom, setEra, depVal, frVal };
