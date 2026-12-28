// ---------- Petits outils communs ----------
const $ = s => document.querySelector(s);
function h(tag, props, ...kids) {
  const svg = ['svg', 'path', 'rect', 'line', 'polyline', 'circle'].includes(tag), n = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'style') n.style.cssText = v; else n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat(9).filter(c => c != null && c !== false)); return n;
}
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
// Préfixe propre à cette page : ouverte en local, elle peut partager la mémoire du navigateur avec EoGIS Monitor.
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('eogis-fr:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('eogis-fr:' + k, JSON.stringify(v)); } catch { /* mémoire pleine ou refusée */ } },
};
const num = (n, d = 0) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d }).format(+(+n).toFixed(d) + 0); // + 0 : jamais « -0 »
const signed = (n, d = 1) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d, signDisplay: 'exceptZero' }).format(n);
const date = (o, d) => new Intl.DateTimeFormat('fr-FR', o).format(d);
const hm = d => date({ hour: '2-digit', minute: '2-digit' }, d), when = d => date({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }, d), dayF = d => date({ day: 'numeric', month: 'long', year: 'numeric' }, d);
function ago(ts) { const s = (ts - Date.now()) / 1000, f = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' }), a = Math.abs(s); return a < 60 ? 'à l’instant' : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : f.format(Math.round(s / 86400), 'day'); }
const fold = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').replace(/[’`']/g, ' ').replace(/-/g, ' ').toLowerCase().replace(/\bste\b/g, 'sainte').replace(/\bst\b/g, 'saint').trim();
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const title1 = s => (s || '').toLowerCase().replace(/(^|[\s-])\p{L}/gu, m => m.toUpperCase());
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
const ext = (url, ...kids) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, ...kids);
const fc = f => ({ type: 'FeatureCollection', features: f });
const css = v => getComputedStyle(document.documentElement).getPropertyValue('--' + v).trim();
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const plural = (n, a, b = a + 's') => `${num(n)} ${n >= 2 ? b : a}`;
const LISTE = new Intl.ListFormat('fr-FR', { type: 'conjunction' });

// ---------- Textes utilisés par les outils ----------
const TXT = {
  tool: { measure: 'Mesurer', annotate: 'Annoter', names: { dist: 'Distance', surf: 'Surface', point: 'Repère', text: 'Texte', line: 'Ligne', area: 'Forme', free: 'Main levée' }, ink: 'Couleur', inkSel: 'Couleur de l’élément', inks: ['Couleur principale', 'Rouge', 'Orange', 'Jaune', 'Vert', 'Bleu'],
    list: 'Sur la carte', name: 'Nom', go: 'Montrer sur la carte', del: 'Supprimer', empty: 'Vos dessins restent dans ce navigateur.', export: 'Exporter', import: 'Importer', clear: 'Tout effacer', sure: 'Tout supprimer ?', undo: 'Annuler le point', finish: 'Terminer', cancel: 'Quitter',
    added: n => n === 1 ? '1 élément ajouté.' : n + ' éléments ajoutés.', bad: 'Rien à ajouter : il faut un fichier GeoJSON avec des points, des lignes ou des surfaces.',
    hint: { dist: 'Cliquez au début de la ligne', surf: 'Cliquez sur le premier angle', point: 'Cliquez pour poser le repère', text: 'Cliquez à l’endroit du texte', line: 'Cliquez au début de la ligne', area: 'Cliquez sur le premier angle', free: 'Maintenez et glissez pour dessiner', more: 'Cliquez pour ajouter des points, double-cliquez pour finir' } },
  grat: 'Grille de coordonnées', info: 'Échelle et coordonnées', labels: 'Noms des lieux', mask: 'Commune en évidence',
};
const t = k => TXT[k] ?? (console.warn('[texte] absent :', k), k);

// ---------- Données intégrées ----------
if (!('DecompressionStream' in window)) { $('#wait').textContent = 'Votre navigateur est trop ancien pour ouvrir cette page. Mettez-le à jour, puis rouvrez le fichier.'; return; }
const FR = await (async () => { const b = Uint8Array.from(atob($('#france').textContent), c => c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); })();
$('#france').remove();
const nums = s => s.split(',').map(v => v === '' ? null : +v);
const C = { n: FR.n.split('|'), c: FR.c.split('|'), cp: FR.cp.split('|'), d: FR.d.split('|'), x: nums(FR.x).map(v => v / 1e4), y: nums(FR.y).map(v => v / 1e4), pop: nums(FR.pop), surf: nums(FR.surf) };
const V = Object.fromEntries(Object.entries(FR.v).map(([k, s]) => [k, nums(s)])); FR.v = null;
const IX = new Map(C.c.map((c, i) => [c, i])), ALL = C.c.map((_, i) => i), DEP = {};
for (const f of FR.dep.features) { const p = f.properties, r = f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat(), q = r.flat(); DEP[p.code] = { code: p.code, nom: p.nom, reg: p.region, regn: FR.reg[p.region] || '', idx: [], g: r, box: [Math.min(...q.map(a => a[0])), Math.min(...q.map(a => a[1])), Math.max(...q.map(a => a[0])), Math.max(...q.map(a => a[1]))] }; }
C.d.forEach((d, i) => DEP[d]?.idx.push(i));
function inRings(x, y, rings) { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }
const depAt = (x, y) => Object.values(DEP).find(d => x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && inRings(x, y, d.g))?.code;
const km = (a, b, c, d) => { const R = Math.PI / 180, s = Math.sin((d - b) * R / 2) ** 2 + Math.cos(b * R) * Math.cos(d * R) * Math.sin((c - a) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); };

