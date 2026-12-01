import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withDatabase, connection } from './mysql-test-database.mjs';

const workerPath = fileURLToPath(new URL('../../server/booking/outbox-worker.mjs', import.meta.url));
const sinkModule = fileURLToPath(new URL('./fixtures/file-event-sink.mjs', import.meta.url));

// Runs the worker as a separate Node process, the way it runs in production.
function runWorker(args, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [workerPath, ...args], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

const workerEnv = (database) => ({
  BOOKING_MYSQL_HOST: connection.host,
  BOOKING_MYSQL_PORT: String(connection.port),
  BOOKING_MYSQL_USER: connection.user,
  BOOKING_MYSQL_PASSWORD: connection.password,
  BOOKING_MYSQL_DATABASE: database,
});

const confirmedRecord = (idempotencyKey) => ({
  idempotencyKey,
  bookingMode: 'instant',
  productId: 'beach-day-test',
  sessionId: 'session-test-2026-12-15-am',
  quoteId: 'quote-test-1',
  acceptedPolicyVersion: 'cancel-test-v1',
  party: { adults: 2, children: 0 },
  guest: { fullName: 'Mina Soliman', email: 'mina@example.test', phone: '+201000000000' },
  priceSnapshot: { amountMinor: 125000, currency: 'EGP' },
  policyVersion: 'cancel-test-v1',
  createdAt: '2026-12-01T04:00:00.000Z',
  status: 'confirmed',
  paymentStatus: 'paid',
  inventoryReference: 'inventory-test-001',
  outcome: 'confirmed',
  confirmedAt: '2026-12-01T04:00:01.000Z',
});

test('a separate worker process delivers events the web process left unpublished, then exits', async () => {
  await withDatabase(async ({ reservations, pool, database }) => {
    // The web process saves the confirmation and its event; the bus is unavailable, so nothing is published.
    await reservations.confirmWithEvent(confirmedRecord('worker-001'), {
      eventId: 'reservation.confirmed:worker-001',
      type: 'reservation.confirmed',
      occurredAt: '2026-12-01T04:00:01.000Z',
    });
    const sinkFile = join(tmpdir(), `waves-worker-sink-${randomUUID()}.jsonl`);

    const result = await runWorker(['--once'], {
      ...workerEnv(database),
      BOOKING_EVENT_SINK_MODULE: sinkModule,
      BOOKING_TEST_SINK_FILE: sinkFile,
    });

    assert.equal(result.code, 0, `worker must exit cleanly: ${result.stderr}`);
    const sinkText = await readFile(sinkFile, 'utf8').catch(() => '');
    assert.notEqual(sinkText, '', 'the worker must deliver the pending event to the sink');
    const delivered = sinkText.trim().split('\n').map((line) => JSON.parse(line));
    assert.deepEqual(delivered.map((event) => event.eventId), ['reservation.confirmed:worker-001']);
    const [[{ pending }]] = await pool.query('SELECT COUNT(*) AS pending FROM booking_outbox WHERE published_at IS NULL');
    assert.equal(pending, 0, 'the worker must mark what it delivered');
  });
});

test('the worker refuses to start without an explicit event sink, so no event is marked delivered by mistake', async () => {
  await withDatabase(async ({ reservations, pool, database }) => {
    await reservations.confirmWithEvent(confirmedRecord('worker-002'), {
      eventId: 'reservation.confirmed:worker-002',
      type: 'reservation.confirmed',
      occurredAt: '2026-12-01T04:00:01.000Z',
    });

    const result = await runWorker(['--once'], workerEnv(database));

    assert.notEqual(result.code, 0, 'a worker with no sink must not exit cleanly');
    assert.match(result.stderr, /BOOKING_EVENT_SINK_MODULE/);
    const [[{ pending }]] = await pool.query('SELECT COUNT(*) AS pending FROM booking_outbox WHERE published_at IS NULL');
    assert.equal(pending, 1, 'no event may be marked delivered when no sink exists');
  });
});
