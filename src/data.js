// ---------- Sources: name, home page, licence ----------
const LO = 'Licence Ouverte';
const SOURCES = {
  insee: ['INSEE', 'https://www.insee.fr/fr/statistiques/5359146', LO, 'chiffres des communes, intégrés au fichier'],
  geo: ['API Découpage administratif', 'https://geo.api.gouv.fr', LO, 'contours des communes'],
  dvf: ['Demandes de valeurs foncières', 'https://www.data.gouv.fr/datasets/statistiques-dvf/', LO, 'prix de vente, intégrés au fichier'],
  ign: ['IGN, Géoplateforme', 'https://geoservices.ign.fr', LO, 'photos, cartes anciennes et couches du paysage'],
  osm: ['OpenStreetMap', 'https://www.openstreetmap.org/copyright', 'ODbL', 'fond de carte et commerces'],
  meteo: ['Open-Meteo', 'https://open-meteo.com', 'CC BY, usage non commercial', 'météo et qualité de l’air'],
  warnings: ['Vigilance Météo-France', 'https://vigilance.meteofrance.fr', LO, 'copie publiée par Opendatasoft'],
  geor: ['Géorisques', 'https://www.georisques.gouv.fr', LO, 'risques naturels et technologiques'],
  sism: ['Réseau national de surveillance sismique', 'https://renass.unistra.fr', 'CC BY', 'séismes récents'],
  vigieau: ['VigiEau', 'https://vigieau.gouv.fr', LO, 'restrictions d’eau'],
  hubeau: ['Hub’Eau', 'https://hubeau.eaufrance.fr', LO, 'cours d’eau, nappes et eau potable'],
  odre: ['ODRÉ, RTE et partenaires', 'https://odre.opendatasoft.com', LO, 'production électrique, installations, bornes'],
  ademe: ['ADEME', 'https://data.ademe.fr', LO, 'diagnostics énergétiques'],
  sncf: ['SNCF', 'https://ressources.data.sncf.com', 'ODbL', 'gares, intégrées au fichier'],
  oa: ['OurAirports', 'https://ourairports.com', 'Domaine public', 'aéroports, intégrés au fichier'],
  fuel: ['Prix des carburants', 'https://www.prix-carburants.gouv.fr', LO, 'stations-service'],
  educ: ['Éducation nationale', 'https://data.education.gouv.fr', LO, 'établissements scolaires'],
  adm: ['Service-public.fr', 'https://lannuaire.service-public.fr', LO, 'mairies et services publics'],
};
const ST = Object.fromEntries(Object.keys(SOURCES).map(k => [k, { s: ['insee', 'dvf', 'sncf', 'oa'].includes(k) ? 'in' : '' }]));
async function getJSON(url, ms = 25000, opt) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), referrerPolicy: 'no-referrer', ...opt }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
}

// ---------- Loading on demand ----------
// live() returns what is known right away ({ s, v }) and refreshes the display when the answer arrives.
const L = {};
function live(key, src, fn, ttl = 30 * MIN) {
  const e = L[key] ||= { s: 'wait', at: 0, tried: 0, n: 0 }, now = Date.now();
  if (e.busy || (e.s === 'ok' ? now - e.at < ttl : e.tried && now - e.tried < Math.min(30, 2 ** e.n) * MIN)) return e;
  e.busy = true; e.tried = now; ST[src].busy = (ST[src].busy || 0) + 1;
  fn().then(v => { e.v = v; e.s = 'ok'; e.at = Date.now(); e.n = 0; Object.assign(ST[src], { s: 'ok', at: e.at }); }, x => { console.info('[source]', key, x.message); e.n++; e.s = e.v ? 'ok' : 'err'; if (e.v) e.at = now - ttl + 2 * MIN; Object.assign(ST[src], { s: 'err', at: Date.now() }); })
    .finally(() => { e.busy = false; ST[src].busy--; later(); });
  return e;
}
const retry = () => { for (const e of Object.values(L)) if (e.s === 'err') e.tried = e.n = 0; };

const ODS = (host, set, q) => getJSON(`https://${host}/api/explore/v2.1/catalog/datasets/${set}/${q}`).then(d => d.results || d);
const HUB = 'https://hubeau.eaufrance.fr/api/', GEOR = 'https://georisques.gouv.fr/api/v1/';
const enc = encodeURIComponent, iso = n => new Date(Date.now() - n * DAY).toISOString().slice(0, 19);

