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
  paymentError,
  publishFailures = 0,
  quote = quoteFixture,
  instantBookingEnabled,
  partyLimits = { products: { 'beach-day-test': { maxPartySize: 8 } }, sessions: {} },
} = {}) {
  const state = {
    capacityRemaining: capacity,
    inventoryConfirmations: 0,
    paymentAuthorizations: [],
    reservations: [],
    outbox: [],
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
      if (paymentError) throw paymentError;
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
    // Mirrors the MySQL adapter: the confirmation and its outbox event are stored together or not at all.
    async confirmWithEvent(record, event) {
      if (state.outbox.some((entry) => entry.eventId === event.eventId)) {
        throw new Error('duplicate outbox event');
      }
      const reservation = { ...structuredClone(record), id: `reservation-test-${state.reservations.length + 1}` };
      state.reservations.push(reservation);
      state.outbox.push({ eventId: event.eventId, type: event.type, reservationId: reservation.id, occurredAt: event.occurredAt, publishedAt: undefined });
      return structuredClone(reservation);
    },
    async findOutboxEvent(eventId) {
      const entry = state.outbox.find((item) => item.eventId === eventId);
      return entry ? structuredClone(entry) : null;
    },
    async findUnpublishedEvents() {
      return state.outbox.filter((entry) => entry.publishedAt === undefined).map((entry) => structuredClone(entry));
    },
    async markEventPublished(eventId) {
      const entry = state.outbox.find((item) => item.eventId === eventId);
      if (entry && entry.publishedAt === undefined) entry.publishedAt = '2026-12-01T04:00:02.000Z';
    },
  };

  let remainingPublishFailures = publishFailures;
  const events = {
    async publish(event) {
      if (remainingPublishFailures > 0) {
        remainingPublishFailures -= 1;
        throw new Error('event bus unavailable');
      }
      state.events.push(structuredClone(event));
    },
  };

  const factory = requireEngineFactory();
  const engine = factory({
    inventory,
    payments,
    reservations,
    events,
    partyLimits,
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

test('a payment failure after inventory confirmation is recorded and a retry does not confirm inventory again', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, paymentOutcome: 'failed' });
  const command = commandFixture({ idempotencyKey: 'payment-failed-001' });

  const first = await engine.submit(command);
  const retry = await engine.submit(command);

  assert.equal(first.outcome, 'payment_failed');
  assert.equal(state.inventoryConfirmations, 1, 'inventory must be confirmed at most once for one idempotency key');
  assert.equal(state.reservations.length, 1, 'the failed attempt must leave a persisted, non-confirmed record for reconciliation');
  assert.notEqual(state.reservations[0].status, 'confirmed');
  assert.equal(state.reservations[0].inventoryReference, 'inventory-test-001', 'reconciliation needs the inventory hold reference');
  assert.equal(retry.outcome, 'payment_failed');
  assert.equal(state.inventoryConfirmations, 1);
});

test('a payment provider exception after inventory confirmation stays unconfirmed and a retry does not confirm inventory again', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, paymentError: new Error('provider timeout') });
  const command = commandFixture({ idempotencyKey: 'payment-throws-001' });
  const settle = (promise) => promise.catch((error) => ({ thrown: error.message }));

  const first = await settle(engine.submit(command));
  const retry = await settle(engine.submit(command));

  assert.equal(first.outcome, 'needs_reconciliation', 'an unknown provider result must not surface as a crash or as a confirmation');
  assert.equal(state.inventoryConfirmations, 1, 'inventory must be confirmed at most once for one idempotency key');
  assert.equal(state.reservations.length, 1, 'the unknown attempt must leave a persisted, non-confirmed record for reconciliation');
  assert.notEqual(state.reservations[0].status, 'confirmed');
  assert.equal(state.reservations[0].inventoryReference, 'inventory-test-001');
  assert.equal(retry.outcome, 'needs_reconciliation');
  assert.equal(state.inventoryConfirmations, 1);
  assert.equal(state.events.some((event) => event.type === 'reservation.confirmed'), false);
});

