import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createServer as createNetServer } from 'node:net';
import type { RequestListener } from 'node:http';

let createApp: (() => RequestListener) | undefined;
let loadError: unknown;
try { ({ createApp } = await import('../../server/app.ts')); }
catch (error) { loadError = error; }

async function getEphemeralPort(): Promise<number> {
  const probe = createNetServer();
  await new Promise<void>((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const address = probe.address();
  assert.ok(address && typeof address !== 'string');
  await new Promise<void>((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  return address.port;
}

test('public destination routes are served over HTTP in English and Arabic', async () => {
  const port = await getEphemeralPort();
  const server = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server/index.ts'], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: 'development', HOST: '127.0.0.1', PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  let startupError = '';
  server.stdout?.on('data', chunk => { output += chunk.toString(); });
  server.stderr?.on('data', chunk => { output += chunk.toString(); });
  server.on('error', error => { startupError = String(error); });
  const origin = `http://127.0.0.1:${port}`;

  try {
    let ready = false;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if (server.exitCode !== null || server.signalCode !== null) break;
      try {
        const health = await fetch(`${origin}/health`);
        if (health.status === 200) { ready = true; break; }
      } catch { /* The app has not bound its isolated port yet. */ }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready, `Waves server should start before route assertions: ${startupError} ${output}`);

    for (const page of [
      { path: '/beach', lang: 'en', dir: 'ltr' },
      { path: '/island', lang: 'en', dir: 'ltr' },
      { path: '/ar/beach', lang: 'ar', dir: 'rtl' },
      { path: '/ar/island', lang: 'ar', dir: 'rtl' },
    ]) {
      const response = await fetch(`${origin}${page.path}`);
      assert.equal(response.status, 200, `${page.path} should be served as a page`);
      const html = await response.text();
      assert.ok(html.includes(`<html lang="${page.lang}" dir="${page.dir}">`), `${page.path} should keep its document language and direction`);
    }
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      await new Promise<void>(resolve => {
        const forceStop = setTimeout(() => server.kill('SIGKILL'), 3000);
        forceStop.unref();
        server.once('exit', () => { clearTimeout(forceStop); resolve(); });
        server.kill();
      });
    }
  }
});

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
