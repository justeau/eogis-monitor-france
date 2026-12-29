// Lines of latitude and longitude, closer together as the map zooms in.

const gridStep = zoom =>
  zoom < 2.6
    ? 30
    : zoom < 4
      ? 10
      : zoom < 5.2
        ? 5
        : zoom < 7.2
          ? 1
          : zoom < 9.5
            ? 0.25
            : zoom < 11.5
              ? 0.05
              : 0.01;
function gridFeatures() {
  if (!state.display.grat || !map) return featureCollection([]);
  const step = gridStep(map.getZoom()),
    features = [],
    digits = step < 0.1 ? 2 : step < 1 ? 2 : 0;
  let west = -180,
    east = 180,
    south = -90,
    north = 90;
  if (step < 5) {
    const bounds = map.getBounds(),
      marginX = (bounds.getEast() - bounds.getWest()) / 2,
      marginY = (bounds.getNorth() - bounds.getSouth()) / 2;
    west = Math.floor((bounds.getWest() - marginX) / step) * step;
    east = bounds.getEast() + marginX;
    south = Math.max(-85, Math.floor((bounds.getSouth() - marginY) / step) * step);
    north = Math.min(85, bounds.getNorth() + marginY);
  }
  const addLine = (points, label, isMain) =>
      features.push({
        type: 'Feature',
        properties: { l: label, m: isMain ? 1 : 0 },
        geometry: { type: 'LineString', coordinates: points },
      }),
    stepX = Math.max(1, (east - west) / 90),
    stepY = Math.max(0.001, (north - south) / 60);
  for (let i = 0; i < 400; i++) {
    const x = +(west + i * step).toFixed(4);
    if (x > east || (x === 180 && west === -180)) break;
    const points = [];
    for (let y = Math.max(south, -85); y <= Math.min(north, 85) + 1e-9; y += stepY) points.push([x, y]);
    const lng = ((((x + 540) % 360) + 360) % 360) - 180;
    addLine(
      points,
      `${num(+Math.abs(lng).toFixed(digits), +Math.abs(lng).toFixed(digits) % 1 ? digits : 0)}°${lng && Math.abs(lng) !== 180 ? (lng < 0 ? ' O' : ' E') : ''}`,
      !lng,
    );
  }
  for (let i = 0; i < 400; i++) {
    const y = +(south + i * step).toFixed(4);
    if (y > north) break;
    if (Math.abs(y) > 85) continue;
    const points = [];
    for (let x = west; x <= east + 1e-9; x += stepX) points.push([x, y]);
    addLine(
      points,
      `${num(+Math.abs(y).toFixed(digits), +Math.abs(y).toFixed(digits) % 1 ? digits : 0)}°${y ? (y < 0 ? ' S' : ' N') : ''}`,
      !y,
    );
  }
  return featureCollection(features);
}
const gridLayers = font => {
  const colour = state.theme === 'dark' || state.background === 'photo' ? '#ffffff' : '#14232e',
    visibility = state.display.grat ? 'visible' : 'none';
  return [
    {
      id: 'grat',
      type: 'line',
      source: 'grat',
      layout: { visibility: visibility },
      paint: {
        'line-color': colour,
        'line-width': ['match', ['get', 'm'], 1, 1.5, 0.8],
        'line-opacity': ['match', ['get', 'm'], 1, 0.55, 0.3],
      },
    },
    {
      id: 'gratl',
      type: 'symbol',
      source: 'grat',
      layout: {
        visibility: visibility,
        'symbol-placement': 'line',
        'symbol-spacing': 420,
        'text-field': ['get', 'l'],
        'text-font': font,
        'text-size': 10.5,
      },
      paint: {
        'text-color': colour,
        'text-opacity': 0.8,
        'text-halo-color': colour === '#ffffff' ? '#0b141c' : '#ffffff',
        'text-halo-width': 1.2,
      },
    },
  ];
};
const drawGrid = () => {
  if (map && styleReady) map.getSource('grat')?.setData(gridFeatures());
};
