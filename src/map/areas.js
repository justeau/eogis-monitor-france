// The colour of departments and communes.

// Text value of an area for the coloured layer.
function areaValue(key, department, commune) {
  if (INDICATORS[key])
    return formatIndicator(
      key,
      commune != null
        ? INDICATORS[key].v(commune)
        : DEPARTMENTS[department]?.idx.length
          ? departmentValue(key, department)
          : null,
    );
  if (key === 'drought') {
    const v = GET.drought().v;
    return v && department in v
      ? DROUGHT_LEVELS[v[department]][0] + (commune != null ? ' au plus, dans le département' : '')
      : '–';
  }
  if (key === 'warnings') {
    const v = GET.warnings().v;
    return !v || v.old ? 'non disponible' : WARN_NAMES[v.o[department]?.c || 1];
  }
  const r = GET.regionMix().v?.[DEPARTMENTS[department]?.reg];
  return r ? num(r.v) + ' % de la consommation, ' + r.n : '–';
}
let paintedKey = '', // what is painted now: layer, theme, date of the answer
  communesPainted = false;
// Colour of a department for the layers that come from a live source
function answerColour(k, v, d) {
  if (k === 'drought') return DROUGHT_LEVELS[v[d] || '']?.[1];
  if (k === 'warnings') return !v.old && v.at && WARN_COLOURS[v.o[d]?.c || 1];
  const region = v[DEPARTMENTS[d].reg];
  return region && powerColour(region.v);
}
// Departments when zoomed out, communes when zoomed in. An indicator gives each area the number of its colour;
// a live source has only one value per department, so the areas are listed by colour.
function paintAreas() {
  if (!map || !styleReady) return;
  const k = colouredLayer(),
    isClose = map.getZoom() >= COMMUNE_ZOOM,
    answer =
      k && !INDICATORS[k]
        ? { drought: GET.drought, warnings: GET.warnings, regionPower: GET.regionMix }[k]()
        : null,
    key = [k, state.theme, answer?.at].join();
  for (const l of ['cdep', 'ccom']) {
    map.setLayoutProperty(
      l,
      'visibility',
      k && (l === 'cdep' || INDICATORS[k] || answer?.v) ? 'visible' : 'none',
    );
  }
  if (!k) {
    paintedKey = '';
    return;
  }
  const strength = state.background ? 0.5 : 1;
  map.setPaintProperty('cdep', 'fill-opacity', 0.88 * strength);
  map.setPaintProperty(
    'ccom',
    'fill-opacity',
    INDICATORS[k]
      ? byZoom(8, 0.88 * strength, 10.5, 0.6 * strength, 13, 0.22 * strength)
      : byZoom(8, 0.88 * strength, 9.5, 0),
  );
  if (paintedKey !== key) {
    paintedKey = key;
    communesPainted = false;
    const none = 'rgba(0,0,0,0)';
    if (INDICATORS[k]) {
      const colours = indicatorColours(k),
        expression = [
          'match',
          ['coalesce', ['feature-state', 'k'], -1],
          ...colours.flatMap((c, i) => [i, c]),
          none,
        ];
      for (const d in DEPARTMENTS)
        map.setFeatureState(
          { source: 'dep', id: d },
          { k: DEPARTMENTS[d].idx.length ? INDICATORS[k].cl(departmentValue(k, d)) : -1 },
        );
      map.setPaintProperty('cdep', 'fill-color', expression);
      map.setPaintProperty('ccom', 'fill-color', expression);
    } else {
      const byColour = {};
      for (const d in DEPARTMENTS) {
        const c = answer.v && answerColour(k, answer.v, d);
        if (c) (byColour[c] ||= []).push(d);
      }
      const colourBy = p =>
        Object.keys(byColour).length
          ? ['match', p, ...Object.entries(byColour).flatMap(([c, l]) => [l, c]), none]
          : none;
      map.setPaintProperty('cdep', 'fill-color', colourBy(['get', 'code']));
      map.setPaintProperty('ccom', 'fill-color', colourBy(['get', 'departement']));
    }
  }
  // 35,000 communes: only when they can be seen.
  if (isClose && INDICATORS[k] && !communesPainted) {
    communesPainted = true;
    for (const i of ALL_COMMUNES)
      map.setFeatureState(
        { source: 'adm', sourceLayer: 'communes', id: communes.c[i] },
        { k: INDICATORS[k].cl(INDICATORS[k].v(i)) },
      );
  }
}
// Production of a region, in % of what it uses
const POWER_STEPS = [25, 50, 100, 150, 250],
  powerColours = () => {
    const l = state.theme === 'dark' ? '#2b2f33' : '#f4efdf',
      a = state.theme === 'dark' ? '#ff9a5a' : '#c25a12',
      g = cssVariable('regionPower');
    return [blend(l, a, 0.9), blend(l, a, 0.6), blend(l, a, 0.28), blend(l, g, 0.3), blend(l, g, 0.62), g];
  },
  powerColour = v => powerColours()[POWER_STEPS.filter(b => v >= b).length];
