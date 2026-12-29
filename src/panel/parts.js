// Pieces shared by the pages of the panel: lines, bars, curves, comparison table, lists of places.

const section = (title, note, ...kids) =>
  h('section', { class: 'sec' }, h('h2', null, title), note && h('p', { class: 'note' }, note), ...kids);
const infoRow = (label, value, detail, url) =>
  h(
    'div',
    { class: 'ln' },
    h('span', null, url ? externalLink(url, label) : label, detail && h('small', null, detail)),
    value != null && h('b', null, value),
  );
const note = s => h('p', { class: 'note', style: 'margin-top:8px' }, s);
// Waiting, failure and empty answer each have their own text.
const whenLoaded = (entry, draw, emptyText) =>
  entry.v !== undefined && entry.v !== null
    ? draw(entry.v)
    : entry.s === 'ok'
      ? h('p', { class: 'note' }, emptyText || 'Aucune donnée pour ce lieu.')
      : entry.s === 'err'
        ? h(
            'p',
            { class: 'note' },
            'La source ne répond pas pour le moment. ',
            h(
              'button',
              {
                class: 'link',
                onclick: () => {
                  entry.tried = entry.n = 0;
                  renderPanel(true);
                },
              },
              'Réessayer',
            ),
          )
        : h('p', { class: 'note' }, 'Chargement…');
const bars = (rows, unit, max) => {
  const longest = max || Math.max(...rows.map(r => r[1]), 1e-9);
  return h(
    'div',
    { class: 'bars wide' },
    rows.map(r =>
      h(
        'div',
        null,
        h('span', { title: r[0] }, r[0]),
        h(
          'i',
          null,
          h('b', { style: `width:${(r[1] / longest) * 100}%;background:${r[3] || 'var(--accent)'}` }),
        ),
        h('em', null, r[2] || num(r[1], unit === ' %' ? 1 : 0) + unit),
      ),
    ),
  );
};
const figureCard = (title, value, detail, onclick) =>
  h(
    onclick ? 'button' : 'div',
    { onclick: onclick },
    h('small', null, title),
    h('b', null, value),
    h('small', null, detail),
  );
const valueOrWait = (entry, draw) => (entry.v ? draw(entry.v) : entry.s === 'err' ? '–' : '…');
const shareBar = rows => {
  const sum = rows.reduce((n, r) => n + r[1], 0) || 1;
  return [
    h(
      'div',
      { class: 'mixb' },
      rows.map(r =>
        h('i', {
          style: `flex:${r[1] / sum};background:${r[2]}`,
          title: `${r[0]} : ${num((r[1] / sum) * 100, 1)} %`,
        }),
      ),
    ),
    h(
      'div',
      { class: 'mixl' },
      rows.map(r =>
        h(
          'span',
          null,
          h('i', { style: 'background:' + r[2] }),
          r[0],
          h('b', null, r[3] || num((r[1] / sum) * 100, 0) + ' %'),
        ),
      ),
    ),
  ];
};
function curve(points, unit, digits = 0, colour) {
  // pts: [time, value]
  const values = points.map(p => p[1]),
    lowest = Math.min(...values),
    highest = Math.max(...values),
    start = points[0][0],
    end = points.at(-1)[0] || 1,
    every = points.length > 400 ? Math.ceil(points.length / 400) : 1,
    shown = points.filter((_, i) => i % every === 0 || i === points.length - 1);
  const format =
    end - start > 90 * DAY
      ? { month: 'short', year: 'numeric' }
      : { weekday: 'short', hour: '2-digit', minute: '2-digit' };
  return [
    h(
      'svg',
      {
        class: 'curve',
        viewBox: '0 0 340 80',
        preserveAspectRatio: 'none',
        role: 'img',
        'aria-label': `De ${num(lowest, digits)} à ${num(highest, digits)} ${unit}`,
        style: colour && `--c:var(--${colour})`,
      },
      h('polyline', {
        points: shown
          .map(
            p =>
              `${(((p[0] - start) / (end - start || 1)) * 340).toFixed(1)},${(76 - ((p[1] - lowest) / (highest - lowest || 1)) * 72).toFixed(1)}`,
          )
          .join(' '),
        'vector-effect': 'non-scaling-stroke',
      }),
    ),
    h(
      'div',
      { class: 'axis' },
      h('span', null, date(format, start)),
      h('span', null, `de ${num(lowest, digits)} à ${num(highest, digits)} ${unit}`),
      h('span', null, date(format, end)),
    ),
  ];
}
// Table: the commune, its department and France
const comparison = (keys, i) => {
  const department = communes.d[i];
  return h(
    'div',
    { class: 'cmp' },
    h('span', { class: 'hd' }),
    h('span', { class: 'hd' }, communes.n[i]),
    h('span', { class: 'hd' }, DEPARTMENTS[department]?.nom || department),
    h('span', { class: 'hd' }, 'France'),
    keys.map(k => [
      h(
        'button',
        { title: `${INDICATORS[k].src}. Voir sur la carte`, onclick: () => showIndicator(k) },
        INDICATORS[k].n,
        h('small', { style: 'display:block;color:var(--muted)' }, INDICATORS[k].u),
      ),
      h('span', null, formatIndicator(k, INDICATORS[k].v(i), false)),
      h(
        'span',
        null,
        DEPARTMENTS[department] ? formatIndicator(k, departmentValue(k, department), false) : '–',
      ),
      h('span', null, formatIndicator(k, franceValue(k), false)),
    ]),
  );
};
const MEDIAN_NOTE =
  'Pour les prix et le niveau de vie, les valeurs du département et de la France sont des moyennes des communes, pondérées par la population.';
