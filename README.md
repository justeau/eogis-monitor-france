# EoGIS France

[Français](README.fr.md)

France and its 35,000 communes (municipalities) in a single HTML file: population, economy, risks, water, energy, transport, services and landscape, with historical maps and aerial photos. The app itself is in French.

![La Grande-Motte from the air between 1950 and 1965, before the town was built](docs/time-travel.png)

## Use it

**[Try it online](https://justeau.github.io/eogis-monitor-france/)**, or keep it on your computer:

1. **[Download EoGIS-France.html](https://github.com/justeau/eogis-monitor-france/releases/latest/download/EoGIS-France.html)** (about 5 MB, latest version).
2. Double-click it.

**On a phone:** open the online version in Chrome, then choose *Add to Home screen* and *Install* in the menu. It then opens like an app, without the browser bar, and updates itself.

There is nothing you have to install, no account and no key. An internet connection is needed for the base map and live data; INSEE figures and house prices are inside the file. Tested in Chrome and Firefox.

## What it does

- **Two levels:** the whole of France, or one commune compared with its department and the country.
- **Eight topics**, plus an overview and "Ma vue", where you mix the layers of your choice.
- **Time travel:** eleven eras, from the 18th-century Cassini map to recent photos.
- **Search (`Ctrl K`):** commune, postcode, department, station, airport, topic.
- **Map tools:** legend, distances, areas, markers, text and drawings, with GeoJSON export and import.
- **Light and dark themes**, main colour of your choice.

![Energy topic: electricity production by region, nuclear plants and very high voltage lines](docs/energy.png)

![Risks topic in the dark theme: flood zones in Orléans](docs/risks.png)

## Privacy

There is no EoGIS server, tracking or analytics. The online version is a plain file hosted by GitHub Pages. Your settings stay in your browser. The page contacts the public services directly, so each of them sees your IP address, as with any website. Companies appear as counts; an industrial site is named only if its name looks like a company's.

## Limits to know

- **Do not use it for safety decisions.** For a purchase, get the official risk report from Géorisques.
- **Weather warnings:** the open copy stopped on 17 December 2026. The page says so and links to Météo-France. Warnings will come back if the copy resumes.
- **Flood zones:** mapped only in the main at-risk areas. No colour does not mean no risk.
- **Water restrictions:** the map shows the highest level in the department; the commune page shows what applies there.
- **Overseas:** no train stations, fuel prices or clay map. Mayotte has no detailed INSEE figures. Some eras are missing.
- **Electricity by region:** the source reloads its regions one by one, so one can be missing for a few minutes. Corsica and overseas are not included.
- **House prices:** none for Alsace, Moselle and Mayotte, which the national database does not cover; shown from five sales.
- **Unemployment:** census definition, higher than the official quarterly rate.
- **Weather and air:** free service with a daily request limit.
- Public services can change or stop without notice.

## See also

[EoGIS Monitor](https://github.com/justeau/eogis-monitor): the world version, in English.

## Data and licences

The code is under the [MIT licence](LICENSE), which **does not cover the data**. See [CREDITS.md](CREDITS.md).

## Change it

The source is in `src/`. With Node.js installed, rebuild the single file with:

```bash
npm run build
```

[docs/GUIDE.md](docs/GUIDE.md) explains how the code is organised and how to add an indicator, an image or a public service, and refresh the built-in data.
