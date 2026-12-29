// What can be shown on the map. n: name. i: icon, a filled 20×20 path. src: key in SOURCES. Then, one kind:
//   ind: 1: a colour per area     line: 1: lines
//   pt: places: 1 for those of data/places.js, otherwise a function that gives a request. big: larger dots. com: 1: only inside a commune
//   ras: an image. z and max: first and deepest zoom levels, size: of its tiles, leg or img: its legend, under: 1: laid below the others
// The colour of a layer is the variable --<its key> in style.css.

const ignTiles = (l, f = 'png', s = 'normal') =>
  `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=${encodeURIComponent(s)}&FORMAT=image/${f}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
const georisquesImage = l =>
  `https://www.georisques.gouv.fr/services?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=true`;
// River flooding (01) and coastal flooding (03); the most likely is drawn on top.
const FLOOD_LAYERS = ['04FAI', '02MOY', '01FOR']
  .flatMap(p =>
    ['FXX', 'GLP', 'MTQ', 'GUY', 'REU', 'MYT'].flatMap(t =>
      ['01', '03']
        .filter(a => (a === '03' ? t !== 'REU' : !/MTQ|GUY/.test(t)))
        .map(a => `ALEA_SYNT_${a}_${p}_${t}`),
    ),
  )
  .join();
const georisquesLegend = l =>
    `https://www.georisques.gouv.fr/services?SERVICE=WMS&VERSION=1.3.0&SLD_VERSION=1.1.0&REQUEST=GetLegendGraphic&FORMAT=image/png&LAYER=${l}`,
  IGN_LEGENDS = 'https://data.geopf.fr/annexes/ressources/legendes/';
