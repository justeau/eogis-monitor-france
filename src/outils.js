// ---------- Outils : échelle, coordonnées, grille, mesures et annotations (repris d’EoGIS Monitor) ----------
const RAD = Math.PI / 180, EARTH = 6371.0088; // mean radius, km
const INK = ['', '#d92b2b', '#ef7d00', '#e0b400', '#2f9e44', '#1c7ed6'];
const N = { list: [], sel: null, tool: '', pts: [], cur: null, ink: '', open: false, wipe: false };
const TOOLS = { dist: ['line', 1], surf: ['area', 1], point: ['point'], line: ['line'], area: ['area'], free: ['line'], text: ['text'] };
const TICON = {
  dist: 'M3 13.500 13.500 3 17 6.500 6.500 17zM6.500 10l1.700 1.700M9 7.500l1.700 1.700M11.500 5l1.700 1.700', surf: 'M4 4h12v12H4zM4 10.500 10.500 4M4 16 16 4M9.500 16l6.500-6.500',
  point: 'M10 17.500S4.500 12 4.500 8a5.500 5.500 0 0 1 11 0c0 4-5.500 9.500-5.500 9.500zM10 8v.1', line: 'M3.500 15.500 8 7l5 4 3.500-7', area: 'M4 8l6-4.500L16.500 8 14 16H6z', free: 'M3 14c3-9 5.500-9 6-4s3 5 7.500-5', text: 'M4.500 6V4h11v2M10 4v12M8 16h4',
};

// Geometry on a sphere: edges are great circles.
const toV = ([x, y]) => [Math.cos(y * RAD) * Math.cos(x * RAD), Math.cos(y * RAD) * Math.sin(x * RAD), Math.sin(y * RAD)];
const angle = (a, b) => { const s = Math.sin((b[1] - a[1]) * RAD / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2; return 2 * Math.asin(Math.min(1, Math.sqrt(s))); };
const lineLen = p => p.slice(1).reduce((n, q, i) => n + angle(p[i], q), 0) * EARTH;
function arc(p) { // points along the great circles, with longitudes that never jump at 180°
  if (!p.length) return []; const o = [p[0].slice()];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], d = angle(a, b), n = Math.max(1, Math.ceil(d / RAD / 1.500)), A = toV(a), B = toV(b), s = Math.sin(d);
    for (let j = 1; j <= n; j++) {
      let q = b; if (j < n && s > 1e-9) { const f = j / n, u = Math.sin((1 - f) * d) / s, v = Math.sin(f * d) / s, [x, y, z] = [0, 1, 2].map(k => A[k] * u + B[k] * v); q = [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD]; }
      const last = o[o.length - 1][0]; o.push([q[0] + 360 * Math.round((last - q[0]) / 360), q[1]]);
    }
  }
  return o;
}
const ringOf = p => { const r = arc([...p, p[0]]), turn = Math.round((r[r.length - 1][0] - r[0][0]) / 360); if (!turn) return { r, turn }; const s = r.reduce((n, q) => n + q[1], 0) < 0 ? -1 : 1; return { r, turn, s, fill: [...r, [r[r.length - 1][0], 89.900 * s], [r[0][0], 89.900 * s], r[0]] }; };
function surface(p) { const { r, turn, s } = ringOf(p); let a = 0; for (let i = 1; i < r.length; i++) a += (r[i][0] - r[i - 1][0]) * RAD * ((turn ? s : 0) - (Math.sin(r[i][1] * RAD) + Math.sin(r[i - 1][1] * RAD)) / 2); return Math.abs(a) * EARTH * EARTH; }
const sig = v => v >= 100 ? num(Math.round(v)) : v >= 10 ? num(v, 1) : num(v, 2);
const fDist = km => km < 1 ? Math.round(km * 1000) + ' m' : sig(km) + ' km', fArea = k => k < .1 ? num(Math.round(k * 1e6)) + ' m²' : sig(k) + ' km²';
const fPos = (x, y, d = 4) => `${num(Math.abs(y), d)}° ${y < 0 ? 'S' : 'N'}, ${num(Math.abs(x = ((x + 540) % 360 + 360) % 360 - 180), d)}° ${x < 0 ? 'O' : 'E'}`;
const sizeOf = n => n.t === 'line' ? n.c.length > 1 ? fDist(lineLen(n.c)) : '' : n.t === 'area' ? n.c.length > 2 ? fArea(surface(n.c)) : '' : n.t === 'point' ? fPos(...n.c[0], 2) : '';
const inkOf = c => c || css('accent');

