// The card of the map tools: buttons, colours and the list of drawn items.

function renderTools() {
  const box = $('#toolPop'),
    button = $('#toolBtn');
  box.hidden = !drawing.open || !!drawing.tool;
  button.setAttribute('aria-expanded', String(drawing.open));
  button.classList.toggle('on', drawing.open || !!drawing.tool);
  if (box.hidden) return;
  const focusedNote = document.activeElement?.dataset?.n,
    scroll = box.scrollTop,
    toolButton = k =>
      h(
        'button',
        { 'aria-pressed': String(drawing.tool === k), onclick: () => useTool(k) },
        h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: TOOL_ICONS[k] })),
        toolText('names')[k],
      );
  const selected = drawing.list.find(item => item.id === drawing.sel),
    currentInk = selected ? selected.col : drawing.ink;
  box.replaceChildren(
    h('h2', null, toolText('measure')),
    h('div', { class: 'tls' }, toolButton('dist'), toolButton('surf')),
    h('h2', null, toolText('annotate')),
    h('div', { class: 'tls' }, ['point', 'text', 'line', 'area', 'free'].map(toolButton)),
    h(
      'div',
      { class: 'ink' },
      h('span', null, selected ? toolText('inkSel') : toolText('ink')),
      INKS.map((colour, i) =>
        h('button', {
          style: `--s:${inkOf(colour)}`,
          'aria-pressed': String(currentInk === colour),
          'aria-label': toolText('inks')[i],
          title: toolText('inks')[i],
          onclick: () => {
            drawing.ink = colour;
            if (selected) {
              selected.col = colour;
              saveNotes();
            }
            drawNotes();
            renderTools();
          },
        }),
      ),
    ),
    drawing.list.length
      ? h(
          'div',
          { class: 'nl' },
          h('h2', null, toolText('list')),
          drawing.list.map(item => {
            const input = h('input', {
              type: 'text',
              'data-n': item.id,
              placeholder: item.m
                ? toolText('names')[item.t === 'area' ? 'surf' : 'dist']
                : toolText('names')[item.f ? 'free' : item.t],
              'aria-label': toolText('name'),
              maxlength: 80,
              onfocus: () => {
                if (drawing.sel !== item.id) selectNote(item.id);
              },
              oninput: e => {
                item.n = e.target.value;
                saveNotes();
              },
              onkeydown: e => {
                if (e.key === 'Enter') e.target.blur();
              },
            });
            input.value = item.n;
            return h(
              'div',
              { class: 'nr' + (item.id === drawing.sel ? ' on' : '') },
              h('button', {
                class: 'dotb',
                style: `--s:${inkOf(item.col)}`,
                'aria-label': toolText('go'),
                title: toolText('go'),
                onclick: () => {
                  selectNote(item.id);
                  showNote(item);
                },
              }),
              input,
              h('small', null, sizeOf(item)),
              h(
                'button',
                {
                  class: 'x',
                  'aria-label': toolText('del'),
                  title: toolText('del'),
                  onclick: () => {
                    drawing.list = drawing.list.filter(o => o !== item);
                    if (drawing.sel === item.id) drawing.sel = null;
                    saveNotes();
                    renderTools();
                  },
                },
                '×',
              ),
            );
          }),
        )
      : h('p', { class: 'note' }, toolText('empty')),
    h(
      'div',
      { class: 'nf' },
      drawing.list.length > 0 && h('button', { onclick: exportNotes }, toolText('export')),
      h('button', { onclick: () => $('#noteFile').click() }, toolText('import')),
      drawing.list.length > 0 &&
        h(
          'button',
          {
            class: drawing.wipe ? 'warn' : '',
            onclick: () => {
              if (!drawing.wipe) {
                drawing.wipe = true;
                return renderTools();
              }
              drawing.wipe = false;
              drawing.list = [];
              drawing.sel = null;
              saveNotes();
              renderTools();
            },
          },
          drawing.wipe ? toolText('sure') : toolText('clear'),
        ),
    ),
    drawing.msg && h('p', { class: 'note', role: 'status' }, drawing.msg),
  );
  box.append(h('div', { class: 'nl ov' }, ['grat', 'info'].map(displaySwitch)));
  box.scrollTop = scroll;
  if (focusedNote) box.querySelector(`[data-n="${focusedNote}"]`)?.focus();
}
function showNote(item) {
  const path = greatCircle(item.c);
  if (item.c.length < 2) return flyTo(...item.c[0], Math.max(map?.getZoom() || 0, 4));
  const xs = path.map(q => q[0]),
    ys = path.map(q => q[1]);
  map?.fitBounds(
    [
      [Math.min(...xs), Math.min(...ys)],
      [Math.max(...xs), Math.max(...ys)],
    ],
    { padding: 90, maxZoom: 13, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200 },
  );
}
function toggleTools(v = !drawing.open) {
  drawing.open = v;
  drawing.msg = '';
  drawing.wipe = false;
  if (!v) {
    drawing.sel = null;
    if (drawing.tool) useTool('');
    drawNotes();
  }
  renderTools();
}
