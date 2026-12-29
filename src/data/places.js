// Places embedded in the page: nuclear plants, stations, airports.

// Name, longitude, latitude, megawatts, number of reactors
const REACTORS = [
  ['Belleville', 2.88, 47.51, 2620, 2],
  ['Blayais', -0.69, 45.26, 3640, 4],
  ['Bugey', 5.27, 45.8, 3580, 4],
  ['Cattenom', 6.22, 49.42, 5200, 4],
  ['Chinon', 0.17, 47.23, 3620, 4],
  ['Chooz', 4.79, 50.09, 3000, 2],
  ['Civaux', 0.65, 46.46, 2990, 2],
  ['Cruas', 4.75, 44.63, 3660, 4],
  ['Dampierre', 2.52, 47.73, 3560, 4],
  ['Flamanville', -1.88, 49.54, 4290, 3],
  ['Golfech', 0.84, 44.11, 2620, 2],
  ['Gravelines', 2.13, 51.01, 5460, 6],
  ['Nogent', 3.52, 48.52, 2620, 2],
  ['Paluel', 0.64, 49.86, 5320, 4],
  ['Penly', 1.21, 49.98, 2660, 2],
  ['Saint-Alban', 4.76, 45.4, 2670, 2],
  ['Saint-Laurent', 1.58, 47.72, 1830, 2],
  ['Tricastin', 4.73, 44.33, 3660, 4],
];
// « Gare du Mans », « Gare d’Angers »
const stationName = n =>
  /^Le /.test(n)
    ? 'Gare du ' + n.slice(3)
    : /^Les /.test(n)
      ? 'Gare des ' + n.slice(4)
      : /^[AEIOUYÉÈÊÎÔ]/.test(n)
        ? 'Gare d’' + n
        : 'Gare de ' + n;
const PLACES = {
  nuclear: REACTORS.map((p, i) => ({
    id: 'n' + i,
    k: 'nuclear',
    nm: 'Centrale nucléaire de ' + p[0],
    x: p[1],
    y: p[2],
    mw: p[3],
    r: p[4],
  })),
  station: EMBEDDED.station.map((g, i) => ({
    id: 'g' + i,
    k: 'station',
    nm: stationName(g[0]),
    x: g[1],
    y: g[2],
    cl: g[3],
  })),
  airport: EMBEDDED.air.map((a, i) => ({
    id: 'v' + i,
    k: 'airport',
    nm: a[0].replace(/ (International )?Airport$/i, ''),
    x: a[1],
    y: a[2],
    iata: a[3],
  })),
};
