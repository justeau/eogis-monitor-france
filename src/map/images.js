// Images laid on the map: background, layers and eras, each at its own place in the stack.

let shownImages = {};
// Lists the images wanted, then removes and adds only what differs, so that nothing is downloaded twice.
function drawImages() {
  const wanted = {},
    want = (id, tiles, o = {}) => (wanted[id] = { tiles, ...o });
  if (state.background)
    want(
      'base',
      state.background === 'photo'
        ? ignTiles('ORTHOIMAGERY.ORTHOPHOTOS', 'jpeg')
        : ignTiles('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2'),
      { max: state.background === 'photo' ? 19 : 18, before: 'cdep', op: 1 },
    );
  for (const k in LAYERS)
    if (LAYERS[k].ras && shows(k))
      want(k, LAYERS[k].ras, {
        min: LAYERS[k].z,
        max: LAYERS[k].max,
        size: LAYERS[k].size,
        before: LAYERS[k].under ? 'a_images' : 'road',
        op: state.half[k] ? 0.5 : 1,
      });
  if (state.era != null) {
    const e = ERAS[state.era];
    want('era' + state.era, e[3], { min: e[4], max: e[5], before: 'lcom', op: state.fade / 100 });
  }
  for (const id in shownImages)
    if (!wanted[id]) {
      map.removeLayer('im_' + id);
      map.removeSource('im_' + id);
      delete shownImages[id];
    }
  for (const [id, image] of Object.entries(wanted)) {
    if (shownImages[id]) {
      map.setPaintProperty('im_' + id, 'raster-opacity', image.op);
      continue;
    }
    shownImages[id] = 1;
    map.addSource('im_' + id, {
      type: 'raster',
      tiles: [image.tiles],
      tileSize: image.size || 256,
      minzoom: image.min || 0,
      maxzoom: image.max || 18,
      bounds: [-64, -22, 56, 51.6],
    });
    map.addLayer(
      {
        id: 'im_' + id,
        type: 'raster',
        source: 'im_' + id,
        minzoom: image.min || 0,
        paint: { 'raster-opacity': image.op, 'raster-fade-duration': 0 },
      },
      image.before,
    );
  }
  const hasPicture = !!state.background || state.era != null;
  for (const l of ['road', 'road2', 'build'])
    map.setLayoutProperty(l, 'visibility', hasPicture ? 'none' : 'visible');
  for (const l of ['water', 'river'])
    map.setLayoutProperty(l, 'visibility', state.background ? 'none' : 'visible');
}