test('a confirmation event that fails to publish is re-emitted on retry without a second confirmation', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, publishFailures: 1 });
  const command = commandFixture({ idempotencyKey: 'publish-fails-001' });
  const settle = (promise) => promise.catch((error) => ({ thrown: error.message }));

  const first = await settle(engine.submit(command));
  const retry = await settle(engine.submit(command));

  assert.equal(first.outcome, 'confirmed', 'a booking that was saved as confirmed must not be reported as failed');
  assert.equal(retry.outcome, 'confirmed');
  assert.equal(state.reservations.length, 1);
  assert.equal(state.inventoryConfirmations, 1);
  assert.equal(state.paymentAuthorizations.length, 1);
  const confirmedEvents = state.events.filter((event) => event.type === 'reservation.confirmed');
  assert.equal(confirmedEvents.length, 1, 'the confirmation event must reach the bus exactly once after recovery');
  assert.equal(confirmedEvents[0].reservationId, state.reservations[0].id);

  await engine.submit(command);
  assert.equal(state.events.filter((event) => event.type === 'reservation.confirmed').length, 1, 'a delivered event must not be re-emitted on later retries');
});

test('a booking with zero adults is rejected before any inventory, payment or reservation effect', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'zero-party-001', party: { adults: 0, children: 0 } }));

  assert.equal(result.outcome, 'invalid_party');
  assert.equal(result.nextAction, 'review_submission');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a booking with negative adults is rejected before any inventory, payment or reservation effect', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'negative-party-001', party: { adults: -1, children: 0 } }));

  assert.equal(result.outcome, 'invalid_party');
  assert.equal(result.nextAction, 'review_submission');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a pending payment is saved as unconfirmed so a retry neither confirms again nor re-authorizes', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, paymentOutcome: 'pending' });
  const command = commandFixture({ idempotencyKey: 'payment-pending-001' });

  const first = await engine.submit(command);
  const retry = await engine.submit(command);

  assert.equal(first.outcome, 'payment_pending');
  assert.equal(state.reservations.length, 1, 'the pending attempt must leave a persisted, non-confirmed record for reconciliation');
  assert.notEqual(state.reservations[0].status, 'confirmed');
  assert.equal(state.reservations[0].inventoryReference, 'inventory-test-001');
  assert.equal(retry.outcome, 'payment_pending');
  assert.equal(state.inventoryConfirmations, 1);
  assert.equal(state.paymentAuthorizations.length, 1);
  assert.equal(state.events.some((event) => event.type === 'reservation.confirmed'), false);
});

test('an unrecognised payment result is saved as unconfirmed so a retry neither confirms again nor re-authorizes', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, paymentOutcome: 'unrecognised' });
  const command = commandFixture({ idempotencyKey: 'payment-unknown-status-001' });

  const first = await engine.submit(command);
  const retry = await engine.submit(command);

  assert.equal(first.outcome, 'needs_reconciliation');
  assert.equal(state.reservations.length, 1, 'the unrecognised attempt must leave a persisted, non-confirmed record for reconciliation');
  assert.notEqual(state.reservations[0].status, 'confirmed');
  assert.equal(state.reservations[0].inventoryReference, 'inventory-test-001');
  assert.equal(retry.outcome, 'needs_reconciliation');
  assert.equal(state.inventoryConfirmations, 1);
  assert.equal(state.paymentAuthorizations.length, 1);
  assert.equal(state.events.some((event) => event.type === 'reservation.confirmed'), false);
});

test('a booking with negative children is rejected before any inventory, payment or reservation effect', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'negative-children-001', party: { adults: 2, children: -1 } }));

  assert.equal(result.outcome, 'invalid_party');
  assert.equal(result.nextAction, 'review_submission');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a fractional adult count is rejected before any inventory, payment or reservation effect', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'fractional-party-001', party: { adults: 1.5, children: 0 } }));

  assert.equal(result.outcome, 'invalid_party');
  assert.equal(result.nextAction, 'review_submission');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a fractional child count is rejected before any inventory, payment or reservation effect', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'fractional-children-001', party: { adults: 2, children: 0.5 } }));

  assert.equal(result.outcome, 'invalid_party');
  assert.equal(result.nextAction, 'review_submission');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a single adult is a valid party and is not rejected as invalid', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'one-adult-001', party: { adults: 1, children: 0 } }));

  assert.equal(result.outcome, 'confirmed');
  assert.equal(state.reservations.length, 1);
  assert.equal(state.inventoryConfirmations, 1);
});

