// The sources shown in the Sources window, and how they are asked.

const OPEN_LICENCE = 'Licence Ouverte';
// name, home page, licence, what it brings
const SOURCES = {
  insee: [
    'INSEE',
    'https://www.insee.fr/fr/statistiques/5359146',
    OPEN_LICENCE,
    'chiffres des communes, intégrés au fichier',
  ],
  geo: ['API Découpage administratif', 'https://geo.api.gouv.fr', OPEN_LICENCE, 'contours des communes'],
  dvf: [
    'Demandes de valeurs foncières',
    'https://www.data.gouv.fr/datasets/statistiques-dvf/',
    OPEN_LICENCE,
    'prix de vente, intégrés au fichier',
  ],
  ign: [
    'IGN, Géoplateforme',
    'https://geoservices.ign.fr',
    OPEN_LICENCE,
    'photos, cartes anciennes et couches du paysage',
  ],
  osm: ['OpenStreetMap', 'https://www.openstreetmap.org/copyright', 'ODbL', 'fond de carte et commerces'],
  meteo: ['Open-Meteo', 'https://open-meteo.com', 'CC BY, usage non commercial', 'météo et qualité de l’air'],
  warnings: [
    'Vigilance Météo-France',
    'https://vigilance.meteofrance.fr',
    OPEN_LICENCE,
    'copie publiée par Opendatasoft',
  ],
  geor: ['Géorisques', 'https://www.georisques.gouv.fr', OPEN_LICENCE, 'risques naturels et technologiques'],
  sism: ['Réseau national de surveillance sismique', 'https://renass.unistra.fr', 'CC BY', 'séismes récents'],
  vigieau: ['VigiEau', 'https://vigieau.gouv.fr', OPEN_LICENCE, 'restrictions d’eau'],
  hubeau: ['Hub’Eau', 'https://hubeau.eaufrance.fr', OPEN_LICENCE, 'cours d’eau, nappes et eau potable'],
  odre: [
    'ODRÉ, RTE et partenaires',
    'https://odre.opendatasoft.com',
    OPEN_LICENCE,
    'production électrique, installations, bornes',
  ],
  ademe: ['ADEME', 'https://data.ademe.fr', OPEN_LICENCE, 'diagnostics énergétiques'],
  sncf: ['SNCF', 'https://ressources.data.sncf.com', 'ODbL', 'gares, intégrées au fichier'],
  oa: ['OurAirports', 'https://ourairports.com', 'Domaine public', 'aéroports, intégrés au fichier'],
  fuel: ['Prix des carburants', 'https://www.prix-carburants.gouv.fr', OPEN_LICENCE, 'stations-service'],
  educ: ['Éducation nationale', 'https://data.education.gouv.fr', OPEN_LICENCE, 'établissements scolaires'],
  adm: [
    'Service-public.fr',
    'https://lannuaire.service-public.fr',
    OPEN_LICENCE,
    'mairies et services publics',
  ],
};
const sourceStatus = Object.fromEntries(
  Object.keys(SOURCES).map(k => [k, { s: ['insee', 'dvf', 'sncf', 'oa'].includes(k) ? 'in' : '' }]),
);
async function getJSON(url, ms = 25000, opt) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), referrerPolicy: 'no-referrer', ...opt });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

// Nothing is asked before it is needed. While it draws, a page calls request(), which returns at once what is known,
// and asks the source if necessary. When the answer arrives the page is drawn again, this time with it.
//   { s: wait, ok, err or off, v: the answer, at: its time, tried: time of the last request, n: failures in a row, busy: in progress }
const requests = {};
// key: name of the answer, source: key in SOURCES, load: asks and arranges the answer, lifetime: how long it is good.
// After a failure, waits 2, 4, 8... up to 30 minutes.
function request(key, source, load, lifetime = 30 * MIN) {
  const entry = (requests[key] ||= { s: 'wait', at: 0, tried: 0, n: 0 }),
    now = Date.now();
  if (
    entry.busy ||
    (entry.s === 'ok'
      ? now - entry.at < lifetime
      : entry.tried && now - entry.tried < Math.min(30, 2 ** entry.n) * MIN)
  )
    return entry;
  entry.busy = true;
  entry.tried = now;
  sourceStatus[source].busy = (sourceStatus[source].busy || 0) + 1;
  load()
    .then(
      value => {
        entry.v = value;
        entry.s = 'ok';
        entry.at = Date.now();
        entry.n = 0;
        Object.assign(sourceStatus[source], { s: 'ok', at: entry.at });
      },
      error => {
        console.info('[source]', key, error.message);
        entry.n++;
        entry.s = entry.v ? 'ok' : 'err';
        if (entry.v) entry.at = now - lifetime + 2 * MIN;
        Object.assign(sourceStatus[source], { s: 'err', at: Date.now() });
      },
    )
    .finally(() => {
      entry.busy = false;
      sourceStatus[source].busy--;
      renderSoon();
    });
  return entry;
}
const retryFailed = () => {
  for (const e of Object.values(requests)) if (e.s === 'err') e.tried = e.n = 0;
};

const queryOpendatasoft = (host, dataset, query) =>
  getJSON(`https://${host}/api/explore/v2.1/catalog/datasets/${dataset}/${query}`).then(d => d.results || d);
const HUBEAU = 'https://hubeau.eaufrance.fr/api/',
  GEORISQUES = 'https://georisques.gouv.fr/api/v1/';
const encode = encodeURIComponent,
  isoDaysAgo = n => new Date(Date.now() - n * DAY).toISOString().slice(0, 19);
