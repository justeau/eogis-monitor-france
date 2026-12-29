// Builds the single file from src/: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MODULES } from './src/modules.mjs';

const source = new URL('./src/', import.meta.url),
  read = name => readFileSync(new URL(name, source), 'utf8');
// Inside a page, these two pieces of text would end or hide a script.
const safeScript = code => code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

function fontFace(name, range) {
  const file = readFileSync(new URL(`vendor/schibsted-grotesk-${name}-wght-normal.woff2`, source));
  return `@font-face{font-family:"Schibsted Grotesk";font-weight:400 900;unicode-range:${range};src:url(data:font/woff2;base64,${file.toString('base64')}) format("woff2")}\n`;
}
const fonts =
  fontFace('latin-ext', 'U+0100-02BA,U+1E00-1EFF') +
  fontFace(
    'latin',
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212',
  );
// The page waits for its data to be unpacked, hence the async function.
const script = `(async () => {\n'use strict';\n${MODULES.map(read).join('\n')}\n})();`;
new Function(script); // stops here on a syntax error or a name declared twice

// Each part replaces the comment of the same name in src/index.html.
const parts = {
  VENDOR_CSS: read('vendor/maplibre-gl.css'),
  APP_CSS: fonts + read('style.css'),
  MAPLIBRE: safeScript(read('vendor/maplibre-gl.js').replace(/\/\/# sourceMappingURL.*$/m, '')),
  FRANCE: gzipSync(read('vendor/france.json'), { level: 9 }).toString('base64'),
  APP_JS: safeScript(script),
};
const page = read('index.html').replace(/\/\*(\w+)\*\//g, (_, name) => {
  if (!(name in parts)) throw new Error('unknown block ' + name);
  return parts[name];
});
writeFileSync(new URL('./EoGIS-France.html', import.meta.url), page);
console.log('EoGIS-France.html', (page.length / 1e6).toFixed(2), 'MB');