// Everything drawn, as map features.
function notesFC() {
  const F = [], add = (n, live) => {
    const p = { id: n.id, col: inkOf(n.col), sel: n.id === N.sel || live ? 1 : 0, t: n.t }, put = (type, coordinates, q) => F.push({ type: 'Feature', properties: { ...p, ...q }, geometry: { type, coordinates } });
    const lab = [n.n, n.m && sizeOf(n)].filter(Boolean).join('\n');
    if (n.t === 'point' || n.t === 'text') return put('Point', n.c[0], { k: n.t, lab: lab || (n.t === 'text' ? '…' : '') });
    if (n.t === 'area' && n.c.length > 2) { const { r, fill } = ringOf(n.c); put('Polygon', [fill || r], { k: 'fill' }); put('LineString', r, { k: 'line' }); if (lab) put('Point', [r.reduce((s, q) => s + q[0], 0) / r.length, r.reduce((s, q) => s + q[1], 0) / r.length], { k: 'lab', lab }); }
    else if (n.c.length > 1) { const r = arc(n.c); put('LineString', r, { k: 'line' }); if (lab) put('Point', n.m ? r[r.length - 1] : r[r.length >> 1], { k: 'lab', lab }); }
    if (live || n.id === N.sel && !n.f) n.c.forEach((c, i) => put('Point', c, { k: 'dot', i }));
  };
  N.list.forEach(n => add(n));
  if (N.tool && N.pts.length) { const [t, m] = TOOLS[N.tool]; add({ id: 0, t, m, col: N.ink, c: N.cur && N.tool !== 'free' ? [...N.pts, N.cur] : N.pts }, N.tool !== 'free'); }
  return fc(F);
}
const noteLayers = F => { const k = v => ['==', ['get', 'k'], v], dark = S.theme === 'dark', halo = dark ? '#0b141c' : '#ffffff', always = { 'text-field': ['get', 'lab'], 'text-allow-overlap': true, 'text-ignore-placement': true }; return [
  { id: 'nfill', type: 'fill', source: 'notes', filter: k('fill'), paint: { 'fill-color': ['get', 'col'], 'fill-opacity': ['match', ['get', 'sel'], 1, .24, .16] } },
  { id: 'ncase', type: 'line', source: 'notes', filter: k('line'), layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': halo, 'line-width': ['match', ['get', 'sel'], 1, 6.500, 5], 'line-opacity': .75 } },
  { id: 'nline', type: 'line', source: 'notes', filter: k('line'), layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'col'], 'line-width': ['match', ['get', 'sel'], 1, 3.500, 2.500] } },
  { id: 'ndot', type: 'circle', source: 'notes', filter: k('dot'), paint: { 'circle-radius': 5, 'circle-color': halo, 'circle-stroke-width': 2.500, 'circle-stroke-color': ['get', 'col'] } },
  { id: 'npt', type: 'circle', source: 'notes', filter: k('point'), paint: { 'circle-radius': ['match', ['get', 'sel'], 1, 9, 7], 'circle-color': ['get', 'col'], 'circle-stroke-width': 2.500, 'circle-stroke-color': halo } },
  { id: 'nlab', type: 'symbol', source: 'notes', filter: ['in', ['get', 'k'], ['literal', ['lab', 'point']]], layout: { ...always, 'text-font': F, 'text-size': 13, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': .9, 'text-justify': 'auto' }, paint: { 'text-color': css('text'), 'text-halo-color': halo, 'text-halo-width': 2 } },
  { id: 'ntext', type: 'symbol', source: 'notes', filter: k('text'), layout: { ...always, 'text-font': F, 'text-size': ['match', ['get', 'sel'], 1, 18, 16] }, paint: { 'text-color': ['get', 'col'], 'text-halo-color': halo, 'text-halo-width': 2 } },
]; };
const drawNotes = () => { if (map && styleOK) map.getSource('notes')?.setData(notesFC()); };
const keep = () => { store.set('notes', N.list); drawNotes(); };
const pick = id => { N.sel = id; drawNotes(); toolUI(); };

// Drawing
function useTool(k) {
  N.tool = N.tool === k ? '' : k; N.pts = []; N.cur = null; N.sel = null; N.wipe = false;
  if (map) { if (N.tool) map.doubleClickZoom.disable(); else setTimeout(() => N.tool || map.doubleClickZoom.enable(), 350); const free = N.tool === 'free'; map.dragPan[free ? 'disable' : 'enable'](); map.getCanvas().style.cursor = N.tool ? 'crosshair' : ''; map.getCanvasContainer().style.touchAction = map.getCanvas().style.touchAction = free ? 'none' : ''; }
  tip(); drawNotes(); toolUI(); hintUI();
}
function finish() {
  const [t, m] = TOOLS[N.tool] || [], c = N.pts, k = N.tool; if (!t) return; if (c.length < { point: 1, text: 1, line: 2, area: 3 }[t]) return useTool('');
  const n = { id: Date.now(), t, c: c.map(p => p.map(v => +v.toFixed(6))), n: '', col: N.ink, m: m || 0, f: k === 'free' ? 1 : 0 }; N.list.push(n); useTool(''); N.sel = n.id; keep(); if (!m) N.open = true; toolUI();
  if (!m) $(`#toolPop [data-n="${n.id}"]`)?.focus();
}
function drawClick(e) {
  if (N.tool === 'free') return; const p = [e.lngLat.lng, e.lngLat.lat], t = TOOLS[N.tool][0], near = q => { if (!q) return false; const s = map.project(q); return Math.hypot(s.x - e.point.x, s.y - e.point.y) < 9; };
  if (t === 'point' || t === 'text') { N.pts = [p]; return finish(); }
  if (near(N.pts[N.pts.length - 1])) { if (N.pts.length >= (t === 'area' ? 3 : 2)) finish(); return; } // a double click ends on the same spot
  if (t === 'area' && N.pts.length > 2 && near(N.pts[0])) return finish();
  N.pts.push(p); N.cur = null; drawNotes(); hintUI();
}
function drawMove(e) { if (N.tool === 'free' || !N.pts.length) return; N.cur = [e.lngLat.lng, e.lngLat.lat]; drawNotes(); hintUI(); }
const undoPoint = () => { N.pts.pop(); N.cur = null; drawNotes(); hintUI(); };
function hintUI() {
  const P = $('#hint'); P.hidden = !N.tool; if (P.hidden) return; const [t, m] = TOOLS[N.tool], c = N.cur ? [...N.pts, N.cur] : N.pts, v = m ? sizeOf({ t, c }) : '', multi = (t === 'line' || t === 'area') && N.tool !== 'free', can = N.pts.length >= (t === 'area' ? 3 : 2);
  P.replaceChildren(h('span', null, v ? h('b', null, v) : t2('hint')[multi && N.pts.length ? 'more' : N.tool]), multi && N.pts.length ? h('button', { onclick: undoPoint }, t2('undo')) : '', multi && can ? h('button', { class: 'go', onclick: finish }, t2('finish')) : '', h('button', { onclick: () => useTool('') }, t2('cancel')));
}
const t2 = k => t('tool')[k];

// Card
function toolUI() {
  const P = $('#toolPop'), B = $('#toolBtn'); P.hidden = !N.open || !!N.tool; B.setAttribute('aria-expanded', String(N.open)); B.classList.toggle('on', N.open || !!N.tool); if (P.hidden) return;
  const act = document.activeElement?.dataset?.n, top = P.scrollTop, btn = k => h('button', { 'aria-pressed': String(N.tool === k), onclick: () => useTool(k) }, h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: TICON[k] })), t2('names')[k]);
  const one = N.list.find(n => n.id === N.sel), ink = one ? one.col : N.ink;
  P.replaceChildren(h('h2', null, t2('measure')), h('div', { class: 'tls' }, btn('dist'), btn('surf')), h('h2', null, t2('annotate')), h('div', { class: 'tls' }, ['point', 'text', 'line', 'area', 'free'].map(btn)),
    h('div', { class: 'ink' }, h('span', null, one ? t2('inkSel') : t2('ink')), INK.map((c, i) => h('button', { style: `--s:${inkOf(c)}`, 'aria-pressed': String(ink === c), 'aria-label': t2('inks')[i], title: t2('inks')[i], onclick: () => { N.ink = c; if (one) { one.col = c; keep(); } drawNotes(); toolUI(); } }))),
    N.list.length ? h('div', { class: 'nl' }, h('h2', null, t2('list')), N.list.map(n => { const inp = h('input', { type: 'text', 'data-n': n.id, placeholder: n.m ? t2('names')[n.t === 'area' ? 'surf' : 'dist'] : t2('names')[n.f ? 'free' : n.t], 'aria-label': t2('name'), maxlength: 80, onfocus: () => { if (N.sel !== n.id) pick(n.id); }, oninput: e => { n.n = e.target.value; keep(); }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } }); inp.value = n.n;
      return h('div', { class: 'nr' + (n.id === N.sel ? ' on' : '') }, h('button', { class: 'dotb', style: `--s:${inkOf(n.col)}`, 'aria-label': t2('go'), title: t2('go'), onclick: () => { pick(n.id); goNote(n); } }), inp, h('small', null, sizeOf(n)), h('button', { class: 'x', 'aria-label': t2('del'), title: t2('del'), onclick: () => { N.list = N.list.filter(o => o !== n); if (N.sel === n.id) N.sel = null; keep(); toolUI(); } }, '×')); })) : h('p', { class: 'note' }, t2('empty')),
    h('div', { class: 'nf' }, N.list.length > 0 && h('button', { onclick: saveNotes }, t2('export')), h('button', { onclick: () => $('#noteFile').click() }, t2('import')), N.list.length > 0 && h('button', { class: N.wipe ? 'warn' : '', onclick: () => { if (!N.wipe) { N.wipe = true; return toolUI(); } N.wipe = false; N.list = []; N.sel = null; keep(); toolUI(); } }, N.wipe ? t2('sure') : t2('clear'))), N.msg && h('p', { class: 'note', role: 'status' }, N.msg));
  P.append(h('div', { class: 'nl ov' }, ['grat', 'info'].map(over))); P.scrollTop = top; if (act) P.querySelector(`[data-n="${act}"]`)?.focus();
}
function goNote(n) { const r = arc(n.c); if (n.c.length < 2) return fly(...n.c[0], Math.max(map?.getZoom() || 0, 4)); const xs = r.map(q => q[0]), ys = r.map(q => q[1]); map?.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 90, maxZoom: 13, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200 }); }
function toggleTools(v = !N.open) { N.open = v; N.msg = ''; N.wipe = false; if (!v) { N.sel = null; if (N.tool) useTool(''); drawNotes(); } toolUI(); }
const colOK = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '';
function saveNotes() {
  const out = fc(N.list.map(n => ({ type: 'Feature', properties: { name: n.n, type: n.t, color: inkOf(n.col), ...(n.m && { measure: sizeOf(n) }), ...(n.f && { freehand: true }) }, geometry: n.t === 'line' ? { type: 'LineString', coordinates: n.c } : n.t === 'area' ? { type: 'Polygon', coordinates: [[...n.c, n.c[0]]] } : { type: 'Point', coordinates: n.c[0] } })));
  const u = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/geo+json' })); h('a', { href: u, download: `eogis-france-notes-${new Date().toISOString().slice(0, 10)}.geojson` }).click(); setTimeout(() => URL.revokeObjectURL(u), 1e4);
}
function readNotes(txt) {
  const g = JSON.parse(txt), out = [], ok = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[1]) <= 90 && Math.abs(p[0]) <= 540, id = Date.now();
  const put = (geo, q) => { if (!geo) return; const C = geo.coordinates, T = geo.type; if (T === 'GeometryCollection') return geo.geometries.forEach(x => put(x, q)); if (T.startsWith('Multi')) return C.forEach(c => put({ type: T.slice(5), coordinates: c }, q));
    let t = { Point: 'point', LineString: 'line', Polygon: 'area' }[T], c = T === 'Point' ? [C] : T === 'Polygon' ? C[0].slice(0, -1) : C; if (!t || !c.every(ok) || c.length < { point: 1, line: 2, area: 3 }[t]) return; if (t === 'point' && q.type === 'text') t = 'text';
    out.push({ id: id + out.length, t, c: c.map(p => [p[0], p[1]]), n: String(q.name ?? '').slice(0, 80), col: colOK(q.color), m: q.measure ? 1 : 0, f: q.freehand || c.length > 60 ? 1 : 0 }); };
  (g.type === 'FeatureCollection' ? g.features : g.type === 'Feature' ? [g] : [{ geometry: g }]).forEach(f => put(f.geometry, f.properties || {})); return out;
}