function ranking(key) {
  // departments ranked for the indicator on the map
  const indicator = INDICATORS[key],
    ranked = Object.keys(DEPARTMENTS)
      .map(d => [d, DEPARTMENTS[d].idx.length ? departmentValue(key, d) : null])
      .filter(r => r[1] != null)
      .sort((a, b) => b[1] - a[1]),
    row = r =>
      h(
        'button',
        { class: 'ln', style: 'width:100%', onclick: () => goToDepartment(r[0]) },
        h('span', null, DEPARTMENTS[r[0]].nom, h('small', null, DEPARTMENTS[r[0]].regn)),
        h('b', null, formatIndicator(key, r[1], indicator.u.length < 10)),
      );
  return section(
    indicator.n,
    `${indicator.u.charAt(0).toUpperCase() + indicator.u.slice(1).replace(/\.$/, '')}. France : ${formatIndicator(key, franceValue(key), false)}. ${indicator.src}.${indicator.md ? ' ' + MEDIAN_NOTE : ''}`,
    h('h3', { class: 'sub' }, 'Départements, valeurs les plus hautes'),
    ranked.slice(0, 6).map(row),
    h('h3', { class: 'sub' }, 'Valeurs les plus basses'),
    ranked.slice(-6).reverse().map(row),
    key !== 'density' && [
      h('h3', { class: 'sub' }, 'Grandes villes'),
      LARGE_CITIES.map(i => [i, indicator.v(i)])
        .filter(r => r[1] != null)
        .sort((a, b) => b[1] - a[1])
        .map(([i, v]) =>
          h(
            'button',
            { class: 'ln', style: 'width:100%', onclick: () => openCommune(i) },
            h('span', null, communes.n[i]),
            h('b', null, formatIndicator(key, v, indicator.u.length < 10)),
          ),
        ),
    ],
  );
}
const LARGE_CITIES = ALL_COMMUNES.filter(i => communes.pop[i] > 2e5).sort(
  (a, b) => communes.pop[b] - communes.pop[a],
);
const placeList = (places, count = 12) => [
  places.slice(0, state.showAll ? 400 : count).map(placeRow),
  places.length > count &&
    !state.showAll &&
    h(
      'div',
      { class: 'acts' },
      h(
        'button',
        {
          class: 'btn',
          onclick: () => {
            state.showAll = 1;
            renderPanel(true);
          },
        },
        `Tout afficher (${num(places.length)})`,
      ),
    ),
];
const placeRow = place =>
  h(
    'button',
    { class: 'ev', onclick: () => openPlace(place) },
    icon(place.k),
    h('span', null, h('strong', null, place.nm), h('small', null, placeSubtitle(place))),
    h('time', null, placeValue(place)),
  );
// The n places closest to a commune
const nearest = (places, i, count, maxKm = 1e9) =>
  places
    .map(place => ({ ...place, km: distanceKm(place.x, place.y, communes.x[i], communes.y[i]) }))
    .filter(place => place.km < maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
const formatKm = v => (v < 10 ? num(v, 1) + ' km' : num(v) + ' km');
function placeSubtitle(place) {
  switch (place.k) {
    case 'quake':
      return ago(place.t);
    case 'gauge':
      return place.river || 'Cours d’eau';
    case 'nuclear':
      return plural(place.r, 'réacteur');
    case 'fuel':
      return titleCase(place.ad);
    case 'school':
      return [place.ty, place.st?.toLowerCase()].filter(Boolean).join(', ');
    case 'charger':
      return [plural(place.n, 'point') + ' de charge', place.kw && num(place.kw) + ' kW max']
        .filter(Boolean)
        .join(', ');
    case 'shop':
      return place.ty;
    case 'classified':
      return [place.sev && place.sev !== 'Non Seveso' ? place.sev : '', place.reg].filter(Boolean).join(', ');
    case 'airport':
      return 'Code ' + place.iata;
    case 'station':
      return 'Gare de voyageurs';
    default:
      return place.ad || '';
  }
}
// The short text on the right of a line
function placeValue(place) {
  if (place.km != null) return formatKm(place.km);
  if (place.k === 'quake') return 'M ' + num(place.mag, 1);
  if (place.k === 'nuclear') return num(place.mw) + ' MW';
  return place.k === 'fuel' ? dieselPrice(place) : '';
}
const dieselPrice = place => {
  const g = place.p.find(q => q[0] === 'Gazole');
  return g ? num(g[1], 3) + ' €' : '';
};
// Opening hours of a public service, one line per group of days
const openingHours = o =>
  infoRow(
    o.nom_jour_debut === o.nom_jour_fin
      ? o.nom_jour_debut
      : `${o.nom_jour_debut} à ${o.nom_jour_fin?.toLowerCase()}`,
    [
      [o.valeur_heure_debut_1, o.valeur_heure_fin_1],
      [o.valeur_heure_debut_2, o.valeur_heure_fin_2],
    ]
      .filter(q => q[0])
      .map(q => q.map(x => x.slice(0, 5).replace(':', ' h ')).join(' – '))
      .join(', '),
  );
