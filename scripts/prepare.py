#!/usr/bin/env python3
"""Prepares src/vendor/france.json, the data built into the page.

    python3 -I scripts/prepare.py dossier_complet.csv infra.json cache

dossier_complet.csv  INSEE's "Dossier complet", unzipped (https://www.insee.fr/fr/statistiques/5359146)
infra.json           src/vendor/infra.json of EoGIS Monitor: airports and power lines
cache                a folder for the other files, downloaded if they are not in it: empty it to refresh them

When INSEE publishes a new year, its column names change (P22_POP becomes P23_POP):
update COLUMNS here, and the same names in src/.
"""
import csv
import json
import os
import sys
import urllib.request

INSEE_FILE, INFRA_FILE, CACHE = sys.argv[1:4]
OUTPUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'vendor', 'france.json')

DOWNLOADS = {
    'communes.json': 'https://geo.api.gouv.fr/communes?fields=nom,code,centre,codesPostaux,population,surface,codeDepartement,codeRegion',
    'regions.json': 'https://geo.api.gouv.fr/regions',
    'departements.geojson': 'https://etalab-datasets.geo.data.gouv.fr/contours-administratifs/latest/geojson/departements-1000m.geojson',
    'gares.json': 'https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/gares-de-voyageurs/exports/json',
    'prix.csv': 'https://www.data.gouv.fr/api/1/datasets/r/851d342f-9c96-41c1-924a-11a7a7aae8a6',
}

# Columns kept from the INSEE file
COLUMNS = '''
P22_POP P16_POP P11_POP D99_POP D90_POP D82_POP D75_POP D68_POP
P22_POP0014 P22_POP1529 P22_POP3044 P22_POP4559 P22_POP6074 P22_POP7589 P22_POP90P
P22_LOG P22_RP P22_RSECOCC P22_LOGVAC P22_MAISON P22_RP_PROP
P22_ACT1564 P22_CHOM1564 P22_EMPLT P22_ACTOCC15P P22_ACTOCC15P_VOITURE MED21 TP6021 SNEMM_23
ETTOT24 ETAZ24 ETBE24 ETFZ24 ETGU24 ETOQ24 ENCTOT25 ENCTOT20 NAISD24 DECESD24
BPE_2024_A501 BPE_2024_B104 BPE_2024_B105 BPE_2024_B201 BPE_2024_B202 BPE_2024_B207 BPE_2024_B316
BPE_2024_C107 BPE_2024_C108 BPE_2024_C109 BPE_2024_C201 BPE_2024_C301 BPE_2024_C302
BPE_2024_D265 BPE_2024_D277 BPE_2024_D279 BPE_2024_D281 BPE_2024_D307 BPE_2024_F307
'''.split()
WITH_DECIMAL = {'SNEMM_23', 'TP6021'}


# ---------- Reading ----------

