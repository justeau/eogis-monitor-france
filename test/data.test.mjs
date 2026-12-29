// Calculations and lists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, read } from './page.mjs';

const page = await loadPage(
  'communes, figures, communeIndex, ALL_COMMUNES, DEPARTMENTS, INDICATORS, departmentValue, franceValue',
  'LAYERS, TOPICS, BACKGROUNDS, ERAS, SOURCES, GET, PLACES, simplify, plural, ago, lineLength, surface, placeSubtitle',
);
const near = (value, expected, margin) =>
  assert.ok(Math.abs(value - expected) <= margin, `${value} is far from ${expected}`);

test('the communes are complete', () => {
  const { communes, figures } = page,
    count = communes.n.length;
  assert.ok(count > 34000 && count < 36000, `${count} communes`);
  for (const [k, list] of Object.entries({ ...communes, ...figures })) assert.equal(list.length, count, k);
  const lyon = page.communeIndex.get('69123');
  assert.equal(communes.n[lyon], 'Lyon');
  near(communes.x[lyon], 4.83, 0.05);
  assert.equal(communes.d[lyon], '69');
});

test('every commune belongs to a known department', () => {
  const listed = Object.values(page.DEPARTMENTS).reduce((n, d) => n + d.idx.length, 0);
  assert.ok(listed > 34000, `${listed} communes listed`);
  for (const d of Object.values(page.DEPARTMENTS)) assert.ok(d.nom && d.box, d.nom);
});

test('indicators give plausible values at each level', () => {
  for (const [k, indicator] of Object.entries(page.INDICATORS)) {
    assert.ok(indicator.n && indicator.u != null && indicator.src, k);
    assert.equal(indicator.br.length, 5, `${k}: five limits make six colours`);
    assert.deepEqual(
      indicator.br,
      [...indicator.br].sort((a, b) => a - b),
      k,
    );
    assert.ok(Number.isFinite(page.franceValue(k)), k);
    assert.equal(indicator.cl(null), -1);
    assert.equal(indicator.cl(indicator.br[4]), 5, k);
  }
  near(page.franceValue('density'), 107, 10);
  assert.ok(page.departmentValue('density', '75') > 15000);
});

test('a group is not the average of its communes', () => {
  // Two communes: the density of the group is all its people over all its land.
  const [a, b] = ['69123', '01001'].map(code => page.communeIndex.get(code)),
    { pop, surf } = page.communes;
  near(page.INDICATORS.density.agg([a, b]), ((pop[a] + pop[b]) / (surf[a] + surf[b])) * 100, 1e-6);
});

test('distances and areas on a sphere', () => {
  near(
    page.lineLength([
      [2.35, 48.86],
      [5.37, 43.3],
    ]),
    661,
    5,
  ); // Paris to Marseille
  near(
    page.surface([
      [0, 0],
      [90, 0],
      [0, 90],
    ]),
    (4 * Math.PI * 6371.0088 ** 2) / 8,
    5e4,
  ); // an eighth of the Earth
});

test('names are compared without accents or hyphens', () => {
  assert.equal(page.simplify('Saint-Étienne'), page.simplify('st etienne'));
  assert.equal(page.plural(1, 'gare'), '1 gare');
  assert.equal(page.plural(3, 'gare'), '3 gares');
});

test('every topic uses layers that exist', () => {
  for (const [name, topic] of Object.entries(page.TOPICS)) {
    assert.ok(topic.n, name);
    for (const k of [...topic.on, ...topic.more]) assert.ok(page.LAYERS[k], `${name}: unknown layer ${k}`);
  }
});

test('every layer has a name, a source and a colour', () => {
  const css = read('src/style.css');
  for (const [k, layer] of Object.entries(page.LAYERS)) {
    assert.ok(layer.n, k);
    if (layer.src) assert.ok(page.SOURCES[layer.src], `${k}: unknown source ${layer.src}`);
    if (layer.ind || layer.pt || layer.line)
      assert.match(css, new RegExp(`--${k}: `), `--${k} is missing in style.css`);
  }
});

test('eras are images that can be asked', () => {
  for (const [name, title, , address, first, last] of page.ERAS) {
    assert.ok(name && title && first < last, name);
    assert.match(address, /\{z\}.*\{y\}.*\{x\}/, name);
  }
});
