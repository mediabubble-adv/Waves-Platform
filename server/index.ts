import express from 'express';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createApp, robotsDirective } from './app';

const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || (production ? '3000' : ''));
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('Declare the Session PORT before starting the local dev service.');
}
const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
const root = process.cwd();
const publicRoot = path.resolve(root, production ? 'dist/public' : 'client/public');
const app = createApp();
const httpServer = createServer(app);
const manifest = JSON.parse(await readFile(path.join(publicRoot, 'manus-routes.json'), 'utf8')) as { routes: Array<{ path: string }> };
const pagePaths = new Set(manifest.routes.map(route => route.path));
app.get('/manus-routes.json', (_req, res) => res.type('application/json').sendFile(path.join(publicRoot, 'manus-routes.json')));
let vite: Awaited<ReturnType<typeof import('vite')['createServer']>> | undefined;
if (!production) {
  const { createServer: createViteServer } = await import('vite');
  vite = await createViteServer({
    configFile: path.resolve(root, 'vite.config.ts'),
    server: { middlewareMode: true, hmr: { server: httpServer } },
    appType: 'custom',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(publicRoot, { index: false, maxAge: '1d' }));
}
app.use(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.sendStatus(405);
  const requested = req.path.replace(/\/$/, '') || '/';
  if (/\.(?:css|js|png|jpg|svg|ttf|woff2|json)$/.test(requested)) return res.sendStatus(404);
  try {
    let html = await readFile(path.resolve(root, production ? 'dist/public/index.html' : 'client/index.html'), 'utf8');
    if (vite) html = await vite.transformIndexHtml(req.originalUrl, html);
    const arabic = requested === '/ar' || requested.startsWith('/ar/');
    if (arabic) html = html.replace('<html lang="en" dir="ltr">', '<html lang="ar" dir="rtl">');
    html = html.replace('<meta name="robots" content="noindex, nofollow" />', `<meta name="robots" content="${robotsDirective()}" />`);
    res.status(pagePaths.has(requested) ? 200 : 404).type('html').send(html);
  } catch (error) { next(error); }
});
httpServer.on('error', error => { console.error(error); process.exitCode = 1; });
httpServer.listen(port, host, () => console.log(`Waves visual v0 listening on ${host}:${port}`));
