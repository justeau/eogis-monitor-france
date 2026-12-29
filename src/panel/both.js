// Sections used by both levels, France and commune. Those that add up figures take a list of communes.

// "Par une crue…" details the previous risk: it is not one more risk.
const hazardNames = r =>
  [...new Set(r.hazards.map(q => q.libelle_risque_long))].filter(q => !/^Par /.test(q));
const warningSection = entry =>
  section(
    'Vigilance météo',
    null,
    whenLoaded(entry, answer =>
      answer.old
        ? h(
            'p',
            { class: 'note' },
            `La copie ouverte de la vigilance n’est plus à jour depuis le ${formatDay(answer.at)}. Consultez `,
            externalLink('https://vigilance.meteofrance.fr', 'le site officiel de Météo-France'),
            '.',
          )
        : [
            h(
              'p',
              { class: 'note' },
              `Bulletin du ${formatDateTime(answer.at)}. La carte officielle fait foi : `,
              externalLink('https://vigilance.meteofrance.fr', 'vigilance.meteofrance.fr'),
              '.',
            ),
            Object.entries(answer.o)
              .filter(q => q[1].c > 1 && DEPARTMENTS[q[0]])
              .sort((a, b) => b[1].c - a[1].c)
              .slice(0, 12)
              .map(([d, q]) =>
                infoRow(
                  DEPARTMENTS[d].nom,
                  WARN_NAMES[q.c],
                  q.p
                    .filter(x => x[1] === q.c)
                    .map(x => x[0])
                    .join(', '),
                ),
              ),
          ],
    ),
  );
// Name, and the codes of INSEE's list of facilities that it groups
const FACILITIES = [
  ['Médecins généralistes', ['D265']],
  ['Infirmiers', ['D281']],
  ['Masseurs-kinésithérapeutes', ['D279']],
  ['Dentistes', ['D277']],
  ['Pharmacies', ['D307']],
  ['Écoles', ['C107', 'C108', 'C109']],
  ['Collèges', ['C201']],
  ['Lycées', ['C301', 'C302']],
  ['Boulangeries', ['B207']],
  ['Hypermarchés et supermarchés', ['B104', 'B105']],
  ['Épiceries et supérettes', ['B201', 'B202']],
  ['Coiffeurs', ['A501']],
  ['Stations-service', ['B316']],
  ['Bibliothèques', ['F307']],
];
const CENSUS_YEARS = [
  ['P22_POP', 2022],
  ['P16_POP', 2016],
  ['P11_POP', 2011],
  ['D99_POP', 1999],
  ['D90_POP', 1990],
  ['D82_POP', 1982],
  ['D75_POP', 1975],
  ['D68_POP', 1968],
].reverse();
// Sum of a column for a list of communes, or null if it is published for none of them
const total = (list, column) => {
  let sum = 0,
    known = 0;
  for (const i of list)
    if (figures[column][i] != null) {
      sum += figures[column][i];
      known++;
    }
  return known ? sum : null;
};
function populationSections(list) {
  const years = CENSUS_YEARS.map(([k, y]) => [y, total(list, k)]).filter(q => q[1] != null),
    highest = Math.max(...years.map(q => q[1]), 1),
    ages = [
      ['0 à 14 ans', '0014'],
      ['15 à 29 ans', '1529'],
      ['30 à 44 ans', '3044'],
      ['45 à 59 ans', '4559'],
      ['60 à 74 ans', '6074'],
      ['75 à 89 ans', '7589'],
      ['90 ans et plus', '90P'],
    ].map(([n, k]) => [n, total(list, 'P22_POP' + k)]),
    population = total(list, 'P22_POP');
  if (years.length < 2) return null;
  const births = total(list, 'NAISD24'),
    deaths = total(list, 'DECESD24');
  return [
    section(
      'Population depuis 1968',
      null,
      h(
        'div',
        { class: 'hist' },
        years.map(q =>
          h('div', {
            style: `height:${Math.max(2, (q[1] / highest) * 100)}%`,
            title: `${q[0]} : ${num(q[1])} habitants`,
          }),
        ),
      ),
      h(
        'div',
        { class: 'histl' },
        years.map(q => h('span', null, q[0])),
      ),
      note(
        `${num(years[0][1])} habitants en ${years[0][0]}, ${num(years.at(-1)[1])} en 2022.${births != null ? ` En 2024 : ${num(births)} ${births > 1 ? 'naissances' : 'naissance'} et ${num(deaths)} décès.` : ''}${list === ALL_COMMUNES ? ' Mayotte n’est pas comptée ici.' : ''}`,
      ),
    ),
    population > 0 &&
      section(
        'Âges',
        'Recensement 2022.',
        bars(
          ages.map(([n, x]) => [n, (x / population) * 100]),
          ' %',
        ),
      ),
  ];
}
function businessSectors(list) {
  const k = [
      ['Commerce et services', 'ETGU24', '#e0b400'],
      ['Public, santé, enseignement', 'ETOQ24', '#1f7fd1'],
      ['Construction', 'ETFZ24', '#f08a2c'],
      ['Industrie', 'ETBE24', '#9a5fd0'],
      ['Agriculture', 'ETAZ24', '#6f9e3a'],
    ].map(([n, c, x]) => [n, total(list, c) || 0, x]),
    s = k.reduce((n, q) => n + q[1], 0);
  return s
    ? section(
        'Établissements employeurs par secteur',
        `${num(s)} ${s > 1 ? 'établissements' : 'établissement'} avec salariés, fin 2024 (INSEE, Flores).`,
        shareBar(k.filter(q => q[1]).map(q => [...q, num(q[1])])),
      )
    : null;
}
const ratingSection = entry =>
  section(
    'Diagnostics énergétiques',
    'Logements diagnostiqués depuis juillet 2021 (ADEME). Ce n’est pas un échantillon représentatif de tous les logements.',
    whenLoaded(entry, ratings =>
      ratings.n
        ? [
            bars(
              Object.keys(RATING_COLOURS).map(k => [
                k,
                ((ratings.v[k] || 0) / ratings.n) * 100,
                null,
                RATING_COLOURS[k],
              ]),
              ' %',
            ),
            note(plural(ratings.n, 'diagnostic')),
          ]
        : h('p', { class: 'note' }, 'Aucun diagnostic.'),
    ),
  );