// An operator can be a person: keep the name only if it looks like a company's, and never for a livestock farm.
const FIRM = /\b(SA|SAS|SASU|SARL|SNC|SCA|SCOP|EURL|SEM|GIE|CUMA|STE|SOCIETE|ETS|ETABLISSEMENTS?|COOP\w*|VILLE|COMMUNE|MAIRIE|METROPOLE|SYNDICAT|SIVOM|SICTOM|SMICTOM|COMMUNAUTE|CENTRE|CHU|CHRU?|HOPITAL|UNIVERSITE|FRANCE|INDUSTRIES?|SERVICES?|ENERGIES?|TRANSPORTS?|LOGISTIQUE)\b/;
const siteName = e => { const n = (e.raisonSociale || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), farm = e.bovins || e.porcs || e.volailles; return !farm && FIRM.test(n) ? title1(e.raisonSociale).replace(/\b(Sa|Sas|Sasu|Sarl|Snc|Sca|Scop|Eurl|Sem|Gie|Cuma|Chu|Chru?)\b/g, m => m.toUpperCase()) : farm ? 'Élevage' : e.carriere ? 'Carrière' : e.eolienne ? 'Parc éolien' : e.industrie ? 'Site industriel' : 'Site classé'; };
const GET = {
  // --- France ---
  powerMix: () => live('eco', 'odre', async () => (await ODS('odre.opendatasoft.com', 'eco2mix-national-tr', `records?limit=96&order_by=${enc('date_heure desc')}&where=${enc('consommation is not null')}`)).reverse(), 10 * MIN),
  // The source deletes then reloads a whole region at each update: keep its last known value meanwhile, and ask again sooner.
  regionMix: () => live('regionMix', 'odre', async () => { const o = {}; for (const r of await ODS('odre.opendatasoft.com', 'eco2mix-regional-tr', `records?limit=100&order_by=${enc('date_heure desc')}&where=${enc('consommation is not null')}`)) { if (o[r.code_insee_region]) continue; const p = ['thermique', 'nucleaire', 'eolien', 'solaire', 'hydraulique', 'bioenergies'].reduce((s, k) => s + Math.max(0, +r[k] || 0), 0); o[r.code_insee_region] = { p, c: +r.consommation, v: p / r.consommation * 100, t: Date.parse(r.date_heure), n: r.libelle_region }; } for (const [k, q] of Object.entries(L.regionMix?.v || {})) if (!o[k] && Date.now() - q.t < 3 * HOUR) o[k] = q; return o; }, L.regionMix?.v && Object.keys(L.regionMix.v).length < 12 ? 3 * MIN : 15 * MIN),
  quake: () => live('quake', 'sism', async () => (await getJSON(`https://api.franceseisme.fr/fdsnws/event/1/query?format=json&limit=300&orderby=time&minmagnitude=1.5&minlatitude=41&maxlatitude=51.5&minlongitude=-6&maxlongitude=10&starttime=${iso(30)}`)).features.filter(f => /earthquake/.test(f.properties.type)).map(f => ({ id: 'q' + f.id, k: 'quake', nm: f.properties.description?.fr?.replace(/^Tremblement de terre de magnitude [\d.]+, /, '') || 'Séisme', mag: f.properties.mag, t: Date.parse(f.properties.time), x: f.geometry.coordinates[0], y: f.geometry.coordinates[1], dep: f.properties.depth ?? f.geometry.coordinates[2], url: f.properties.url?.fr })), 10 * MIN),
  drought: () => live('drought', 'vigieau', async () => Object.fromEntries((await getJSON('https://api.vigieau.beta.gouv.fr/api/departements')).map(d => [d.code, d.niveauGraviteMax || ''])), 6 * HOUR),
  // The open copy of the weather warnings sometimes stops: after 36 hours it is no longer shown.
  warnings: () => live('warnings', 'warnings', async () => {
    const d = await ODS('public.opendatasoft.com', 'weatherref-france-vigilance-meteo-departement', `exports/json?select=${enc('domain_id,echeance,phenomenon,color_id,product_datetime')}&where=${enc('color_id>1')}`), all = d.length ? d : await ODS('public.opendatasoft.com', 'weatherref-france-vigilance-meteo-departement', `records?limit=1&select=product_datetime`);
    const at = Math.max(...all.map(r => Date.parse(r.product_datetime)).filter(Boolean)), o = {}; for (const r of d) if (r.echeance === 'J') { const q = o[r.domain_id] ||= { c: 1, p: [] }; q.p.push([r.phenomenon, r.color_id]); q.c = Math.max(q.c, r.color_id); } return { at, o, old: !(Date.now() - at < 36 * HOUR) };
  }, 30 * MIN),
  gauge: () => live('gauge', 'hubeau', async () => (await getJSON(HUB + 'v2/hydrometrie/referentiel/stations?en_service=true&size=10000&fields=code_station,libelle_station,longitude_station,latitude_station,libelle_cours_eau', 45000)).data.filter(s => s.longitude_station != null).map(s => ({ id: 'h' + s.code_station, code: s.code_station, k: 'gauge', nm: s.libelle_station, river: s.libelle_cours_eau, x: s.longitude_station, y: s.latitude_station })), 12 * HOUR),
  fuel: () => live('fuel', 'fuel', async () => (await ODS('data.economie.gouv.fr', 'prix-des-carburants-en-france-flux-instantane-v2', `exports/json?select=${enc('id,geom,adresse,ville,gazole_prix,gazole_maj,sp95_prix,sp95_maj,e10_prix,e10_maj,sp98_prix,sp98_maj,e85_prix,e85_maj')}`)).filter(s => s.geom?.lon).map(s => ({ id: 'c' + s.id, k: 'fuel', nm: 'Station-service, ' + title1(s.ville), ad: s.adresse, x: s.geom.lon, y: s.geom.lat, p: [['Gazole', s.gazole_prix, s.gazole_maj], ['SP95-E10', s.e10_prix, s.e10_maj], ['SP95', s.sp95_prix, s.sp95_maj], ['SP98', s.sp98_prix, s.sp98_maj], ['E85', s.e85_prix, s.e85_maj]].filter(p => p[1]) })), 2 * HOUR),
  fuelAvg: () => live('fuelAvg', 'fuel', async () => { const r = (await ODS('data.economie.gouv.fr', 'prix-des-carburants-en-france-flux-instantane-v2', `records?limit=1&select=${enc(['gazole', 'e10', 'sp95', 'sp98', 'e85', 'gplc'].map(k => `avg(${k}_prix) as ${k}`).join(','))}`))[0]; return r; }, 2 * HOUR),
  dpeFr: () => live('dpeFr', 'ademe', () => dpe(''), DAY),
  plants: () => live('parc', 'odre', () => plants(''), DAY),
  // --- Commune ---
  outline: c => live('cont' + c, 'geo', async () => { const f = await getJSON(`https://geo.api.gouv.fr/communes/${c}?fields=nom,contour,epci&format=json`), g = f.contour, r = g.type === 'Polygon' ? g.coordinates : g.coordinates.flat(); return { g, r, epci: f.epci?.nom }; }, 30 * DAY),
  weather: (x, y) => live(`met${x},${y}`, 'meteo', () => getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${y.toFixed(2)}&longitude=${x.toFixed(2)}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=5&timezone=auto`), 30 * MIN),
  air: (x, y) => live(`air${x},${y}`, 'meteo', () => getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${y.toFixed(2)}&longitude=${x.toFixed(2)}&current=european_aqi`), HOUR),
  elevation: (x, y) => live(`alt${x},${y}`, 'ign', async () => { const v = (await getJSON(`https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=${x}&lat=${y}&resource=ign_rge_alti_wld&zonly=true`)).elevations[0]; return v > -1000 ? v : null; }, 30 * DAY),
  adm: c => live('adm' + c, 'adm', async () => (await ODS('api-lannuaire.service-public.fr', 'api-lannuaire-administration', `records?limit=100&where=${enc(`code_insee_commune="${c}"`)}&select=${enc('id,nom,adresse,telephone,site_internet,pivot,plage_ouverture')}`)).map((r, i) => {
    const p = s => { try { return JSON.parse(s) || []; } catch { return []; } }, a = p(r.adresse).find(q => q.longitude) || p(r.adresse)[0] || {}; return { id: 'a' + r.id, k: 'adm', nm: r.nom, ad: [a.numero_voie, a.code_postal, a.nom_commune].filter(Boolean).join(' '), x: a.longitude ? +a.longitude : null, y: a.latitude ? +a.latitude : null, tel: p(r.telephone)[0]?.valeur, web: safeUrl(p(r.site_internet)[0]?.valeur), hours: p(r.plage_ouverture), townHall: p(r.pivot).some(q => q.type_service_local === 'mairie') }; }), DAY),
  school: c => live('eco' + c, 'educ', async () => { const out = []; for (let o = 0; o < 600; o += 100) { const l = await ODS('data.education.gouv.fr', 'fr-en-annuaire-education', `records?limit=100&offset=${o}&order_by=identifiant_de_l_etablissement&where=${enc(`code_commune="${c}" and etat="OUVERT" and type_etablissement in ("Ecole","Collège","Lycée","EREA","Médico-social")`)}&select=${enc('identifiant_de_l_etablissement,nom_etablissement,type_etablissement,statut_public_prive,adresse_1,telephone,web,latitude,longitude')}`); out.push(...l); if (l.length < 100) break; } return [...new Map(out.map(e => [e.identifiant_de_l_etablissement, e])).values()].map(e => ({ id: 'e' + e.identifiant_de_l_etablissement, k: 'school', nm: e.nom_etablissement, ty: { Ecole: 'École', EREA: 'Établissement adapté' }[e.type_etablissement] || e.type_etablissement, st: e.statut_public_prive, ad: e.adresse_1, tel: e.telephone, web: safeUrl(e.web), x: e.longitude, y: e.latitude })); }, DAY),
  hazardFile: c => live('gas' + c, 'geor', async () => { const [a, b, d, e] = await Promise.all(['gaspar/risques?', 'radon?', 'zonage_sismique?', 'gaspar/catnat?page=1&page_size=200&'].map(p => getJSON(`${GEOR}${p}code_insee=${c}`))); return { hazards: a.data?.[0]?.risques_detail || [], radon: +b.data?.[0]?.classe_potentiel || null, seismic: d.data?.[0]?.zone_sismicite, cat: e.data || [], ncat: e.results || 0 }; }, DAY),
  clay: (x, y) => live(`arg${x},${y}`, 'geor', async () => { const t = await (await fetch(`${GEOR}rga?latlon=${x},${y}`, { signal: AbortSignal.timeout(20000) })).text(); return t.trim() ? JSON.parse(t).exposition || null : null; /* empty answer: point outside the map, overseas included */ }, DAY),
  classified: c => live('icp' + c, 'geor', async () => { const d = await getJSON(`${GEOR}installations_classees?code_insee=${c}&page=1&page_size=500`); return { all: d.results, l: d.data.filter(e => e.regime && e.regime !== 'Non ICPE').map(e => ({ id: 'i' + e.codeAIOT, k: 'classified', nm: siteName(e), x: e.longitude, y: e.latitude, reg: e.regime, sev: e.statutSeveso, ad: [e.adresse1, e.codePostal, e.commune].filter(Boolean).join(' ') })) }; }, DAY),
  caves: c => live('cav' + c, 'geor', async () => (await getJSON(`${GEOR}cavites?code_insee=${c}&page=1&page_size=1`)).results || 0, DAY),
  localDrought: (c, x, y) => live('vge' + c, 'vigieau', async () => { const r = await fetch(`https://api.vigieau.beta.gouv.fr/api/zones?commune=${c}&lon=${x}&lat=${y}`, { signal: AbortSignal.timeout(25000), referrerPolicy: 'no-referrer' }); if (r.status === 404) return []; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }, 6 * HOUR),
  tapWater: c => live('pot' + c, 'hubeau', async () => { const q = p => getJSON(`${HUB}v1/qualite_eau_potable/resultats_dis?code_commune=${c}&sort=desc&${p}`).then(d => d.data), [a, n, d] = await Promise.all([q('size=1'), q('code_parametre=1340&size=1'), q('code_parametre=1345&size=1')]); return { a: a[0], n: n[0], d: d[0] }; }, DAY),
  groundwater: (x, y) => live(`nap${x},${y}`, 'hubeau', async () => {
    const r = .25, d = (await getJSON(`${HUB}v1/niveaux_nappes/stations?bbox=${[x - r, y - r, x + r, y + r].map(v => v.toFixed(3))}&date_recherche=${iso(20).slice(0, 10)}&size=500`)).data.filter(s => Date.now() - Date.parse(s.date_fin_mesure) < 60 * DAY).sort((a, b) => km(x, y, a.x, a.y) - km(x, y, b.x, b.y))[0]; if (!d) return null;
    const m = (await getJSON(`${HUB}v1/niveaux_nappes/chroniques?code_bss=${enc(d.code_bss)}&date_debut_mesure=${iso(730).slice(0, 10)}&size=5000&fields=date_mesure,niveau_nappe_eau,profondeur_nappe`)).data; return m.length > 5 ? { nm: d.nom_commune, code: d.code_bss, dist: km(x, y, d.x, d.y), m } : null; }, 12 * HOUR),
  flow: c => live('deb' + c, 'hubeau', async () => { const q = g => getJSON(`${HUB}v2/hydrometrie/observations_tr?code_entite=${c}&grandeur_hydro=${g}&size=2000&sort=desc&fields=date_obs,resultat_obs`).then(d => d.data.filter(o => o.resultat_obs != null).map(o => [Date.parse(o.date_obs), o.resultat_obs / 1000]).sort((a, b) => a[0] - b[0])); const [H, Q] = await Promise.all([q('H'), q('Q')]); return { H, Q }; }, 15 * MIN),
  charger: c => live('bor' + c, 'odre', async () => { const o = {}; let n = 0; for (let f = 0; f < 1000; f += 100) { const l = await ODS('odre.opendatasoft.com', 'bornes-irve', `records?limit=100&offset=${f}&order_by=id_pdc_itinerance&where=${enc(`code_insee_commune="${c}"`)}&select=${enc('id_station_itinerance,nom_station,nom_operateur,adresse_station,coordonneesxy,puissance_nominale,nbre_pdc')}`); for (const b of l) { n++; let p = b.coordonneesxy || {}, x = p.lon, y = p.lat; const i = IX.get(c); if (x != null && km(x, y, C.x[i], C.y[i]) > 80 && km(y, x, C.x[i], C.y[i]) < 80) [x, y] = [y, x]; const id = 'b' + (b.id_station_itinerance || n), s = o[id] ||= { id, k: 'charger', nm: b.nom_station || 'Station de recharge', op: b.nom_operateur, ad: b.adresse_station, x, y, n: 0, kw: 0 }; s.n++; s.kw = Math.max(s.kw, b.puissance_nominale > 1000 ? b.puissance_nominale / 1000 : b.puissance_nominale || 0); } if (l.length < 100) break; } return { n, l: Object.values(o) }; }, DAY),
  dpe: c => live('dpe' + c, 'ademe', () => dpe(c), DAY),
  plantsIn: c => live('par' + c, 'odre', () => plants(c), DAY),
  shop: (c, r) => live('sho' + c, 'osm', async () => {
    const q = r.flat(), b = [Math.min(...q.map(p => p[1])), Math.min(...q.map(p => p[0])), Math.max(...q.map(p => p[1])), Math.max(...q.map(p => p[0]))].map(v => v.toFixed(4)).join(','), body = 'data=' + enc(`[out:json][timeout:40];(nwr[shop~"^(bakery|supermarket|convenience|butcher|greengrocer|hairdresser|florist|clothes|books|hardware)$"](${b});nwr[amenity~"^(restaurant|cafe|bar|fast_food|pharmacy|bank|post_office|marketplace|cinema)$"](${b}););out tags center 4000;`); let err;
    for (const u of ['overpass-api.de', 'overpass.openstreetmap.fr', 'overpass.kumi.systems']) try { return (await getJSON(`https://${u}/api/interpreter`, 45000, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).elements.map(e => ({ id: 's' + e.type + e.id, k: 'shop', ty: SHOP[e.tags.shop] || SHOP[e.tags.amenity], nm: e.tags.name || SHOP[e.tags.shop] || SHOP[e.tags.amenity], x: e.lon ?? e.center?.lon, y: e.lat ?? e.center?.lat, ho: e.tags.opening_hours, url: `https://www.openstreetmap.org/${e.type}/${e.id}` })).filter(e => e.ty && e.x != null && inRings(e.x, e.y, r)); } catch (e) { err = e; } throw err; }, DAY),
};
const dpe = async c => { const d = await getJSON(`https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/values_agg?field=etiquette_dpe&size=0${c && '&qs=code_insee_ban:' + c}`); return { n: d.total, v: Object.fromEntries(d.aggs.map(a => [a.value, a.total])) }; };
const plants = async c => (await ODS('odre.opendatasoft.com', 'registre-national-installation-production-stockage-electricite-agrege', `records?limit=20&group_by=filiere&select=${enc('sum(puismaxinstallee) as p,sum(nbinstallations) as i')}${c && '&where=' + enc(`codeinseecommune="${c}"`)}`)).filter(r => r.p > 0 && r.filiere).map(r => [r.filiere, r.p / 1000, r.i]).sort((a, b) => b[1] - a[1]);
const SHOP = { bakery: 'Boulangerie', supermarket: 'Supermarché', convenience: 'Épicerie', butcher: 'Boucherie', greengrocer: 'Primeur', hairdresser: 'Coiffeur', florist: 'Fleuriste', clothes: 'Vêtements', books: 'Librairie', hardware: 'Bricolage', restaurant: 'Restaurant', cafe: 'Café', bar: 'Bar', fast_food: 'Restauration rapide', pharmacy: 'Pharmacie', bank: 'Banque', post_office: 'Poste', marketplace: 'Marché', cinema: 'Cinéma' };
const WMO = { 0: 'Ciel clair', 1: 'Peu nuageux', 2: 'Éclaircies', 3: 'Couvert', 45: 'Brouillard', 48: 'Brouillard givrant', 51: 'Bruine', 53: 'Bruine', 55: 'Bruine', 56: 'Bruine verglaçante', 57: 'Bruine verglaçante', 61: 'Pluie faible', 63: 'Pluie', 65: 'Forte pluie', 66: 'Pluie verglaçante', 67: 'Pluie verglaçante', 71: 'Neige faible', 73: 'Neige', 75: 'Forte neige', 77: 'Neige', 80: 'Averses', 81: 'Averses', 82: 'Fortes averses', 85: 'Averses de neige', 86: 'Averses de neige', 95: 'Orages', 96: 'Orages, grêle', 99: 'Orages, grêle' };

