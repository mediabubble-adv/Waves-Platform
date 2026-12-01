# Waves V1 Test-First Strategy

**Status:** Applies to the proposed module specifications.  
**Immediate focus:** `inventory-booking`; the provider-neutral engine slice is implemented and its seven contract tests pass. Live integration remains unapproved.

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

**Existing suite blockers:** the combined project run passes all seven booking tests but fails the six pre-existing `tests/v0/app.test.tsx` cases because `client/src/App.tsx` is missing. The TypeScript check likewise reports TS2307 for that missing module. The pnpm launcher is denied by the local execution environment, so verification used the installed Node/TypeScript entry points directly. The optional language-server preset also cannot start because `typescript-language-server` is not installed; `node --check` and executable tests were used as fallback checks.

The six unchanged failing v0 cases are:

1. `home provides equally identifiable Beach and Island booking entry points`
2. `Arabic booking renders the equivalent route in real RTL rather than English fallback`
3. `booking v0 cannot submit a reservation or collect personal guest details`
4. `staff v0 is locked and does not simulate staff authentication or QR validation`
5. `pass v0 refuses to show a QR without a real confirmed reservation`
6. `unknown routes render a safe not-found view rather than a booking page`

Core-only JavaScript checking passes with the installed TypeScript compiler's `--allowJs --checkJs --noEmit` options. The project `tsconfig.json` does not enable JavaScript checking, so that separate result is not presented as a successful whole-application typecheck. Production build, live provider integration, and outbox/database guarantees remain unverified.

### Follow-on booking tests after the first green slices

- Same idempotency key with materially different product/session/party/quote returns a conflict and does not mutate the first booking.
- Expired quote, changed terms or changed price forces review/re-acceptance; no stale confirmation.
- Zero/negative/over-limit party size is rejected using owner-approved limits.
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
- [ ] The full project suite passes; the six missing-App v0 failures are reported above.
- [ ] Typecheck/lint/build and integration tests use commands recorded in that module's spec once the stack is selected.
- [ ] Test mutations that reverse a status branch, drop an event, ignore a duplicate key, or change the snapshot are caught by at least one test.
- [x] No test depends on production data, live card details, or personal guest information.
