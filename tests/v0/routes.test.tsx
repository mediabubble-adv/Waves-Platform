import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// The server returns 404 for any page path missing from this manifest, so it must match the app's routes exactly.
let pageRoutes: string[] | undefined;
let loadError: unknown;
try { ({ pageRoutes } = await import('../../client/src/App.tsx')); }
catch (error) { loadError = error; }

test('the server route manifest lists exactly the app routes', () => {
  assert.ok(Array.isArray(pageRoutes), `App routes are not loadable: ${String(loadError)}`);
  const manifest = JSON.parse(readFileSync(path.resolve('client/public/manus-routes.json'), 'utf8')) as { routes: Array<{ path: string }> };
  const listed = manifest.routes.map(route => route.path).sort();
  assert.deepEqual(listed, [...pageRoutes!].sort());
});
