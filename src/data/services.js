// What is asked to each public service. GET.something() can be called at each drawing: see request() in requests.js.
// The places given to the map all have: id, k: key of the layer, nm: name, x, y: longitude and latitude.
// Others: ad: address, web, tel, and what belongs to one kind (mag, dep: earthquake, p: fuel prices, kw: charging power...).

// An operator can be a person: keep the name only if it looks like a company's, and never for a livestock farm.
const COMPANY_WORDS =
  /\b(SA|SAS|SASU|SARL|SNC|SCA|SCOP|EURL|SEM|GIE|CUMA|STE|SOCIETE|ETS|ETABLISSEMENTS?|COOP\w*|VILLE|COMMUNE|MAIRIE|METROPOLE|SYNDICAT|SIVOM|SICTOM|SMICTOM|COMMUNAUTE|CENTRE|CHU|CHRU?|HOPITAL|UNIVERSITE|FRANCE|INDUSTRIES?|SERVICES?|ENERGIES?|TRANSPORTS?|LOGISTIQUE)\b/;
const siteName = site => {
  const name = (site.raisonSociale || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase(),
    isFarm = site.bovins || site.porcs || site.volailles;
  if (isFarm) return 'Élevage';
  if (COMPANY_WORDS.test(name))
    return titleCase(site.raisonSociale).replace(
      /\b(Sa|Sas|Sasu|Sarl|Snc|Sca|Scop|Eurl|Sem|Gie|Cuma|Chu|Chru?)\b/g,
      m => m.toUpperCase(),
    );
  if (site.carriere) return 'Carrière';
  if (site.eolienne) return 'Parc éolien';
  return site.industrie ? 'Site industriel' : 'Site classé';
};
const GET = {
  // --- France ---
  powerMix: () =>
    request(
      'eco',
      'odre',
      async () =>
        (
          await queryOpendatasoft(
            'odre.opendatasoft.com',
            'eco2mix-national-tr',
            `records?limit=96&order_by=${encode('date_heure desc')}&where=${encode('consommation is not null')}`,
          )
        ).reverse(),
      10 * MIN,
    ),
  // The source deletes then reloads a whole region at each update: keep its last known value meanwhile, and ask again sooner.
  regionMix: () =>
    request(
      'regionMix',
      'odre',
      async () => {
        const o = {};
        for (const r of await queryOpendatasoft(
          'odre.opendatasoft.com',
          'eco2mix-regional-tr',
          `records?limit=100&order_by=${encode('date_heure desc')}&where=${encode('consommation is not null')}`,
        )) {
          if (o[r.code_insee_region]) continue;
          const p = ['thermique', 'nucleaire', 'eolien', 'solaire', 'hydraulique', 'bioenergies'].reduce(
            (s, k) => s + Math.max(0, +r[k] || 0),
            0,
          );
          o[r.code_insee_region] = {
            p,
            c: +r.consommation,
            v: (p / r.consommation) * 100,
            t: Date.parse(r.date_heure),
            n: r.libelle_region,
          };
        }
        for (const [k, q] of Object.entries(requests.regionMix?.v || {}))
          if (!o[k] && Date.now() - q.t < 3 * HOUR) o[k] = q;
        return o;
      },
      requests.regionMix?.v && Object.keys(requests.regionMix.v).length < 12 ? 3 * MIN : 15 * MIN,
    ),
  quake: () =>
    request(
      'quake',
      'sism',
      async () =>
        (
          await getJSON(
            `https://api.franceseisme.fr/fdsnws/event/1/query?format=json&limit=300&orderby=time&minmagnitude=1.5&minlatitude=41&maxlatitude=51.5&minlongitude=-6&maxlongitude=10&starttime=${isoDaysAgo(30)}`,
          )
        ).features
          .filter(f => /earthquake/.test(f.properties.type))
          .map(f => ({
            id: 'q' + f.id,
            k: 'quake',
            nm:
              f.properties.description?.fr?.replace(/^Tremblement de terre de magnitude [\d.]+, /, '') ||
              'Séisme',
            mag: f.properties.mag,
            t: Date.parse(f.properties.time),
            x: f.geometry.coordinates[0],
            y: f.geometry.coordinates[1],
            dep: f.properties.depth ?? f.geometry.coordinates[2],
            url: f.properties.url?.fr,
          })),
      10 * MIN,
    ),
  drought: () =>
    request(
      'drought',
      'vigieau',
      async () =>
        Object.fromEntries(
          (await getJSON('https://api.vigieau.beta.gouv.fr/api/departements')).map(d => [
            d.code,
            d.niveauGraviteMax || '',
          ]),
        ),
      6 * HOUR,
    ),
  // The open copy of the weather warnings sometimes stops: after 36 hours it is no longer shown.
  warnings: () =>
    request(
      'warnings',
      'warnings',
      async () => {
        const d = await queryOpendatasoft(
            'public.opendatasoft.com',
            'weatherref-france-vigilance-meteo-departement',
            `exports/json?select=${encode('domain_id,echeance,phenomenon,color_id,product_datetime')}&where=${encode('color_id>1')}`,
          ),
          all = d.length
            ? d
            : await queryOpendatasoft(
                'public.opendatasoft.com',
                'weatherref-france-vigilance-meteo-departement',
                `records?limit=1&select=product_datetime`,
              );
        const at = Math.max(...all.map(r => Date.parse(r.product_datetime)).filter(Boolean)),
          o = {};
        for (const r of d)
          if (r.echeance === 'J') {
            const q = (o[r.domain_id] ||= { c: 1, p: [] });
            q.p.push([r.phenomenon, r.color_id]);
            q.c = Math.max(q.c, r.color_id);
          }
        return { at, o, old: !(Date.now() - at < 36 * HOUR) };
      },
      30 * MIN,
    ),
  gauge: () =>
    request(
      'gauge',
      'hubeau',
      async () =>
        (
          await getJSON(
            HUBEAU +
              'v2/hydrometrie/referentiel/stations?en_service=true&size=10000&fields=code_station,libelle_station,longitude_station,latitude_station,libelle_cours_eau',
            45000,
          )
        ).data
          .filter(s => s.longitude_station != null)
          .map(s => ({
            id: 'h' + s.code_station,
            code: s.code_station,
            k: 'gauge',
            nm: s.libelle_station,
            river: s.libelle_cours_eau,
            x: s.longitude_station,
            y: s.latitude_station,
          })),
      12 * HOUR,
    ),
  fuel: () =>
    request(
      'fuel',
      'fuel',
      async () =>
        (
          await queryOpendatasoft(
            'data.economie.gouv.fr',
            'prix-des-carburants-en-france-flux-instantane-v2',
            `exports/json?select=${encode('id,geom,adresse,ville,gazole_prix,gazole_maj,sp95_prix,sp95_maj,e10_prix,e10_maj,sp98_prix,sp98_maj,e85_prix,e85_maj')}`,
          )
        )
          .filter(s => s.geom?.lon)
          .map(s => ({
            id: 'c' + s.id,
            k: 'fuel',
            nm: 'Station-service, ' + titleCase(s.ville),
            ad: s.adresse,
            x: s.geom.lon,
            y: s.geom.lat,
            p: [
              ['Gazole', s.gazole_prix, s.gazole_maj],
              ['SP95-E10', s.e10_prix, s.e10_maj],
              ['SP95', s.sp95_prix, s.sp95_maj],
              ['SP98', s.sp98_prix, s.sp98_maj],
              ['E85', s.e85_prix, s.e85_maj],
            ].filter(p => p[1]),
          })),
      2 * HOUR,
    ),
  fuelAvg: () =>
    request(
      'fuelAvg',
      'fuel',
      async () => {
        const r = (
          await queryOpendatasoft(
            'data.economie.gouv.fr',
            'prix-des-carburants-en-france-flux-instantane-v2',
            `records?limit=1&select=${encode(['gazole', 'e10', 'sp95', 'sp98', 'e85', 'gplc'].map(k => `avg(${k}_prix) as ${k}`).join(','))}`,
          )
        )[0];
        return r;
      },
      2 * HOUR,
    ),
  dpeFr: () => request('dpeFr', 'ademe', () => energyRatings(''), DAY),
  plants: () => request('parc', 'odre', () => powerPlants(''), DAY),
  // --- Commune ---
  outline: c =>
    request(
      'cont' + c,
      'geo',
      async () => {
        const f = await getJSON(`https://geo.api.gouv.fr/communes/${c}?fields=nom,contour,epci&format=json`),
          g = f.contour,
          r = g.type === 'Polygon' ? g.coordinates : g.coordinates.flat();
        return { g, r, epci: f.epci?.nom };
      },
      30 * DAY,
    ),
  weather: (x, y) =>
    request(
      `met${x},${y}`,
      'meteo',
      () =>
        getJSON(
          `https://api.open-meteo.com/v1/forecast?latitude=${y.toFixed(2)}&longitude=${x.toFixed(2)}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=5&timezone=auto`,
        ),
      30 * MIN,
    ),
  air: (x, y) =>
    request(
      `air${x},${y}`,
      'meteo',
      () =>
        getJSON(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${y.toFixed(2)}&longitude=${x.toFixed(2)}&current=european_aqi`,
        ),
      HOUR,
    ),
  elevation: (x, y) =>
    request(
      `alt${x},${y}`,
      'ign',
      async () => {
        const v = (
          await getJSON(
            `https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=${x}&lat=${y}&resource=ign_rge_alti_wld&zonly=true`,
          )
        ).elevations[0];
        return v > -1000 ? v : null;
      },
      30 * DAY,
    ),
  adm: c =>
    request(
      'adm' + c,
      'adm',
      async () =>
        (
          await queryOpendatasoft(
            'api-lannuaire.service-public.fr',
            'api-lannuaire-administration',
            `records?limit=100&where=${encode(`code_insee_commune="${c}"`)}&select=${encode('id,nom,adresse,telephone,site_internet,pivot,plage_ouverture')}`,
          )
        ).map((r, i) => {
          const p = s => {
              try {
                return JSON.parse(s) || [];
              } catch {
                return [];
              }
            },
            a = p(r.adresse).find(q => q.longitude) || p(r.adresse)[0] || {};
          return {
            id: 'a' + r.id,
            k: 'adm',
            nm: r.nom,
            ad: [a.numero_voie, a.code_postal, a.nom_commune].filter(Boolean).join(' '),
            x: a.longitude ? +a.longitude : null,
            y: a.latitude ? +a.latitude : null,
            tel: p(r.telephone)[0]?.valeur,
            web: safeUrl(p(r.site_internet)[0]?.valeur),
            hours: p(r.plage_ouverture),
            townHall: p(r.pivot).some(q => q.type_service_local === 'mairie'),
          };
        }),
      DAY,
    ),
  school: c =>
    request(
      'eco' + c,
      'educ',
      async () => {
        const out = [];
        for (let o = 0; o < 600; o += 100) {
          const l = await queryOpendatasoft(
            'data.education.gouv.fr',
            'fr-en-annuaire-education',
            `records?limit=100&offset=${o}&order_by=identifiant_de_l_etablissement&where=${encode(`code_commune="${c}" and etat="OUVERT" and type_etablissement in ("Ecole","Collège","Lycée","EREA","Médico-social")`)}&select=${encode('identifiant_de_l_etablissement,nom_etablissement,type_etablissement,statut_public_prive,adresse_1,telephone,web,latitude,longitude')}`,
          );
          out.push(...l);
          if (l.length < 100) break;
        }
        return [...new Map(out.map(e => [e.identifiant_de_l_etablissement, e])).values()].map(e => ({
          id: 'e' + e.identifiant_de_l_etablissement,
          k: 'school',
          nm: e.nom_etablissement,
          ty: { Ecole: 'École', EREA: 'Établissement adapté' }[e.type_etablissement] || e.type_etablissement,
          st: e.statut_public_prive,
          ad: e.adresse_1,
          tel: e.telephone,
          web: safeUrl(e.web),
          x: e.longitude,
          y: e.latitude,
        }));
      },
      DAY,
    ),
  hazardFile: c =>
    request(
      'gas' + c,
      'geor',
      async () => {
        const [a, b, d, e] = await Promise.all(
          ['gaspar/risques?', 'radon?', 'zonage_sismique?', 'gaspar/catnat?page=1&page_size=200&'].map(p =>
            getJSON(`${GEORISQUES}${p}code_insee=${c}`),
          ),
        );
        return {
          hazards: a.data?.[0]?.risques_detail || [],
          radon: +b.data?.[0]?.classe_potentiel || null,
          seismic: d.data?.[0]?.zone_sismicite,
          cat: e.data || [],
          ncat: e.results || 0,
        };
      },
      DAY,
    ),
  clay: (x, y) =>
    request(
      `arg${x},${y}`,
      'geor',
      async () => {
        const t = await (
          await fetch(`${GEORISQUES}rga?latlon=${x},${y}`, { signal: AbortSignal.timeout(20000) })
        ).text();
        return t.trim()
          ? JSON.parse(t).exposition || null
          : null; /* empty answer: point outside the map, overseas included */
      },
      DAY,
    ),
  classified: c =>
    request(
      'icp' + c,
      'geor',
      async () => {
        const d = await getJSON(`${GEORISQUES}installations_classees?code_insee=${c}&page=1&page_size=500`);
        return {
          all: d.results,
          l: d.data
            .filter(e => e.regime && e.regime !== 'Non ICPE')
            .map(e => ({
              id: 'i' + e.codeAIOT,
              k: 'classified',
              nm: siteName(e),
              x: e.longitude,
              y: e.latitude,
              reg: e.regime,
              sev: e.statutSeveso,
              ad: [e.adresse1, e.codePostal, e.commune].filter(Boolean).join(' '),
            })),
        };
      },
      DAY,
    ),
  caves: c =>
    request(
      'cav' + c,
      'geor',
      async () => (await getJSON(`${GEORISQUES}cavites?code_insee=${c}&page=1&page_size=1`)).results || 0,
      DAY,
    ),
  localDrought: (c, x, y) =>
    request(
      'vge' + c,
      'vigieau',
      async () => {
        const r = await fetch(`https://api.vigieau.beta.gouv.fr/api/zones?commune=${c}&lon=${x}&lat=${y}`, {
          signal: AbortSignal.timeout(25000),
          referrerPolicy: 'no-referrer',
        });
        if (r.status === 404) return [];
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      },
      6 * HOUR,
    ),
  tapWater: c =>
    request(
      'pot' + c,
      'hubeau',
      async () => {
        const q = p =>
            getJSON(`${HUBEAU}v1/qualite_eau_potable/resultats_dis?code_commune=${c}&sort=desc&${p}`).then(
              d => d.data,
            ),
          [a, n, d] = await Promise.all([
            q('size=1'),
            q('code_parametre=1340&size=1'),
            q('code_parametre=1345&size=1'),
          ]);
        return { a: a[0], n: n[0], d: d[0] };
      },
      DAY,
    ),
  groundwater: (x, y) =>
    request(
      `nap${x},${y}`,
      'hubeau',
      async () => {
        const r = 0.25,
          d = (
            await getJSON(
              `${HUBEAU}v1/niveaux_nappes/stations?bbox=${[x - r, y - r, x + r, y + r].map(v => v.toFixed(3))}&date_recherche=${isoDaysAgo(20).slice(0, 10)}&size=500`,
            )
          ).data
            .filter(s => Date.now() - Date.parse(s.date_fin_mesure) < 60 * DAY)
            .sort((a, b) => distanceKm(x, y, a.x, a.y) - distanceKm(x, y, b.x, b.y))[0];
        if (!d) return null;
        const m = (
          await getJSON(
            `${HUBEAU}v1/niveaux_nappes/chroniques?code_bss=${encode(d.code_bss)}&date_debut_mesure=${isoDaysAgo(730).slice(0, 10)}&size=5000&fields=date_mesure,niveau_nappe_eau,profondeur_nappe`,
          )
        ).data;
        return m.length > 5
          ? { nm: d.nom_commune, code: d.code_bss, dist: distanceKm(x, y, d.x, d.y), m }
          : null;
      },
      12 * HOUR,
    ),
  flow: c =>
    request(
      'deb' + c,
      'hubeau',
      async () => {
        const q = g =>
          getJSON(
            `${HUBEAU}v2/hydrometrie/observations_tr?code_entite=${c}&grandeur_hydro=${g}&size=2000&sort=desc&fields=date_obs,resultat_obs`,
          ).then(d =>
            d.data
              .filter(o => o.resultat_obs != null)
              .map(o => [Date.parse(o.date_obs), o.resultat_obs / 1000])
              .sort((a, b) => a[0] - b[0]),
          );
        const [H, Q] = await Promise.all([q('H'), q('Q')]);
        return { H, Q };
      },
      15 * MIN,
    ),
  charger: c =>
    request(
      'bor' + c,
      'odre',
      async () => {
        const o = {};
        let n = 0;
        for (let f = 0; f < 1000; f += 100) {
          const l = await queryOpendatasoft(
            'odre.opendatasoft.com',
            'bornes-irve',
            `records?limit=100&offset=${f}&order_by=id_pdc_itinerance&where=${encode(`code_insee_commune="${c}"`)}&select=${encode('id_station_itinerance,nom_station,nom_operateur,adresse_station,coordonneesxy,puissance_nominale,nbre_pdc')}`,
          );
          for (const b of l) {
            n++;
            let p = b.coordonneesxy || {},
              x = p.lon,
              y = p.lat;
            const i = communeIndex.get(c);
            if (
              x != null &&
              // Some stations have their longitude and latitude swapped.
              distanceKm(x, y, communes.x[i], communes.y[i]) > 80 &&
              distanceKm(y, x, communes.x[i], communes.y[i]) < 80
            )
              [x, y] = [y, x];
            const id = 'b' + (b.id_station_itinerance || n),
              s = (o[id] ||= {
                id,
                k: 'charger',
                nm: b.nom_station || 'Station de recharge',
                op: b.nom_operateur,
                ad: b.adresse_station,
                x,
                y,
                n: 0,
                kw: 0,
              });
            s.n++;
            s.kw = Math.max(
              s.kw,
              b.puissance_nominale > 1000 ? b.puissance_nominale / 1000 : b.puissance_nominale || 0,
            );
          }
          if (l.length < 100) break;
        }
        return { n, l: Object.values(o) };
      },
      DAY,
    ),
  dpe: c => request('dpe' + c, 'ademe', () => energyRatings(c), DAY),
  plantsIn: c => request('par' + c, 'odre', () => powerPlants(c), DAY),
  shop: (c, r) =>
    request(
      'sho' + c,
      'osm',
      async () => {
        const q = r.flat(),
          b = [
            Math.min(...q.map(p => p[1])),
            Math.min(...q.map(p => p[0])),
            Math.max(...q.map(p => p[1])),
            Math.max(...q.map(p => p[0])),
          ]
            .map(v => v.toFixed(4))
            .join(','),
          body =
            'data=' +
            encode(
              `[out:json][timeout:40];(nwr[shop~"^(bakery|supermarket|convenience|butcher|greengrocer|hairdresser|florist|clothes|books|hardware)$"](${b});nwr[amenity~"^(restaurant|cafe|bar|fast_food|pharmacy|bank|post_office|marketplace|cinema)$"](${b}););out tags center 4000;`,
            );
        let err;
        // These servers are often busy: try the next one.
        for (const u of ['overpass-api.de', 'overpass.openstreetmap.fr', 'overpass.kumi.systems'])
          try {
            return (
              await getJSON(`https://${u}/api/interpreter`, 45000, {
                method: 'POST',
                body,
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              })
            ).elements
              .map(e => ({
                id: 's' + e.type + e.id,
                k: 'shop',
                ty: SHOP_NAMES[e.tags.shop] || SHOP_NAMES[e.tags.amenity],
                nm: e.tags.name || SHOP_NAMES[e.tags.shop] || SHOP_NAMES[e.tags.amenity],
                x: e.lon ?? e.center?.lon,
                y: e.lat ?? e.center?.lat,
                ho: e.tags.opening_hours,
                url: `https://www.openstreetmap.org/${e.type}/${e.id}`,
              }))
              .filter(e => e.ty && e.x != null && isInRings(e.x, e.y, r));
          } catch (e) {
            err = e;
          }
        throw err;
      },
      DAY,
    ),
};
// '' for the whole country, or the code of a commune.
const energyRatings = async commune => {
  const d = await getJSON(
    `https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/values_agg?field=etiquette_dpe&size=0${commune && '&qs=code_insee_ban:' + commune}`,
  );
  return { n: d.total, v: Object.fromEntries(d.aggs.map(a => [a.value, a.total])) };
};
const powerPlants = async commune =>
  (
    await queryOpendatasoft(
      'odre.opendatasoft.com',
      'registre-national-installation-production-stockage-electricite-agrege',
      `records?limit=20&group_by=filiere&select=${encode('sum(puismaxinstallee) as p,sum(nbinstallations) as i')}${commune && '&where=' + encode(`codeinseecommune="${commune}"`)}`,
    )
  )
    .filter(r => r.p > 0 && r.filiere)
    .map(r => [r.filiere, r.p / 1000, r.i])
    .sort((a, b) => b[1] - a[1]);
