// The card on the left: topics, map backgrounds, layers and display switches.

const EYE =
    'M10 4.500c4 0 7 2.900 8.500 5.500-1.500 2.600-4.500 5.500-8.500 5.500S3 12.600 1.500 10C3 7.400 6 4.500 10 4.500z',
  PUPIL = 'M10 7.300a2.700 2.700 0 1 1 0 5.400 2.700 2.700 0 0 1 0-5.400z';
const eye = on =>
  h(
    'svg',
    { class: 'ic eye', viewBox: '0 0 20 20', 'aria-hidden': 'true' },
    h('path', { d: EYE }),
    h('path', { d: on ? PUPIL : 'M3.500 16.500l13-13', class: on ? 'pu' : '' }),
  );
const displaySwitch = k =>
  h(
    'button',
    {
      class: 'lay',
      'data-f': 'o' + k,
      'aria-pressed': String(!!state.display[k]),
      onclick: () => {
        state.display[k] = state.display[k] ? 0 : 1;
        savePrefs();
        renderSide();
        renderAppearance();
        renderTools();
        if (!map || !styleReady) return;
        if (k === 'info') renderScale();
        else if (k === 'grat') {
          for (const l of ['grat', 'gratl'])
            map.setLayoutProperty(l, 'visibility', state.display.grat ? 'visible' : 'none');
          drawGrid();
        } else drawMap();
      },
    },
    t(k),
    h('i', { class: 'sw' }),
  );
const backgroundButtons = () =>
  h(
    'div',
    { class: 'chips' },
    Object.keys(BACKGROUNDS).map(k =>
      h(
        'button',
        {
          'data-f': 'b' + k,
          'aria-pressed': String(state.background === k),
          onclick: () => {
            state.background = k;
            savePrefs();
            credits();
            renderSide();
            renderAppearance();
            drawMap();
          },
        },
        BACKGROUNDS[k],
      ),
    ),
  );
const territoryButtons = () =>
  h(
    'div',
    { class: 'goto' },
    TERRITORIES.map(([n, b]) =>
      h('button', { onclick: () => fitTo(b, b[3] > 50 ? franceMargins() : 30) }, n),
    ),
  );
function renderSide() {
  const topic = TOPICS[state.topic],
    zoom = map?.getZoom() || 5,
    focused = $('#side').contains(document.activeElement) && document.activeElement.dataset.f,
    scroll = $('#side').scrollTop;
  $('#doms').replaceChildren(
    ...Object.entries(TOPICS).map(([k, v]) =>
      h(
        'button',
        { 'data-f': 'd' + k, 'aria-pressed': String(state.topic === k), onclick: () => openTopic(k) },
        v.n,
      ),
    ),
  );
  if (innerWidth <= 820) {
    const b = $('#doms [aria-pressed=true]'),
      box = $('#side');
    box.scrollLeft += b.getBoundingClientRect().left - box.getBoundingClientRect().left - 12;
  }
  const row = k => {
    const layer = LAYERS[k],
      on = shows(k),
      isTooFar = on && layer.z > zoom;
    if (layer.ras)
      return h(
        'div',
        { class: 'img' },
        h(
          'button',
          {
            class: 'lay',
            'data-f': 'l' + k,
            'aria-pressed': String(on),
            title: layer.n,
            onclick: () => toggleLayer(k),
          },
          eye(on),
          h('span', null, layer.n),
          isTooFar && h('em', null, 'zoomez'),
        ),
        on &&
          !isTooFar &&
          h(
            'button',
            {
              class: 'half',
              'data-f': 'h' + k,
              'aria-pressed': String(!!state.half[k]),
              'aria-label': layer.n + ' : demi-transparence',
              title: 'Demi-transparence',
              onclick: () => {
                state.half[k] = state.half[k] ? 0 : 1;
                savePrefs();
                renderSide();
                drawMap();
              },
            },
            state.half[k] ? '50 %' : '100 %',
          ),
      );
    const needsCommune = layer.com && state.commune == null,
      count = on && layer.pt && !needsCommune ? placesOf(k).length : null;
    return h(
      'button',
      {
        class: 'lay',
        'data-f': 'l' + k,
        disabled: needsCommune,
        'aria-pressed': String(on && !needsCommune),
        title: needsCommune ? 'Choisissez d’abord une commune' : layer.n,
        onclick: () => toggleLayer(k),
      },
      icon(k),
      h('span', null, layer.n),
      needsCommune ? h('em', null, 'commune') : count != null && h('b', null, num(count)),
    );
  };
  const keys =
    state.topic === 'view'
      ? Object.keys(LAYERS).filter(k => state.layers.view[k])
      : [...topic.on, ...topic.more];
  $('#layers').replaceChildren(
    h('h2', null, 'Fond de carte'),
    backgroundButtons(),
    h('h2', null, 'Couches'),
    ...(keys.length
      ? keys.map(row)
      : [
          h(
            'p',
            { class: 'note', style: 'padding:2px 8px 8px' },
            'Choisissez des couches dans le panneau de droite.',
          ),
        ]),
    h('h2', null, 'Affichage'),
    displaySwitch('labels'),
    displaySwitch('mask'),
    h('h2', null, 'Aller à'),
    territoryButtons(),
  );
  $('#side').scrollTop = scroll;
  if (focused) $('#side').querySelector(`[data-f="${focused}"]`)?.focus({ preventScroll: true });
  renderLegend();
}