// Map grid
const gridStep = z => z < 2.600 ? 30 : z < 4 ? 10 : z < 5.200 ? 5 : z < 7.200 ? 1 : z < 9.500 ? .25 : z < 11.500 ? .05 : .01;
function gridFC() {
  if (!S.over.grat || !map) return fc([]); const s = gridStep(map.getZoom()), F = [], d = s < .1 ? 2 : s < 1 ? 2 : 0; let w = -180, e = 180, a = -90, b = 90;
  if (s < 5) { const B = map.getBounds(), px = (B.getEast() - B.getWest()) / 2, py = (B.getNorth() - B.getSouth()) / 2; w = Math.floor((B.getWest() - px) / s) * s; e = B.getEast() + px; a = Math.max(-85, Math.floor((B.getSouth() - py) / s) * s); b = Math.min(85, B.getNorth() + py); }
  const line = (c, l, m) => F.push({ type: 'Feature', properties: { l, m: m ? 1 : 0 }, geometry: { type: 'LineString', coordinates: c } }), seg = Math.max(1, (e - w) / 90), sy = Math.max(.001, (b - a) / 60);
  for (let i = 0; i < 400; i++) { const x = +(w + i * s).toFixed(4); if (x > e || (x === 180 && w === -180)) break; const c = []; for (let y = Math.max(a, -85); y <= Math.min(b, 85) + 1e-9; y += sy) c.push([x, y]); const X = ((x + 540) % 360 + 360) % 360 - 180; line(c, `${num(+Math.abs(X).toFixed(d), +Math.abs(X).toFixed(d) % 1 ? d : 0)}°${X && Math.abs(X) !== 180 ? X < 0 ? ' O' : ' E' : ''}`, !X); }
  for (let i = 0; i < 400; i++) { const y = +(a + i * s).toFixed(4); if (y > b) break; if (Math.abs(y) > 85) continue; const c = []; for (let x = w; x <= e + 1e-9; x += seg) c.push([x, y]); line(c, `${num(+Math.abs(y).toFixed(d), +Math.abs(y).toFixed(d) % 1 ? d : 0)}°${y ? y < 0 ? ' S' : ' N' : ''}`, !y); }
  return fc(F);
}
const gridLayers = F => { const c = S.theme === 'dark' || S.base === 'photo' ? '#ffffff' : '#14232e', o = S.over.grat ? 'visible' : 'none'; return [
  { id: 'grat', type: 'line', source: 'grat', layout: { visibility: o }, paint: { 'line-color': c, 'line-width': ['match', ['get', 'm'], 1, 1.500, .8], 'line-opacity': ['match', ['get', 'm'], 1, .55, .3] } },
  { id: 'gratl', type: 'symbol', source: 'grat', layout: { visibility: o, 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['get', 'l'], 'text-font': F, 'text-size': 10.500 }, paint: { 'text-color': c, 'text-opacity': .8, 'text-halo-color': c === '#ffffff' ? '#0b141c' : '#ffffff', 'text-halo-width': 1.200 } },
]; };
const drawGrid = () => { if (map && styleOK) map.getSource('grat')?.setData(gridFC()); };