// ---------- Indicateurs : une valeur par commune, par département et pour la France ----------
// a / b × m, additionnés avant la division ; ou md : une médiane, dont on ne peut faire qu'une moyenne pondérée.
const sumOf = (...k) => i => { let s = 0; for (const q of k) { const v = V[q][i]; if (v == null) return null; s += v; } return s; };
const col = k => i => V[k][i];
const IND = {
  dens: { n: 'Densité', u: 'hab./km²', a: i => C.pop[i], b: i => C.surf[i] || null, m: 100, br: [15, 40, 100, 300, 1500], src: 'Populations légales, INSEE' },
  evo: { n: 'Évolution de la population', u: '% par an', a: col('P22_POP'), b: col('P16_POP'), f: r => (r ** (1 / 6) - 1) * 100, d: 1, sg: 1, br: [-1, -.3, .3, 1, 2], dv: 1, src: 'Recensements 2016 et 2022, INSEE' },
  age: { n: '60 ans et plus', u: '%', a: sumOf('P22_POP6074', 'P22_POP7589', 'P22_POP90P'), b: col('P22_POP'), m: 100, d: 1, br: [20, 25, 30, 36, 44], src: 'Recensement 2022, INSEE' },
  jeune: { n: 'Moins de 15 ans', u: '%', a: col('P22_POP0014'), b: col('P22_POP'), m: 100, d: 1, br: [11, 14, 17, 19, 22], src: 'Recensement 2022, INSEE' },
  prop: { n: 'Ménages propriétaires', u: '%', a: col('P22_RP_PROP'), b: col('P22_RP'), m: 100, d: 1, br: [45, 55, 65, 75, 85], src: 'Recensement 2022, INSEE' },
  vac: { n: 'Logements vacants', u: '%', a: col('P22_LOGVAC'), b: col('P22_LOG'), m: 100, d: 1, br: [4, 6, 8, 11, 15], src: 'Recensement 2022, INSEE' },
  resec: { n: 'Résidences secondaires', u: '%', a: col('P22_RSECOCC'), b: col('P22_LOG'), m: 100, d: 1, br: [2, 5, 10, 20, 40], src: 'Recensement 2022, INSEE' },
  prix: { n: 'Prix des maisons', u: '€/m²', md: col('PXM'), br: [1000, 1500, 2200, 3000, 4500], src: 'Médiane des ventes, DVF, data.gouv.fr' },
  prixa: { n: 'Prix des appartements', u: '€/m²', md: col('PXA'), br: [1500, 2200, 3000, 4000, 6000], src: 'Médiane des ventes, DVF, data.gouv.fr' },
  chom: { n: 'Chômage', u: '%', a: col('P22_CHOM1564'), b: col('P22_ACT1564'), m: 100, d: 1, br: [5, 7, 9, 12, 16], src: 'Recensement 2022, INSEE' },
  rev: { n: 'Niveau de vie médian', u: '€/an', md: col('MED21'), br: [19500, 21000, 22500, 24500, 28000], src: 'Filosofi 2021, INSEE' },
  crea: { n: 'Entreprises créées', u: 'pour 1 000 hab.', a: col('ENCTOT25'), b: col('P22_POP'), m: 1000, d: 1, br: [5, 9, 13, 18, 25], src: 'Créations 2025, INSEE' },
  emp: { n: 'Emplois sur place', u: 'pour 100 actifs occupés', a: col('P22_EMPLT'), b: col('P22_ACTOCC15P'), m: 100, br: [20, 40, 70, 100, 150], src: 'Recensement 2022, INSEE' },
  voit: { n: 'Trajets au travail en voiture', u: '%', a: col('P22_ACTOCC15P_VOITURE'), b: col('P22_ACTOCC15P'), m: 100, d: 1, br: [50, 65, 75, 83, 90], src: 'Recensement 2022, INSEE' },
  med: { n: 'Médecins généralistes', u: 'pour 10 000 hab.', a: col('BPE_2024_D265'), b: col('P22_POP'), m: 1e4, d: 1, br: [1, 5, 8, 11, 16], src: 'Équipements 2024, INSEE' },
};
for (const q of Object.values(IND)) {
  q.v = i => { if (q.md) return q.md(i); const a = q.a(i), b = q.b(i); if (a == null || !b) return null; const r = a / b; return q.f ? q.f(r) : r * q.m; };
  q.agg = L => { let a = 0, b = 0; for (const i of L) { if (q.md) { const v = q.md(i), w = C.pop[i]; if (v != null && w) { a += v * w; b += w; } } else { const v = q.a(i), w = q.b(i); if (v != null && w) { a += v; b += w; } } } if (!b) return null; const r = a / b; return q.md ? r : q.f ? q.f(r) : r * q.m; };
  q.cl = v => v == null ? -1 : q.br.filter(b => v >= b).length;
}
const memo = {}, depVal = (k, d) => memo[k + d] !== undefined ? memo[k + d] : memo[k + d] = IND[k].agg(DEP[d].idx), frVal = k => memo['F' + k] !== undefined ? memo['F' + k] : memo['F' + k] = IND[k].agg(ALL);
const fmt = (k, v, unit = true) => v == null ? '–' : (IND[k].sg ? signed(v, IND[k].d) : num(v, IND[k].d || 0)) + (unit ? (/^%/.test(IND[k].u) ? ' ' : ' ') + IND[k].u : '');
