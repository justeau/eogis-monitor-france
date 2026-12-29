// Refreshes what is on the map: places, selection, outline of the commune.

// Places of a layer, or [] while waiting for the source.
const placesOf = k => {
  const layer = LAYERS[k];
  if (layer.com && state.commune == null) return [];
  return layer.pt === 1 ? PLACES[k] : layer.pt(communeCode())?.v || [];
};
const findPlace = id => {
  for (const k of PLACE_LAYERS) {
    const p = (
      LAYERS[k].com && state.commune == null ? [] : LAYERS[k].pt === 1 ? PLACES[k] : placesOf(k)
    ).find(p => p.id === id);
    if (p) return p;
  }
  return state.place?.id === id ? state.place : null;
};
// Prices that separate the cheapest third of the stations and the most expensive one.
function fuelScale() {
  const prices = (GET.fuel().v || [])
    .map(p => p.p.find(q => q[0] === 'Gazole')?.[1])
    .filter(Boolean)
    .sort((a, b) => a - b);
  return prices.length
    ? [prices[Math.floor(prices.length / 3)], prices[Math.floor((prices.length * 2) / 3)]]
    : null;
}
const FUEL_COLOURS = ['#3aa564', '#e3b52f', '#e2604a'];
const pointAt = (p, properties) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'Point', coordinates: [p.x, p.y] },
});
// Text next to a marker, or nothing
function markerLabel(p, diesel) {
  if (diesel) return num(diesel, 3) + ' €';
  if (p.k === 'station') return EMBEDDED.station[+p.id.slice(1)][0];
  if (LAYERS[p.k].big && p.k !== 'quake') return p.nm.replace(/^Centrale nucléaire de /, '');
}
function placeMarkers(k, priceSteps) {
  const colour = cssVariable(k);
  return placesOf(k)
    .filter(p => p.x != null && !isNaN(p.x))
    .map(p => {
      const diesel = k === 'fuel' && p.p.find(q => q[0] === 'Gazole')?.[1],
        label = markerLabel(p, diesel);
      return pointAt(p, {
        id: p.id,
        k,
        b: LAYERS[k].big ? 1 : 0,
        s: k === 'quake' ? Math.max(2, (p.mag - 0.5) * 2.4) : 1,
        c: diesel && priceSteps ? FUEL_COLOURS[priceSteps.filter(step => diesel >= step).length] : colour,
        ...(label && { l: label }),
      });
    });
}
// Outline of the commune, and a veil over everything else if the user wants it.
function communeMask(polygons) {
  const world = [
    [-180, -85],
    [180, -85],
    [180, 85],
    [-180, 85],
    [-180, -85],
  ];
  const veil = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [world, ...polygons.map(p => p[0])] },
  };
  const lines = polygons.flat().map(r => ({
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: r },
  }));
  return polygons.length && state.display.mask ? [veil, ...lines] : lines;
}
let drawnKey = ''; // the places on the map now
// Puts everything on the map, from the state. Data is sent again only if it changed (_eo: our mark on what was sent).
function drawMap() {
  if (!map || !styleReady) return;
  drawImages();
  paintAreas();
  map.setLayoutProperty('grid', 'visibility', shows('grid') ? 'visible' : 'none');
  map.setLayoutProperty('city', 'visibility', state.display.labels ? 'visible' : 'none');
  // An invisible layer that finds the commune under the pointer.
  if (!map.getLayer('zcom'))
    map.addLayer(
      {
        id: 'zcom',
        type: 'fill',
        source: 'adm',
        'source-layer': 'communes',
        minzoom: COMMUNE_ZOOM,
        paint: { 'fill-color': '#000', 'fill-opacity': 0 },
      },
      'lcom',
    );

  const priceSteps = shows('fuel') && fuelScale(),
    layers = PLACE_LAYERS.filter(shows),
    places = map.getSource('pts'),
    key =
      layers.map(k => k + placesOf(k).length).join() +
      state.theme +
      (state.commune ?? '') +
      (priceSteps || '');
  if (key !== drawnKey || !places._eo) {
    drawnKey = key;
    places._eo = 1;
    places.setData(featureCollection(layers.flatMap(k => placeMarkers(k, priceSteps))));
  }
  map.getSource('hl').setData(featureCollection(state.place?.x != null ? [pointAt(state.place, {})] : []));

  const outline = state.commune != null && GET.outline(communeCode()),
    shape = outline?.v?.g,
    mask = map.getSource('mask'),
    maskKey = communeCode() + !!shape + state.display.mask;
  if (mask._eo !== maskKey) {
    mask._eo = maskKey;
    const polygons = shape ? (shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates) : [];
    mask.setData(featureCollection(communeMask(polygons)));
  }
  if (shape && state.fitWhenReady === communeCode()) {
    state.fitWhenReady = null;
    const points = outline.v.r.flat(),
      xs = points.map(a => a[0]),
      ys = points.map(a => a[1]);
    fitTo([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 40);
  }
}
