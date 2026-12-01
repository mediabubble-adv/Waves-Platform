// MySQL adapter for the booking engine's reservations port, including the transactional outbox.
// The UNIQUE idempotency key is enforced by the database, so a duplicate is refused even across processes.
// A confirmation and its outbox event are written in one transaction, so neither exists without the other.
const COLUMNS = `id, idempotency_key, status, payment_status, outcome, booking_mode, product_id, session_id,
  quote_id, accepted_policy_version, policy_version, price_amount_minor, price_currency, party_json, guest_json,
  inventory_reference, payment_reference, created_at, confirmed_at`;

const INSERT_RESERVATION = `INSERT INTO booking_reservations (idempotency_key, status, payment_status, outcome,
  booking_mode, product_id, session_id, quote_id, accepted_policy_version, policy_version, price_amount_minor,
  price_currency, party_json, guest_json, inventory_reference, payment_reference, created_at, confirmed_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

function reservationValues(record) {
  return [
    record.idempotencyKey, record.status, record.paymentStatus, record.outcome, record.bookingMode,
    record.productId, record.sessionId, record.quoteId, record.acceptedPolicyVersion, record.policyVersion,
    record.priceSnapshot.amountMinor, record.priceSnapshot.currency,
    JSON.stringify(record.party), JSON.stringify(record.guest),
    record.inventoryReference ?? null, record.paymentReference ?? null,
    new Date(record.createdAt), record.confirmedAt ? new Date(record.confirmedAt) : null,
  ];
}

function toRecord(row) {
  return {
    id: Number(row.id),
    idempotencyKey: row.idempotency_key,
    status: row.status,
    paymentStatus: row.payment_status,
    outcome: row.outcome,
    bookingMode: row.booking_mode,
    productId: row.product_id,
    sessionId: row.session_id,
    quoteId: row.quote_id,
    acceptedPolicyVersion: row.accepted_policy_version,
    policyVersion: row.policy_version,
    priceSnapshot: { amountMinor: Number(row.price_amount_minor), currency: row.price_currency },
    party: row.party_json,
    guest: row.guest_json,
    inventoryReference: row.inventory_reference ?? undefined,
    paymentReference: row.payment_reference ?? undefined,
    createdAt: new Date(row.created_at).toISOString(),
    confirmedAt: row.confirmed_at ? new Date(row.confirmed_at).toISOString() : undefined,
  };
}

function toOutboxEvent(row) {
  return {
    eventId: row.event_id,
    type: row.event_type,
    reservationId: Number(row.reservation_id),
    occurredAt: new Date(row.occurred_at).toISOString(),
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : undefined,
  };
}

function translateDuplicate(error) {
  if (error.code !== 'ER_DUP_ENTRY' || !/uq_booking_reservations_idempotency_key/.test(error.sqlMessage ?? '')) {
    return error;
  }
  const duplicate = new Error('a reservation already exists for this idempotency key');
  duplicate.code = 'DUPLICATE_IDEMPOTENCY_KEY';
  return duplicate;
}

export function createMysqlReservations({ pool }) {
  async function findRow(sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows[0] ? toRecord(rows[0]) : null;
  }

  return {
    async create(record) {
      try {
        const [result] = await pool.execute(INSERT_RESERVATION, reservationValues(record));
        return findRow(`SELECT ${COLUMNS} FROM booking_reservations WHERE id = ?`, [result.insertId]);
      } catch (error) {
        throw translateDuplicate(error);
      }
    },

    findByIdempotencyKey(idempotencyKey) {
      return findRow(`SELECT ${COLUMNS} FROM booking_reservations WHERE idempotency_key = ?`, [idempotencyKey]);
    },

    // Saves the confirmation and its outbox event in one transaction; either both are stored or neither is.
    async confirmWithEvent(record, event) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const [result] = await connection.execute(INSERT_RESERVATION, reservationValues(record));
        await connection.execute(
          'INSERT INTO booking_outbox (event_id, event_type, reservation_id, occurred_at) VALUES (?, ?, ?, ?)',
          [event.eventId, event.type, result.insertId, new Date(event.occurredAt)],
        );
        await connection.commit();
        return findRow(`SELECT ${COLUMNS} FROM booking_reservations WHERE id = ?`, [result.insertId]);
      } catch (error) {
        await connection.rollback();
        throw translateDuplicate(error);
      } finally {
        connection.release();
      }
    },

    async findOutboxEvent(eventId) {
      const [rows] = await pool.execute('SELECT * FROM booking_outbox WHERE event_id = ?', [eventId]);
      return rows[0] ? toOutboxEvent(rows[0]) : null;
    },

    async findUnpublishedEvents() {
      const [rows] = await pool.execute(
        'SELECT * FROM booking_outbox WHERE published_at IS NULL ORDER BY occurred_at, event_id',
      );
      return rows.map(toOutboxEvent);
    },

    async markEventPublished(eventId) {
      await pool.execute(
        'UPDATE booking_outbox SET published_at = ? WHERE event_id = ? AND published_at IS NULL',
        [new Date(), eventId],
      );
    },
  };
}
