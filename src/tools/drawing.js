// Drawing on the map: from the choice of a tool to the finished item.

function useTool(key) {
  drawing.tool = drawing.tool === key ? '' : key;
  drawing.pts = [];
  drawing.cur = null;
  drawing.sel = null;
  drawing.wipe = false;
  if (map) {
    if (drawing.tool) map.doubleClickZoom.disable();
    else setTimeout(() => drawing.tool || map.doubleClickZoom.enable(), 350);
    const free = drawing.tool === 'free';
    map.dragPan[free ? 'disable' : 'enable']();
    map.getCanvas().style.cursor = drawing.tool ? 'crosshair' : '';
    map.getCanvasContainer().style.touchAction = map.getCanvas().style.touchAction = free ? 'none' : '';
  }
  showTooltip();
  drawNotes();
  renderTools();
  renderHint();
}
function finish() {
  const [shape, isMeasure] = TOOLS[drawing.tool] || [],
    points = drawing.pts,
    key = drawing.tool;
  if (!shape) return;
  if (points.length < { point: 1, text: 1, line: 2, area: 3 }[shape]) return useTool('');
  const item = {
    id: Date.now(),
    t: shape,
    c: points.map(p => p.map(v => +v.toFixed(6))),
    n: '',
    col: drawing.ink,
    m: isMeasure || 0,
    f: key === 'free' ? 1 : 0,
  };
  drawing.list.push(item);
  useTool('');
  drawing.sel = item.id;
  saveNotes();
  if (!isMeasure) drawing.open = true;
  renderTools();
  if (!isMeasure) $(`#toolPop [data-n="${item.id}"]`)?.focus();
}
function drawClick(e) {
  if (drawing.tool === 'free') return;
  const point = [e.lngLat.lng, e.lngLat.lat],
    shape = TOOLS[drawing.tool][0],
    isNear = q => {
      if (!q) return false;
      const s = map.project(q);
      return Math.hypot(s.x - e.point.x, s.y - e.point.y) < 9;
    };
  if (shape === 'point' || shape === 'text') {
    drawing.pts = [point];
    return finish();
  }
  if (isNear(drawing.pts[drawing.pts.length - 1])) {
    if (drawing.pts.length >= (shape === 'area' ? 3 : 2)) finish();
    return;
  } // a double click ends on the same spot
  if (shape === 'area' && drawing.pts.length > 2 && isNear(drawing.pts[0])) return finish();
  drawing.pts.push(point);
  drawing.cur = null;
  drawNotes();
  renderHint();
}
function drawMove(e) {
  if (drawing.tool === 'free' || !drawing.pts.length) return;
  drawing.cur = [e.lngLat.lng, e.lngLat.lat];
  drawNotes();
  renderHint();
}
const undoPoint = () => {
  drawing.pts.pop();
  drawing.cur = null;
  drawNotes();
  renderHint();
};
function renderHint() {
  const box = $('#hint');
  box.hidden = !drawing.tool;
  if (box.hidden) return;
  const [shape, isMeasure] = TOOLS[drawing.tool],
    points = drawing.cur ? [...drawing.pts, drawing.cur] : drawing.pts,
    size = isMeasure ? sizeOf({ t: shape, c: points }) : '',
    manyPoints = (shape === 'line' || shape === 'area') && drawing.tool !== 'free',
    canFinish = drawing.pts.length >= (shape === 'area' ? 3 : 2);
  box.replaceChildren(
    h(
      'span',
      null,
      size ? h('b', null, size) : toolText('hint')[manyPoints && drawing.pts.length ? 'more' : drawing.tool],
    ),
    manyPoints && drawing.pts.length ? h('button', { onclick: undoPoint }, toolText('undo')) : '',
    manyPoints && canFinish ? h('button', { class: 'go', onclick: finish }, toolText('finish')) : '',
    h('button', { onclick: () => useTool('') }, toolText('cancel')),
  );
}
const toolText = k => t('tool')[k];
