// Export and import of the drawings, as GeoJSON.

const validColour = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : '');
function exportNotes() {
  const collection = featureCollection(
    drawing.list.map(item => ({
      type: 'Feature',
      properties: {
        name: item.n,
        type: item.t,
        color: inkOf(item.col),
        ...(item.m && { measure: sizeOf(item) }),
        ...(item.f && { freehand: true }),
      },
      geometry:
        item.t === 'line'
          ? { type: 'LineString', coordinates: item.c }
          : item.t === 'area'
            ? { type: 'Polygon', coordinates: [[...item.c, item.c[0]]] }
            : { type: 'Point', coordinates: item.c[0] },
    })),
  );
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(collection, null, 1)], { type: 'application/geo+json' }),
  );
  h('a', {
    href: url,
    download: `eogis-france-notes-${new Date().toISOString().slice(0, 10)}.geojson`,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function importNotes(text) {
  const content = JSON.parse(text),
    out = [],
    isPosition = p =>
      Array.isArray(p) &&
      Number.isFinite(p[0]) &&
      Number.isFinite(p[1]) &&
      Math.abs(p[1]) <= 90 &&
      Math.abs(p[0]) <= 540,
    id = Date.now();
  const put = (geometry, properties) => {
    if (!geometry) return;
    const coordinates = geometry.coordinates,
      type = geometry.type;
    if (type === 'GeometryCollection') return geometry.geometries.forEach(x => put(x, properties));
    if (type.startsWith('Multi'))
      return coordinates.forEach(points => put({ type: type.slice(5), coordinates: points }, properties));
    let shape = { Point: 'point', LineString: 'line', Polygon: 'area' }[type],
      points =
        type === 'Point' ? [coordinates] : type === 'Polygon' ? coordinates[0].slice(0, -1) : coordinates;
    if (!shape || !points.every(isPosition) || points.length < { point: 1, line: 2, area: 3 }[shape]) return;
    if (shape === 'point' && properties.type === 'text') shape = 'text';
    out.push({
      id: id + out.length,
      t: shape,
      c: points.map(p => [p[0], p[1]]),
      n: String(properties.name ?? '').slice(0, 80),
      col: validColour(properties.color),
      m: properties.measure ? 1 : 0,
      f: properties.freehand || points.length > 60 ? 1 : 0,
    });
  };
  (content.type === 'FeatureCollection'
    ? content.features
    : content.type === 'Feature'
      ? [content]
      : [{ geometry: content }]
  ).forEach(f => put(f.geometry, f.properties || {}));
  return out;
}
