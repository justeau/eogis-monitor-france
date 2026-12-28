#!/usr/bin/env python3
"""Prépare src/vendor/france.json, les données intégrées à la page.
Usage : python3 -I outils/preparer.py dossier_complet.csv infra.json dossier_de_cache
Le premier fichier est le « Dossier complet » de l'INSEE, le second vient d'EoGIS Monitor."""
import csv, json, os, sys, urllib.request
CSV, INFRA, CACHE = sys.argv[1:4]
os.makedirs(CACHE, exist_ok=True)
URLS = {
  'communes.json': 'https://geo.api.gouv.fr/communes?fields=nom,code,centre,codesPostaux,population,surface,codeDepartement,codeRegion',
  'regions.json': 'https://geo.api.gouv.fr/regions',
  'departements.geojson': 'https://etalab-datasets.geo.data.gouv.fr/contours-administratifs/latest/geojson/departements-1000m.geojson',
  'gares.json': 'https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/gares-de-voyageurs/exports/json',
  'prix.csv': 'https://www.data.gouv.fr/api/1/datasets/r/851d342f-9c96-41c1-924a-11a7a7aae8a6',
}
def path(n):
    p = os.path.join(CACHE, n)
    if not os.path.exists(p):
        q = urllib.request.Request(URLS[n], headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(q, timeout=90) as r, open(p, 'wb') as f: f.write(r.read())
    return p
load = lambda n: json.load(open(path(n), encoding='utf-8'))

COLS = '''P22_POP P16_POP P11_POP D99_POP D90_POP D82_POP D75_POP D68_POP
P22_POP0014 P22_POP1529 P22_POP3044 P22_POP4559 P22_POP6074 P22_POP7589 P22_POP90P
P22_LOG P22_RP P22_RSECOCC P22_LOGVAC P22_MAISON P22_RP_PROP
P22_ACT1564 P22_CHOM1564 P22_EMPLT P22_ACTOCC15P P22_ACTOCC15P_VOITURE MED21 TP6021 SNEMM_23
ETTOT24 ETAZ24 ETBE24 ETFZ24 ETGU24 ETOQ24 ENCTOT25 ENCTOT20 NAISD24 DECESD24
BPE_2024_A501 BPE_2024_B104 BPE_2024_B105 BPE_2024_B201 BPE_2024_B202 BPE_2024_B207 BPE_2024_B316
BPE_2024_C107 BPE_2024_C108 BPE_2024_C109 BPE_2024_C201 BPE_2024_C301 BPE_2024_C302
BPE_2024_D265 BPE_2024_D277 BPE_2024_D279 BPE_2024_D281 BPE_2024_D307 BPE_2024_F307'''.split()
DEC = {'SNEMM_23', 'TP6021'}
def val(v, d=0):
    try: x = float(v.replace(',', '.'))
    except ValueError: return None
    return round(x, 1) if d else round(x)

com = sorted(load('communes.json'), key=lambda c: c['code'])
idx = {c['code']: i for i, c in enumerate(com)}
D = {c: [None] * len(com) for c in COLS}
with open(CSV, encoding='utf-8-sig', newline='') as f:
    r = csv.reader(f, delimiter=';'); H = {h: i for i, h in enumerate(next(r))}
    lost = [c for c in COLS if c not in H]
    if lost: sys.exit('Colonnes absentes du fichier INSEE : ' + ' '.join(lost))
    seen, out = 0, []
    for l in r:
        i = idx.get(l[0])
        if i is None: out.append(l[0]); continue
        seen += 1
        for c in COLS: D[c][i] = val(l[H[c]], c in DEC)
print('INSEE :', seen, 'communes reliées,', len(out), 'lignes sans commune actuelle', out[:6])

price = {k: [None] * len(com) for k in ('PXM', 'PXA', 'NVM', 'NVA')}
with open(path('prix.csv'), encoding='utf-8-sig', newline='') as f:
    n = 0
    for l in csv.DictReader(f):
        i = idx.get(l['code_geo']) if l.get('echelle_geo') == 'commune' else None
        if i is None: continue
        n += 1
        for a, b in (('M', 'maison'), ('A', 'appartement')):
            nb = val(l[f'nb_ventes_whole_{b}'] or '0')
            price['NV' + a][i] = nb
            if nb and nb >= 5: price['PX' + a][i] = val(l[f'med_prix_m2_whole_{b}'])   # moins de 5 ventes : trop peu pour une médiane
print('Prix :', n, 'communes')
D.update(price)
arr = lambda L: ','.join('' if v is None else '%g' % v if isinstance(v, float) else str(v) for v in L)

dep = load('departements.geojson')
def rings(g): return g['coordinates'] if g['type'] == 'Polygon' else [r for p in g['coordinates'] for r in p]
def inside(x, y, g):
    c = False
    for r in rings(g):
        j = len(r) - 1
        for i in range(len(r)):
            (a, b), (d, e) = r[i], r[j]
            if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a: c = not c
            j = i
    return c
box = {}
for f in dep['features']:
    p = [q for r in rings(f['geometry']) for q in r]; box[f['properties']['code']] = (min(q[0] for q in p), min(q[1] for q in p), max(q[0] for q in p), max(q[1] for q in p))
def dep_at(x, y, m=0):
    for f in dep['features']:
        b = box[f['properties']['code']]
        if b[0] <= x <= b[2] and b[1] <= y <= b[3] and inside(x, y, f['geometry']): return f['properties']['code']
def near(x, y): return any(dep_at(x + a, y + b) for a in (0, -.03, .03) for b in (0, -.03, .03))

inf = json.load(open(INFRA, encoding='utf-8'))
def mass(k):
    m = inf['mass'][k]; x = y = 0
    for i, n in enumerate(m['n'].split('|')):
        x += m['p'][2 * i]; y += m['p'][2 * i + 1]
        yield i, n, x / m['s'], y / m['s'], m
air = [[n.replace('~', ' Airport'), round(x, 3), round(y, 3), m['c'][i], m['l'][i]] for i, n, x, y, m in mass('airport') if near(x, y)]
grid = []
for cl, lines in enumerate(inf['grid']):
    for p in lines:
        x = y = 0; cur = []
        for i in range(0, len(p), 2):
            x += p[i]; y += p[i + 1]; cur.append((x / 50, y / 50))
        if any(-5.3 < a < 9.8 and 41.2 < b < 51.3 for a, b in cur) and any(dep_at(a, b) for a, b in cur): grid.append([cl, [[round(a, 2), round(b, 2)] for a, b in cur]])
g = [s for s in load('gares.json') if s.get('position_geographique')]
gares = [[s['nom'], round(s['position_geographique']['lon'], 4), round(s['position_geographique']['lat'], 4), s.get('segment_drg') or ''] for s in g]

out = {
  'n': '|'.join(c['nom'] for c in com), 'c': '|'.join(c['code'] for c in com), 'cp': '|'.join(' '.join(c.get('codesPostaux') or []) for c in com),
  'd': '|'.join(c['codeDepartement'] for c in com), 'x': arr([round(c['centre']['coordinates'][0] * 1e4) for c in com]), 'y': arr([round(c['centre']['coordinates'][1] * 1e4) for c in com]),
  'pop': arr([c.get('population') for c in com]), 'surf': arr([round(c.get('surface') or 0) for c in com]),
  'v': {k: arr(v) for k, v in D.items()}, 'dep': dep, 'reg': {r['code']: r['nom'] for r in load('regions.json')},
  'gare': gares, 'air': air, 'grid': grid,
}
s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'vendor', 'france.json'), 'w', encoding='utf-8').write(s)
print(len(com), 'communes,', len(gares), 'gares,', len(air), 'aéroports,', len(grid), 'lignes,', round(len(s.encode()) / 1e6, 2), 'Mo')
print([(k, round(sum(v is None for v in D[k]) / len(com) * 100)) for k in D if sum(v is None for v in D[k]) > len(com) * .03])
