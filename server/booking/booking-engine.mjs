import { deliverOutboxEvent, drainOutbox } from './outbox.mjs';

function stableSerialize(value) {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;

  const fields = Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`);
  return `{${fields.join(',')}}`;
}

function submissionDetails(command) {
  return {
    bookingMode: command.bookingMode,
    productId: command.productId,
    sessionId: command.sessionId,
    quoteId: command.quoteId,
    acceptedPolicyVersion: command.acceptedPolicyVersion,
    party: command.party,
    guest: command.guest,
  };
}

function resultForExisting(reservation) {
  const outcome = reservation.outcome
    ?? (reservation.status === 'pending_confirmation' ? 'request_received' : 'confirmed');
  return { outcome, reservation: structuredClone(reservation) };
}

export function createBookingEngine({
  inventory,
  payments,
  reservations,
  events,
  clock = () => new Date(),
  instantBookingEnabled = false,
  partyLimits = { products: {}, sessions: {} },
}) {
  const inFlight = new Map();

  async function process(command, fingerprint) {
    const existing = await reservations.findByIdempotencyKey(command.idempotencyKey);
    if (existing) {
      if (stableSerialize(submissionDetails(existing)) !== fingerprint) {
        return { outcome: 'conflict', nextAction: 'review_submission' };
      }
      if (existing.status === 'confirmed') {
        await deliverOutbox(confirmationEventId(command.idempotencyKey));
      }
      return resultForExisting(existing);
    }

    if (command.bookingMode === 'instant' && !instantBookingEnabled) {
      return { outcome: 'mode_unavailable', nextAction: 'submit_request' };
    }

    if (command.bookingMode !== 'request' && command.bookingMode !== 'instant') {
      return { outcome: 'mode_unavailable', nextAction: 'contact_support' };
    }

    if (command.party?.adults < 1 || command.party?.children < 0 || !Number.isInteger(command.party?.adults) || !Number.isInteger(command.party?.children)) {
      return { outcome: 'invalid_party', nextAction: 'review_submission' };
    }

    const sessionMaxPartySize = partyLimits?.sessions?.[command.productId]?.[command.sessionId]?.maxPartySize;
    const maxPartySize = sessionMaxPartySize ?? partyLimits?.products?.[command.productId]?.maxPartySize;
    if (!Number.isInteger(maxPartySize) || maxPartySize < 1) {
      return { outcome: 'party_limit_unconfigured', nextAction: 'contact_support' };
    }
    if (Number.isInteger(maxPartySize) && command.party.adults + command.party.children > maxPartySize) {
      return { outcome: 'party_limit_exceeded', nextAction: 'reduce_party_size' };
    }

    const quote = await inventory.getQuote({
      quoteId: command.quoteId,
      productId: command.productId,
      sessionId: command.sessionId,
      party: structuredClone(command.party),
    });

    if (!quote || quote.id !== command.quoteId || quote.status !== 'available') {
      return { outcome: 'unavailable', nextAction: 'refresh_availability' };
    }

    if (command.acceptedPolicyVersion !== quote.policyVersion) {
      return { outcome: 'terms_changed', nextAction: 'review_terms' };
    }

    const createdAt = clock().toISOString();
    const baseRecord = {
      idempotencyKey: command.idempotencyKey,
      bookingMode: command.bookingMode,
      productId: command.productId,
      sessionId: command.sessionId,
      quoteId: command.quoteId,
      acceptedPolicyVersion: command.acceptedPolicyVersion,
      party: structuredClone(command.party),
      guest: structuredClone(command.guest),
      priceSnapshot: {
        amountMinor: quote.amountMinor,
        currency: quote.currency,
      },
      policyVersion: quote.policyVersion,
      createdAt,
    };

    if (command.bookingMode === 'request') {
      const reservation = await reservations.create({
        ...baseRecord,
        status: 'pending_confirmation',
        paymentStatus: quote.paymentRequired ? 'pending' : 'not_required',
        outcome: 'request_received',
      });
      return { outcome: 'request_received', reservation: structuredClone(reservation) };
    }

    const inventoryResult = await inventory.confirm({
      quoteId: command.quoteId,
      idempotencyKey: command.idempotencyKey,
    });

    if (inventoryResult?.status !== 'confirmed') {
      return inventoryResult?.status === 'sold_out'
        ? { outcome: 'unavailable', nextAction: 'choose_another_session' }
        : { outcome: 'needs_reconciliation', nextAction: 'contact_support' };
    }

    const saveAttempt = (fields) => reservations.create({
      ...baseRecord,
      inventoryReference: inventoryResult.inventoryReference,
      ...fields,
    });
    const unknownPaymentOutcome = async () => {
      const unknown = await saveAttempt({
        status: 'payment_unknown',
        paymentStatus: 'unknown',
        outcome: 'needs_reconciliation',
      });
      return { outcome: 'needs_reconciliation', reservation: structuredClone(unknown), nextAction: 'contact_support' };
    };

    let paymentStatus = 'not_required';
    let paymentReference;

    if (quote.paymentRequired) {
      let paymentResult;
      try {
        paymentResult = await payments.authorize({
          bookingReference: command.idempotencyKey,
          amountMinor: quote.amountMinor,
          currency: quote.currency,
          idempotencyKey: command.idempotencyKey,
        });
      } catch {
        return unknownPaymentOutcome();
      }

      if (paymentResult?.status !== 'paid') {
        if (paymentResult?.status === 'failed') {
          const failed = await saveAttempt({ status: 'payment_failed', paymentStatus: 'failed', outcome: 'payment_failed' });
          return { outcome: 'payment_failed', reservation: structuredClone(failed), nextAction: 'contact_support' };
        }
        if (paymentResult?.status === 'pending') {
          const pending = await saveAttempt({ status: 'payment_pending', paymentStatus: 'pending', outcome: 'payment_pending' });
          return { outcome: 'payment_pending', reservation: structuredClone(pending), nextAction: 'check_status' };
        }
        return unknownPaymentOutcome();
      }

      paymentStatus = 'paid';
      paymentReference = paymentResult.providerReference;
    }

    const confirmedAt = clock().toISOString();
    const eventId = confirmationEventId(command.idempotencyKey);
    // The confirmation and its outbox event are saved in one transaction, so neither exists without the other.
    const reservation = await reservations.confirmWithEvent({
      ...baseRecord,
      status: 'confirmed',
      paymentStatus,
      inventoryReference: inventoryResult.inventoryReference,
      ...(paymentReference ? { paymentReference } : {}),
      outcome: 'confirmed',
      confirmedAt,
    }, { eventId, type: 'reservation.confirmed', occurredAt: confirmedAt });

    await deliverOutbox(eventId);
    return { outcome: 'confirmed', reservation: structuredClone(reservation) };
  }

  function confirmationEventId(idempotencyKey) {
    return `reservation.confirmed:${idempotencyKey}`;
  }

  // A saved event that fails to reach the bus stays in the outbox; the outbox worker delivers it later.
  function deliverOutbox(eventId) {
    return deliverOutboxEvent({ reservations, events }, eventId);
  }

  // Another process saved this key first. Return its saved result; the winner owns event publication.
  async function recoverDuplicate(command, fingerprint) {
    const existing = await reservations.findByIdempotencyKey(command.idempotencyKey);
    if (!existing || stableSerialize(submissionDetails(existing)) !== fingerprint) {
      return { outcome: 'conflict', nextAction: 'review_submission' };
    }
    return resultForExisting(existing);
  }

  function submit(command) {
    const key = command?.idempotencyKey;
    if (typeof key !== 'string' || key.trim() === '') {
      return Promise.resolve({ outcome: 'conflict', nextAction: 'review_submission' });
    }

    const fingerprint = stableSerialize(submissionDetails(command));
    const active = inFlight.get(key);
    if (active) {
      if (active.fingerprint !== fingerprint) {
        return Promise.resolve({ outcome: 'conflict', nextAction: 'review_submission' });
      }
      return active.promise;
    }

    const entry = { fingerprint, promise: undefined };
    entry.promise = process(command, fingerprint)
      .catch((error) => {
        if (error?.code !== 'DUPLICATE_IDEMPOTENCY_KEY') throw error;
        return recoverDuplicate(command, fingerprint);
      })
      .finally(() => {
        if (inFlight.get(key) === entry) inFlight.delete(key);
      });
    inFlight.set(key, entry);
    return entry.promise;
  }

  function drainPendingEvents() {
    return drainOutbox({ reservations, events });
  }

  return { submit, drainPendingEvents };
}
