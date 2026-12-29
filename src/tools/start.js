// Scale bar, compass, coordinates of the pointer, and the links between the tools and the map.

// The bar is the longest round length (1, 2 or 5, then zeros) that fits in 96 pixels.
function renderScale() {
  if (!map) return;
  $('#compass svg').style.transform = `rotate(${-map.getBearing()}deg)`;
  const box = $('#status');
  box.hidden = !state.display.info;
  if (box.hidden) return;
  const centre = map.project(map.getCenter()),
    positionAt = offset => {
      const q = map.unproject([centre.x + offset, centre.y]);
      return [q.lng, q.lat];
    },
    kmPerPixel = (angle(positionAt(-20), positionAt(20)) * EARTH) / 40,
    longest = kmPerPixel * 96,
    power = 10 ** Math.floor(Math.log10(longest)),
    length = [5, 2, 1].map(k => k * power).find(k => k <= longest);
  if (!length || !Number.isFinite(kmPerPixel)) return;
  $('#scale').style.width = length / kmPerPixel + 'px';
  $('#scale').textContent = length < 1 ? Math.round(length * 1000) + ' m' : num(length) + ' km';
}
function renderPosition(e) {
  const box = $('#pos');
  if (!e) {
    box.textContent = '';
    return;
  }
  const pixel = map.project(e.lngLat);
  box.textContent =
    Math.hypot(pixel.x - e.point.x, pixel.y - e.point.y) > 3
      ? ''
      : formatPosition(e.lngLat.lng, e.lngLat.lat);
}

function initTools() {
  const kept = store.get('notes');
  if (Array.isArray(kept))
    drawing.list = kept
      .filter(
        n =>
          n &&
          ['point', 'text', 'line', 'area'].includes(n.t) &&
          Array.isArray(n.c) &&
          n.c.length &&
          n.c.every(p => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1])),
      )
      .map(n => ({ ...n, n: String(n.n ?? ''), col: validColour(n.col) }));
  $('#toolBtn').onclick = () => {
    if (drawing.tool) {
      drawing.open = true;
      useTool('');
    } else toggleTools();
  };
  $('#compass').onclick = () => map?.easeTo({ bearing: 0, duration: 400 });
  $('#noteFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let added = [];
    try {
      added = importNotes(await file.text());
    } catch {
      /* not GeoJSON: said below */
    }
    drawing.msg = added.length ? toolText('added')(added.length) : toolText('bad');
    drawing.list.push(...added);
    saveNotes();
    renderTools();
    if (added.length) showNote(added[0]);
  };
}
function connectMapTools() {
  map.on('move', renderScale);
  map.on('moveend', () => {
    if (state.display.grat) drawGrid();
  });
  map.on('mousemove', renderPosition);
  map.on('mouseout', () => renderPosition());
  renderScale();
  // Freehand drawing, and moving the points of the selected item.
  const box = map.getCanvasContainer(),
    positionIn = e => {
      const r = box.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
  let lastPoint = null,
    dragged = null;
  box.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || !styleReady) return;
    const point = positionIn(e);
    if (drawing.tool === 'free') {
      lastPoint = point;
      const place = map.unproject(point);
      drawing.pts = [[place.lng, place.lat]];
      e.preventDefault();
      return;
    }
    const item = !drawing.tool && drawing.sel && drawing.list.find(o => o.id === drawing.sel);
    if (!item || item.f) return;
    const feature = map
      .queryRenderedFeatures(
        [
          [point[0] - 7, point[1] - 7],
          [point[0] + 7, point[1] + 7],
        ],
        { layers: ['ndot', 'npt', 'ntext'] },
      )
      .find(o => o.properties.id === item.id && o.properties.k !== 'lab');
    if (feature) {
      dragged = { n: item, i: feature.properties.i || 0, moved: false };
      map.dragPan.disable();
    }
  });
  addEventListener('pointermove', e => {
    const point = positionIn(e);
    if (lastPoint) {
      if (Math.hypot(point[0] - lastPoint[0], point[1] - lastPoint[1]) < 4) return;
      lastPoint = point;
      const place = map.unproject(point);
      drawing.pts.push([place.lng, place.lat]);
      drawNotes();
    } else if (dragged) {
      const place = map.unproject(point);
      dragged.moved = true;
      dragged.n.c[dragged.i] = [+place.lng.toFixed(6), +place.lat.toFixed(6)];
      drawNotes();
    }
  });
  const release = () => {
    if (lastPoint) {
      lastPoint = null;
      if (drawing.pts.length > 1) finish();
      else drawing.pts = [];
    }
    if (dragged) {
      map.dragPan.enable();
      if (dragged.moved) {
        saveNotes();
        renderTools();
      }
      dragged = null;
    }
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
}
// Returns true when the click belongs to the tools.
function handleToolClick(e) {
  if (drawing.tool) {
    drawClick(e);
    return true;
  }
  const point = e.point,
    feature = map.queryRenderedFeatures(
      [
        [point.x - 6, point.y - 6],
        [point.x + 6, point.y + 6],
      ],
      { layers: ['npt', 'nlab', 'ntext', 'ndot', 'nline'] },
    )[0];
  if (feature) {
    drawing.open = true;
    selectNote(feature.properties.id);
    return true;
  }
  if (drawing.sel) {
    selectNote(null);
  }
  return false;
}
function handleToolKey(e) {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (e.key === 'Escape') {
    if (drawing.tool) useTool('');
    else if (drawing.open) toggleTools(false);
    else return false;
    return true;
  }
  if (!drawing.tool || typing) return false;
  if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
    finish();
    return true;
  }
  if (e.key === 'Backspace' && drawing.pts.length) {
    undoPoint();
    return true;
  }
  return false;
}
