// Creates the map and answers the pointer: clicks, and the small label that follows it.

// Icons laid on the round markers: a 20×20 path drawn on a 56×56 image
function addIcons() {
  for (const k of PLACE_LAYERS) {
    if (map.hasImage('w_' + k)) map.removeImage('w_' + k);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 56;
    const pen = canvas.getContext('2d');
    pen.translate(4, 4);
    pen.scale(2.4, 2.4);
    pen.fillStyle = state.theme === 'dark' ? '#0b141c' : '#fff';
    pen.fill(new Path2D(LAYERS[k].i), 'evenodd');
    map.addImage('w_' + k, pen.getImageData(0, 0, 56, 56));
  }
}
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const flyTo = (x, y, z) =>
  map && x != null && map.flyTo({ center: [x, y], zoom: z, duration: reducedMotion() ? 0 : 1400 });
// Keep the whole of France above the legend, or Corsica ends up behind it.
const franceMargins = () => ({
  top: 4,
  left: 4,
  right: 4,
  bottom: innerWidth > 820 && innerHeight > 700 ? 160 : 4,
});
const fitTo = (b, pad = 30, z = 14.5) =>
  map?.fitBounds(
    [
      [b[0], b[1]],
      [b[2], b[3]],
    ],
    { padding: pad, maxZoom: z, duration: reducedMotion() ? 0 : 1200 },
  );
function initMap() {
  try {
    map = new maplibregl.Map({
      container: 'map',
      style: buildStyle(),
      center: [2.4, 46.5],
      zoom: 5,
      minZoom: 2,
      maxZoom: 18.9,
      attributionControl: false,
      pitchWithRotate: false,
      fadeDuration: 0,
    });
  } catch (e) {
    console.info('[map]', e.message);
    map = null;
    $('#nogl').hidden = false;
    $('#nogl').textContent =
      'La carte a besoin de WebGL, que ce navigateur ne propose pas. Les fiches restent consultables.';
    return;
  }
  window.eogisMap = map;
  map.setPadding(panelMargins());
  map.touchZoomRotate.disableRotation();
  map.getCanvas().setAttribute('aria-label', 'Carte de France');
  if (state.commune == null)
    map.fitBounds(
      [
        [-5.1, 41.3],
        [9.6, 51.1],
      ],
      { duration: 0, padding: franceMargins() },
    );
  else map.jumpTo({ center: [communes.x[state.commune], communes.y[state.commune]], zoom: 11 });
  connectMapTools();
  // Zoom levels at which a layer or a legend changes
  let lastZoom = map.getZoom();
  map.on('zoomend', () => {
    const z = map.getZoom();
    if ([6, 7, COMMUNE_ZOOM, 9, 9.5, 13].some(b => z < b !== lastZoom < b)) {
      renderSide();
      renderEra();
      if (z < COMMUNE_ZOOM !== lastZoom < COMMUNE_ZOOM) paintAreas();
    }
    lastZoom = z;
  });
  map.on('style.load', () => {
    styleReady = true;
    paintedKey = '';
    shownImages = {};
    drawGrid();
    addIcons();
    drawMap();
  });
  map.on('error', e => {
    const m = e.error?.message || '';
    if (e.sourceId?.startsWith('im_') && e.error?.name !== 'AbortError') state.imgErr = Date.now();
    if (!/tile|Failed to fetch|AbortError|404|NetworkError/i.test(m)) console.info('[map]', m);
  });
  const featureAt = (p, r = 6, layers = ['pti', 'pts']) =>
    map.queryRenderedFeatures(
      [
        [p.x - r, p.y - r],
        [p.x + r, p.y + r],
      ],
      { layers },
    )[0];
  const communeAt = p => {
    const f = map.getZoom() >= COMMUNE_ZOOM && map.queryRenderedFeatures([p.x, p.y], { layers: ['zcom'] })[0];
    return f ? communeIndex.get(f.properties.code) : null;
  };
  map.on('click', e => {
    if (!styleReady || handleToolClick(e)) return;
    const f = featureAt(e.point);
    if (f) return openPlace(findPlace(f.properties.id), false);
    const i = communeAt(e.point);
    if (i != null) return i === state.commune ? null : openCommune(i, false);
    const d = map.getZoom() < COMMUNE_ZOOM && departmentAt(e.lngLat.lng, e.lngLat.lat);
    if (d) goToDepartment(d);
  });
  map.on('mousemove', e => {
    if (!styleReady) return;
    if (drawing.tool) return drawMove(e);
    const f = featureAt(e.point),
      p = f && findPlace(f.properties.id);
    map.getCanvas().style.cursor = p ? 'pointer' : '';
    if (p) return showTooltip(e.originalEvent, p.nm, placeSubtitle(p), placeValue(p));
    const k = colouredLayer(),
      i = communeAt(e.point);
    if (i != null)
      return i === state.commune && map.getZoom() > 11
        ? showTooltip()
        : showTooltip(
            e.originalEvent,
            communes.n[i],
            ...(k ? [LAYERS[k].n + ' : ' + areaValue(k, communes.d[i], i)] : []),
          );
    const d = map.getZoom() < COMMUNE_ZOOM && departmentAt(e.lngLat.lng, e.lngLat.lat);
    if (d)
      showTooltip(e.originalEvent, DEPARTMENTS[d].nom, ...(k ? [LAYERS[k].n + ' : ' + areaValue(k, d)] : []));
    else showTooltip();
  });
  map.on('mouseout', () => showTooltip());
  addEventListener('resize', () => map.setPadding(panelMargins()));
}
function showTooltip(pointer, title, ...lines) {
  const box = $('#tip');
  if (!pointer) {
    box.hidden = true;
    return;
  }
  box.replaceChildren(h('b', null, title), lines.filter(Boolean).join(', '));
  box.hidden = false;
  box.style.left = Math.min(pointer.clientX + 14, innerWidth - 285) + 'px';
  box.style.top = Math.min(pointer.clientY + 14, innerHeight - 110) + 'px';
}
