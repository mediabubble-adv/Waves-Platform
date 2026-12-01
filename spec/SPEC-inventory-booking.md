# Spec: `inventory-booking` — V1

**Status:** Safe V1 defaults recorded; provider integration and production operating contract remain draft. The provider-neutral core's 24 contract tests pass in the focused run.
**Capability:** `inventory-booking` in `capability-map.md`.

## Objective

Let a guest select a real Waves experience/session and receive either a clearly pending request, a confirmed reservation, or a safe unavailable/error outcome. The module must use the authoritative capacity/pricing source, keep payment state separate from reservation state, preserve the exact accepted price/terms, and never claim confirmation before the authoritative conditions are satisfied.

**Users:** Guests, booking/support operators, Waves operations, payment/inventory system owners, and downstream `guest-pass-checkin`.

## Assumptions

- Waves may have an existing booking/POS/tour-operator system; its identity and capabilities are not yet known.
- Product booking modes are not owner-approved; V1 defaults to request-only with no online payment.
- Product rules, currency, tax/fee treatment, time zone, child categories, numeric party-size limits, hold behavior, cancellation and partial-arrival rules remain operational decisions. The owner approved adjustable per-product and per-session party limits; a session value overrides its product default. The exact numeric caps, child-category rules, and production configuration surface remain open.
- Public guests do not require an account. The app must not store raw payment-card data.
- The service seam in the test file is provisional. Provider and framework choices remain unselected.

## Resolved V1 defaults

- **Inventory authority:** Use an existing external booking/inventory source as the sole authority for products, sessions, availability, and final capacity confirmation. No provider is selected yet. This module is only an orchestration seam; it must not create a competing local inventory or invent availability.
- **Launch booking mode:** Request-only. A request is stored as `pending_confirmation`, is not presented as confirmed, does not authorize payment, and does not publish `reservation.confirmed`.
- **Launch payment mode:** No online payment or payment authorization. Payment-required and instant-confirmation paths remain disabled for production until the provider workflow and operating rules are approved.
- **Instant-booking guard:** `instantBookingEnabled` defaults to `false`. An instant command while disabled returns `mode_unavailable` without creating a reservation, confirming inventory, authorizing payment, or emitting a confirmation event. Tests may explicitly enable the path using isolated in-memory adapters; this is not production activation.

## Scope and behavior

1. Accept an experience/product, authoritative session, party composition, quote identifier, minimal guest details, booking mode and idempotency key.
2. Revalidate quote/price/terms and capacity at the final confirmation boundary; quote freshness and concurrency semantics come from the authoritative provider.
3. In request mode, persist a `pending_confirmation` request and return `request_received`; do not claim confirmation, authorize payment, or emit `reservation.confirmed`.
4. Instant mode is available only when explicitly enabled after operational/provider approval. Confirm inventory and any required payment through the approved provider workflow; return `confirmed` only if inventory is confirmed and the product's required payment condition is verified.
5. If the source reports sold out, stale quote, payment failure, unknown provider outcome, or service unavailability, return a non-confirmed result with a safe next action. Never silently retry a non-idempotent charge/reservation.
6. Make the idempotency key stable per intended submission. Repeating the same command returns the same reservation/result and does not double reserve or charge. Reusing a key with a different material payload returns an explicit conflict.
7. Persist a reservation snapshot containing accepted product/session, party, amount in minor units, currency, mandatory fees/taxes where applicable, policy version, and confirmation timestamps. Later catalog changes do not rewrite the historical snapshot.
8. Keep reservation lifecycle separate from payment lifecycle. Candidate reservation states: `pending_confirmation`, `confirmed`, `checked_in`, `completed`, `cancelled`, `expired`, `refunded`, `no_show`. Candidate payment states: `not_required`, `pending`, `authorized`, `paid`, `failed`, `refunded`, `unknown`. Final provider-to-domain mapping requires approval.
9. Publish a durable `reservation.confirmed` event only after confirmation. Pending requests must not trigger confirmed-only pass issuance. Prefer transactional outbox or provider-equivalent delivery guarantees after stack/provider selection.
10. Record safe operational/audit metadata without sending guest identity, payment details, or QR tokens to analytics.

## Proposed service/test contract (not a final production API)

