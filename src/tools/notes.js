// What the user drew, turned into map features and map layers.

function notesToFeatures() {
  const features = [],
    addNote = (note, unfinished) => {
      const common = {
          id: note.id,
          col: inkOf(note.col),
          sel: note.id === drawing.sel || unfinished ? 1 : 0,
          t: note.t,
        },
        push = (type, coordinates, extra) =>
          features.push({
            type: 'Feature',
            properties: { ...common, ...extra },
            geometry: { type, coordinates },
          });
      const label = [note.n, note.m && sizeOf(note)].filter(Boolean).join('\n');
      if (note.t === 'point' || note.t === 'text')
        return push('Point', note.c[0], { k: note.t, lab: label || (note.t === 'text' ? '…' : '') });
      if (note.t === 'area' && note.c.length > 2) {
        const { r: path, fill } = ringOf(note.c);
        push('Polygon', [fill || path], { k: 'fill' });
        push('LineString', path, { k: 'line' });
        if (label)
          push(
            'Point',
            [
              path.reduce((s, extra) => s + extra[0], 0) / path.length,
              path.reduce((s, extra) => s + extra[1], 0) / path.length,
            ],
            { k: 'lab', lab: label },
          );
      } else if (note.c.length > 1) {
        const path = greatCircle(note.c);
        push('LineString', path, { k: 'line' });
        if (label)
          push('Point', note.m ? path[path.length - 1] : path[path.length >> 1], { k: 'lab', lab: label });
      }
      if (unfinished || (note.id === drawing.sel && !note.f))
        note.c.forEach((c, i) => push('Point', c, { k: 'dot', i }));
    };
  drawing.list.forEach(note => addNote(note));
  if (drawing.tool && drawing.pts.length) {
    const [shape, isMeasure] = TOOLS[drawing.tool];
    addNote(
      {
        id: 0,
        t: shape,
        m: isMeasure,
        col: drawing.ink,
        c: drawing.cur && drawing.tool !== 'free' ? [...drawing.pts, drawing.cur] : drawing.pts,
      },
      drawing.tool !== 'free',
    );
  }
  return featureCollection(features);
}
const noteLayers = font => {
  const isKind = kind => ['==', ['get', 'k'], kind],
    dark = state.theme === 'dark',
    halo = dark ? '#0b141c' : '#ffffff',
    always = { 'text-field': ['get', 'lab'], 'text-allow-overlap': true, 'text-ignore-placement': true };
  return [
    {
      id: 'nfill',
      type: 'fill',
      source: 'notes',
      filter: isKind('fill'),
      paint: { 'fill-color': ['get', 'col'], 'fill-opacity': ['match', ['get', 'sel'], 1, 0.24, 0.16] },
    },
    {
      id: 'ncase',
      type: 'line',
      source: 'notes',
      filter: isKind('line'),
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': halo, 'line-width': ['match', ['get', 'sel'], 1, 6.5, 5], 'line-opacity': 0.75 },
    },
    {
      id: 'nline',
      type: 'line',
      source: 'notes',
      filter: isKind('line'),
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': ['get', 'col'], 'line-width': ['match', ['get', 'sel'], 1, 3.5, 2.5] },
    },
    {
      id: 'ndot',
      type: 'circle',
      source: 'notes',
      filter: isKind('dot'),
      paint: {
        'circle-radius': 5,
        'circle-color': halo,
        'circle-stroke-width': 2.5,
        'circle-stroke-color': ['get', 'col'],
      },
    },
    {
      id: 'npt',
      type: 'circle',
      source: 'notes',
      filter: isKind('point'),
      paint: {
        'circle-radius': ['match', ['get', 'sel'], 1, 9, 7],
        'circle-color': ['get', 'col'],
        'circle-stroke-width': 2.5,
        'circle-stroke-color': halo,
      },
    },
    {
      id: 'nlab',
      type: 'symbol',
      source: 'notes',
      filter: ['in', ['get', 'k'], ['literal', ['lab', 'point']]],
      layout: {
        ...always,
        'text-font': font,
        'text-size': 13,
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
        'text-radial-offset': 0.9,
        'text-justify': 'auto',
      },
      paint: { 'text-color': cssVariable('text'), 'text-halo-color': halo, 'text-halo-width': 2 },
    },
    {
      id: 'ntext',
      type: 'symbol',
      source: 'notes',
      filter: isKind('text'),
      layout: { ...always, 'text-font': font, 'text-size': ['match', ['get', 'sel'], 1, 18, 16] },
      paint: { 'text-color': ['get', 'col'], 'text-halo-color': halo, 'text-halo-width': 2 },
    },
  ];
};
const drawNotes = () => {
  if (map && styleReady) map.getSource('notes')?.setData(notesToFeatures());
};
const saveNotes = () => {
  store.set('notes', drawing.list);
  drawNotes();
};
const selectNote = id => {
  drawing.sel = id;
  drawNotes();
  renderTools();
};
