import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { RequestListener } from 'node:http';

let createApp: (() => RequestListener) | undefined;
let loadError: unknown;
try { ({ createApp } = await import('../../server/app.ts')); }
catch (error) { loadError = error; }

test('v0 server rejects operational API requests without simulating successful bookings', async () => {
  assert.equal(typeof createApp, 'function', `server safety handler missing: ${String(loadError)}`);
  const server = createServer(createApp!());
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const origin = `http://127.0.0.1:${address.port}`;
  try {
    const response = await fetch(`${origin}/api/bookings`, { method: 'POST' });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.deepEqual(await response.json(), { error: 'NOT_LIVE', message: 'Visual preview only. Live operations are not configured.' });
    const health = await fetch(`${origin}/health`);
    assert.equal(health.status, 200);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
