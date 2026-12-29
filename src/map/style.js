// The map itself, described to MapLibre: its data and its layers, from bottom to top.
// Data: omt: detailed background, dep: departments, adm: official outlines of the communes, grid: power lines, pts: places,
// mask: outline of the commune, hl: ring around the selected place, notes: drawings, grat: grid of coordinates.
// Images (photos, risks, eras) are added by images.js.

let map,
  styleReady = false;
const COMMUNE_ZOOM = 8; // commune outlines exist from this zoom level
// Space taken by the panels, so that the map centres places in the part that stays visible.
const panelMargins = () =>
  innerWidth > 820
    ? { right: innerWidth > 1180 ? 404 : 352, bottom: 128, left: innerWidth > 1000 ? 240 : 0, top: 50 }
    : { right: 0, left: 0, top: 50, bottom: innerHeight * 0.52 + 70 };
const none = { visibility: 'none' },
  byZoom = (...s) => ['interpolate', ['linear'], ['zoom'], ...s];
const DEPARTMENT_SHAPES = { type: 'FeatureCollection', features: EMBEDDED.dep.features };
const POWER_LINES = featureCollection(
  EMBEDDED.grid.map(([c, l]) => ({
    type: 'Feature',
    properties: { c },
    geometry: { type: 'LineString', coordinates: l },
  })),
);
const PLACE_LAYERS = Object.keys(LAYERS).filter(k => LAYERS[k].pt);
// The six colours of an indicator, from light to dark, or on both sides of the land colour.
const indicatorColours = key => {
  const land = state.theme === 'dark' ? '#2b2f33' : '#f4efdf',
    colour = cssVariable(key);
  return INDICATORS[key].dv
    ? [
        blend(land, state.theme === 'dark' ? '#ff9a5a' : '#c25a12', 0.85),
        blend(land, state.theme === 'dark' ? '#ff9a5a' : '#c25a12', 0.42),
        land,
        blend(land, colour, 0.35),
        blend(land, colour, 0.65),
        colour,
      ]
    : [0.06, 0.24, 0.42, 0.6, 0.8, 1].map(v => blend(land, colour, v));
};
function buildStyle() {
  const dark = state.theme === 'dark',
    sea = cssVariable('sea'),
    land = cssVariable('land'),
    text = cssVariable('text'),
    border = dark ? '#7d765c' : '#a08d58',
    road = dark ? '#5a543f' : '#d8c68f',
    halo = dark ? '#171c1d' : '#fff9e6',
    accent = cssVariable('accent'),
    font = ['Noto Sans Regular'],
    edge = dark ? '#0b141c' : '#ffffff',
    big = PLACE_LAYERS.filter(k => LAYERS[k].big);
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      dep: { type: 'geojson', data: DEPARTMENT_SHAPES, promoteId: 'code', tolerance: 0.2 },
      adm: {
        type: 'vector',
        tiles: ['https://openmaptiles.data.gouv.fr/data/decoupage-administratif/{z}/{x}/{y}.pbf'],
        minzoom: 3,
        maxzoom: 12,
        promoteId: { communes: 'code' },
      },
      grid: { type: 'geojson', data: POWER_LINES },
      mask: { type: 'geojson', data: featureCollection([]) },
      pts: { type: 'geojson', data: featureCollection([]) },
      hl: { type: 'geojson', data: featureCollection([]) },
      notes: { type: 'geojson', data: notesToFeatures() },
      grat: { type: 'geojson', data: gridFeatures() },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': land } },
      {
        id: 'wood',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landcover',
        minzoom: 7,
        filter: ['==', ['get', 'class'], 'wood'],
        paint: { 'fill-color': dark ? '#2b3326' : '#e2e2b4', 'fill-opacity': 0.7 },
      },
      {
        id: 'cdep',
        type: 'fill',
        source: 'dep',
        maxzoom: COMMUNE_ZOOM,
        layout: none,
        paint: { 'fill-opacity': 0.88 },
      },
      {
        id: 'ccom',
        type: 'fill',
        source: 'adm',
        'source-layer': 'communes',
        minzoom: COMMUNE_ZOOM,
        layout: none,
        paint: { 'fill-opacity': byZoom(8, 0.88, 10.5, 0.6, 13, 0.22), 'fill-antialias': false },
      },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': sea } },
      {
        id: 'river',
        type: 'line',
        source: 'omt',
        'source-layer': 'waterway',
        minzoom: 7,
        filter: ['in', ['get', 'class'], ['literal', ['river', 'canal']]],
        paint: { 'line-color': dark ? '#28455c' : '#9cc4d8', 'line-width': byZoom(7, 0.6, 12, 2) },
      },
      { id: 'a_images', type: 'background', layout: none },
      {
        id: 'road',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: 7,
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
        paint: { 'line-color': road, 'line-width': byZoom(7, 0.6, 12, 2.5, 15, 6) },
      },
      {
        id: 'road2',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: 11,
        filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary', 'minor', 'service']]],
        paint: { 'line-color': road, 'line-width': byZoom(11, 0.7, 15, 2.5) },
      },
      {
        id: 'build',
        type: 'fill',
        source: 'omt',
        'source-layer': 'building',
        minzoom: 14,
        paint: { 'fill-color': dark ? '#454031' : '#ddcb9b' },
      },
      {
        id: 'lcom',
        type: 'line',
        source: 'adm',
        'source-layer': 'communes',
        minzoom: 9,
        paint: { 'line-color': border, 'line-width': 0.6, 'line-opacity': 0.6 },
      },
      {
        id: 'ldep',
        type: 'line',
        source: 'dep',
        maxzoom: COMMUNE_ZOOM,
        paint: { 'line-color': border, 'line-width': 0.7 },
      },
      {
        id: 'ldep2',
        type: 'line',
        source: 'adm',
        'source-layer': 'departements',
        minzoom: COMMUNE_ZOOM,
        paint: { 'line-color': border, 'line-width': 1.5 },
      },
      {
        id: 'border',
        type: 'line',
        source: 'omt',
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        paint: { 'line-color': border, 'line-width': 1.3 },
      },
      {
        id: 'grid',
        type: 'line',
        source: 'grid',
        layout: { ...none, 'line-join': 'round' },
        paint: {
          'line-color': dark ? '#8fa9f5' : '#3a56a8',
          'line-width': byZoom(5, 1, 10, 3),
          'line-opacity': 0.8,
        },
      },
      {
        id: 'mask',
        type: 'fill',
        source: 'mask',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
          'fill-color': dark ? '#000a12' : '#23343f',
          'fill-opacity': dark ? 0.42 : 0.26,
          'fill-antialias': false,
        },
      },
      {
        id: 'cs',
        type: 'line',
        source: 'mask',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': accent, 'line-width': 2.5 },
      },
      ...gridLayers(font),
      {
        id: 'city',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        minzoom: 4.5,
        filter: [
          'any',
          ['==', ['get', 'class'], 'city'],
          ['all', ['==', ['get', 'class'], 'town'], ['>=', ['zoom'], 8]],
          ['all', ['==', ['get', 'class'], 'village'], ['>=', ['zoom'], 11]],
          [
            'all',
            ['in', ['get', 'class'], ['literal', ['hamlet', 'suburb', 'neighbourhood', 'quarter']]],
            ['>=', ['zoom'], 13],
          ],
        ],
        layout: {
          visibility: state.display.labels ? 'visible' : 'none',
          'text-field': ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name']],
          'text-font': font,
          'text-size': byZoom(5, 11, 12, 15),
          'symbol-sort-key': ['get', 'rank'],
          'text-max-width': 8,
        },
        paint: { 'text-color': text, 'text-halo-color': halo, 'text-halo-width': 1.5 },
      },
      {
        id: 'hl',
        type: 'circle',
        source: 'hl',
        paint: {
          'circle-radius': 17,
          'circle-opacity': 0,
          'circle-stroke-width': 3,
          'circle-stroke-color': accent,
        },
      },
      {
        id: 'pts',
        type: 'circle',
        source: 'pts',
        layout: { 'circle-sort-key': ['get', 's'] },
        paint: {
          'circle-color': ['get', 'c'],
          'circle-radius': byZoom(
            4,
            ['case', ['==', ['get', 'k'], 'quake'], ['get', 's'], ['==', ['get', 'b'], 1], 5, 1.5],
            8,
            ['case', ['==', ['get', 'k'], 'quake'], ['*', 1.5, ['get', 's']], ['==', ['get', 'b'], 1], 10, 4],
            11,
            ['case', ['==', ['get', 'k'], 'quake'], ['*', 2, ['get', 's']], 10],
          ),
          'circle-opacity': ['match', ['get', 'k'], 'quake', 0.65, 0.95],
          'circle-stroke-color': edge,
          'circle-stroke-width': byZoom(5, 0.4, 9, 1.3),
        },
      },
      {
        id: 'pti',
        type: 'symbol',
        source: 'pts',
        minzoom: 6.5,
        filter: [
          'all',
          ['!=', ['get', 'k'], 'quake'],
          ['any', ['==', ['get', 'b'], 1], ['>=', ['zoom'], 10]],
        ],
        layout: {
          'icon-image': ['concat', 'w_', ['get', 'k']],
          'icon-size': byZoom(7, 0.19, 11, 0.24),
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
      {
        id: 'ptl',
        type: 'symbol',
        source: 'pts',
        minzoom: 11.5,
        filter: ['has', 'l'],
        layout: {
          'text-field': ['get', 'l'],
          'text-font': font,
          'text-size': 12,
          'text-offset': [0, 1.3],
          'text-anchor': 'top',
        },
        paint: { 'text-color': text, 'text-halo-color': halo, 'text-halo-width': 1.5 },
      },
      ...noteLayers(font),
    ],
  };
}
