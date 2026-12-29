// The page of one place, and the choice of layers of « Ma vue ».

function placeBody(place) {
  const rows = [],
    addRow = (k, v) => v != null && v !== '' && rows.push(h('dt', null, k), h('dd', null, v)),
    sections = [];
  if (place.k === 'quake') {
    addRow('Date', formatDateTime(place.t));
    addRow('Magnitude', num(place.mag, 1));
    addRow('Profondeur', num(place.dep) + ' km');
  }
  if (place.k === 'nuclear') {
    addRow('Puissance', num(place.mw) + ' MW');
    addRow('Réacteurs', num(place.r));
    addRow('Exploitant', 'EDF');
  }
  if (place.k === 'airport') addRow('Code IATA', place.iata);
  if (place.k === 'fuel') {
    place.p.forEach(q =>
      addRow(
        q[0],
        h(
          'span',
          null,
          num(q[1], 3) + ' € ',
          h('small', { class: 'note' }, q[2] ? ago(Date.parse(q[2])) : ''),
        ),
      ),
    );
  }
  if (place.k === 'school') {
    addRow('Type', place.ty);
    addRow('Statut', place.st);
  }
  if (place.k === 'charger') {
    addRow('Points de charge', num(place.n));
    addRow('Puissance maximale', place.kw ? num(place.kw) + ' kW' : '');
    addRow('Opérateur', place.op);
  }
  if (place.k === 'shop') {
    addRow('Type', place.ty);
    addRow('Horaires', place.ho);
  }
  if (place.k === 'classified') {
    addRow('Régime', place.reg);
    addRow('Seveso', place.sev && place.sev !== 'Non Seveso' ? place.sev.replace('Seveso ', '') : 'Non');
  }
  if (place.k === 'gauge') {
    addRow('Cours d’eau', place.river);
    addRow('Station', place.code);
    const d = GET.flow(place.code),
      g = (l, n, url) =>
        l.length > 1 && [
          h('h3', { class: 'sub' }, `${n} : ${num(l.at(-1)[1], 2)} ${url}, ${ago(l.at(-1)[0])}`),
          curve(l, url, 2, 'gauge'),
        ];
    sections.push(
      section(
        'Mesures en temps réel',
        'Données brutes, non validées. Pour les crues, consultez vigicrues.gouv.fr.',
        whenLoaded(d, v =>
          v.H.length > 1 || v.Q.length > 1
            ? [g(v.H, 'Hauteur', 'm'), g(v.Q, 'Débit', 'm³/s')]
            : h('p', { class: 'note' }, 'Aucune mesure récente.'),
        ),
      ),
    );
  }
  addRow('Adresse', place.k === 'fuel' || place.k === 'school' ? titleCase(place.ad) : place.ad);
  addRow('Téléphone', place.tel);
  const source =
    SOURCES[
      {
        quake: 'sism',
        gauge: 'hubeau',
        station: 'sncf',
        airport: 'oa',
        fuel: 'fuel',
        charger: 'odre',
        school: 'educ',
        adm: 'adm',
        shop: 'osm',
        classified: 'geor',
      }[place.k]
    ];
  addRow('Source', source ? source[0] : 'EDF');
  if (place.hours?.length) sections.push(section('Horaires', null, place.hours.map(openingHours)));
  const url = safeUrl(place.url) || place.web;
  return [
    h('dl', null, rows),
    h(
      'div',
      { class: 'acts' },
      url &&
        h(
          'a',
          { class: 'btn p', href: url, target: '_blank', rel: 'noopener noreferrer' },
          'Ouvrir ' + new URL(url).hostname.replace('www.', ''),
        ),
      place.x != null &&
        h('button', { class: 'btn', onclick: () => flyTo(place.x, place.y, 14) }, 'Zoomer ici'),
    ),
    ...sections,
  ];
}
function layerPicker() {
  const groups = [
    ['Population et logement', TOPICS.pop.more.concat('popGrowth')],
    ['Économie', ['jobless', 'income', 'newFirms', 'jobs']],
    [
      'Risques et eau',
      [
        'warnings',
        'drought',
        'clay',
        'radon',
        'floodZone',
        'floodPlan',
        'groundwater',
        'cavity',
        'landslide',
        'quake',
        'gauge',
        'classified',
      ],
    ],
    [
      'Énergie et transports',
      ['regionPower', 'grid', 'nuclear', 'station', 'airport', 'fuel', 'charger', 'carWork'],
    ],
    ['Services', ['doctors', 'school', 'adm', 'shop']],
    ['Paysage', ['parcels', 'forest', 'landCover', 'crops', 'infrared', 'slope']],
  ];
  return [
    note(
      'Composez votre carte avec les couches de tous les thèmes. Une seule couleur de territoire à la fois.',
    ),
    groups.map(([n, l]) =>
      section(
        n,
        null,
        h(
          'div',
          { class: 'chips' },
          l.map(k =>
            h(
              'button',
              {
                'data-f': 'p' + k,
                'aria-pressed': String(!!state.layers.view[k]),
                onclick: () => toggleLayer(k),
              },
              LAYERS[k].n,
            ),
          ),
        ),
      ),
    ),
  ];
}