The test file exercises `createBookingEngine({ inventory, payments, reservations, events, partyLimits, clock })` returning an object exposing `submit(command)`. The command contains `idempotencyKey`, `bookingMode`, `productId`, `sessionId`, `quoteId`, `acceptedPolicyVersion`, `party`, and minimum `guest` details. Proposed ports:

- `inventory.getQuote({ quoteId, productId, sessionId, party })` returns a complete quote with `id`, `amountMinor`, `currency`, `policyVersion`, `paymentRequired`, and `status`.
- `inventory.confirm({ quoteId, idempotencyKey })` atomically returns an authoritative `confirmed`, `sold_out`, or provider-specific non-confirmed result.
- `payments.authorize({ bookingReference, amountMinor, currency, idempotencyKey })` returns `paid`, `failed`, `pending`, or `unknown` plus provider reference only when permitted; the reference is the stable submission key until a reservation record exists.
- `reservations.findByIdempotencyKey(key)` and `reservations.create(record)` use persistent uniqueness in production; the test adapter uses an in-memory store.
- `events.publish(event)` represents a durable event/outbox boundary; the test adapter records emitted events.
- `partyLimits.products[productId].maxPartySize` supplies the product default; `partyLimits.sessions[productId][sessionId].maxPartySize` overrides it. The cap must be a positive integer; party size is adults plus children. An over-limit party returns `party_limit_exceeded`; missing or invalid effective configuration returns `party_limit_unconfigured` before quote lookup or booking side effects.

Outcomes include `request_received`, `confirmed`, `unavailable`, `mode_unavailable`, `party_limit_exceeded`, `party_limit_unconfigured`, `payment_pending`, `payment_failed`, `conflict`, or `needs_reconciliation`. The returned reservation includes `status`, stable `id`, `priceSnapshot`, and `policyVersion` where a reservation exists. The exact API may change with the selected provider, but the behavioral invariants and tests must remain.

## Tech stack

The website's existing visual-v0 scaffold uses React/TypeScript, Vite, and Express; shared managed MySQL is provisioned but unused by this core. The booking orchestration uses dependency-free Node ESM. No inventory/payment provider or booking persistence integration is selected. Reuse the current provider if it meets the invariants; custom inventory is a documented-gap decision, not the default.

### Implemented slice and production gaps

The 24-tested core orchestrates injected ports only and is not exposed by a web route. It stores pending requests through the supplied repository, snapshots amount/currency/policy, enforces adjustable product/session party caps (session overrides product; missing/invalid configuration fails closed), reuses a persisted successful/request result, delegates capacity races to the external atomic confirmation port, and emits a confirmed event only after a verified `paid` result when payment is required. The engine owns no capacity counters; all current adapters are isolated test fixtures.

This is not a production-ready booking workflow. Durable uniqueness and cross-process retry/crash recovery, persistence of failed/unknown attempts, transactional outbox delivery, a production worker that drains pending events, provider timeouts, policy/price freshness, missing-party-field tests, production storage/admin management and approved numeric values for party limits, fees/taxes, and hold release/compensation remain follow-on work. Payment failure after inventory confirmation is left for the provider-approved reconciliation process; this core must remain disabled for live integration until that process is implemented. In-memory in-flight coordination is not a distributed booking lock.

## Commands

- From the workspace root, run the initial tests with `node --test .\website\tests\booking-engine\booking-engine.test.mjs`.
- Historical RED → GREEN: the original seven booking contract tests first failed because `website/server/booking/booking-engine.mjs` was absent, then passed against the provider-neutral implementation. Current focused result: 24/24 booking tests pass.
- Current combined result (2026-12-01): 33/35 tests passed; two local HTTP tests in `tests/v0/server.test.tsx` failed in this environment (loopback `EACCES` and a startup assertion despite a listening message). `node node_modules/typescript/bin/tsc --noEmit` passed. This does not validate production persistence, worker operation, or a live provider.
- Core syntax checks: `node --check server/booking/booking-engine.mjs` and `node --check tests/booking-engine/booking-engine.test.mjs` pass. An isolated core check passes with `node node_modules/typescript/bin/tsc --allowJs --checkJs --noEmit --target es2022 --module nodenext --skipLibCheck server/booking/booking-engine.mjs`.
- Provider contract, migration, transaction/outbox, and integration-test commands remain undefined until the booking adapters and isolation environment are selected. No build or live-integration success is claimed.