def cached(name):
    """Path of a file in the cache, downloaded first if it is missing."""
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        request = urllib.request.Request(DOWNLOADS[name], headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(request, timeout=90) as answer, open(path, 'wb') as file:
            file.write(answer.read())
    return path


def load(name):
    with open(cached(name), encoding='utf-8') as file:
        return json.load(file)


def number(text, with_decimal=False):
    """INSEE writes 's' or 'nd' for figures that are secret or missing: they become None."""
    try:
        value = float(text.replace(',', '.'))
    except ValueError:
        return None
    return round(value, 1) if with_decimal else round(value)


def read_insee(index):
    """One list per column, in the order of the communes."""
    figures = {column: [None] * len(index) for column in COLUMNS}
    with open(INSEE_FILE, encoding='utf-8-sig', newline='') as file:
        rows = csv.reader(file, delimiter=';')
        position = {name: i for i, name in enumerate(next(rows))}
        missing = [column for column in COLUMNS if column not in position]
        if missing:
            sys.exit('Columns missing from the INSEE file: ' + ' '.join(missing))
        matched, unknown = 0, []
        for row in rows:
            i = index.get(row[0])
            if i is None:
                unknown.append(row[0])
                continue
            matched += 1
            for column in COLUMNS:
                figures[column][i] = number(row[position[column]], column in WITH_DECIMAL)
    print('INSEE:', matched, 'communes matched,', len(unknown), 'rows without a current commune', unknown[:6])
    return figures


def read_prices(index):
    """Median price per m² (PX) and number of sales (NV), for houses (M) and flats (A)."""
    prices = {column: [None] * len(index) for column in ('PXM', 'PXA', 'NVM', 'NVA')}
    count = 0
    with open(cached('prix.csv'), encoding='utf-8-sig', newline='') as file:
        for row in csv.DictReader(file):
            i = index.get(row['code_geo']) if row.get('echelle_geo') == 'commune' else None
            if i is None:
                continue
            count += 1
            for letter, kind in (('M', 'maison'), ('A', 'appartement')):
                sales = number(row[f'nb_ventes_whole_{kind}'] or '0')
                prices['NV' + letter][i] = sales
                if sales and sales >= 5:  # below that, a median means little
                    prices['PX' + letter][i] = number(row[f'med_prix_m2_whole_{kind}'])
    print('Prices:', count, 'communes')
    return prices


# ---------- Which places are in France ----------

def rings_of(geometry):
    if geometry['type'] == 'Polygon':
        return geometry['coordinates']
    return [ring for polygon in geometry['coordinates'] for ring in polygon]


def is_inside(x, y, geometry):
    """Counts how many edges a horizontal line crosses on its way out: an odd number means inside."""
    inside = False
    for ring in rings_of(geometry):
        previous = ring[-1]
        for point in ring:
            (a, b), (d, e) = point, previous
            if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a:
                inside = not inside
            previous = point
    return inside


class France:
    def __init__(self, departments):
        self.areas = []
        for feature in departments['features']:
            points = [point for ring in rings_of(feature['geometry']) for point in ring]
            xs, ys = [p[0] for p in points], [p[1] for p in points]
            self.areas.append((min(xs), min(ys), max(xs), max(ys), feature['geometry']))

    def contains(self, x, y):
        return any(
            west <= x <= east and south <= y <= north and is_inside(x, y, geometry)
            for west, south, east, north, geometry in self.areas
        )

    def is_near(self, x, y):
        """Within about 3 km: outlines are simplified, and some airports are built on the sea."""
        steps = (0, -.03, .03)
        return any(self.contains(x + a, y + b) for a in steps for b in steps)


def airports(infra, france):
    """[name, longitude, latitude, code, 1 if large]. Each position is kept as the difference with the one before."""
    data = infra['mass']['airport']
    kept, x, y = [], 0, 0
    for i, name in enumerate(data['n'].split('|')):
        x += data['p'][2 * i]
        y += data['p'][2 * i + 1]
        longitude, latitude = x / data['s'], y / data['s']
        if france.is_near(longitude, latitude):
            kept.append([name.replace('~', ' Airport'), round(longitude, 3), round(latitude, 3), data['c'][i], data['l'][i]])
    return kept


def power_lines(infra, france):
    """[class of voltage, points] for the lines with at least one point in mainland France."""
    kept = []
    for voltage, lines in enumerate(infra['grid']):
        for steps in lines:
            points, x, y = [], 0, 0
            for i in range(0, len(steps), 2):
                x += steps[i]
                y += steps[i + 1]
                points.append((x / 50, y / 50))
            is_close = any(-5.3 < a < 9.8 and 41.2 < b < 51.3 for a, b in points)
            if is_close and any(france.contains(a, b) for a, b in points):
                kept.append([voltage, [[round(a, 2), round(b, 2)] for a, b in points]])
    return kept


def stations():
    kept = []
    for station in load('gares.json'):
        place = station.get('position_geographique')
        if place:
            kept.append([station['nom'], round(place['lon'], 4), round(place['lat'], 4), station.get('segment_drg') or ''])
    return kept


# ---------- Writing ----------
# Lists are written as text, which is much lighter than JSON: src/data/communes.js reads them back.

def joined(values):
    def text(value):
        if value is None:
            return ''
        return '%g' % value if isinstance(value, float) else str(value)
    return ','.join(text(value) for value in values)


def main():
    os.makedirs(CACHE, exist_ok=True)
    communes = sorted(load('communes.json'), key=lambda c: c['code'])
    index = {c['code']: i for i, c in enumerate(communes)}
    figures = {**read_insee(index), **read_prices(index)}
    departments = load('departements.geojson')
    france = France(departments)
    with open(INFRA_FILE, encoding='utf-8') as file:
        infra = json.load(file)

    def coordinate(axis):
        return joined(round(c['centre']['coordinates'][axis] * 1e4) for c in communes)

    result = {
        'n': '|'.join(c['nom'] for c in communes),
        'c': '|'.join(c['code'] for c in communes),
        'cp': '|'.join(' '.join(c.get('codesPostaux') or []) for c in communes),
        'd': '|'.join(c['codeDepartement'] for c in communes),
        'x': coordinate(0),
        'y': coordinate(1),
        'pop': joined(c.get('population') for c in communes),
        'surf': joined(round(c.get('surface') or 0) for c in communes),
        'v': {column: joined(values) for column, values in figures.items()},
        'dep': departments,
        'reg': {r['code']: r['nom'] for r in load('regions.json')},
        'station': stations(),
        'air': airports(infra, france),
        'grid': power_lines(infra, france),
    }
    text = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    with open(OUTPUT, 'w', encoding='utf-8') as file:
        file.write(text)

    print(len(communes), 'communes,', len(result['station']), 'stations,', len(result['air']), 'airports,',
          len(result['grid']), 'lines,', round(len(text.encode()) / 1e6, 2), 'MB')
    empty = {column: values.count(None) / len(communes) for column, values in figures.items()}
    print('Figures often missing, in %:', {column: round(share * 100) for column, share in empty.items() if share > .03})


main()