// ---------- Built-in places ----------
const REACTORS = [['Belleville', 2.88, 47.51, 2620, 2], ['Blayais', -.69, 45.26, 3640, 4], ['Bugey', 5.27, 45.8, 3580, 4], ['Cattenom', 6.22, 49.42, 5200, 4], ['Chinon', .17, 47.23, 3620, 4], ['Chooz', 4.79, 50.09, 3000, 2], ['Civaux', .65, 46.46, 2990, 2], ['Cruas', 4.75, 44.63, 3660, 4], ['Dampierre', 2.52, 47.73, 3560, 4], ['Flamanville', -1.88, 49.54, 4290, 3], ['Golfech', .84, 44.11, 2620, 2], ['Gravelines', 2.13, 51.01, 5460, 6], ['Nogent', 3.52, 48.52, 2620, 2], ['Paluel', .64, 49.86, 5320, 4], ['Penly', 1.21, 49.98, 2660, 2], ['Saint-Alban', 4.76, 45.4, 2670, 2], ['Saint-Laurent', 1.58, 47.72, 1830, 2], ['Tricastin', 4.73, 44.33, 3660, 4]];
const station = n => /^Le /.test(n) ? 'Gare du ' + n.slice(3) : /^Les /.test(n) ? 'Gare des ' + n.slice(4) : /^[AEIOUYÉÈÊÎÔ]/.test(n) ? 'Gare d’' + n : 'Gare de ' + n;
const PLACES = {
  nuclear: REACTORS.map((p, i) => ({ id: 'n' + i, k: 'nuclear', nm: 'Centrale nucléaire de ' + p[0], x: p[1], y: p[2], mw: p[3], r: p[4] })),
  station: FR.station.map((g, i) => ({ id: 'g' + i, k: 'station', nm: station(g[0]), x: g[1], y: g[2], cl: g[3] })),
  airport: FR.air.map((a, i) => ({ id: 'v' + i, k: 'airport', nm: a[0].replace(/ (International )?Airport$/i, ''), x: a[1], y: a[2], iata: a[3] })),
};
