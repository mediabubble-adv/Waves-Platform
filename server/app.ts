import express from 'express';

// Indexing is off unless WAVES_INDEXABLE=true is set for an approved public deployment.
export function robotsDirective(env: NodeJS.ProcessEnv = process.env) {
  return env.WAVES_INDEXABLE === 'true' ? 'index, follow' : 'noindex, nofollow';
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Robots-Tag', robotsDirective());
    // Static assets are fingerprint-free, so cache them for a day; HTML and API responses are never cached.
    res.setHeader('Cache-Control', req.path.startsWith('/assets/') ? 'public, max-age=86400' : 'no-store');
    next();
  });
  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok', stage: 'visual-v0' }));
  // No provider, guest writes, auth simulation, payments, QR or camera endpoints in v0.
  app.use('/api', (_req, res) => res.status(503).json({
    error: 'NOT_LIVE',
    message: 'Visual preview only. Live operations are not configured.',
  }));
  return app;
}
