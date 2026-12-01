import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const origin = process.argv[2];
assert.ok(origin, 'Supply the actual declared Preview origin as the first argument.');
const manifestResponse = await fetch(`${origin}/manus-routes.json`);
assert.equal(manifestResponse.status, 200);
assert.match(manifestResponse.headers.get('content-type'), /application\/json/);
const manifest = await manifestResponse.json();
const expected = JSON.parse(await readFile('client/public/manus-routes.json', 'utf8'));
assert.deepEqual(manifest, expected);
for (const { path } of manifest.routes) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.match(html, /noindex, nofollow/);
  if (path.startsWith('/ar')) assert.ok(html.includes('<html lang="ar" dir="rtl">'));
  console.log(`${path} 200`);
}
for (const asset of [
  '/health', '/assets/waves-mark-small.png', '/assets/fonts/fraunces.woff2',
  '/assets/fonts/dm-sans.woff2', '/assets/fonts/ibm-plex-arabic.woff2',
  '/assets/fonts/ibm-plex-arabic-medium.woff2', '/src/main.tsx',
]) {
  const response = await fetch(origin + asset);
  assert.equal(response.status, 200, asset);
  console.log(`${asset} 200`);
}
assert.equal((await fetch(`${origin}/assets/missing.png`)).status, 404);
assert.equal((await fetch(`${origin}/missing`)).status, 404);
const api = await fetch(`${origin}/api/bookings`);
assert.equal(api.status, 503);
assert.equal((await api.json()).error, 'NOT_LIVE');
console.log('Route manifest, assets, Arabic shell, 404s and disabled API verified.');
