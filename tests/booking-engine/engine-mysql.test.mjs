import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookingEngine } from '../../server/booking/booking-engine.mjs';
import { withDatabase } from './mysql-test-database.mjs';

const quote = {
  id: 'quote-test-1',
  amountMinor: 125000,
  currency: 'EGP',
  policyVersion: 'cancel-test-v1',
  paymentRequired: true,
  status: 'available',
};

const command = {
  idempotencyKey: 'race-same-key-001',
  bookingMode: 'instant',
  productId: 'beach-day-test',
  sessionId: 'session-test-2026-12-15-am',
  quoteId: quote.id,
  acceptedPolicyVersion: quote.policyVersion,
  party: { adults: 2, children: 0 },
  guest: { fullName: 'Mina Soliman', email: 'mina@example.test', phone: '+201000000000' },
};

// Providers that, like real ones, treat a repeated idempotency key as the same request.
function idempotentProviders() {
  const confirmations = new Map();
  const authorizations = new Map();
  return {
    inventory: {
      async getQuote() { return { ...quote }; },
      async confirm({ idempotencyKey }) {
        if (!confirmations.has(idempotencyKey)) confirmations.set(idempotencyKey, 'inventory-test-001');
        return { status: 'confirmed', inventoryReference: confirmations.get(idempotencyKey) };
      },
    },
    payments: {
      async authorize({ idempotencyKey }) {
        if (!authorizations.has(idempotencyKey)) authorizations.set(idempotencyKey, 'payment-test-001');
        return { status: 'paid', providerReference: authorizations.get(idempotencyKey) };
      },
    },
  };
}

test('two engines racing one idempotency key through one MySQL database yield one reservation, one event and one outcome', async () => {
  await withDatabase(async ({ reservations, pool }) => {
    const events = [];
    const eventBus = { async publish(event) { events.push(event); } };
    const providers = idempotentProviders();
    const engineOptions = {
      ...providers,
      reservations,
      events: eventBus,
      instantBookingEnabled: true,
      partyLimits: { products: { 'beach-day-test': { maxPartySize: 4 } }, sessions: {} },
      clock: () => new Date('2026-12-01T04:00:00.000Z'),
    };
    const engineA = createBookingEngine(engineOptions);
    const engineB = createBookingEngine(engineOptions);

    const settle = (promise) => promise.catch((error) => ({ thrown: error.message }));
    const [first, second] = await Promise.all([
      settle(engineA.submit(command)),
      settle(engineB.submit(command)),
    ]);

    assert.equal(first.outcome, 'confirmed', `first submission: ${JSON.stringify(first)}`);
    assert.equal(second.outcome, 'confirmed', `second submission: ${JSON.stringify(second)}`);
    assert.equal(second.reservation.id, first.reservation.id);
    const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM booking_reservations');
    assert.equal(count, 1);
    assert.equal(events.filter((event) => event.type === 'reservation.confirmed').length, 1, 'the losing submission must not publish a second confirmation');
  });
});

test('two engines racing one key with different party details: the second is a conflict, not the first booking', async () => {
  await withDatabase(async ({ reservations, pool }) => {
    const events = [];
    const eventBus = { async publish(event) { events.push(event); } };
    const engineOptions = {
      ...idempotentProviders(),
      reservations,
      events: eventBus,
      instantBookingEnabled: true,
      partyLimits: { products: { 'beach-day-test': { maxPartySize: 4 } }, sessions: {} },
      clock: () => new Date('2026-12-01T04:00:00.000Z'),
    };
    const engineA = createBookingEngine(engineOptions);
    const engineB = createBookingEngine(engineOptions);

    const settle = (promise) => promise.catch((error) => ({ thrown: error.message }));
    const [first, second] = await Promise.all([
      settle(engineA.submit(command)),
      settle(engineB.submit({ ...command, party: { adults: 3, children: 0 } })),
    ]);

    assert.equal(first.outcome, 'confirmed', `first submission: ${JSON.stringify(first)}`);
    assert.equal(second.outcome, 'conflict', `a different request reusing the key must not receive the first booking: ${JSON.stringify(second)}`);
    assert.equal(second.reservation, undefined);
    const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM booking_reservations');
    assert.equal(count, 1);
    assert.equal(events.filter((event) => event.type === 'reservation.confirmed').length, 1);
  });
});
