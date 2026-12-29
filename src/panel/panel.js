// The panel on the right, with its two tabs: France and the commune.

function renderPanel() {
  const panel = $('#panel'),
    key = [state.topic, state.tab, state.commune, state.place?.id].join(),
    scroll = panel._key === key ? $('.body')?.scrollTop || 0 : 0,
    focused = panel.contains(document.activeElement) && document.activeElement.dataset.f,
    topic = TOPICS[state.topic];
  panel._key = key;
  const toNodes = l => [l].flat(9).filter(Boolean);
  if (state.place)
    panel.replaceChildren(
      h(
        'div',
        { class: 'dh' },
        h(
          'button',
          { class: 'back', onclick: closePlace },
          h('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, h('path', { d: 'M12 4 6 10l6 6' })),
          'Retour',
        ),
        h('h2', null, state.place.nm),
        h('p', null, placeSubtitle(state.place)),
      ),
      h('div', { class: 'body ctry' }, toNodes(placeBody(state.place))),
    );
  else {
    const commune = state.commune,
      tabButton = (k, n) =>
        h(
          'button',
          {
            role: 'tab',
            'data-f': 't' + k,
            'aria-selected': String(state.tab === k),
            onclick: () => {
              state.tab = k;
              state.showAll = 0;
              savePrefs();
              renderPanel();
            },
          },
          n,
        ),
      isCommune = state.tab === 'com';
    const head =
      isCommune && commune != null
        ? h(
            'div',
            { class: 'place' },
            h('h2', null, communes.n[commune]),
            h(
              'p',
              null,
              [DEPARTMENTS[communes.d[commune]]?.nom, DEPARTMENTS[communes.d[commune]]?.regn]
                .filter((v, n, l) => v && l.indexOf(v) === n)
                .join(', '),
            ),
            h(
              'p',
              null,
              `${communes.pop[commune] != null ? num(communes.pop[commune]) + ' habitants, ' : ''}${communes.cp[commune].split(' ').slice(0, 2).join(', ')}${communes.cp[commune].split(' ').length > 2 ? '…' : ''}, code INSEE ${communes.c[commune]}`,
            ),
          )
        : h('div', { class: 'place' }, h('h2', null, topic.t || topic.n));
    const body = !isCommune
      ? FRANCE[state.topic]()
      : commune == null
        ? [
            note('Cherchez votre commune, ou zoomez et cliquez dessus.'),
            h(
              'div',
              { class: 'acts' },
              h('button', { class: 'btn p', onclick: openSearch }, 'Chercher une commune'),
            ),
            state.recent.length > 0 &&
              section('Vues récemment', null, state.recent.map(c => communeIndex.get(c)).map(communeRow)),
          ]
        : [
            COMMUNE[state.topic](commune),
            h(
              'div',
              { class: 'acts', style: 'margin-top:26px' },
              h(
                'button',
                {
                  class: 'btn',
                  onclick: () => {
                    state.fitWhenReady = communes.c[commune];
                    drawMap();
                  },
                },
                'Recentrer la carte',
              ),
              h('button', { class: 'btn', onclick: closeCommune }, 'Quitter la commune'),
            ),
          ];
    panel.replaceChildren(
      h(
        'div',
        { class: 'tabs', role: 'tablist' },
        tabButton('fr', 'France'),
        tabButton('com', commune != null ? communes.n[commune] : 'Ma commune'),
      ),
      head,
      h(
        'div',
        { class: 'body', role: 'tabpanel', style: 'padding-top:0' },
        isCommune &&
          commune != null &&
          h('p', { class: 'day', style: 'margin-top:8px;font-weight:700' }, topic.t || topic.n),
        toNodes(body),
      ),
    );
  }
  $('.body').scrollTop = scroll;
  if (focused) panel.querySelector(`[data-f="${focused}"]`)?.focus({ preventScroll: true });
}
const communeRow = i =>
  h(
    'button',
    { class: 'ln', style: 'width:100%', onclick: () => openCommune(i) },
    h('span', null, communes.n[i], h('small', null, DEPARTMENTS[communes.d[i]]?.nom || communes.d[i])),
    h('b', null, communes.pop[i] != null ? num(communes.pop[i]) : ''),
  );
