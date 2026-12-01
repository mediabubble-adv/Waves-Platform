import express from 'express';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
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
