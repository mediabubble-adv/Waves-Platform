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
}) {
  const inFlight = new Map();

  async function process(command, fingerprint) {
    const existing = await reservations.findByIdempotencyKey(command.idempotencyKey);
    if (existing) {
      if (stableSerialize(submissionDetails(existing)) !== fingerprint) {
        return { outcome: 'conflict', nextAction: 'review_submission' };
      }
      return resultForExisting(existing);
    }

    if (command.bookingMode === 'instant' && !instantBookingEnabled) {
      return { outcome: 'mode_unavailable', nextAction: 'submit_request' };
    }

    if (command.bookingMode !== 'request' && command.bookingMode !== 'instant') {
      return { outcome: 'mode_unavailable', nextAction: 'contact_support' };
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

    let paymentStatus = 'not_required';
    let paymentReference;

    if (quote.paymentRequired) {
      const paymentResult = await payments.authorize({
        bookingReference: command.idempotencyKey,
        amountMinor: quote.amountMinor,
        currency: quote.currency,
        idempotencyKey: command.idempotencyKey,
      });

      if (paymentResult?.status !== 'paid') {
        if (paymentResult?.status === 'failed') {
          return { outcome: 'payment_failed', nextAction: 'contact_support' };
        }
        if (paymentResult?.status === 'pending') {
          return { outcome: 'payment_pending', nextAction: 'check_status' };
        }
        return { outcome: 'needs_reconciliation', nextAction: 'contact_support' };
      }

      paymentStatus = 'paid';
      paymentReference = paymentResult.providerReference;
    }

    const confirmedAt = clock().toISOString();
    const reservation = await reservations.create({
      ...baseRecord,
      status: 'confirmed',
      paymentStatus,
      inventoryReference: inventoryResult.inventoryReference,
      ...(paymentReference ? { paymentReference } : {}),
      outcome: 'confirmed',
      confirmedAt,
    });

    await events.publish({
      type: 'reservation.confirmed',
      reservationId: reservation.id,
      occurredAt: confirmedAt,
    });

    return { outcome: 'confirmed', reservation: structuredClone(reservation) };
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
    entry.promise = process(command, fingerprint).finally(() => {
      if (inFlight.get(key) === entry) inFlight.delete(key);
    });
    inFlight.set(key, entry);
    return entry.promise;
  }

  return { submit };
}
