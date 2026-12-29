// Helpers used everywhere.
// h('div', { class: 'x' }, 'text', child) makes an element; children that are null or false are ignored.

const $ = s => document.querySelector(s);
function h(tag, props, ...kids) {
  const svg = ['svg', 'path', 'rect', 'line', 'polyline', 'circle'].includes(tag),
    node = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style') node.style.cssText = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat(9).filter(c => c != null && c !== false));
  return node;
}
const MIN = 60e3,
  HOUR = 60 * MIN,
  DAY = 24 * HOUR;
// Own prefix: opened from disk, this page can share browser storage with EoGIS Monitor.
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem('eogis-fr:' + k));
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('eogis-fr:' + k, JSON.stringify(v));
    } catch {
      /* storage full or refused */
    }
  },
};
const num = (n, d = 0) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d }).format(
    +(+n).toFixed(d) + 0,
  ); // + 0: never "-0"
const signed = (n, d = 1) =>
  new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: d,
    minimumFractionDigits: d,
    signDisplay: 'exceptZero',
  }).format(n);
const date = (o, d) => new Intl.DateTimeFormat('fr-FR', o).format(d);
const formatTime = d => date({ hour: '2-digit', minute: '2-digit' }, d),
  formatDateTime = d => date({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }, d),
  formatDay = d => date({ day: 'numeric', month: 'long', year: 'numeric' }, d);
// « il y a 2 heures », « dans 3 jours »
function ago(time) {
  const seconds = (time - Date.now()) / 1000,
    format = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' }),
    distance = Math.abs(seconds);
  if (distance < 60) return 'à l’instant';
  if (distance < 3600) return format.format(Math.round(seconds / 60), 'minute');
  if (distance < 86400) return format.format(Math.round(seconds / 3600), 'hour');
  return format.format(Math.round(seconds / 86400), 'day');
}
// To compare names: no accents, capitals or hyphens, and « St » read as « Saint ».
const simplify = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/gi, 'oe')
    .replace(/[’`']/g, ' ')
    .replace(/-/g, ' ')
    .toLowerCase()
    .replace(/\bste\b/g, 'sainte')
    .replace(/\bst\b/g, 'saint')
    .trim();
const capitalise = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const titleCase = s => (s || '').toLowerCase().replace(/(^|[\s-])\p{L}/gu, m => m.toUpperCase());
// Links come from other sites: only web addresses are kept.
const safeUrl = u => (/^https?:\/\//i.test(u || '') ? u : null);
const externalLink = (url, ...kids) =>
  h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, ...kids);
const featureCollection = f => ({ type: 'FeatureCollection', features: f });
const cssVariable = v =>
  getComputedStyle(document.documentElement)
    .getPropertyValue('--' + v)
    .trim();
const toRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// Colour between a and b: t goes from 0 (a) to 1 (b).
const blend = (a, b, t) => {
  const A = toRgb(a),
    B = toRgb(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
// plural(3, 'gare') gives « 3 gares »
const plural = (n, a, b = a + 's') => `${num(n)} ${n >= 2 ? b : a}`;
const LIST_FORMAT = new Intl.ListFormat('fr-FR', { type: 'conjunction' });
