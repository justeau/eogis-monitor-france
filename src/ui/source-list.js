// The Sources button and its window.

// Colour of the dot and text for one source
function sourceState(q) {
  if (q.busy) return ['', 'Chargement'];
  if (q.s === 'in') return ['ok', 'Intégré'];
  if (q.s === 'ok') return ['ok', 'À jour, ' + formatTime(q.at)];
  return q.s === 'err' ? ['err', 'Sans réponse'] : ['', 'Pas encore utilisé'];
}
function renderSources() {
  const all = Object.values(sourceStatus),
    loading = all.some(s => s.busy),
    failed = all.filter(s => s.s === 'err').length;
  $('#srcBtn .dot').className = 'dot ' + (loading ? '' : failed ? 'warn' : 'ok');
  $('#srcBtn').title = loading
    ? 'Chargement des sources'
    : failed
      ? plural(failed, 'source') + ' sans réponse'
      : 'Sources à jour';
  const box = $('#srcPop');
  if (box.hidden) return;
  const scroll = box.scrollTop;
  box.replaceChildren(
    h('h2', null, 'Sources'),
    h(
      'p',
      null,
      'Votre navigateur interroge directement ces services ouverts, sans compte ni clé. Ils ne sont contactés que lorsqu’un thème en a besoin.',
    ),
    h(
      'div',
      { class: 'acts', style: 'margin:0 0 14px' },
      h(
        'button',
        {
          class: 'btn p',
          onclick: () => {
            retryFailed();
            for (const e of Object.values(requests)) if (e.s === 'ok') e.at = 0;
            render();
          },
        },
        'Actualiser',
      ),
    ),
    ...Object.entries(SOURCES).map(([k, s]) => {
      const [colour, text] = sourceState(sourceStatus[k]);
      return h(
        'div',
        { class: 'src' },
        h('i', { class: 'dot ' + colour }),
        h('span', null, externalLink(s[1], s[0]), h('br'), h('small', null, `${capitalise(s[3])}. ${s[2]}`)),
        h('small', null, text),
      );
    }),
    h('p', null, 'Lignes électriques : © contributeurs OpenStreetMap, ODbL. Contours : data.gouv.fr et IGN.'),
  );
  box.scrollTop = scroll;
}
