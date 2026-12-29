// Theme and main colour, the opening of the two top windows, and the credits of the map.

const luminance = c => {
    const [r, g, b] = toRgb(c)
      .map(v => v / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  },
  // As defined by the web accessibility rules: 4.5 is the minimum for text.
  contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
function readable(colour, background, target) {
  for (let i = 0; i < 50 && contrast(colour, background) < 4.6; i++) colour = blend(colour, target, 0.06);
  return colour;
} // keep the chosen colour readable
function applyAccent() {
  const style = document.documentElement.style;
  if (!state.accent) {
    style.removeProperty('--accent');
    style.removeProperty('--on-accent');
    return;
  }
  const colour =
    state.theme === 'dark'
      ? readable(state.accent, '#1e2f3d', '#ffffff')
      : readable(state.accent, '#eef3f6', '#000000');
  style.setProperty('--accent', colour);
  style.setProperty(
    '--on-accent',
    contrast(colour, '#ffffff') >= contrast(colour, '#0b141c') ? '#ffffff' : '#0b141c',
  );
}
function restyle() {
  savePrefs();
  document.documentElement.dataset.theme = state.theme;
  applyAccent();
  renderTools();
  legendKey = '';
  if (map) {
    styleReady = false;
    map.setStyle(buildStyle(), { diff: false });
  }
  render();
  renderAppearance();
}
function renderAppearance() {
  const box = $('#lookPop');
  if (box.hidden) return;
  const isCustom = state.accent && !COLOURS.some(c => c[1] === state.accent),
    focused = box.contains(document.activeElement) && document.activeElement.dataset.f,
    input = h('input', {
      type: 'color',
      id: 'own',
      'data-f': 'own',
      oninput: e => {
        state.accent = e.target.value;
        applyAccent();
      },
      onchange: e => {
        state.accent = e.target.value;
        restyle();
      },
    });
  input.value = state.accent || '#a8176f';
  box.replaceChildren(
    h('h2', null, 'Thème'),
    h(
      'div',
      { class: 'chips' },
      [
        ['light', 'Clair'],
        ['dark', 'Sombre'],
      ].map(([k, n]) =>
        h(
          'button',
          {
            'data-f': k,
            'aria-pressed': String(state.theme === k),
            onclick: () => {
              state.theme = k;
              restyle();
            },
          },
          n,
        ),
      ),
    ),
    h('h2', null, 'Couleur principale'),
    h(
      'div',
      { class: 'sws' },
      COLOURS.map(([n, c]) =>
        h('button', {
          'data-f': n,
          'aria-label': n,
          title: n,
          'aria-pressed': String(state.accent === c),
          style: `--s:${c || '#a8176f'}`,
          onclick: () => {
            state.accent = c;
            restyle();
          },
        }),
      ),
    ),
    h('label', { class: 'own' + (isCustom ? ' on' : ''), for: 'own' }, input, 'Autre couleur'),
    h('p', { class: 'note' }, 'La teinte est ajustée au besoin pour rester lisible.'),
    h(
      'div',
      { class: 'mob' },
      h('h2', null, 'Fond de carte'),
      backgroundButtons(),
      h('h2', null, 'Couches'),
      state.topic === 'view'
        ? note('À choisir dans « Ma vue ».')
        : [...TOPICS[state.topic].on, ...TOPICS[state.topic].more]
            .filter(k => !(LAYERS[k].com && state.commune == null))
            .map(k =>
              h(
                'button',
                {
                  class: 'lay',
                  'data-f': 'm' + k,
                  'aria-pressed': String(shows(k)),
                  onclick: () => {
                    toggleLayer(k);
                    renderAppearance();
                  },
                },
                h('span', null, LAYERS[k].n),
                h('i', { class: 'sw' }),
              ),
            ),
      h('h2', null, 'Aller à'),
      territoryButtons(),
    ),
  );
  if (focused) box.querySelector(`[data-f="${focused}"]`)?.focus();
}
function toggleAppearance(v = $('#lookPop').hidden) {
  $('#lookPop').hidden = !v;
  $('#themeBtn').setAttribute('aria-expanded', String(v));
  renderAppearance();
}
function toggleSources(v = $('#srcPop').hidden) {
  $('#srcPop').hidden = !v;
  $('#srcBtn').setAttribute('aria-expanded', String(v));
  renderSources();
}
function credits() {
  const pic = state.background || state.era != null;
  $('#credits').classList.toggle('on', !!pic);
  $('#credits').replaceChildren(
    externalLink('https://www.openstreetmap.org/copyright', '© OpenStreetMap'),
    ', ',
    externalLink('https://openfreemap.org', 'OpenFreeMap'),
    ', © OpenMapTiles, ',
    externalLink('https://www.data.gouv.fr', 'data.gouv.fr'),
    ', INSEE',
    ...(pic || Object.keys(LAYERS).some(k => LAYERS[k].src === 'ign' && shows(k))
      ? [', ', externalLink('https://geoservices.ign.fr', '© IGN'), state.era === 0 ? ', BnF' : '']
      : []),
  );
}
