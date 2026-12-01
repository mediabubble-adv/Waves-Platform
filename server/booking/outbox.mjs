// Outbox delivery shared by the web engine (an immediate attempt after a confirmation)
// and the separate outbox worker (which drains whatever is still unpublished).
// An event is marked published only after the sink accepts it, so a failed send is retried later.

export async function publishOutboxEntry({ reservations, events }, entry) {
  try {
    await events.publish({
      eventId: entry.eventId,
      type: entry.type,
      reservationId: entry.reservationId,
      occurredAt: entry.occurredAt,
    });
  } catch {
    return false;
  }
  await reservations.markEventPublished(entry.eventId);
  return true;
}

export async function deliverOutboxEvent({ reservations, events }, eventId) {
  const entry = await reservations.findOutboxEvent(eventId);
  if (entry && !entry.publishedAt) await publishOutboxEntry({ reservations, events }, entry);
}

export async function drainOutbox({ reservations, events }) {
  const pending = await reservations.findUnpublishedEvents();
  let delivered = 0;
  for (const entry of pending) {
    if (await publishOutboxEntry({ reservations, events }, entry)) delivered += 1;
  }
  return delivered;
}
