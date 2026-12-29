// Indicators: one value per commune, per department and for France. To add one, a line here and a colour in style.css are enough,
// if its INSEE column is already in the page.
//   n: name, u: unit, d: decimals, src: source, br: limits between the six colours,
//   a, b, m: the value is a / b × m. For a group of communes, a and b are summed before dividing.
//   f: replaces × m by another formula. sg: 1 to write the + sign. dv: 1 for colours on both sides of a neutral one.
//   md: a median, used instead of a and b. For a group, an average weighted by population.

const sumOf =
  (...k) =>
  i => {
    let s = 0;
    for (const indicator of k) {
      const v = figures[indicator][i];
      if (v == null) return null;
      s += v;
    }
    return s;
  };
const column = k => i => figures[k][i];
const INDICATORS = {
  density: {
    n: 'Densité',
    u: 'hab./km²',
    a: i => communes.pop[i],
    b: i => communes.surf[i] || null,
    m: 100,
    br: [15, 40, 100, 300, 1500],
    src: 'Populations légales, INSEE',
  },
  popGrowth: {
    n: 'Évolution de la population',
    u: '% par an',
    a: column('P22_POP'),
    b: column('P16_POP'),
    f: r => (r ** (1 / 6) - 1) * 100,
    d: 1,
    sg: 1,
    br: [-1, -0.3, 0.3, 1, 2],
    dv: 1,
    src: 'Recensements 2016 et 2022, INSEE',
  },
  age: {
    n: '60 ans et plus',
    u: '%',
    a: sumOf('P22_POP6074', 'P22_POP7589', 'P22_POP90P'),
    b: column('P22_POP'),
    m: 100,
    d: 1,
    br: [20, 25, 30, 36, 44],
    src: 'Recensement 2022, INSEE',
  },
  young: {
    n: 'Moins de 15 ans',
    u: '%',
    a: column('P22_POP0014'),
    b: column('P22_POP'),
    m: 100,
    d: 1,
    br: [11, 14, 17, 19, 22],
    src: 'Recensement 2022, INSEE',
  },
  owners: {
    n: 'Ménages propriétaires',
    u: '%',
    a: column('P22_RP_PROP'),
    b: column('P22_RP'),
    m: 100,
    d: 1,
    br: [45, 55, 65, 75, 85],
    src: 'Recensement 2022, INSEE',
  },
  vacant: {
    n: 'Logements vacants',
    u: '%',
    a: column('P22_LOGVAC'),
    b: column('P22_LOG'),
    m: 100,
    d: 1,
    br: [4, 6, 8, 11, 15],
    src: 'Recensement 2022, INSEE',
  },
  secondHomes: {
    n: 'Résidences secondaires',
    u: '%',
    a: column('P22_RSECOCC'),
    b: column('P22_LOG'),
    m: 100,
    d: 1,
    br: [2, 5, 10, 20, 40],
    src: 'Recensement 2022, INSEE',
  },
  housePrice: {
    n: 'Prix des maisons',
    u: '€/m²',
    md: column('PXM'),
    br: [1000, 1500, 2200, 3000, 4500],
    src: 'Médiane des ventes, DVF, data.gouv.fr',
  },
  flatPrice: {
    n: 'Prix des appartements',
    u: '€/m²',
    md: column('PXA'),
    br: [1500, 2200, 3000, 4000, 6000],
    src: 'Médiane des ventes, DVF, data.gouv.fr',
  },
  jobless: {
    n: 'Chômage',
    u: '%',
    a: column('P22_CHOM1564'),
    b: column('P22_ACT1564'),
    m: 100,
    d: 1,
    br: [5, 7, 9, 12, 16],
    src: 'Recensement 2022, INSEE',
  },
  income: {
    n: 'Niveau de vie médian',
    u: '€/an',
    md: column('MED21'),
    br: [19500, 21000, 22500, 24500, 28000],
    src: 'Filosofi 2021, INSEE',
  },
  newFirms: {
    n: 'Entreprises créées',
    u: 'pour 1 000 hab.',
    a: column('ENCTOT25'),
    b: column('P22_POP'),
    m: 1000,
    d: 1,
    br: [5, 9, 13, 18, 25],
    src: 'Créations 2025, INSEE',
  },
  jobs: {
    n: 'Emplois sur place',
    u: 'pour 100 actifs occupés',
    a: column('P22_EMPLT'),
    b: column('P22_ACTOCC15P'),
    m: 100,
    br: [20, 40, 70, 100, 150],
    src: 'Recensement 2022, INSEE',
  },
  carWork: {
    n: 'Trajets au travail en voiture',
    u: '%',
    a: column('P22_ACTOCC15P_VOITURE'),
    b: column('P22_ACTOCC15P'),
    m: 100,
    d: 1,
    br: [50, 65, 75, 83, 90],
    src: 'Recensement 2022, INSEE',
  },
  doctors: {
    n: 'Médecins généralistes',
    u: 'pour 10 000 hab.',
    a: column('BPE_2024_D265'),
    b: column('P22_POP'),
    m: 1e4,
    d: 1,
    br: [1, 5, 8, 11, 16],
    src: 'Équipements 2024, INSEE',
  },
};
// Three functions for each: v(i): value of a commune, agg(list): of a group, cl(value): number of its colour.
for (const indicator of Object.values(INDICATORS)) {
  indicator.v = i => {
    if (indicator.md) return indicator.md(i);
    const a = indicator.a(i),
      b = indicator.b(i);
    if (a == null || !b) return null;
    const r = a / b;
    return indicator.f ? indicator.f(r) : r * indicator.m;
  };
  indicator.agg = list => {
    let a = 0,
      b = 0;
    for (const i of list) {
      if (indicator.md) {
        const v = indicator.md(i),
          w = communes.pop[i];
        if (v != null && w) {
          a += v * w;
          b += w;
        }
      } else {
        const v = indicator.a(i),
          w = indicator.b(i);
        if (v != null && w) {
          a += v;
          b += w;
        }
      }
    }
    if (!b) return null;
    const r = a / b;
    return indicator.md ? r : indicator.f ? indicator.f(r) : r * indicator.m;
  };
  indicator.cl = v => (v == null ? -1 : indicator.br.filter(b => v >= b).length);
}
const averages = {}; // computed once
const departmentValue = (k, d) => {
  if (averages[k + d] === undefined) averages[k + d] = INDICATORS[k].agg(DEPARTMENTS[d].idx);
  return averages[k + d];
};
const franceValue = k => {
  if (averages['F' + k] === undefined) averages['F' + k] = INDICATORS[k].agg(ALL_COMMUNES);
  return averages['F' + k];
};
const formatIndicator = (key, value, unit = true) =>
  value == null
    ? '–'
    : (INDICATORS[key].sg ? signed(value, INDICATORS[key].d) : num(value, INDICATORS[key].d || 0)) +
      (unit ? (/^%/.test(INDICATORS[key].u) ? ' ' : ' ') + INDICATORS[key].u : '');
