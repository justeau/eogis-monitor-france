// The files and the built page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { MODULES } from '../src/modules.mjs';
import { read } from './page.mjs';

const PAGE = 'EoGIS-France.html';
const script = MODULES.map(file => read('src/' + file)).join('\n');

test('every file of src/ is in the list', () => {
  const files = readdirSync(new URL('../src/', import.meta.url), { recursive: true })
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => file.endsWith('.js') && !file.startsWith('vendor/'));
  assert.deepEqual([...MODULES].sort(), files.sort());
});

test('the built page is up to date', () => {
  const page = read(PAGE);
  assert.ok(page.includes(read('src/style.css').trim()), 'run: npm run build');
  for (const file of MODULES)
    assert.ok(
      page.includes(
        read('src/' + file)
          .replace(/<\/script/gi, '<\\/script')
          .trim(),
      ),
      `${file}: run npm run build`,
    );
});

test('the installable version knows its files', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  for (const icon of manifest.icons) assert.ok(read(icon.src).length, icon.src);
  assert.match(read('index.html'), new RegExp(PAGE));
});

test('the page is allowed to contact its sources', () => {
  const allowed = read('src/index.html')
    .match(/connect-src([^;]*)/)[1]
    .split(' ');
  for (const [, site] of script.matchAll(/(?:getJSON|fetch)\(\s*[`'](https:\/\/[^/`'$]+)/g))
    assert.ok(allowed.includes(site), `add ${site} to connect-src in src/index.html`);
});
