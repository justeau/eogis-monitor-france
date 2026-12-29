// The data embedded in the page (vendor/france.json, made by scripts/prepare.py), unpacked at the start.
// A commune is designated by its number i, from 0 to about 35,000. Each figure is a list in the same order:
//   communes.n[i]: name, c: INSEE code, cp: postcodes separated by spaces, d: department, x, y: centre, pop: population, surf: area in hectares
//   figures.<INSEE column>[i]: everything else, such as figures.P22_POP. null: not published.
// communeIndex.get(code) gives the number.

if (!('DecompressionStream' in window)) {
  $('#wait').textContent =
    'Votre navigateur est trop ancien pour ouvrir cette page. Mettez-le à jour, puis rouvrez le fichier.';
  return;
}
const EMBEDDED = await (async () => {
  const b = Uint8Array.from(atob($('#france').textContent), c => c.charCodeAt(0));
  return JSON.parse(
    await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(),
  );
})();
$('#france').remove();
const parseNumbers = s => s.split(',').map(v => (v === '' ? null : +v));
const communes = {
  n: EMBEDDED.n.split('|'),
  c: EMBEDDED.c.split('|'),
  cp: EMBEDDED.cp.split('|'),
  d: EMBEDDED.d.split('|'),
  x: parseNumbers(EMBEDDED.x).map(v => v / 1e4),
  y: parseNumbers(EMBEDDED.y).map(v => v / 1e4),
  pop: parseNumbers(EMBEDDED.pop),
  surf: parseNumbers(EMBEDDED.surf),
};
const figures = Object.fromEntries(Object.entries(EMBEDDED.v).map(([k, s]) => [k, parseNumbers(s)]));
EMBEDDED.v = null;
const communeIndex = new Map(communes.c.map((c, i) => [c, i])),
  ALL_COMMUNES = communes.c.map((_, i) => i),
  DEPARTMENTS = {};
// Departments: nom, reg and regn: code and name of the region, idx: numbers of its communes, g: outline, box: rectangle around it.
for (const f of EMBEDDED.dep.features) {
  const props = f.properties,
    ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat(),
    q = ring.flat();
  DEPARTMENTS[props.code] = {
    code: props.code,
    nom: props.nom,
    reg: props.region,
    regn: EMBEDDED.reg[props.region] || '',
    idx: [],
    g: ring,
    box: [
      Math.min(...q.map(a => a[0])),
      Math.min(...q.map(a => a[1])),
      Math.max(...q.map(a => a[0])),
      Math.max(...q.map(a => a[1])),
    ],
  };
}
communes.d.forEach((d, i) => DEPARTMENTS[d]?.idx.push(i));
// Counts how many edges a horizontal line crosses on its way out: an odd number means inside.
function isInRings(x, y, rings) {
  let inside = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [d, e] = ring[j];
      if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) inside = !inside;
    }
  return inside;
}
const departmentAt = (x, y) =>
  Object.values(DEPARTMENTS).find(
    d => x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && isInRings(x, y, d.g),
  )?.code;
const distanceKm = (a, b, c, d) => {
  const R = Math.PI / 180,
    s =
      Math.sin(((d - b) * R) / 2) ** 2 + Math.cos(b * R) * Math.cos(d * R) * Math.sin(((c - a) * R) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
};
