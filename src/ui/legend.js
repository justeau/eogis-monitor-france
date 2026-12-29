// Legend: only what is coloured on the map right now.

function legendItems() {
  const out = [],
    addSection = (n, u, ...b) =>
      out.push(h('section', null, h('h3', null, n, u && h('small', null, u)), ...b)),
    shade = colouredLayer(),
    colourKeys = l =>
      h(
        'div',
        { class: 'keys' },
        l.map(([c, n]) => h('span', null, h('i', { style: 'background:' + c }), n)),
      ),
    steps = (c, tk) => [
      h(
        'i',
        { class: 'ramp seg' },
        c.map(x => h('b', { style: 'background:' + x })),
      ),
      h(
        'div',
        { class: 'tks' },
        tk.map((v, i) =>
          h('span', { style: `left:${((i + 1) / c.length) * 100}%;transform:translateX(-50%)` }, v),
        ),
      ),
    ];
  if (INDICATORS[shade])
    addSection(
      INDICATORS[shade].n,
      INDICATORS[shade].u,
      steps(
        indicatorColours(shade),
        INDICATORS[shade].br.map(v => num(v, v % 1 ? 1 : 0)),
      ),
      h(
        'p',
        { class: 'ends' },
        (map?.getZoom() || 5) < COMMUNE_ZOOM
          ? 'Par département. Zoomez pour les communes.'
          : 'Par commune. Sans couleur : non publié.',
      ),
    );
  if (shade === 'regionPower')
    addSection(
      'Production régionale',
      '% de la consommation',
      steps(powerColours(), POWER_STEPS),
      h('p', { class: 'ends' }, 'Sans couleur : non publié pour le moment.'),
    );
  if (shade === 'drought')
    addSection(
      'Restrictions d’eau',
      'maximum du département',
      (map?.getZoom() || 5) >= 9.5
        ? h('p', { class: 'ends' }, 'Non affichées de près : voir la fiche de la commune.')
        : colourKeys(
            Object.values(DROUGHT_LEVELS)
              .slice(1)
              .map(layer => [layer[1], layer[0]]),
          ),
    );
  if (shade === 'warnings') {
    const v = GET.warnings().v;
    addSection(
      'Vigilance météo',
      '',
      v?.old
        ? h('p', { class: 'ends' }, 'Données périmées, non affichées')
        : colourKeys([1, 2, 3, 4].map(i => [WARN_COLOURS[i], WARN_NAMES[i]])),
    );
  }
  if (shows('fuel') && fuelScale()) {
    const s = fuelScale();
    addSection(
      'Gazole',
      '€ par litre',
      colourKeys([
        [FUEL_COLOURS[0], 'moins de ' + num(s[0], 3)],
        [FUEL_COLOURS[1], 'entre les deux'],
        [FUEL_COLOURS[2], 'plus de ' + num(s[1], 3)],
      ]),
    );
  }
  if (shows('quake'))
    addSection(
      'Séismes',
      '',
      h('p', { class: 'ends' }, 'Plus le cercle est grand, plus la magnitude est forte.'),
    );
  for (const layer in LAYERS)
    if (LAYERS[layer].ras && shows(layer) && !(LAYERS[layer].z > (map?.getZoom() || 5))) {
      if (LAYERS[layer].leg) addSection(LAYERS[layer].n, '', colourKeys(LAYERS[layer].leg));
      else if (LAYERS[layer].img)
        addSection(
          LAYERS[layer].n,
          '',
          h('img', {
            src: LAYERS[layer].img,
            alt: 'Légende : ' + LAYERS[layer].n,
            onerror: e => e.target.replaceWith(h('p', { class: 'ends' }, 'Légende indisponible')),
          }),
        );
    }
  if (
    state.era != null &&
    out.length &&
    (shade || Object.keys(LAYERS).some(layer => LAYERS[layer].ras && shows(layer)))
  )
    out.unshift(
      h(
        'section',
        null,
        h(
          'p',
          { class: 'ends' },
          'Les couleurs sont sous l’image ancienne : baissez « Fondu » pour les revoir.',
        ),
      ),
    );
  return out;
}
let legendKey = '';
function renderLegend() {
  const box = $('#legend'),
    sections = legendItems();
  box.hidden = !sections.length;
  if (!sections.length) {
    legendKey = '';
    return;
  }
  const key = sections.map(n => n.outerHTML).join('') + state.legendOpen;
  if (key === legendKey) return;
  legendKey = key;
  const hadFocus = box.contains(document.activeElement);
  box.replaceChildren(
    h(
      'button',
      {
        'aria-expanded': String(!!state.legendOpen),
        onclick: () => {
          state.legendOpen = !state.legendOpen;
          savePrefs();
          renderLegend();
        },
      },
      'Légende',
      h(
        'svg',
        { viewBox: '0 0 20 20', 'aria-hidden': 'true' },
        h('path', { d: state.legendOpen ? 'M5 8l5 5 5-5' : 'M5 12l5-5 5 5' }),
      ),
    ),
    state.legendOpen ? h('div', { class: 'lgb' }, sections) : '',
  );
  if (hadFocus) box.querySelector('button').focus();
}
