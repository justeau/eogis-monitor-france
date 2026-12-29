// The page of each topic for one commune. i is the number of the commune.

const COMMUNE = {
  overview: i => {
    const c = communes.c[i],
      a = GET.adm(c),
      m = a.v?.find(p => p.townHall),
      g = GET.hazardFile(c);
    return [
      weatherSection(i),
      section(
        'En bref',
        null,
        comparison(['density', 'popGrowth', 'age', 'income', 'jobless', 'housePrice'], i),
        note(MEDIAN_NOTE),
      ),
      section(
        'Mairie',
        null,
        whenLoaded(a, () =>
          m
            ? [
                m.ad && infoRow('Adresse', null, m.ad),
                m.tel && infoRow('Téléphone', m.tel),
                m.web && infoRow('Site', null, new URL(m.web).hostname, m.web),
                m.hours?.map(openingHours),
              ]
            : h('p', { class: 'note' }, 'Non trouvée dans l’annuaire.'),
        ),
      ),
      section(
        'Risques connus',
        null,
        whenLoaded(g, r =>
          r.hazards.length
            ? h(
                'p',
                { class: 'txt', style: 'margin:6px 0' },
                capitalise(LIST_FORMAT.format(hazardNames(r).map(q => q.toLowerCase()))) + '.',
              )
            : h('p', { class: 'note' }, 'Aucun risque recensé.'),
        ),
      ),
      h('button', { class: 'link', onclick: () => openTopic('risk') }, 'Voir le détail des risques'),
    ];
  },
  pop: i => [
    figures.P22_POP[i] == null &&
      h('p', { class: 'note' }, 'L’INSEE ne publie pas ces chiffres pour cette commune.'),
    section(
      'Comparaison',
      null,
      comparison(
        [
          'density',
          'popGrowth',
          'young',
          'age',
          'owners',
          'vacant',
          'secondHomes',
          'housePrice',
          'flatPrice',
        ],
        i,
      ),
      note(MEDIAN_NOTE + ' Un prix n’est donné qu’à partir de cinq ventes.'),
    ),
    populationSections([i]),
  ],
  eco: i => [
    section(
      'Comparaison',
      null,
      comparison(['jobless', 'income', 'jobs', 'newFirms'], i),
      note(
        'Chômage au sens du recensement : il est plus élevé que le taux officiel trimestriel. ' + MEDIAN_NOTE,
      ),
    ),
    businessSectors([i]),
    section(
      'En chiffres',
      null,
      figures.P22_EMPLT[i] != null && infoRow('Emplois dans la commune', num(figures.P22_EMPLT[i]), '2022'),
      figures.ENCTOT25[i] != null &&
        infoRow(
          'Entreprises créées',
          num(figures.ENCTOT25[i]),
          `2025, contre ${num(figures.ENCTOT20[i] ?? 0)} en 2020`,
        ),
      figures.TP6021[i] != null && infoRow('Taux de pauvreté', num(figures.TP6021[i]) + ' %', '2021'),
      figures.SNEMM_23[i] != null &&
        infoRow(
          'Salaire net mensuel moyen',
          num(figures.SNEMM_23[i]) + ' €',
          '2023, en équivalent temps plein',
        ),
    ),
  ],
  risk: i => {
    const c = communes.c[i],
      g = GET.hazardFile(c),
      v = GET.warnings();
    return [
      section(
        'Risques de la commune',
        'Informations générales, qui ne remplacent pas l’état des risques d’une adresse.',
        whenLoaded(g, r => [
          hazardNames(r).map(q => infoRow(q)),
          infoRow(
            'Sismicité',
            ['–', 'Très faible', 'Faible', 'Modérée', 'Moyenne', 'Forte'][parseInt(r.seismic) || 0],
          ),
          infoRow('Radon', ['–', 'Faible', 'Faible, avec failles', 'Important'][r.radon || 0]),
        ]),
        whenLoaded(
          GET.clay(communes.x[i], communes.y[i]),
          a =>
            infoRow(
              'Argiles',
              a.replace('Exposition ', '').replace(/^./, m => m.toUpperCase()),
              'au centre de la commune',
            ),
          'Argiles : pas d’information au centre de la commune.',
        ),
        whenLoaded(GET.caves(c), n => infoRow('Cavités souterraines recensées', num(n))),
      ),
      section(
        'Catastrophes naturelles reconnues',
        null,
        whenLoaded(g, r => {
          const o = {};
          for (const q of r.cat) (o[q.libelle_risque_jo] ||= []).push(q.date_debut_evt.slice(-4));
          return r.ncat
            ? [
                note(`${plural(r.ncat, 'arrêté')} depuis 1982.`),
                Object.entries(o)
                  .sort((a, b) => b[1].length - a[1].length)
                  .map(([n, y]) =>
                    infoRow(capitalise(n.toLowerCase()), num(y.length), 'dernier en ' + Math.max(...y)),
                  ),
              ]
            : h('p', { class: 'note' }, 'Aucun arrêté.');
        }),
      ),
      section(
        'Sites classés',
        'Usines, dépôts, élevages ou carrières soumis à autorisation, enregistrement ou autre régime. Le nom n’est affiché que pour une société identifiable.',
        whenLoaded(GET.classified(c), d =>
          d.l.length
            ? placeList(
                [...d.l].sort(
                  (a, b) =>
                    /haut/.test(b.sev) - /haut/.test(a.sev) ||
                    /bas/.test(b.sev) - /bas/.test(a.sev) ||
                    /^(Site|Élevage)/.test(a.nm) - /^(Site|Élevage)/.test(b.nm),
                ),
                8,
              )
            : h('p', { class: 'note' }, 'Aucun site recensé.'),
        ),
      ),
      v.v && !v.v.old && warningSection(v),
      h(
        'div',
        { class: 'acts' },
        h(
          'a',
          {
            class: 'btn',
            href: 'https://www.georisques.gouv.fr',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'Ouvrir Géorisques',
        ),
      ),
    ];
  },
  water: i => {
    const c = communes.c[i],
      x = communes.x[i],
      y = communes.y[i];
    return [
      section(
        'Restrictions d’eau',
        null,
        whenLoaded(GET.localDrought(c, x, y), l =>
          l.length
            ? l.map(z =>
                infoRow(
                  { AEP: 'Eau potable', SOU: 'Eaux souterraines', SUP: 'Cours d’eau' }[z.type] || z.type,
                  h(
                    'span',
                    { class: 'tag', style: `--c:${DROUGHT_LEVELS[z.niveauGravite]?.[1] || 'var(--muted)'}` },
                    DROUGHT_LEVELS[z.niveauGravite]?.[0] || '–',
                  ),
                  z.nom,
                  safeUrl(z.arrete?.cheminFichier),
                ),
              )
            : h(
                'p',
                { class: 'note' },
                'Aucune restriction connue pour cette commune.' +
                  (GET.drought().v?.[communes.d[i]] && GET.drought().v[communes.d[i]] !== 'vigilance'
                    ? ' D’autres secteurs du département en ont.'
                    : ''),
              ),
        ),
        note('Les gestes autorisés sont précisés sur vigieau.gouv.fr.'),
      ),
      section(
        'Eau du robinet',
        null,
        whenLoaded(GET.tapWater(c), d =>
          d.a
            ? [
                h(
                  'p',
                  { class: 'txt', style: 'margin:6px 0' },
                  d.a.conclusion_conformite_prelevement || 'Conclusion non publiée.',
                ),
                note(
                  `Prélèvement du ${formatDay(Date.parse(d.a.date_prelevement))}, conclusion de l’agence régionale de santé.`,
                ),
                d.n &&
                  infoRow(
                    'Nitrates',
                    d.n.resultat_alphanumerique + ' mg/L',
                    'limite : 50 mg/L, le ' + formatDay(Date.parse(d.n.date_prelevement)),
                  ),
                d.d &&
                  infoRow(
                    'Dureté',
                    d.d.resultat_alphanumerique + ' °f',
                    d.d.resultat_numerique < 15
                      ? 'eau douce'
                      : d.d.resultat_numerique < 30
                        ? 'eau moyennement dure'
                        : 'eau dure',
                  ),
              ]
            : h('p', { class: 'note' }, 'Aucune analyse publiée pour cette commune.'),
        ),
      ),
      section(
        'Nappe la plus proche',
        null,
        whenLoaded(
          GET.groundwater(x, y),
          n => [
            note(`${n.nm}, à ${formatKm(n.dist)}. Altitude du niveau de l’eau sur deux ans.`),
            curve(
              n.m.map(q => [Date.parse(q.date_mesure), q.niveau_nappe_eau]).sort((a, b) => a[0] - b[0]),
              'm',
              1,
              'gauge',
            ),
          ],
          'Aucune mesure récente à moins de 25 km environ.',
        ),
      ),
      section(
        'Stations de cours d’eau proches',
        null,
        whenLoaded(GET.gauge(), l => {
          const q = nearest(l, i, 5, 40);
          return q.length ? q.map(placeRow) : h('p', { class: 'note' }, 'Aucune à moins de 40 km.');
        }),
      ),
    ];
  },
  energy: i => {
    const c = communes.c[i];
    return [
      section(
        'Installations électriques',
        'Puissance raccordée dans la commune, stockage compris (registre national).',
        whenLoaded(GET.plantsIn(c), l =>
          l.length
            ? l.map(q =>
                infoRow(
                  q[0],
                  q[1] >= 1 ? num(q[1], q[1] < 100 ? 1 : 0) + ' MW' : num(q[1] * 1000) + ' kW',
                  plural(q[2], 'installation'),
                ),
              )
            : h('p', { class: 'note' }, 'Aucune installation recensée.'),
        ),
      ),
      ratingSection(GET.dpe(c)),
      section(
        'Bornes de recharge',
        null,
        whenLoaded(GET.charger(c), b =>
          b.n
            ? [
                note(
                  `${plural(b.n, 'point')} de charge, dans ${plural(b.l.length, 'station')}. Recensement incomplet.`,
                ),
                placeList(
                  b.l.sort((p, q) => q.n - p.n),
                  8,
                ),
              ]
            : h('p', { class: 'note' }, 'Aucune borne recensée.'),
        ),
      ),
      communes.x[i] > -6 &&
        communes.x[i] < 10 &&
        communes.y[i] > 41 &&
        section('Centrale nucléaire la plus proche', null, nearest(PLACES.nuclear, i, 1).map(placeRow)),
    ];
  },
  transport: i => [
    section(
      'Gares proches',
      null,
      communes.y[i] > 41 && communes.y[i] < 52
        ? nearest(PLACES.station, i, 5, 60).map(placeRow)
        : h('p', { class: 'note' }, 'Pas de gare SNCF ici.'),
    ),
    section('Aéroports proches', null, nearest(PLACES.airport, i, 3, 300).map(placeRow)),
    section(
      'Gazole le moins cher à moins de 15 km',
      null,
      whenLoaded(GET.fuel(), l => {
        const q = nearest(
          l.filter(s => s.p.some(p => p[0] === 'Gazole' && Date.now() - Date.parse(p[2]) < 15 * DAY)),
          i,
          200,
          15,
        )
          .sort((a, b) => a.p.find(p => p[0] === 'Gazole')[1] - b.p.find(p => p[0] === 'Gazole')[1])
          .slice(0, 6);
        return q.length
          ? q.map(p =>
              h(
                'button',
                { class: 'ev', onclick: () => openPlace(p) },
                icon('fuel'),
                h(
                  'span',
                  null,
                  h('strong', null, p.nm.replace('Station-service, ', '')),
                  h('small', null, titleCase(p.ad) + ', ' + formatKm(p.km)),
                ),
                h('time', null, dieselPrice(p)),
              ),
            )
          : h('p', { class: 'note' }, 'Aucune station avec un prix récent.');
      }),
    ),
    section('Aller au travail', null, comparison(['carWork', 'jobs'], i)),
  ],
  service: i => {
    const c = communes.c[i],
      e = GET.school(c),
      a = GET.adm(c),
      s = requests['sho' + c];
    const eq = FACILITIES.map(([n, ks]) => [
      n,
      ks.reduce((q, k) => q + (figures['BPE_2024_' + k][i] || 0), 0),
    ]);
    return [
      section(
        'Équipements',
        'Base permanente des équipements 2024, INSEE.',
        figures.BPE_2024_D265[i] == null
          ? h('p', { class: 'note' }, 'Non publié pour cette commune.')
          : [
              eq.filter(q => q[1]).map(q => infoRow(q[0], num(q[1]))),
              eq.some(q => !q[1]) &&
                note(
                  'Absents : ' +
                    eq
                      .filter(q => !q[1])
                      .map(q => q[0].toLowerCase())
                      .join(', ') +
                    '.',
                ),
            ],
        comparison(['doctors'], i),
      ),
      section(
        'Établissements scolaires',
        null,
        whenLoaded(e, l =>
          l.length
            ? placeList(
                [...l].sort((p, q) => p.nm.localeCompare(q.nm, 'fr')),
                8,
              )
            : h('p', { class: 'note' }, 'Aucun établissement ouvert.'),
        ),
      ),
      section(
        'Services publics',
        null,
        whenLoaded(a, l =>
          l.length ? placeList(l, 8) : h('p', { class: 'note' }, 'Aucun service recensé.'),
        ),
      ),
      section(
        'Commerces',
        'D’après OpenStreetMap, complété par des bénévoles.',
        !s
          ? h(
              'div',
              { class: 'acts' },
              h('button', { class: 'btn', onclick: () => loadShops(i) }, 'Charger les commerces'),
            )
          : whenLoaded(s, l => {
              const o = {};
              l.forEach(p => (o[p.ty] = (o[p.ty] || 0) + 1));
              return l.length
                ? Object.entries(o)
                    .sort((p, q) => q[1] - p[1])
                    .map(q => infoRow(q[0], num(q[1])))
                : h('p', { class: 'note' }, 'Aucun commerce enregistré.');
            }),
      ),
    ];
  },
  landscape: i => [
    section(
      'Le lieu',
      null,
      infoRow('Superficie', num(communes.surf[i] / 100, 1) + ' km²'),
      whenLoaded(
        GET.elevation(communes.x[i], communes.y[i]),
        v => infoRow('Altitude au centre', num(v) + ' m'),
        ' ',
      ),
    ),
    section(
      'Remonter le temps',
      'Voir la commune à différentes époques, sur la carte.',
      ERAS.map((e, n) => [e, n])
        .filter(q => [0, 1, 3, 5, 7, 10].includes(q[1]))
        .map(([e, n]) =>
          h(
            'button',
            { class: 'ln', style: 'width:100%', onclick: () => setEra(n) },
            h('span', null, e[1], h('small', null, e[2])),
            h('b', null, e[0]),
          ),
        ),
    ),
    note('Avant 1950, et outre-mer, certaines époques n’existent pas partout.'),
  ],
  view: () => layerPicker(),
};
function weatherSection(i) {
  const forecast = GET.weather(communes.x[i], communes.y[i]),
    air = GET.air(communes.x[i], communes.y[i]);
  return section(
    'Météo',
    null,
    whenLoaded(forecast, d => {
      const now = d.current,
        daily = d.daily,
        airIndex = air.v?.current?.european_aqi;
      return [
        h(
          'div',
          { class: 'now' },
          h('b', null, num(now.temperature_2m) + ' °C'),
          h(
            'span',
            null,
            WEATHER_NAMES[now.weather_code] || '',
            h('br'),
            h(
              'small',
              { class: 'note' },
              `Ressenti ${num(now.apparent_temperature)} °C, vent ${num(now.wind_speed_10m)} km/h`,
            ),
          ),
        ),
        h(
          'div',
          { class: 'days' },
          daily.time.map((x, j) =>
            h(
              'div',
              null,
              capitalise(date({ weekday: 'short', timeZone: 'UTC' }, Date.parse(x))),
              h('span', null, WEATHER_NAMES[daily.weather_code[j]] || ''),
              h('b', null, num(daily.temperature_2m_max[j]) + '°'),
              ' ' + num(daily.temperature_2m_min[j]) + '°',
            ),
          ),
        ),
        airIndex != null &&
          infoRow(
            'Qualité de l’air',
            ['Bonne', 'Moyenne', 'Dégradée', 'Mauvaise', 'Très mauvaise', 'Extrêmement mauvaise'][
              Math.min(5, Math.floor(airIndex / 20))
            ],
            'indice européen ' + num(airIndex) + ', modèle Copernicus',
          ),
      ];
    }),
  );
}
// Shops are asked only on demand: it is a heavy request for a volunteer service. It needs the outline of the commune.
function loadShops(i) {
  const code = communes.c[i],
    outline = GET.outline(code);
  if (!outline.v) {
    requests['sho' + code] = { s: 'wait', at: 0, tried: 0, n: 0 };
    state.shopAfter = i;
  } else {
    delete requests['sho' + code];
    GET.shop(code, outline.v.r);
  }
  state.layers[state.topic].shop = 1;
  savePrefs();
  render();
}
