# Waves V1 Test-First Strategy

**Status:** Applies to the proposed module specifications.  
**Immediate focus:** `inventory-booking`; the provider-neutral engine has 24 contract tests, all passing in the focused run on 2026-12-01. Live integration remains unapproved.

## TDD rule

For every behavior change, follow **RED → GREEN → REFACTOR**:

1. **RED:** Write one small test for one observable behavior. Run it and confirm it fails for the intended missing behavior—not because of a typo, malformed fixture, dependency failure, or unrelated setup error.
2. **GREEN:** Add the smallest production change that makes that test pass. Do not add adjacent features or broad abstractions without a test that requires them.
3. **REFACTOR:** Improve structure while retaining green tests. Re-run the changed test and the full relevant suite after each slice.

No production code is written before its relevant test has failed for the expected reason. A green result on the first run means the test is not proving new behavior; revise the test. A test-runner or import/setup error is not a valid RED result.

## Test design rules

- Name each test after the production regression it catches.
- Assert public outcomes and durable side effects: reservation status, payment/reservation duplication, accepted price/policy snapshot, or emitted confirmation events.
- Derive expected values from literal fixtures independent of the code under test.
- Test the real module. Use in-memory adapters only for external boundaries (inventory provider, payment provider, database/event store); do not assert only that a mock was called.
- Keep each test focused on one behavior; name the module boundary being exercised.
- Keep test-only builders and cleanup code in test utilities, never in production classes.
- For persistence/atomicity, add integration tests against the real selected database/provider sandbox; unit tests alone do not prove transaction isolation.

## Test layers

| Layer | Target | Wave-specific examples |
|---|---|---|
| Unit | Domain rules with no network/database | Request vs confirmed status; price snapshot; allowed state transitions |
| Module contract | Real module with in-memory external ports | Inventory result mapping; payment result mapping; outbox event emitted only on verified confirmation |
| Integration | Real persistence and provider sandbox | Unique idempotency key; transaction/locking; payment replay; snapshot persistence |
| E2E | Guest and staff journeys | Request flow; instant booking; retry; pass retrieval; check-in and exception states |
| Accessibility/localization | Human operability in locale/input contexts | Keyboard/focus; RTL; text expansion; camera denied; accessible scan result |
| Operational rehearsal | Actual site/device/staff conditions | Bright light, weak network, duplicate scan, manual lookup, supervisor escalation |
| Security/performance | Trust and latency constraints | Authz, rate limits, secret/log redaction, token protection, Core Web Vitals and p95 scan response |

## Booking test progression

The first test file is `tests/booking-engine/booking-engine.test.mjs`. It uses only Node's built-in `node:test` and `node:assert` so the initial contract has no installed test dependency. This is a provisional harness choice, not a production framework decision.

Run from workspace root:

```powershell
node --test .\website\tests\booking-engine\booking-engine.test.mjs
```

### Booking contract cases and observed cycle

1. Request-only submission stays `pending_confirmation`, does not authorize payment, and does not publish `reservation.confirmed`.
2. Instant booking is unavailable by default and causes no reservation, inventory confirmation, payment authorization, or confirmation event.
3. When explicitly enabled in isolated tests, failed required payment never yields a confirmed reservation.
4. Retrying the same idempotency key does not create a second reservation, inventory confirmation, or payment authorization.
5. Inventory sold out at final confirmation prevents payment and confirmation.
6. Two submissions racing for the last place produce at most one confirmed reservation and one charge.
7. A confirmed reservation retains its accepted amount, currency, and policy version after the live quote changes.

**Observed RED → GREEN:** all seven tests first failed at the expected missing `createBookingEngine` export. After adding the provider-neutral engine, all seven pass using in-memory adapters and synthetic guest data. This is unit/contract evidence only; no live inventory, payment, database, or guest data was used.

**Current verification (2026-12-01):** the focused booking-engine run passed 24/24 tests. The combined run of `tests/v0/app.test.tsx`, `tests/v0/server.test.tsx`, `tests/v0/robots.test.tsx`, and the booking-engine suite reported 33/35 passing; the same two local HTTP tests in `tests/v0/server.test.tsx` failed in this environment, one with loopback `EACCES` and one startup assertion while the child process reported that it was listening. The TypeScript check `node node_modules/typescript/bin/tsc --noEmit` and syntax checks for the booking engine/test passed. Node emitted a `DEP0205` deprecation warning. These results do not prove real database persistence or worker recovery.

An earlier record of six missing-`App.tsx` failures is historical and is not the current baseline.

Production build, live provider integration, and outbox/database guarantees remain unverified.

### Follow-on booking tests after the first green slices

- Same idempotency key with materially different product/session/party/quote returns a conflict and does not mutate the first booking.
- Expired quote, changed terms or changed price forces review/re-acceptance; no stale confirmation.
- Invalid party counts are rejected; total party size (adults plus children) is checked against the configured product cap, with a session cap overriding it. Missing/invalid effective limit configuration fails closed. Production numeric caps remain unapproved.
- `paymentRequired: false` can confirm without a payment call only when the authoritative inventory source confirms.
- Provider timeout/unknown result remains non-confirmed and moves to a documented reconciliation/retry path.
- Replayed or out-of-order payment callback cannot confirm twice or regress a terminal state.
- Sold-out concurrency test proves the authoritative adapter and persistence path cannot overbook in the selected environment.
- Payment failure after a capacity hold follows the provider-approved release/expiry/reconciliation policy.

## Safe test data and environments

- Use `.test` email domains and synthetic phone/reference fixtures.
- Use provider sandboxes and isolated databases. Never seed fake reservations or test writes into a shared live guest database.
- Never use real payment instruments in automated tests; never store card numbers.
- Separate test, preview, and production secrets. Logs and analytics must omit guest contact, raw pass token, and payment data.
- Do not create production-like load against external providers without an explicit test environment and rate/usage guard.

## Verification gate

Before a module slice is complete:

- [x] Its first relevant test was run and observed failing for the intended missing behavior.
- [x] Minimal production code makes the test pass.
- [ ] The full project suite passes; two local HTTP failures (loopback `EACCES` and startup assertion) remain in the current environment, as reported above.
- [ ] Typecheck/lint/build and integration tests use commands recorded in that module's spec once the stack is selected.
- [ ] Test mutations that reverse a status branch, drop an event, ignore a duplicate key, or change the snapshot are caught by at least one test.
- [x] No test depends on production data, live card details, or personal guest information.
