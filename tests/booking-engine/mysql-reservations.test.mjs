import test from 'node:test';
import assert from 'node:assert/strict';
import { withDatabase } from './mysql-test-database.mjs';

// Synthetic record shaped like the engine's baseRecord plus the confirmation fields.
const recordFixture = (overrides = {}) => ({
  idempotencyKey: 'mysql-key-001',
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
  paymentReference: 'payment-test-001',
  outcome: 'confirmed',
  confirmedAt: '2026-12-01T04:00:01.000Z',
  ...overrides,
});

const eventFixture = (idempotencyKey) => ({
  eventId: `reservation.confirmed:${idempotencyKey}`,
  type: 'reservation.confirmed',
  occurredAt: '2026-12-01T04:00:01.000Z',
});

test('a second reservation with the same idempotency key is refused and only one row is stored', async () => {
  await withDatabase(async ({ reservations, pool }) => {
    await reservations.create(recordFixture());

    await assert.rejects(
      reservations.create(recordFixture()),
      (error) => error?.code === 'DUPLICATE_IDEMPOTENCY_KEY',
      'the database must enforce one reservation per idempotency key',
    );
    const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM booking_reservations');
    assert.equal(count, 1);
  });
});

test('a saved reservation is found again by its idempotency key with its price and policy snapshot intact', async () => {
  await withDatabase(async ({ reservations }) => {
    const saved = await reservations.create(recordFixture());
    assert.ok(saved, 'create must return the saved reservation');

    const found = await reservations.findByIdempotencyKey('mysql-key-001');
    assert.ok(found, 'the saved reservation must be found by its idempotency key');

    assert.equal(found.id, saved.id);
    assert.equal(found.priceSnapshot.amountMinor, 125000);
    assert.equal(found.priceSnapshot.currency, 'EGP');
    assert.equal(found.policyVersion, 'cancel-test-v1');
    assert.equal(found.inventoryReference, 'inventory-test-001');
    assert.deepEqual(found.party, { adults: 2, children: 0 });
    assert.equal(found.createdAt, '2026-12-01T04:00:00.000Z');
    assert.equal(await reservations.findByIdempotencyKey('no-such-key'), null);
  });
});

test('a confirmation and its outbox event are saved together, and the event is refused if it cannot be stored', async () => {
  await withDatabase(async ({ reservations, pool }) => {
    const first = await reservations.confirmWithEvent(recordFixture({ idempotencyKey: 'atomic-first' }), eventFixture('atomic-first'));
    assert.ok(first, 'the first confirmation must be saved');

    // The second booking reuses the first event ID, so its outbox insert violates the unique constraint.
    await assert.rejects(
      reservations.confirmWithEvent(recordFixture({ idempotencyKey: 'atomic-second' }), eventFixture('atomic-first')),
      'a confirmation whose event cannot be stored must not be saved',
    );
    const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM booking_reservations');
    assert.equal(count, 1, 'the rolled-back confirmation must not leave a reservation row');
  });
});

test('the outbox lists unpublished confirmation events, and stops listing them once marked published', async () => {
  await withDatabase(async ({ reservations }) => {
    const saved = await reservations.confirmWithEvent(recordFixture(), eventFixture('mysql-key-001'));
    assert.ok(saved, 'confirmWithEvent must return the saved reservation');

    const pending = await reservations.findUnpublishedEvents();
    assert.deepEqual(pending.map((event) => event.eventId), ['reservation.confirmed:mysql-key-001']);
    assert.equal(pending[0].reservationId, saved.id);
    assert.equal(pending[0].publishedAt, undefined);

    await reservations.markEventPublished('reservation.confirmed:mysql-key-001');
    assert.deepEqual(await reservations.findUnpublishedEvents(), []);
    assert.ok((await reservations.findOutboxEvent('reservation.confirmed:mysql-key-001')).publishedAt);
  });
});
