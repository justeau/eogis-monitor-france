// Runs the code of the page in Node, without a browser: enough for data and calculations, not for the display.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MODULES } from '../src/modules.mjs';

export const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

// Files up to the state of the page. The next ones need a real map.
const HEADLESS = MODULES.slice(0, MODULES.indexOf('ui/state.js') + 1);

// Stands for any element or browser function: every call and every property gives it back.
const anything = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => '' : anything),
  apply: () => anything,
  set: () => true,
});

// names: what the test wants to use. Gives an object with these names.
export function loadPage(...names) {
  const france = {
    textContent: gzipSync(read('src/vendor/france.json'), { level: 1 }).toString('base64'),
    remove() {},
  };
  const browser = {
    document: new Proxy(
      { querySelector: selector => (selector === '#france' ? france : anything) },
      { get: (own, key) => own[key] ?? anything },
    ),
    window: globalThis,
    localStorage: { getItem: () => null, setItem() {} },
    matchMedia: () => ({ matches: true }),
    innerWidth: 1400,
    maplibregl: anything,
  };
  const code = HEADLESS.map(file => read('src/' + file)).join('\n'),
    AsyncFunction = (async () => {}).constructor;
  return new AsyncFunction(...Object.keys(browser), `'use strict';\n${code}\nreturn { ${names} };`)(
    ...Object.values(browser),
  );
}