const ICONS = {
  star: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  drop: 'M10 1.500c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11z',
  atom: 'M10 7.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM9 1.500h2V6H9zM9 14h2v4.500H9zM1.500 9H6v2H1.500zM14 9h4.500v2H14z',
  train:
    'M6 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2l2 3h-2.200l-1.300-2h-5l-1.300 2H4l2-3a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v4h8V5zm1 6v2h2v-2zm4 0v2h2v-2z',
  plane:
    'M10 1.500c.9 0 1.400 1 1.400 2.300V7.500l7 4.300v1.700l-7-2.200v4l2 1.500v1.200L10 17l-3.400 1v-1.200l2-1.500v-4l-7 2.200v-1.700l7-4.300V3.800c0-1.300.5-2.300 1.400-2.300z',
  pump: 'M4 2h7a1 1 0 0 1 1 1v6h1.500A1.500 1.500 0 0 1 15 10.500V14a.7.7 0 0 0 1.400 0V8L14 5.500 15 4.400l2.600 2.500c.3.300.4.600.4 1V14a2.300 2.300 0 0 1-4.600 0v-3.400H12V18H3V3a1 1 0 0 1 1-1zm1.200 2v4h4.600V4z',
  bolt: 'M11.500 1 4 11h5l-1 8 8-11h-5.500z',
  school: 'M10 2.500 19 7l-9 4.500L1 7zM4.500 10l5.500 2.800 5.500-2.800v4.200c-3 3-8 3-11 0z',
  hall: 'M10 1.500 18.500 6v2h-17V6zM3 9.500h2.500V15H3zM8.700 9.500h2.600V15H8.700zM14.500 9.500H17V15h-2.500zM1.500 16.500h17v2h-17z',
  shop: 'M3 2h14l2 5.500a2.500 2.500 0 0 1-2 2V18H3V9.500a2.500 2.500 0 0 1-2-2zM5 11v5h5v-5zm7 0v5h3v-5z',
  plant: 'M2 18V9l5 3V9l5 3V2h4.500L18 18z',
};
const POWER_REGIONS = {
  11: 'Île-de-France',
  24: 'Centre-Val de Loire',
  27: 'Bourgogne-Franche-Comté',
  28: 'Normandie',
  32: 'Hauts-de-France',
  44: 'Grand Est',
  52: 'Pays de la Loire',
  53: 'Bretagne',
  75: 'Nouvelle-Aquitaine',
  76: 'Occitanie',
  84: 'Auvergne-Rhône-Alpes',
  93: 'Provence-Alpes-Côte d’Azur',
};
const LAYERS = {
  ...Object.fromEntries(Object.entries(INDICATORS).map(([k, q]) => [k, { n: q.n, ind: 1 }])),
  regionPower: { n: 'Production par région', ind: 1 },
  drought: { n: 'Restrictions d’eau', ind: 1 },
  warnings: { n: 'Vigilance météo', ind: 1 },
  quake: { n: 'Séismes, 30 jours', i: ICONS.star, pt: () => GET.quake(), big: 1 },
  gauge: { n: 'Stations de cours d’eau', i: ICONS.drop, pt: () => GET.gauge() },
  nuclear: { n: 'Centrales nucléaires', i: ICONS.atom, pt: 1, big: 1 },
  station: { n: 'Gares', i: ICONS.train, pt: 1 },
  airport: { n: 'Aéroports', i: ICONS.plane, pt: 1, big: 1 },
  fuel: { n: 'Stations-service', i: ICONS.pump, pt: () => GET.fuel() },
  grid: { n: 'Lignes à très haute tension', line: 1 },
  charger: {
    n: 'Bornes de recharge',
    i: ICONS.bolt,
    com: 1,
    pt: c => {
      const e = GET.charger(c);
      return { s: e.s, v: e.v?.l };
    },
  },
  school: { n: 'Établissements scolaires', i: ICONS.school, com: 1, pt: c => GET.school(c) },
  adm: { n: 'Services publics', i: ICONS.hall, com: 1, pt: c => GET.adm(c) },
  shop: { n: 'Commerces', i: ICONS.shop, com: 1, pt: c => requests['sho' + c] || { s: 'off' } },
  classified: {
    n: 'Sites classés',
    i: ICONS.plant,
    com: 1,
    pt: c => {
      const e = GET.classified(c);
      return { s: e.s, v: e.v?.l };
    },
  },
  floodPlan: {
    n: 'Plans inondation (PPR)',
    ras: georisquesImage('SUP_INOND'),
    z: 8,
    size: 512,
    leg: [['#9acffb', 'Périmètre d’un plan de prévention']],
    src: 'geor',
  },
  floodZone: {
    n: 'Zones inondables',
    ras: georisquesImage(FLOOD_LAYERS),
    z: 10,
    size: 512,
    leg: [
      ['#64a77f', 'Probabilité forte'],
      ['#97dcba', 'Probabilité moyenne'],
      ['#ccf7d9', 'Probabilité faible'],
    ],
    src: 'geor',
  },
  clay: {
    n: 'Argiles gonflantes',
    ras: georisquesImage('ALEARG'),
    size: 512,
    leg: [
      ['#fe7e7e', 'Exposition forte'],
      ['#fdce7c', 'Exposition moyenne'],
      ['#ffffc8', 'Exposition faible'],
    ],
    src: 'geor',
  },
  radon: {
    n: 'Radon',
    ras: georisquesImage('RADON'),
    size: 512,
    leg: [
      ['#eeb5a5', 'Potentiel important'],
      ['#f2d9ae', 'Faible, failles à proximité'],
      ['#e0f5dc', 'Potentiel faible'],
    ],
    src: 'geor',
  },
  groundwater: {
    n: 'Remontées de nappe',
    ras: georisquesImage('REMNAPPE'),
    z: 7,
    size: 512,
    leg: [
      ['#f6b4b8', 'Débordements possibles'],
      ['#ffd4a6', 'Inondations de cave possibles'],
    ],
    src: 'geor',
  },
  cavity: {
    n: 'Cavités souterraines',
    ras: georisquesImage('CAVITE_LOCALISEE'),
    z: 9,
    size: 512,
    img: georisquesLegend('CAVITE_LOCALISEE'),
    src: 'geor',
  },
  landslide: {
    n: 'Mouvements de terrain',
    ras: georisquesImage('MVT_LOCALISE'),
    z: 9,
    size: 512,
    img: georisquesLegend('MVT_LOCALISE'),
    src: 'geor',
  },
  parcels: { n: 'Cadastre', ras: ignTiles('CADASTRALPARCELS.PARCELS'), z: 13, max: 19, src: 'ign' },
  forest: {
    n: 'Forêts par essence',
    ras: ignTiles('LANDCOVER.FORESTINVENTORY.V2'),
    z: 6,
    max: 16,
    img: IGN_LEGENDS + 'LANDCOVER.FORESTINVENTORY.V2-legend.png',
    src: 'ign',
  },
  landCover: {
    n: 'Occupation du sol',
    ras: ignTiles('LANDCOVER.CLC18', 'png', 'CORINE Land Cover'),
    max: 16,
    img: IGN_LEGENDS + 'CLC_FR.png',
    src: 'ign',
  },
  crops: {
    n: 'Cultures agricoles',
    ras: ignTiles('LANDUSE.AGRICULTURE.LATEST'),
    z: 6,
    max: 16,
    img: IGN_LEGENDS + 'LANDUSE-AGRICULTURE-legend.png',
    src: 'ign',
  },
  infrared: {
    n: 'Photo infrarouge',
    ras: ignTiles('ORTHOIMAGERY.ORTHOPHOTOS.IRC', 'jpeg'),
    z: 6,
    max: 19,
    src: 'ign',
    under: 1,
  },
  slope: {
    n: 'Pentes, montagne',
    ras: ignTiles('GEOGRAPHICALGRIDSYSTEMS.SLOPES.MOUNTAIN'),
    max: 17,
    leg: [
      ['#f0e64b', '30 à 35°'],
      ['#f0961e', '35 à 40°'],
      ['#e6320f', '40 à 45°'],
      ['#a064a0', 'Plus de 45°'],
    ],
    src: 'ign',
  },
};