test('a party larger than its product maximum is rejected before booking side effects', async () => {
  const { engine, state } = makeHarness({
    instantBookingEnabled: true,
    partyLimits: { products: { 'beach-day-test': { maxPartySize: 3 } }, sessions: {} },
  });

  const result = await engine.submit(commandFixture({
    idempotencyKey: 'over-product-limit-001',
    party: { adults: 2, children: 2 },
  }));

  assert.equal(result.outcome, 'party_limit_exceeded');
  assert.equal(result.nextAction, 'reduce_party_size');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a session-specific party maximum overrides the product default', async () => {
  const { engine, state } = makeHarness({
    instantBookingEnabled: true,
    partyLimits: {
      products: { 'beach-day-test': { maxPartySize: 4 } },
      sessions: { 'beach-day-test': { 'session-test-2026-12-15-am': { maxPartySize: 2 } } },
    },
  });

  const result = await engine.submit(commandFixture({
    idempotencyKey: 'over-session-limit-001',
    party: { adults: 2, children: 1 },
  }));

  assert.equal(result.outcome, 'party_limit_exceeded');
  assert.equal(result.nextAction, 'reduce_party_size');
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a session-specific party maximum above the product default relaxes the limit for that session', async () => {
  const { engine, state } = makeHarness({
    instantBookingEnabled: true,
    partyLimits: {
      products: { 'beach-day-test': { maxPartySize: 4 } },
      sessions: { 'beach-day-test': { 'session-test-2026-12-15-am': { maxPartySize: 6 } } },
    },
  });

  const result = await engine.submit(commandFixture({
    idempotencyKey: 'session-relaxes-limit-001',
    party: { adults: 3, children: 2 },
  }));

  assert.equal(result.outcome, 'confirmed');
  assert.equal(state.reservations.length, 1);
  assert.equal(state.inventoryConfirmations, 1);
});

test('a booking with no configured party maximum fails closed before booking side effects', async () => {
  const { engine, state } = makeHarness({
    instantBookingEnabled: true,
    partyLimits: { products: {}, sessions: {} },
  });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'missing-party-limit-001' }));

  assert.equal(result.outcome, 'party_limit_unconfigured');
  assert.equal(result.nextAction, 'contact_support');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('a null party-limit configuration fails closed without throwing', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, partyLimits: null });

  const result = await engine.submit(commandFixture({ idempotencyKey: 'null-party-limits-001' }));

  assert.equal(result.outcome, 'party_limit_unconfigured');
  assert.equal(result.nextAction, 'contact_support');
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
});

test('an unpublished confirmation is re-sent by the drain job without any guest retry, and is not re-sent twice', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true, publishFailures: 1 });
  const command = commandFixture({ idempotencyKey: 'drain-after-failure-001' });

  const first = await engine.submit(command);
  assert.equal(first.outcome, 'confirmed');
  assert.equal(state.events.length, 0, 'the first publish fails, so the event is not yet on the bus');

  const drained = await engine.drainPendingEvents();
  assert.equal(drained, 1);
  const confirmedEvents = state.events.filter((event) => event.type === 'reservation.confirmed');
  assert.equal(confirmedEvents.length, 1, 'the drain job must deliver the unpublished confirmation');
  assert.equal(confirmedEvents[0].reservationId, state.reservations[0].id);

  assert.equal(await engine.drainPendingEvents(), 0, 'a delivered event must not be drained again');
  assert.equal(state.reservations.length, 1);
  assert.equal(state.inventoryConfirmations, 1);
  assert.equal(state.paymentAuthorizations.length, 1);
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

test('a booking is rejected when the accepted terms version differs from the quote, without mutating anything', async () => {
  const { engine, state } = makeHarness({ instantBookingEnabled: true });

  const result = await engine.submit(commandFixture({ acceptedPolicyVersion: 'cancel-test-v0' }));

  assert.equal(result.outcome, 'terms_changed');
  assert.equal(result.nextAction, 'review_terms');
  assert.equal(result.reservation, undefined);
  assert.equal(state.reservations.length, 0);
  assert.equal(state.inventoryConfirmations, 0);
  assert.equal(state.paymentAuthorizations.length, 0);
  assert.equal(state.events.length, 0);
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
