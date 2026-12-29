// The page of each topic for the whole country.

const FRANCE = {
  overview: () => {
    const e = GET.powerMix(),
      c = GET.fuelAvg(),
      s = GET.drought(),
      q = GET.quake(),
      v = GET.warnings(),
      last = e.v?.at(-1),
      dry = s.v && Object.entries(s.v).filter(([d, n]) => DEPARTMENTS[d] && n && n !== 'vigilance').length;
    return [
      h(
        'div',
        { class: 'cards' },
        figureCard(
          'Consommation électrique',
          valueOrWait(e, () => num(last.consommation / 1000, 1) + ' GW'),
          last ? 'à ' + formatTime(Date.parse(last.date_heure)) : 'RTE',
          () => openTopic('energy'),
        ),
        figureCard(
          'Gazole, prix moyen',
          valueOrWait(c, r => num(r.gazole, 2) + ' €'),
          'par litre, toutes stations',
          () => openTopic('transport'),
        ),
        figureCard(
          'Restrictions d’eau',
          valueOrWait(s, () => num(dry)),
          dry === 1 ? 'département en alerte ou plus' : 'départements en alerte ou plus',
          () => openTopic('water'),
        ),
        figureCard(
          'Séismes sur 30 jours',
          valueOrWait(q, l => num(l.length)),
          'magnitude 1,5 et plus',
          () => openTopic('risk'),
        ),
      ),
      warningSection(v),
      section(
        'Votre commune',
        'Les mêmes thèmes, à l’échelle d’une commune.',
        h(
          'div',
          { class: 'acts', style: 'margin-top:10px' },
          h('button', { class: 'btn p', onclick: openSearch }, 'Chercher une commune'),
        ),
      ),
      shownIndicator() && ranking(shownIndicator()),
    ];
  },
  pop: () => [populationSections(ALL_COMMUNES, 'France'), shownIndicator() && ranking(shownIndicator())],
  eco: () => [businessSectors(ALL_COMMUNES), shownIndicator() && ranking(shownIndicator())],
  risk: () => {
    const q = GET.quake();
    return [
      warningSection(GET.warnings()),
      section(
        'Séismes récents',
        'Magnitude 1,5 et plus, en métropole et tout près, sur 30 jours. Les plus forts d’abord.',
        whenLoaded(q, l =>
          l.length
            ? placeList(
                [...l].sort((a, b) => b.mag - a.mag),
                10,
              )
            : h('p', { class: 'note' }, 'Aucun séisme relevé.'),
        ),
      ),
      note(
        'Zones inondables, cavités et mouvements de terrain apparaissent en zoomant. Les zones inondables ne sont cartographiées que dans les grands territoires à risque : une absence de couleur ne veut pas dire absence de risque.',
      ),
    ];
  },
  water: () => {
    const s = GET.drought();
    return [
      section(
        'Restrictions d’eau',
        'Niveau le plus élevé dans chaque département, toutes ressources confondues (VigiEau).',
        whenLoaded(s, o => {
          const n = k => Object.entries(o).filter(([d, v]) => DEPARTMENTS[d] && v === k);
          return [
            bars(
              ['crise', 'alerte_renforcee', 'alerte', 'vigilance', ''].map(k => [
                DROUGHT_LEVELS[k][0],
                n(k).length,
                null,
                DROUGHT_LEVELS[k][1],
              ]),
              '',
              101,
            ),
            n('crise').length > 0 && [
              h('h3', { class: 'sub' }, 'Départements en crise'),
              n('crise').map(([d]) =>
                h(
                  'button',
                  { class: 'ln', style: 'width:100%', onclick: () => goToDepartment(d) },
                  h('span', null, DEPARTMENTS[d].nom, h('small', null, DEPARTMENTS[d].regn)),
                ),
              ),
            ],
          ];
        }),
      ),
      section(
        'Cours d’eau',
        null,
        whenLoaded(GET.gauge(), l =>
          h(
            'p',
            { class: 'note' },
            `${num(l.length)} stations en service. Cliquez sur un point de la carte pour voir sa hauteur et son débit.`,
          ),
        ),
      ),
    ];
  },
  energy: () => {
    const e = GET.powerMix(),
      r = GET.regionMix();
    return [
      section(
        'Production en direct',
        null,
        whenLoaded(e, l => {
          const p = l.at(-1),
            m = Object.entries(FUEL_TYPES)
              .map(([k, [n, c]]) => [n, Math.max(0, +p[k] || 0), c])
              .filter(q => q[1] > 0)
              .sort((a, b) => b[1] - a[1]),
            x = -p.ech_physiques;
          return [
            h(
              'p',
              { class: 'note' },
              `${capitalise(formatDateTime(Date.parse(p.date_heure)))} (RTE, éCO2mix)`,
            ),
            shareBar(m),
            h(
              'dl',
              null,
              h('dt', null, 'Consommation'),
              h('dd', null, num(p.consommation) + ' MW'),
              h('dt', null, x >= 0 ? 'Exportation nette' : 'Importation nette'),
              h('dd', null, num(Math.abs(x)) + ' MW'),
              h('dt', null, 'CO₂ émis par kWh produit'),
              h('dd', null, num(p.taux_co2) + ' g'),
            ),
            h('h3', { class: 'sub' }, 'Consommation, dernières 24 heures'),
            curve(
              l.map(q => [Date.parse(q.date_heure), q.consommation / 1000]),
              'GW',
              1,
            ),
          ];
        }),
      ),
      section(
        'Régions',
        'Électricité produite, en % de la consommation de la région. Dernière valeur publiée par chacune.',
        whenLoaded(r, o => {
          const no = Object.entries(POWER_REGIONS)
            .filter(([k]) => !o[k])
            .map(q => q[1]);
          return [
            bars(
              Object.values(o)
                .sort((a, b) => b.v - a.v)
                .map(q => [q.n, q.v, num(q.v) + ' %']),
              '%',
            ),
            no.length > 0 && note('En cours de mise à jour par la source : ' + LIST_FORMAT.format(no) + '.'),
          ];
        }),
      ),
      section(
        'Installations raccordées',
        'Puissance par filière (registre national).',
        whenLoaded(GET.plants(), l =>
          l.map(q => infoRow(q[0], num(q[1] / 1000, 1) + ' GW', plural(q[2], 'installation'))),
        ),
      ),
      ratingSection(GET.dpeFr()),
    ];
  },
  transport: () => {
    const c = GET.fuelAvg(),
      k = shownIndicator();
    return [
      section(
        'Prix moyens des carburants',
        'Moyenne simple de toutes les stations, par litre.',
        whenLoaded(c, r =>
          [
            ['Gazole', r.gazole],
            ['SP95-E10', r.e10],
            ['SP95', r.sp95],
            ['SP98', r.sp98],
            ['E85', r.e85],
            ['GPL', r.gplc],
          ]
            .filter(q => q[1])
            .map(q => infoRow(q[0], num(q[1], 3) + ' €')),
        ),
      ),
      section(
        'Sur la carte',
        null,
        infoRow('Gares de voyageurs', num(PLACES.station.length), 'SNCF'),
        infoRow(
          'Aéroports avec lignes régulières',
          num(PLACES.airport.length),
          'OurAirports, avec l’outre-mer',
        ),
      ),
      k && ranking(k),
    ];
  },
  service: () => [
    section(
      'Équipements en France',
      'Base permanente des équipements 2024, INSEE.',
      FACILITIES.map(([n, ks]) =>
        infoRow(
          n,
          num(
            ALL_COMMUNES.reduce(
              (s, i) => s + ks.reduce((q, k) => q + (figures['BPE_2024_' + k][i] || 0), 0),
              0,
            ),
          ),
        ),
      ),
    ),
    shownIndicator() && ranking(shownIndicator()),
  ],
  landscape: () => [
    section(
      'Remonter le temps',
      'En bas de l’écran, choisissez une époque : la carte montre le même endroit autrefois, de Cassini à aujourd’hui. Le bouton de lecture fait défiler toutes les époques.',
    ),
    section(
      'Exemples à voir',
      null,
      [
        ['Paris, La Défense', 2.238, 48.892, 14.5, 3],
        ['La Grande-Motte', 4.085, 43.56, 13.5, 3],
        ['Port de Dunkerque', 2.25, 51.03, 12, 3],
        ['Lac de Serre-Ponçon', 6.35, 44.51, 11.3, 2],
        ['Toulouse, Blagnac', 1.365, 43.63, 13, 3],
      ].map(([n, x, y, z, e]) =>
        h(
          'button',
          {
            class: 'ln',
            style: 'width:100%',
            onclick: () => {
              setEra(e);
              flyTo(x, y, z);
            },
          },
          h('span', null, n, h('small', null, ERAS[e][1] + ', ' + ERAS[e][0])),
        ),
      ),
    ),
  ],
  view: () => layerPicker(),
};
