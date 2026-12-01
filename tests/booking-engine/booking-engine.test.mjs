import test from 'node:test';
import assert from 'node:assert/strict';

// Provisional test seam. The production stack remains unselected; this
// dependency-free harness expects the server-side contract described in
// spec/SPEC-inventory-booking.md.
const engineUrl = new URL('../../server/booking/booking-engine.mjs', import.meta.url);
let createBookingEngine;
let engineLoadError;

try {
  ({ createBookingEngine } = await import(engineUrl.href));
} catch (error) {
  engineLoadError = error;
}

const quoteFixture = {
  id: 'quote-test-1',
  amountMinor: 125000,
  currency: 'EGP',
  policyVersion: 'cancel-test-v1',
  paymentRequired: true,
  status: 'available',
};

const commandFixture = (overrides = {}) => ({
  idempotencyKey: 'test-idempotency-001',
  bookingMode: 'instant',
  productId: 'beach-day-test',
  sessionId: 'session-test-2026-12-15-am',
  quoteId: quoteFixture.id,
  acceptedPolicyVersion: quoteFixture.policyVersion,
  party: { adults: 2, children: 0 },
  guest: {
    fullName: 'Mina Soliman',
    email: 'mina@example.test',
    phone: '+201000000000',
  },
  ...overrides,
});

function requireEngineFactory() {
  assert.equal(
    typeof createBookingEngine,
    'function',
    `Expected the booking engine module to export createBookingEngine; engine is not implemented yet (${engineLoadError?.message ?? 'export missing'}).`,
  );
  return createBookingEngine;
}

function makeHarness({
  capacity = 1,
  inventoryOutcome = 'confirmed',
  paymentOutcome = 'paid',
  quote = quoteFixture,
  instantBookingEnabled,
} = {}) {
  const state = {
    capacityRemaining: capacity,
    inventoryConfirmations: 0,
    paymentAuthorizations: [],
    reservations: [],
    events: [],
    currentQuote: structuredClone(quote),
  };

  const inventory = {
    async getQuote({ quoteId }) {
      assert.equal(quoteId, state.currentQuote.id);
      return structuredClone(state.currentQuote);
    },
    async confirm({ quoteId }) {
      assert.equal(quoteId, state.currentQuote.id);
      state.inventoryConfirmations += 1;
      if (inventoryOutcome !== 'confirmed' || state.capacityRemaining < 1) {
        return { status: inventoryOutcome === 'confirmed' ? 'sold_out' : inventoryOutcome };
      }
      state.capacityRemaining -= 1;
      return { status: 'confirmed', inventoryReference: 'inventory-test-001' };
    },
  };

  const payments = {
    async authorize({ amountMinor, currency, idempotencyKey }) {
      state.paymentAuthorizations.push({ amountMinor, currency, idempotencyKey });
      return paymentOutcome === 'paid'
        ? { status: 'paid', providerReference: 'payment-test-001' }
        : { status: paymentOutcome, providerReference: 'payment-test-001' };
    },
  };

  const reservations = {
    async findByIdempotencyKey(idempotencyKey) {
      return state.reservations.find((reservation) => reservation.idempotencyKey === idempotencyKey) ?? null;
    },
    async create(record) {
      const reservation = {
        ...structuredClone(record),
        id: `reservation-test-${state.reservations.length + 1}`,
      };
      state.reservations.push(reservation);
      return structuredClone(reservation);
    },
  };

  const events = {
    async publish(event) {
      state.events.push(structuredClone(event));
    },
  };

  const factory = requireEngineFactory();
  const engine = factory({
    inventory,
    payments,
    reservations,
    events,
    ...(instantBookingEnabled === undefined ? {} : { instantBookingEnabled }),
    clock: () => new Date('2026-12-01T04:00:00.000Z'),
  });

  return { engine, state };
}

test('request-only booking stays pending and does not authorize payment or publish confirmation', async () => {
  const { engine, state } = makeHarness();

  const result = await engine.submit(commandFixture({ bookingMode: 'request' }));

  assert.equal(result.outcome, 'request_received');
  assert.equal(result.reservation.status, 'pending_confirmation');
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.some((event) => event.type === 'reservation.confirmed'), false);
});

test('instant booking is rejected by default without mutating inventory or payments', async () => {
  const { engine, state } = makeHarness();

  const result = await engine.submit(commandFixture());

  assert.equal(result.outcome, 'mode_unavailable');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a failed required payment never produces a confirmed reservation', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, paymentOutcome: 'failed' });

  const result = await engine.submit(commandFixture());

  assert.notEqual(result.reservation?.status, 'confirmed');
  assert.notEqual(result.outcome, 'confirmed');
  assert.equal(state.events.some((event) => event.type === 'reservation.confirmed'), false);
});

test('repeating an idempotency key does not create a second reservation or authorize payment twice', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });
  const command = commandFixture();

  const first = await engine.submit(command);
  const retry = await engine.submit(command);

  assert.equal(retry.reservation.id, first.reservation.id);
  assert.equal(state.reservations.length, 1);
  assert.equal(state.inventoryConfirmations, 1);
  assert.equal(state.paymentAuthorizations.length, 1);
});

test('inventory sold out at confirmation prevents payment and confirmation', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, inventoryOutcome: 'sold_out' });

  const result = await engine.submit(commandFixture());

  assert.equal(result.outcome, 'unavailable');
  assert.notEqual(result.reservation?.status, 'confirmed');
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.some((event) => event.type === 'reservation.confirmed'), false);
});

test('two guests competing for the last place cannot both be confirmed', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, capacity: 1 });
  const firstCommand = commandFixture({ idempotencyKey: 'race-first' });
  const secondCommand = commandFixture({ idempotencyKey: 'race-second' });

  const results = await Promise.all([
    engine.submit(firstCommand),
    engine.submit(secondCommand),
  ]);

  assert.equal(results.filter((result) => result.outcome === 'confirmed').length, 1);
  assert.equal(results.filter((result) => result.outcome === 'unavailable').length, 1);
  assert.equal(state.paymentAuthorizations.length, 1);
  assert.equal(state.events.filter((event) => event.type === 'reservation.confirmed').length, 1);
});

test('a confirmed reservation keeps the accepted price and policy snapshot after the quote changes', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture());
  state.currentQuote.amountMinor = 999999;
  state.currentQuote.currency = 'USD';
  state.currentQuote.policyVersion = 'cancel-test-v2';

  assert.equal(result.reservation.status, 'confirmed');
  assert.equal(result.reservation.priceSnapshot.amountMinor, 125000);
  assert.equal(result.reservation.priceSnapshot.currency, 'EGP');
  assert.equal(result.reservation.policyVersion, 'cancel-test-v1');
  assert.equal(state.reservations[0].priceSnapshot.amountMinor, 125000);
  assert.equal(state.reservations[0].priceSnapshot.currency, 'EGP');
  assert.equal(state.reservations[0].policyVersion, 'cancel-test-v1');
});
