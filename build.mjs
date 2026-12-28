// Assemble le fichier unique à partir de src/ : node build.mjs
import { readFileSync as r, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const d = new URL('./src/', import.meta.url), f = n => r(new URL(n, d), 'utf8'), js = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const font = n => r(new URL(`vendor/schibsted-grotesk-${n}-wght-normal.woff2`, d)).toString('base64');
const parts = {
  VENDOR_CSS: f('vendor/maplibre-gl.css'),
  APP_CSS: [['latin-ext', 'unicode-range:U+0100-02BA,U+1E00-1EFF;'], ['latin', 'unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212;']].map(([n, u]) => `@font-face{font-family:"Schibsted Grotesk";font-weight:400 900;${u}src:url(data:font/woff2;base64,${font(n)}) format("woff2")}\n`).join('') + f('style.css'),
  MAPLIBRE: js(f('vendor/maplibre-gl.js').replace(/\/\/# sourceMappingURL.*$/m, '')),
  FRANCE: gzipSync(f('vendor/france.json'), { level: 9 }).toString('base64'),
  APP_JS: js(`(async () => {\n'use strict';\n${['base.js', 'donnees.js', 'outils.js', 'themes.js', 'app.js'].map(f).join('\n')}\n})();`),
};
const out = f('index.html').replace(/\/\*(\w+)\*\//g, (m, k) => { if (!(k in parts)) throw new Error('bloc inconnu ' + k); return parts[k]; });
writeFileSync(new URL('./EoGIS-France.html', import.meta.url), out);
console.log('EoGIS-France.html', (out.length / 1e6).toFixed(2), 'Mo');
