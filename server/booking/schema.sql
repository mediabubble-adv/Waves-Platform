CREATE TABLE IF NOT EXISTS booking_reservations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  idempotency_key VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL,
  payment_status VARCHAR(32) NOT NULL,
  outcome VARCHAR(48) NOT NULL,
  booking_mode VARCHAR(16) NOT NULL,
  product_id VARCHAR(128) NOT NULL,
  session_id VARCHAR(128) NOT NULL,
  quote_id VARCHAR(128) NOT NULL,
  accepted_policy_version VARCHAR(64) NOT NULL,
  policy_version VARCHAR(64) NOT NULL,
  price_amount_minor BIGINT NOT NULL,
  price_currency CHAR(3) NOT NULL,
  party_json JSON NOT NULL,
  guest_json JSON NOT NULL,
  inventory_reference VARCHAR(128) NULL,
  payment_reference VARCHAR(128) NULL,
  created_at DATETIME(3) NOT NULL,
  confirmed_at DATETIME(3) NULL,
  UNIQUE KEY uq_booking_reservations_idempotency_key (idempotency_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS booking_outbox (
  event_id VARCHAR(190) NOT NULL PRIMARY KEY,
  event_type VARCHAR(64) NOT NULL,
  reservation_id BIGINT UNSIGNED NOT NULL,
  occurred_at DATETIME(3) NOT NULL,
  published_at DATETIME(3) NULL,
  INDEX idx_booking_outbox_unpublished (published_at),
  CONSTRAINT fk_booking_outbox_reservation FOREIGN KEY (reservation_id) REFERENCES booking_reservations (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
