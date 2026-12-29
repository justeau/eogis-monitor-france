// The search window: communes, departments, topics, layers and places.

let results = [],
  activeResult = 0;
const SEARCH_NAMES = communes.n.map(simplify);
function doSearch() {
  const typed = $('#q').value.trim(),
    text = simplify(typed),
    list = $('#res'),
    out = [];
  results = [];
  activeResult = 0;
  const isPostcode = /^\d{4,5}$/.test(typed);
  const addGroup = (n, l, f) => {
    if (l.length) {
      out.push(h('h2', null, n));
      l.forEach(x => {
        const [b, go] = f(x),
          i = results.length;
        results.push(go);
        b.setAttribute('role', 'option');
        b.addEventListener('click', () => {
          $('#search').close();
          go();
        });
        b.addEventListener('pointermove', () => {
          if (activeResult !== i) {
            activeResult = i;
            markActive();
          }
        });
        out.push(b);
      });
    }
  };
  const communeResult = i => [
    h(
      'button',
      null,
      h(
        'span',
        null,
        communes.n[i],
        h('br'),
        h('small', null, DEPARTMENTS[communes.d[i]]?.nom || communes.d[i]),
      ),
      h('small', null, communes.pop[i] != null ? num(communes.pop[i]) + ' hab.' : ''),
    ),
    () => openCommune(i),
  ];
  if (text.length < 2) {
    addGroup(
      'Vues récemment',
      state.recent.map(c => communeIndex.get(c)),
      communeResult,
    );
    return (
      list.replaceChildren(
        ...(out.length
          ? out
          : [
              h(
                'p',
                { class: 'empty' },
                'Tapez le nom d’une commune, un code postal, un département, une gare ou une couche.',
              ),
            ]),
      ),
      markActive()
    );
  }
  const patterns = text.split(/ +/).map(w => new RegExp('(^| )' + w.replace(/[^\w]/g, '.'))),
    word = { test: s => patterns.every(w => w.test(s)) },
    found = [];
  // 0: exact name. 1: starts with the text, or matches the code. 2: each word starts one of its words. 9: no match.
  const rank = i => {
    if (isPostcode)
      return communes.cp[i].split(' ').some(p => p.startsWith(typed)) || communes.c[i] === typed ? 1 : 9;
    const name = SEARCH_NAMES[i];
    if (name === text) return 0;
    if (name.startsWith(text)) return 1;
    return word.test(name) ? 2 : 9;
  };
  for (const i of ALL_COMMUNES) {
    const s = rank(i);
    if (s < 9) found.push([s, i]);
  }
  found.sort((a, b) => a[0] - b[0] || (communes.pop[b[1]] || 0) - (communes.pop[a[1]] || 0));
  addGroup(
    'Communes',
    found.slice(0, 8).map(x => x[1]),
    communeResult,
  );
  addGroup(
    'Départements',
    Object.values(DEPARTMENTS)
      .filter(d => simplify(d.nom).startsWith(text) || d.code.toLowerCase() === text)
      .slice(0, 4),
    d => [h('button', null, d.nom, h('small', null, d.code)), () => goToDepartment(d.code)],
  );
  addGroup(
    'Thèmes et couches',
    [
      ...Object.entries(TOPICS)
        .filter(([, d]) => simplify(d.t || d.n).includes(text))
        .map(([k, d]) => [d.t || d.n, 'Thème', () => openTopic(k)]),
      ...Object.entries(LAYERS)
        .filter(([, l]) => simplify(l.n).includes(text))
        .map(([k, l]) => {
          const d = Object.keys(TOPICS).find(
            x => x !== 'overview' && (TOPICS[x].on.includes(k) || TOPICS[x].more.includes(k)),
          );
          return [
            l.n,
            TOPICS[d].n,
            () => {
              if (!state.layers[d][k]) {
                state.topic = d;
                toggleLayer(k);
              } else openTopic(d);
            },
          ];
        }),
    ].slice(0, 6),
    x => [h('button', null, x[0], h('small', null, x[1])), x[2]],
  );
  addGroup(
    'Lieux',
    [...PLACES.station, ...PLACES.airport, ...PLACES.nuclear]
      .filter(p => simplify(p.nm).includes(text) || p.iata?.toLowerCase() === text)
      .slice(0, 6),
    p => [h('button', null, icon(p.k), h('span', null, p.nm)), () => openPlace(p)],
  );
  list.replaceChildren(
    ...(out.length ? out : [h('p', { class: 'empty' }, `Rien trouvé pour « ${typed} ».`)]),
  );
  markActive();
}
const markActive = () =>
  $('#res')
    .querySelectorAll('button')
    .forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === activeResult));
      if (i === activeResult) b.scrollIntoView({ block: 'nearest' });
    });
const openSearch = () => {
  if ($('#search').open) return;
  $('#q').value = '';
  $('#search').showModal();
  doSearch();
};
