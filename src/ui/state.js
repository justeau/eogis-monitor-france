// The state of the page, and what is kept of it in the browser.

const icon = k =>
  h(
    'svg',
    { class: 'ic', viewBox: '0 0 20 20', 'aria-hidden': 'true', style: `--c:var(--${k})` },
    h('path', {
      d: LAYERS[k].i || (LAYERS[k].line ? 'M1.500 9h17v2.500h-17z' : 'M4 4h12v12H4z'),
      'fill-rule': 'evenodd',
    }),
  );
// Names on the left are those of the running page; saved ones are the names kept in the browser, which must not change.
const saved = store.get('settings') || {};
const state = {
  theme: saved.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'),
  accent: /^#[0-9a-f]{6}$/i.test(saved.accent) ? saved.accent : '', // main colour, '' for the original one
  topic: TOPICS[saved.dom] ? saved.dom : 'overview',
  commune: communeIndex.has(saved.com) ? communeIndex.get(saved.com) : null, // its number, see data/communes.js
  recent: (saved.rec || []).filter(c => communeIndex.has(c)), // codes of the communes last seen
  tab: saved.tab === 'com' ? 'com' : 'fr', // panel on the commune or on France
  place: null, // the place that the panel details
  layers: {}, // for each topic, its layers with 1 (shown) or 0
  half: saved.half || {}, // images shown half transparent
  display: { info: 1, grat: 0, labels: 1, mask: 1, ...saved.over }, // switches that apply to all topics
  background: BACKGROUNDS[saved.base] ? saved.base : '', // '' for the plain map
  legendOpen: saved.leg ?? innerWidth >= 1100,
  era: null, // time travel: number of the era in ERAS
  fade: 100, // strength of its image, in %
  playing: 0, // the eras follow one another
  showAll: 0, // long lists shown in full
  fitWhenReady: null, // commune to frame as soon as its outline arrives
  shopAfter: null, // commune whose shops are asked as soon as its outline arrives
};
for (const [d, v] of Object.entries(TOPICS))
  state.layers[d] = {
    ...Object.fromEntries([...v.on.map(k => [k, 1]), ...v.more.map(k => [k, 0])]),
    ...Object.fromEntries(Object.entries(saved.on?.[d] || {}).filter(q => LAYERS[q[0]])),
  };
const savePrefs = () =>
  store.set('settings', {
    theme: state.theme,
    accent: state.accent,
    dom: state.topic,
    com: state.commune == null ? null : communes.c[state.commune],
    tab: state.tab,
    on: state.layers,
    over: state.display,
    half: state.half,
    base: state.background,
    leg: state.legendOpen,
    rec: state.recent,
  });
const shows = k => !!state.layers[state.topic][k],
  colouredLayer = () => Object.keys(state.layers[state.topic]).find(k => shows(k) && LAYERS[k].ind),
  shownIndicator = () => {
    const k = colouredLayer();
    return INDICATORS[k] ? k : null;
  };
const communeCode = () => (state.commune == null ? null : communes.c[state.commune]);
// Several answers often arrive together: one display for all.
let renderTimer;
const renderSoon = () => {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => {
    // The outline has arrived: the shops can now be asked, see loadShops().
    if (state.shopAfter != null) {
      const i = state.shopAfter,
        outline = GET.outline(communes.c[i]);
      if (outline.v) {
        state.shopAfter = null;
        delete requests['sho' + communes.c[i]];
        GET.shop(communes.c[i], outline.v.r);
      } else if (outline.s === 'err') {
        state.shopAfter = null;
        Object.assign(requests['sho' + communes.c[i]], { s: 'err' });
      }
    }
    render();
  }, 120);
};