## Project structure

```text
website/
  server/booking/booking-engine.mjs       provider-neutral domain core; no live adapters
  server/booking/providers/              inventory/payment adapters, if required
  server/booking/repositories/           persistence adapters, if required
  server/booking/events/                 durable event/outbox integration
  tests/booking-engine/                  initial behavior contract tests
  spec/SPEC-inventory-booking.md         this module's source of truth
```

Adapt file extensions and layout to the eventual application starter without changing the behavior contract.

## Code style

Use small named operations, explicit domain outcomes, validated inputs, integer minor units for money, and no hidden provider-specific success assumptions. Example of the external behavior the service contract must preserve:

```js
const result = await engine.submit(command);
if (result.outcome === 'request_received') {
  // Show “request received — not confirmed”; no confirmed pass is available.
}
```

Do not build user-facing confirmation from an assumed method return; use the documented authoritative result.

## Testing strategy

- Unit/contract tests use the real engine with in-memory adapters for external inventory, payment, repository, and event boundaries. Assert observable reservation outcomes and side effects; do not assert only that a mock was called.
- Twenty-four tests are in `tests/booking-engine/booking-engine.test.mjs`. They cover request-only behavior, disabled instant mode, payment failure/pending/unknown outcomes and retries, event publish failure/draining, basic party validation, product/session party limits and missing/null-limit fail-closed behavior, idempotency, sold-out behavior, in-memory last-place concurrency, accepted terms and price/policy snapshots. The focused suite passes 24/24.
- Add subsequent tests for missing adult/child fields, mismatched idempotency payload, expired/stale quote, provider timeout/unknown result, `paymentRequired=false`, webhook replay, cancellation/expiry transition, and provider-backed concurrency.
- Integration tests must use an isolated provider sandbox/test database, exercise uniqueness and transaction/isolation behavior, and never seed shared production data.
- E2E coverage must separate request-only and instant-confirmation journeys and prove pass issuance is downstream and confirmed-only.

## Boundaries

- **Always:** Recheck the authoritative source at confirmation; apply the effective product/session party cap and fail closed if it is missing; persist idempotency; separate booking/payment states; snapshot accepted facts; report exact non-confirmed states; make confirmation event durable.
- **Ask first:** Replacing the current booking source, building custom capacity management, adding payment provider/dependency, deciding hold/compensation policy, requiring online payment, changing currencies/tax display, supporting partial arrivals or automated cancellation/refund.
- **Never:** Mark a request or unknown provider result as confirmed; issue pass from an unverified state; store raw card data; decrement capacity based only on stale page state; silently double charge/book; use fabricated production price/capacity.

## Success criteria

- A request-mode submission persists as pending and never triggers confirmed-only behavior.
- A reservation is confirmed only when inventory and all required payment conditions are verified.
- Duplicate submissions with the same key do not create duplicate reservations/charges; mismatched payload reuse is rejected.
- Concurrent submissions cannot overbook beyond the provider's authoritative capacity.
- Price/currency/fees/terms accepted at confirmation remain attached to that historical reservation.
- Sold-out, stale, unavailable, failed, pending and unknown outcomes never appear as confirmed.
- All 24 provider-neutral core tests pass; the full application suite and provider contract/integration tests must pass before production booking is considered complete, without production data writes.

## Out of scope (deferred)

- Custom payment processor, card data storage, AI booking changes, offline confirmation, group partial-arrival model, automatic refund engine, multi-supplier optimization, and a custom inventory system absent a provider-gap decision.

## Open questions

- Which system is the authoritative source for products, sessions, capacity, booking status, cancellations and refunds?
- Which specific products, if any, may move from the request-only launch default to instant no-payment or payment-required mode?
- What currency, amount/fees/tax, quote expiry, hold, deposit, refund, and cancellation rules apply?
- What does provider “pending/unknown” mean operationally, and who reconciles it?
- Are children/party categories, partial arrivals, pickups, combined packages, or guest accounts required?
- What database/hosting/runtime/test isolation exists in the eventual app environment?
