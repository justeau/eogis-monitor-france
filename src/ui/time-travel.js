// Time travel: the same place through eleven eras, with a play button.

let timer;
const stopEra = () => {
  clearInterval(timer);
  state.playing = 0;
};
function setEra(n, auto) {
  if (!auto) stopEra();
  state.era = state.era === n && !auto ? null : n;
  renderEra();
  drawMap();
  renderLegend();
  credits();
  if (state.era != null && map && map.getZoom() < 6)
    map.easeTo({ zoom: 6.2, duration: reducedMotion() ? 0 : 700 });
}
function playEra() {
  if (state.playing) {
    stopEra();
    return renderEra();
  }
  state.playing = 1;
  let n = state.era == null || state.era === ERAS.length - 1 ? 0 : state.era;
  setEra(n, 1);
  timer = setInterval(() => {
    n++;
    if (n >= ERAS.length) {
      stopEra();
      return renderEra();
    }
    setEra(n, 1);
  }, 3500);
}
function renderEra() {
  const era = ERAS[state.era],
    focused = $('#time').contains(document.activeElement) && document.activeElement.dataset.f,
    scroll = $('.eras')?.scrollLeft || 0,
    input = h('input', {
      type: 'range',
      min: 10,
      max: 100,
      step: 5,
      'data-f': 'fade',
      'aria-label': 'Intensité de l’image ancienne',
      oninput: v => {
        state.fade = +v.target.value;
        if (map && styleReady) drawImages();
      },
    });
  input.value = state.fade;
  $('#time').replaceChildren(
    h(
      'button',
      {
        class: 'play',
        'data-f': 'play',
        'aria-label': state.playing ? 'Arrêter le défilement' : 'Faire défiler les époques',
        title: state.playing ? 'Arrêter' : 'Faire défiler les époques',
        onclick: playEra,
      },
      h(
        'svg',
        { viewBox: '0 0 20 20', 'aria-hidden': 'true' },
        h('path', {
          d: state.playing ? 'M5 4h3.500v12H5zM11.500 4H15v12h-3.500z' : 'M6 3.500 16.500 10 6 16.500z',
        }),
      ),
    ),
    h(
      'div',
      { class: 'era' },
      h(
        'div',
        { class: 'erah' },
        h('b', null, era ? era[1] : 'Remonter le temps'),
        h('span', null, era ? era[2] : 'Choisissez une époque pour voir le même endroit autrefois'),
        era && h('label', null, 'Fondu', input),
        era &&
          h(
            'button',
            {
              class: 'link',
              'data-f': 'eraoff',
              onclick: () => {
                stopEra();
                state.era = null;
                renderEra();
                drawMap();
                credits();
              },
            },
            'Revenir à la carte',
          ),
      ),
      h(
        'div',
        { class: 'eras', role: 'group', 'aria-label': 'Époques' },
        ERAS.map((q, i) =>
          h(
            'button',
            {
              'data-f': 'e' + i,
              'aria-pressed': String(state.era === i),
              title: q[1] + ', ' + q[2],
              onclick: () => setEra(i),
            },
            q[0],
          ),
        ),
      ),
    ),
  );
  $('.eras').scrollLeft = scroll;
  if (state.era != null) {
    const b = $('.eras [aria-pressed=true]'),
      box = $('.eras');
    if (b.offsetLeft < box.scrollLeft || b.offsetLeft + b.offsetWidth > box.scrollLeft + box.clientWidth)
      box.scrollLeft = b.offsetLeft - box.clientWidth / 2;
  }
  if (focused) $('#time').querySelector(`[data-f="${focused}"]`)?.focus({ preventScroll: true });
}
