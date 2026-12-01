// Separate durable process that delivers the booking outbox to the event sink.
// It runs outside the web server. It refuses to start without an explicit event sink, because a
// missing consumer must never be treated as a successful delivery.
//
// Usage:
//   BOOKING_EVENT_SINK_MODULE=<path> node server/booking/outbox-worker.mjs --once   (one pass, then exit)
//   BOOKING_EVENT_SINK_MODULE=<path> node server/booking/outbox-worker.mjs          (repeat until stopped)
//
// The sink module must export createEventSink(), returning an object with publish(event).
import { pathToFileURL } from 'node:url';
import mysql from 'mysql2/promise';
import { createMysqlReservations } from './mysql-reservations.mjs';
import { createDrainScheduler } from './drain-scheduler.mjs';
import { drainOutbox } from './outbox.mjs';

export async function loadEventSink(modulePath) {
  const sinkModule = await import(pathToFileURL(modulePath).href);
  if (typeof sinkModule.createEventSink !== 'function') {
    throw new Error('BOOKING_EVENT_SINK_MODULE must export createEventSink()');
  }
  return sinkModule.createEventSink();
}

export async function runWorker(argv, env, { onReady } = {}) {
  const sinkPath = env.BOOKING_EVENT_SINK_MODULE;
  if (!sinkPath) {
    throw new Error('No event sink configured: set BOOKING_EVENT_SINK_MODULE. The outbox worker refuses to start so no event is marked delivered without a consumer.');
  }
  const events = await loadEventSink(sinkPath);
  const pool = mysql.createPool({
    host: env.BOOKING_MYSQL_HOST ?? '127.0.0.1',
    port: Number(env.BOOKING_MYSQL_PORT ?? 3306),
    user: env.BOOKING_MYSQL_USER ?? 'root',
    password: env.BOOKING_MYSQL_PASSWORD ?? '',
    database: env.BOOKING_MYSQL_DATABASE,
    timezone: 'Z',
    connectionLimit: 2,
  });
  const reservations = createMysqlReservations({ pool });
  const drain = () => drainOutbox({ reservations, events });

  try {
    if (argv.includes('--once')) {
      return { delivered: await drain() };
    }
    const scheduler = createDrainScheduler({ engine: { drainPendingEvents: drain }, intervalMs: Number(env.BOOKING_OUTBOX_INTERVAL_MS ?? 30000) });
    scheduler.start();
    await new Promise((resolve) => {
      const shutdown = () => { scheduler.stop(); resolve(); };
      process.once('SIGTERM', shutdown);
      process.once('SIGINT', shutdown);
      onReady?.();
    });
    return { delivered: null };
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runWorker(process.argv.slice(2), process.env)
    .then((result) => {
      if (result.delivered !== null) console.log(`delivered ${result.delivered}`);
    })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
