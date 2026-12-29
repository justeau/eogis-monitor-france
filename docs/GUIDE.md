# How EoGIS France is made

For anyone who wants to understand or change the code. You need [Node.js](https://nodejs.org) 22 or later, nothing else: no package to install.

```bash
npm run build     # makes EoGIS-France.html from src/
npm test          # checks calculations, lists and the built page
```

Never edit `EoGIS-France.html` by hand: the build overwrites it. To try a change, build, then open the file in a browser.

The page is in French, the code and its comments are in English.

## The parts

| In `src/` | What it holds |
| --- | --- |
| `layers.js`, `topics.js` | Everything that can be shown on the map, and the topics that group it. |
| `data/` | The communes and their figures, the indicators, the requests to public services. |
| `map/` | The map: its layers, coloured areas, images, places. |
| `panel/` | The panel on the right. `france.js` and `commune.js` hold the page of each topic at each level. |
| `ui/` | Everything else: helpers, state of the page, legend, time travel, search. |
| `tools/` | Measures and drawings on the map. |
| `modules.mjs` | The list of files, in order. |
| `index.html`, `style.css` | The page and its look. |
| `vendor/` | The map library, the font, and `france.json`: communes, INSEE figures, house prices, stations. |

**One script.** The build joins the files of `src/modules.mjs` into a single script. Files therefore use each other's names without importing them, and two files cannot declare the same name. A new file must be added to the list.

Each file starts with a few lines about its role. Those of `data/communes.js` (a commune), `data/services.js` (a place) and `ui/state.js` (the state of the page) describe the data that everything else uses.

## Where the figures come from

- **Embedded.** INSEE figures and house prices are in the file, one list per column. `data/indicators.js` turns them into indicators for a commune, a department or the country.
- **Asked when needed.** Everything else goes through `request()` in `data/requests.js`. While it draws, a page calls for example `GET.quake()`: it gets at once what is known, and the request starts if necessary. When the answer arrives, `render()` draws the page again, this time with it.

A click changes `state`, then calls `render()` or the part concerned.

## Recipes

After each one: `npm run build`, then `npm test`. The tests say what is missing.

**Change a text.** Texts are written where they are used: search for the sentence in `src/`. Those of the map tools are in `tools/texts.js`.

**Add an indicator** from a column already in the page (they are listed in `scripts/prepare.py`):

1. `data/indicators.js`: a new entry in `INDICATORS`; the letters are explained at the top of the file.
2. `style.css`: its colour, `--<key>`, once for the light theme and once for the dark one.
3. `topics.js`: its key in the `more` list of a topic.
4. `panel/commune.js`: its key in a `comparison([...])`, to show it on the page of a commune.

**Add an image layer** of the IGN: an entry in `LAYERS`, in `layers.js`, with `ras: ignTiles('NAME.OF.THE.LAYER')`, then its key in a topic. For another site, also add its address in `index.html`, in the lists of sites the page may contact.

**Add a public service.**

1. `data/requests.js`: its name and licence in `SOURCES`.
2. `data/services.js`: a function in `GET` that calls `request()`.
3. `index.html`: its address in `connect-src`.
4. Use it in a page of `panel/`, or as places on the map with `pt` in `layers.js`.
5. `CREDITS.md`: its name and licence.

Before choosing a service, check that it needs no key and that it lets a web page read it: some refuse.

**Refresh the embedded data.** `scripts/prepare.py` needs Python 3 and the "Dossier complet" of INSEE; everything is explained at its top. When INSEE changes year, update the column names in the script and in `src/`, then the years written in the texts and in `CREDITS.md`.

## Things to know

- **Names kept in browsers.** Settings and drawings are saved under the names used in the code. Renaming a field loses them; comments say where.
- **Averages.** The value of a department is not the average of its communes: numerators and denominators are added up first. Medians cannot be added, so they are weighted by population, which is only close.
- **EoGIS Monitor** uses the same map tools. A correction in `src/tools/` also belongs in [its repository](https://github.com/justeau/eogis-monitor).
- **Online version.** `index.html` leads to the page; `manifest.webmanifest`, `icons/` and `sw.js` let a phone install it. A new version shows the second time it is opened.
- **Formatting.** The code follows [Prettier](https://prettier.io), with the settings of `.prettierrc.json`: `npx prettier --write src test`.

## Publish a new version

1. Build and test, then raise the version in `package.json`.
2. Commit and push to `main`: the online version follows within a few minutes.
3. Create a release on GitHub and attach `EoGIS-France.html`, so that the download link of the README gives the new file.