// Scale, compass, coordinates
function scaleUI() {
  if (!map) return; $('#compass svg').style.transform = `rotate(${-map.getBearing()}deg)`; const P = $('#status'); P.hidden = !S.over.info; if (P.hidden) return;
  const c = map.project(map.getCenter()), at = d => { const q = map.unproject([c.x + d, c.y]); return [q.lng, q.lat]; }, per = angle(at(-20), at(20)) * EARTH / 40, max = per * 96, p10 = 10 ** Math.floor(Math.log10(max)), v = [5, 2, 1].map(k => k * p10).find(k => k <= max);
  if (!v || !Number.isFinite(per)) return; $('#scale').style.width = v / per + 'px'; $('#scale').textContent = v < 1 ? Math.round(v * 1000) + ' m' : num(v) + ' km';
}
function posUI(e) { const n = $('#pos'); if (!e) { n.textContent = ''; return; } const q = map.project(e.lngLat); n.textContent = Math.hypot(q.x - e.point.x, q.y - e.point.y) > 3 ? '' : fPos(e.lngLat.lng, e.lngLat.lat); }

function initTools() {
  const old = store.get('notes'); if (Array.isArray(old)) N.list = old.filter(n => n && ['point', 'text', 'line', 'area'].includes(n.t) && Array.isArray(n.c) && n.c.length && n.c.every(p => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]))).map(n => ({ ...n, n: String(n.n ?? ''), col: colOK(n.col) }));
  $('#toolBtn').onclick = () => { if (N.tool) { N.open = true; useTool(''); } else toggleTools(); }; $('#compass').onclick = () => map?.easeTo({ bearing: 0, duration: 400 });
  $('#noteFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let add = []; try { add = readNotes(await f.text()); } catch { /* not GeoJSON: said below */ } N.msg = add.length ? t2('added')(add.length) : t2('bad'); N.list.push(...add); keep(); toolUI(); if (add.length) goNote(add[0]); };
}
function mapTools() {
  map.on('move', scaleUI); map.on('moveend', () => { if (S.over.grat) drawGrid(); }); map.on('mousemove', posUI); map.on('mouseout', () => posUI()); scaleUI();
  // Freehand drawing, and moving the points of the selected item.
  const box = map.getCanvasContainer(), pos = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let last = null, grab = null;
  box.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || !styleOK) return; const p = pos(e);
    if (N.tool === 'free') { last = p; const q = map.unproject(p); N.pts = [[q.lng, q.lat]]; e.preventDefault(); return; }
    const n = !N.tool && N.sel && N.list.find(o => o.id === N.sel); if (!n || n.f) return;
    const f = map.queryRenderedFeatures([[p[0] - 7, p[1] - 7], [p[0] + 7, p[1] + 7]], { layers: ['ndot', 'npt', 'ntext'] }).find(o => o.properties.id === n.id && o.properties.k !== 'lab'); if (f) { grab = { n, i: f.properties.i || 0, moved: false }; map.dragPan.disable(); }
  });
  addEventListener('pointermove', e => {
    const p = pos(e); if (last) { if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 4) return; last = p; const q = map.unproject(p); N.pts.push([q.lng, q.lat]); drawNotes(); }
    else if (grab) { const q = map.unproject(p); grab.moved = true; grab.n.c[grab.i] = [+q.lng.toFixed(6), +q.lat.toFixed(6)]; drawNotes(); }
  });
  const up = () => { if (last) { last = null; if (N.pts.length > 1) finish(); else N.pts = []; } if (grab) { map.dragPan.enable(); if (grab.moved) { keep(); toolUI(); } grab = null; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
// Returns true when the click belongs to the tools.
function toolClick(e) {
  if (N.tool) { drawClick(e); return true; }
  const p = e.point, f = map.queryRenderedFeatures([[p.x - 6, p.y - 6], [p.x + 6, p.y + 6]], { layers: ['npt', 'nlab', 'ntext', 'ndot', 'nline'] })[0];
  if (f) { N.open = true; pick(f.properties.id); return true; } if (N.sel) { pick(null); } return false;
}
function toolKey(e) {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName); if (e.key === 'Escape') { if (N.tool) useTool(''); else if (N.open) toggleTools(false); else return false; return true; }
  if (!N.tool || typing) return false; if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { finish(); return true; } if (e.key === 'Backspace' && N.pts.length) { undoPoint(); return true; } return false;
}
