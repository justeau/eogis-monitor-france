// The topics, map backgrounds, eras, and the colours that some sources use.

// n: name, t: longer title. on: layers shown when the topic is opened. more: layers offered but off.
// Its two pages are in panel/france.js and panel/commune.js, under the same key.
const TOPICS = {
  overview: { n: 'Aperçu', on: ['density'], more: ['popGrowth', 'income', 'jobless', 'quake'] },
  pop: {
    n: 'Population',
    on: ['popGrowth'],
    more: ['density', 'age', 'young', 'owners', 'vacant', 'secondHomes', 'housePrice', 'flatPrice'],
    t: 'Population et logement',
  },
  eco: { n: 'Économie', on: ['jobless'], more: ['income', 'newFirms', 'jobs'] },
  risk: {
    n: 'Risques',
    on: ['clay', 'quake'],
    more: ['warnings', 'floodZone', 'floodPlan', 'groundwater', 'radon', 'cavity', 'landslide', 'classified'],
  },
  water: { n: 'Eau', on: ['drought', 'gauge'], more: ['groundwater', 'floodZone', 'floodPlan'] },
  energy: { n: 'Énergie', on: ['regionPower', 'nuclear', 'grid'], more: ['charger'] },
  transport: { n: 'Transports', on: ['station', 'airport'], more: ['fuel', 'carWork', 'charger'] },
  service: { n: 'Services', on: ['doctors', 'school', 'adm'], more: ['shop'] },
  landscape: { n: 'Paysage', on: [], more: ['parcels', 'forest', 'landCover', 'crops', 'infrared', 'slope'] },
  view: { n: 'Ma vue', on: [], more: Object.keys(LAYERS) },
};
const BACKGROUNDS = { '': 'Carte', photo: 'Photo', plan: 'Plan IGN' };
// Button, title, detail, address, first and deepest zoom levels
const ERAS = [
  [
    'XVIIIᵉ s.',
    'Carte de Cassini',
    'levée de 1756 à 1815',
    ignTiles('BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI'),
    6,
    14,
  ],
  [
    '1820–1866',
    'Carte de l’état-major',
    'dessins au 1/40 000',
    ignTiles('GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40', 'jpeg'),
    6,
    15,
  ],
  [
    '1950',
    'Carte topographique',
    'autour de 1950, au 1/50 000',
    ignTiles('GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN50.1950', 'jpeg'),
    6,
    15,
  ],
  ['1950–1965', 'Photos aériennes', 'de 1950 à 1965', ignTiles('ORTHOIMAGERY.ORTHOPHOTOS.1950-1965'), 6, 18],
  [
    '1965–1980',
    'Photos aériennes',
    'de 1965 à 1980, selon les endroits',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS.1965-1980', 'png', 'BDORTHOHISTORIQUE'),
    6,
    18,
  ],
  [
    '1980–1995',
    'Photos aériennes',
    'de 1980 à 1995, selon les endroits',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS.1980-1995', 'png', 'BDORTHOHISTORIQUE'),
    6,
    18,
  ],
  [
    '2000–2005',
    'Photos aériennes',
    'de 2000 à 2005',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS2000-2005', 'jpeg'),
    6,
    18,
  ],
  [
    '2006–2010',
    'Photos aériennes',
    'de 2006 à 2010',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS2006-2010', 'jpeg'),
    6,
    18,
  ],
  [
    '2011–2015',
    'Photos aériennes',
    'de 2011 à 2015',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS2011-2015', 'jpeg'),
    6,
    18,
  ],
  [
    '2016–2020',
    'Photos aériennes',
    'de 2016 à 2020',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS2016-2020', 'jpeg'),
    6,
    18,
  ],
  [
    'Récent',
    'Photos aériennes',
    'les plus récentes de l’IGN',
    ignTiles('ORTHOIMAGERY.ORTHOPHOTOS', 'jpeg'),
    6,
    19,
  ],
];
// Name, then [west, south, east, north]
const TERRITORIES = [
  ['Métropole', [-5.1, 41.3, 9.6, 51.1]],
  ['Guadeloupe', [-61.85, 15.8, -60.95, 16.55]],
  ['Martinique', [-61.25, 14.37, -60.78, 14.9]],
  ['Guyane', [-54.7, 2.1, -51.5, 5.85]],
  ['La Réunion', [55.2, -21.4, 55.85, -20.85]],
  ['Mayotte', [44.98, -13.02, 45.32, -12.62]],
];
const COLOURS = [
  ['Magenta', ''],
  ['Rouge', '#c62828'],
  ['Orange', '#c2570c'],
  ['Vert', '#1f7a3f'],
  ['Sarcelle', '#0f766e'],
  ['Bleu', '#1d5fbf'],
  ['Violet', '#6d3fc0'],
  ['Gris', '#4b5b68'],
];
const DROUGHT_LEVELS = {
    '': ['Aucune', ''],
    vigilance: ['Vigilance', '#f3e06b'],
    alerte: ['Alerte', '#f2b233'],
    alerte_renforcee: ['Alerte renforcée', '#e8752e'],
    crise: ['Crise', '#c4342b'],
  },
  WARN_COLOURS = ['', '#43a357', '#f3d53b', '#ef8a1d', '#d3312b'],
  WARN_NAMES = ['', 'Verte', 'Jaune', 'Orange', 'Rouge'];
const FUEL_TYPES = {
  nucleaire: ['Nucléaire', '#e0b400'],
  hydraulique: ['Hydraulique', '#1f7fd1'],
  eolien: ['Éolien', '#18a999'],
  solaire: ['Solaire', '#f08a2c'],
  gaz: ['Gaz', '#9a5fd0'],
  bioenergies: ['Bioénergies', '#6f9e3a'],
  fioul: ['Fioul', '#d0483e'],
  charbon: ['Charbon', '#6b7280'],
};
const RATING_COLOURS = {
  A: '#319834',
  B: '#33cc31',
  C: '#cbfc34',
  D: '#fbfe06',
  E: '#fbcc05',
  F: '#fc9935',
  G: '#fc0205',
};
