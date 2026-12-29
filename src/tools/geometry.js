// Distances and areas, measured on a sphere. A point is [longitude, latitude].
// The files of tools/ are the same in EoGIS Monitor and EoGIS France, except this one, files.js and grid.js,
// which differ by a few words: a correction made here also belongs there.

const RAD = Math.PI / 180,
  EARTH = 6371.0088; // mean radius, km
const INKS = ['', '#d92b2b', '#ef7d00', '#e0b400', '#2f9e44', '#1c7ed6'];
// drawing.list holds the items. One item: { id, t: point, text, line or area, c: its points, n: its name,
//   col: its colour ('' for the main one), m: 1 for a measure, f: 1 when drawn freehand }.
// These names are saved in the browser: do not change them, or existing drawings are lost.
// pts and cur: points of the item being drawn, and the pointer. sel: id of the selected item. wipe: "clear all" is waiting for a second click.
const drawing = { list: [], sel: null, tool: '', pts: [], cur: null, ink: '', open: false, wipe: false };
// For each button: the kind of item it draws, and 1 if it is a measure.
const TOOLS = {
  dist: ['line', 1],
  surf: ['area', 1],
  point: ['point'],
  line: ['line'],
  area: ['area'],
  free: ['line'],
  text: ['text'],
};
const TOOL_ICONS = {
  dist: 'M3 13.500 13.500 3 17 6.500 6.500 17zM6.500 10l1.700 1.700M9 7.500l1.700 1.700M11.500 5l1.700 1.700',
  surf: 'M4 4h12v12H4zM4 10.500 10.500 4M4 16 16 4M9.500 16l6.500-6.500',
  point: 'M10 17.500S4.500 12 4.500 8a5.500 5.500 0 0 1 11 0c0 4-5.500 9.500-5.500 9.500zM10 8v.1',
  line: 'M3.500 15.500 8 7l5 4 3.500-7',
  area: 'M4 8l6-4.500L16.500 8 14 16H6z',
  free: 'M3 14c3-9 5.500-9 6-4s3 5 7.500-5',
  text: 'M4.500 6V4h11v2M10 4v12M8 16h4',
};

// Geometry on a sphere: edges are great circles.
const toVector = ([x, y]) => [
  Math.cos(y * RAD) * Math.cos(x * RAD),
  Math.cos(y * RAD) * Math.sin(x * RAD),
  Math.sin(y * RAD),
];
const angle = (a, b) => {
  const s =
    Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2 +
    Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(s)));
};
const lineLength = points => points.slice(1).reduce((n, q, i) => n + angle(points[i], q), 0) * EARTH;
function greatCircle(points) {
  // points along the great circles, with longitudes that never jump at 180°
  if (!points.length) return [];
  const out = [points[0].slice()];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1],
      to = points[i],
      distance = angle(from, to),
      steps = Math.max(1, Math.ceil(distance / RAD / 1.5)),
      startVector = toVector(from),
      endVector = toVector(to),
      sine = Math.sin(distance);
    for (let j = 1; j <= steps; j++) {
      let point = to;
      if (j < steps && sine > 1e-9) {
        const fraction = j / steps,
          weightFrom = Math.sin((1 - fraction) * distance) / sine,
          weightTo = Math.sin(fraction * distance) / sine,
          [x, y, z] = [0, 1, 2].map(k => startVector[k] * weightFrom + endVector[k] * weightTo);
        point = [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
      }
      const last = out[out.length - 1][0];
      out.push([point[0] + 360 * Math.round((last - point[0]) / 360), point[1]]);
    }
  }
  return out;
}
// Closed outline of an area. If it goes around a pole, `fill` also follows the edge of the map, so that the right side is filled.
const ringOf = points => {
  const ring = greatCircle([...points, points[0]]),
    turn = Math.round((ring[ring.length - 1][0] - ring[0][0]) / 360);
  if (!turn) return { r: ring, turn };
  const pole = ring.reduce((n, q) => n + q[1], 0) < 0 ? -1 : 1;
  return {
    r: ring,
    turn,
    s: pole,
    fill: [...ring, [ring[ring.length - 1][0], 89.9 * pole], [ring[0][0], 89.9 * pole], ring[0]],
  };
};
// Area inside a line, in km². An area around a pole is counted from that pole.
function surface(points) {
  const { r: ring, turn, s: pole } = ringOf(points);
  let area = 0;
  for (let i = 1; i < ring.length; i++)
    area +=
      (ring[i][0] - ring[i - 1][0]) *
      RAD *
      ((turn ? pole : 0) - (Math.sin(ring[i][1] * RAD) + Math.sin(ring[i - 1][1] * RAD)) / 2);
  return Math.abs(area) * EARTH * EARTH;
}
const shortNumber = v => (v >= 100 ? num(Math.round(v)) : v >= 10 ? num(v, 1) : num(v, 2));
const formatDistance = km => (km < 1 ? Math.round(km * 1000) + ' m' : shortNumber(km) + ' km'),
  formatArea = km2 => (km2 < 0.1 ? num(Math.round(km2 * 1e6)) + ' m²' : shortNumber(km2) + ' km²');
const formatPosition = (x, y, digits = 4) =>
  `${num(Math.abs(y), digits)}° ${y < 0 ? 'S' : 'N'}, ${num(Math.abs((x = ((((x + 540) % 360) + 360) % 360) - 180)), digits)}° ${x < 0 ? 'O' : 'E'}`;
const sizeOf = note =>
  note.t === 'line'
    ? note.c.length > 1
      ? formatDistance(lineLength(note.c))
      : ''
    : note.t === 'area'
      ? note.c.length > 2
        ? formatArea(surface(note.c))
        : ''
      : note.t === 'point'
        ? formatPosition(...note.c[0], 2)
        : '';
const inkOf = c => c || cssVariable('accent');
