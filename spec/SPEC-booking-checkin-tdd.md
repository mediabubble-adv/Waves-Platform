# TDD Specification: Waves Booking and QR Check-In — V1

**Status:** Proposed for review; specification only. No live booking, payment, pass issuance, or staff scanning is enabled by this document.  
**Capability IDs:** `inventory-booking` → `guest-pass-checkin` (see [`capability-map.md`](./capability-map.md)).  
**Source journey:** [`booking-and-checkin-journey-draft.md`](../../docs/booking/booking-and-checkin-journey.md).  
**Related contracts:** [`SPEC-inventory-booking.md`](./SPEC-inventory-booking.md), [`SPEC-guest-pass-checkin.md`](./SPEC-guest-pass-checkin.md).

## 1. Objective and scope

Specify a test-first, user-visible guest booking journey for Waves Beach passes and Waves Island scheduled departures, followed by confirmed-only guest passes and authenticated staff check-in. A guest must see a truthful outcome at every step: an unconfirmed request, an authoritative confirmation, an unavailable/error result, or a server-verified check-in result. Pending, stale, failed, or unknown states must never be presented as success.

V1 safe defaults are **request-only, no online payment, no capacity hold, and no pass issuance for pending requests**. Instant booking, payment, live provider calls, staff scanning, and production activation remain disabled until their decision gates are approved. This spec describes behaviors and tests; it does not authorize implementation or activation.

### Assumptions carried forward (not new decisions)

- Beach and Island are distinct products; no combined pass is implied.
- English and Egyptian Arabic are required guest-facing locales; native Arabic review is still required before release.
- A request receipt is not a ticket and does not imply that a place is held.
- Server-side inventory and check-in decisions are authoritative. Offline success is excluded.
- Existing owner-approved product, schedule, price, policy, and privacy values do not yet exist in the reviewed materials. Tests must use synthetic fixtures, never guessed production values.

## 2. TDD rules and test boundaries

### Approved public seam

Use the **local HTTP seam** for full guest-journey vertical slices. For the user's specifically requested adjustable party-limit domain rule, the approved focused seam is the existing `createBookingEngine(...).submit(...)` contract; it proves domain outcomes and injected-adapter effects, not HTTP routing, persistence, or production configuration. Full booking routes still require HTTP tests. The exact route paths, request/response schema, authentication mechanism, and status-code mapping are not finalized here; settle them in the first implementation plan without changing the behavioral contract below.

For browser behavior, use a local browser/E2E test only after the HTTP contract is stable. Do not make tests depend on private React component state, internal method call order, or implementation-specific CSS selectors. The check-in HTTP seam must enforce authentication and authorization on the server; a UI-only lock is not security evidence.

### TDD execution protocol

Implement one vertical behavior slice at a time: write one focused public-seam test, run it and verify a meaningful RED, implement the smallest behavior that makes it GREEN, then reassess the next slice. Do not prewrite the whole suite or combine several behaviors into one unreviewable RED/GREEN loop. Before implementation, confirm the selected seam and first slice; after each slice, review whether later slices remain valid.

### Synthetic fixtures and isolation

- Use stable IDs such as `beach-day-test`, `island-departure-test`, `session-test-2026-12-15-am`, `quote-test-1`, and `reservation-test-1`.
- Use `.test` email domains and fake phone numbers, synthetic party composition, and test-only references/tokens. Never use real guest, staff, or payment data.
- Inject a fixed clock and deterministic provider, repository, event, and audit adapters for unit/contract tests. Assert explicit expected values; do not derive expected outcomes using production algorithms.
- Provider and persistence integration tests may run only against an explicitly isolated provider sandbox and test database. No shared or production booking writes.
- The raw QR token must not appear in test logs, analytics payloads, error messages, URLs/referrers captured by third parties, or persisted audit output. Tests may retain a token only within a controlled test fixture to exercise validation.

## 3. User stories and acceptance criteria

Each numbered criterion is an independently testable behavior candidate. The slice sequence in §4 orders the first implementation passes; it does not pre-authorize enabling any live integration.

### Story B1 — Choose the correct experience and session

**As a guest,** I want to enter booking from the Beach or Island page and choose only sessions that belong to that product, so I do not request the wrong experience or an invented time.

- **AC B1.1 — destination carried forward:** Given the guest starts from the Beach page, when the booking journey opens, then Beach is selected and the destination is clear in the page summary; the corresponding Island path selects Island.
- **AC B1.2 — distinct products:** Given either product is selected, when product/session choices are shown, then only that product's configured sessions are offered; no combined pass or unsupported option is implied.
- **AC B1.3 — configured local time:** Given an Island session has an approved timezone and departure instant, when it is displayed, then the date and time are rendered in that configured local timezone, with identifiers still legible in both LTR and RTL layouts.
- **AC B1.4 — unconfigured facts:** Given product, schedule, timezone, party, pickup, or add-on rules are missing, when the guest reaches the relevant step, then the UI does not fabricate a choice and the live submission path remains unavailable.

### Story B2 — Check authoritative availability and quote

**As a guest,** I want current availability, price, currency, fees, and terms for my selected party/session, so I can make an informed request.

- **AC B2.1 — authoritative source:** Given an approved inventory authority is configured, when the guest requests availability, then displayed choices and quote data come from that authority; local page counters or stale cached counts cannot be treated as capacity truth.
- **AC B2.2 — unavailable choice:** Given the authority returns sold out or unavailable, when the result is displayed, then the guest sees a clear non-confirmed unavailable state and a safe path to another date/session or support.
- **AC B2.3 — complete quote before details:** Given a complete authoritative quote exists, when the guest continues, then the selected product/session, party, total, currency, applicable fees/taxes, inclusions, cancellation terms, and any supported quote expiry/refresh rule are visible before guest details are requested.
- **AC B2.4 — incomplete quote:** Given any required quote or policy fact is not configured, when the guest attempts to continue, then no placeholder is presented as a final quote and submission is blocked with a clear explanation.
- **AC B2.5 — stale quote:** Given the quote is no longer valid at submission/confirmation, when the server revalidates it, then no reservation is confirmed and the guest is prompted to review a refreshed quote.
- **AC B2.6 — configurable party maximum:** Given a product maximum and an optional session-specific maximum are configured, when a booking is submitted, then total party size (adults plus children) is checked against the session maximum when present, otherwise the product maximum; an over-limit party returns `party_limit_exceeded`, and missing/invalid effective configuration returns `party_limit_unconfigured`, both before booking side effects.

### Story B3 — Submit a request-only booking safely

**As a guest,** I want to send a booking request without being misled into thinking it is confirmed or paid, so I know what happens next.

- **AC B3.1 — request outcome:** Given request-only mode is enabled and the submitted data is valid, when the guest submits, then the server persists one `pending_confirmation` request and returns a stable reference with the explicit outcome `request_received`.
- **AC B3.2 — no implied reservation:** Given the request was received, when the result page is shown, then it says the booking is not confirmed, no payment was taken, and no place is held under the V1 default. It does not show a ticket or confirmed-pass action.
- **AC B3.3 — no confirmation side effects:** Given a request-only submission, when it is accepted, then it does not authorize payment, reserve/confirm provider capacity, emit `reservation.confirmed`, or issue an eligible pass.
- **AC B3.4 — idempotent retry:** Given a submission has an idempotency key, when the same material request is submitted again with that key, then the same request/reference is returned and no duplicate request is created.
- **AC B3.5 — key conflict:** Given an idempotency key was used for a materially different request, when it is reused, then the server returns an explicit conflict and does not silently replace or duplicate the original request.
- **AC B3.6 — minimum data only:** Given required guest fields and privacy wording have been approved, when the guest submits, then only approved fulfillment fields are collected and terms/privacy acceptance is recorded with the request. Until these values are approved, collection is not activated.

### Story B4 — Report non-confirmed and uncertain booking outcomes truthfully

**As a guest,** I want failures and uncertainty clearly distinguished, so I do not travel based on a false confirmation.

- **AC B4.1 — distinct results:** Given a sold-out response, stale quote, provider timeout, unknown provider result, payment failure, or service unavailability, when the guest sees the outcome, then it is non-confirmed, mapped to a distinct safe result where the cause is known, and offers only an approved retry/contact next action.
- **AC B4.2 — timeout/unknown:** Given the provider result is unknown, when the server responds, then it enters a reconciliation-safe outcome and does not claim confirmation or silently repeat a non-idempotent reservation/payment action.
- **AC B4.3 — no live dependency by default:** Given no provider has been selected and approved, when a guest opens the current site, then the journey remains preview-only and cannot create a live request or imply live availability.

### Story B5 — Confirm an instant reservation only after all approved conditions (future-gated)

**As a guest,** I want an instant booking only when capacity and any required payment have actually succeeded, so “confirmed” has a reliable meaning.

- **AC B5.1 — disabled guard:** Given instant booking is disabled (the default), when an instant-booking command reaches the service, then it returns `mode_unavailable` without creating a reservation, confirming inventory, authorizing payment, emitting a confirmation event, or issuing a pass.
- **AC B5.2 — inventory confirmation first:** Given a future approved instant flow is explicitly enabled, when authoritative inventory cannot confirm capacity, then the outcome is unavailable/non-confirmed and no payment or confirmation event occurs.
- **AC B5.3 — payment rule:** Given the approved product requires payment, when payment is failed, pending, or unknown, then no confirmed result or confirmed event is emitted; the result follows the approved retry/reconciliation policy.
- **AC B5.4 — payment not required:** Given a product is explicitly approved as no-payment instant booking, when inventory authoritatively confirms it, then only the approved no-payment success condition can yield `confirmed`.
- **AC B5.5 — concurrency:** Given only one authoritative place remains and two distinct submissions compete, when both are processed, then at most one is confirmed and the provider/persistence contract prevents overbooking.
- **AC B5.6 — immutable quote snapshot:** Given a reservation is confirmed, when catalog price or policy changes later, then the stored reservation preserves the exact accepted amount in minor units, currency, applicable mandatory fees/taxes, product/session/party, policy version, and confirmation timestamps.
- **AC B5.7 — durable confirmation event:** Given all required confirmation conditions succeed, when confirmation is committed, then a durable `reservation.confirmed` boundary is available to downstream pass issuance; event replay cannot create duplicate passes.

> B5 remains a future-gated story. Tests may use an isolated in-memory adapter to preserve the domain contract, but that is not evidence of provider behavior or production readiness.

### Story P1 — Retrieve an eligible guest pass (future-gated)

**As a confirmed guest,** I want a retrievable, accessible pass with the arrival details I need, without exposing my private data in the QR.

- **AC P1.1 — confirmed-only issuance:** Given a reservation is pending, unknown, cancelled, expired, refunded, or otherwise ineligible, when pass issuance is requested or triggered, then no eligible pass is issued.
- **AC P1.2 — eligibility gate:** Given a reservation is confirmed and the approved payment rule is satisfied, when the durable confirmation is processed, then one opaque, high-entropy pass can be issued and duplicate event delivery does not create multiple active passes.
- **AC P1.3 — QR minimization:** Given a pass is rendered, when the QR payload is inspected, then it contains only an opaque token/pass URL and no guest name, contact details, payment information, or party data; storage uses a digest/protected reference where feasible.
- **AC P1.4 — useful pass content:** Given a valid pass is shown, when the guest opens it, then it includes the booking reference, product, local session date/time, useful party count, verified check-in point, and approved arrival/support instructions.
- **AC P1.5 — accessible/private route:** Given the guest uses assistive technology or cannot scan QR, when the pass is viewed, then an accessible text/manual-reference alternative is available; the route is excluded from indexing and third-party tracking, and token leakage is prevented.
- **AC P1.6 — lifecycle rules gated:** Given expiry, revocation, regeneration, or delivery rules are not approved, when those paths are reached, then no guessed lifecycle or resend behavior is exposed.

### Story C1 — Authenticate staff and select the correct session/location

**As a staff member,** I want access limited to my authorized role and operating context, so guest records and check-in actions are protected.

- **AC C1.1 — auth required:** Given a request is unauthenticated, when it accesses a staff manifest, lookup, or mutation endpoint, then the server denies it and discloses no booking data.
- **AC C1.2 — least privilege:** Given an authenticated staff account lacks the required permission or location scope, when it requests a restricted manifest/check-in action, then the server denies it and does not mutate the reservation.
- **AC C1.3 — session/location context:** Given an approved location/session rule exists, when authorized staff open the check-in surface, then the active session/location and manifest source/freshness are visible; no unverified context is assumed.
- **AC C1.4 — no configured identity:** Given no staff identity provider and roles are approved/configured, when the public site is used, then the staff interface remains locked and no simulated scan or bypass is available.

### Story C2 — Verify and redeem a pass once

**As an authorized staff member,** I want the server to validate and redeem a pass atomically, so a valid party is admitted once and errors are handled safely.

- **AC C2.1 — camera opt-in:** Given staff are authenticated, when they open check-in, then camera permission is requested only after they explicitly choose Scan.
- **AC C2.2 — manual fallback:** Given camera access is denied or unavailable, when staff enter a booking reference, then the authorized server-side lookup path remains usable and returns only minimum admission data.
- **AC C2.3 — valid redemption:** Given a confirmed, eligible, unexpired, unrevoked pass is for the active session/location and the service can verify it live, when staff redeem it, then the server atomically marks the reservation checked in once and returns the approved admission detail.
- **AC C2.4 — concurrent duplicate scans:** Given two authorized scans target the same eligible pass concurrently, when both reach the server, then exactly one normal redemption succeeds and the other receives `already_checked_in`.
- **AC C2.5 — specific safe outcomes:** Given a pass is already used, invalid/unknown, cancelled, expired, for another session/location, or cannot be verified, when staff attempt admission, then the server returns the corresponding safe outcome (`already_checked_in`, generic `unknown_or_invalid`, `cancelled`, `expired`, `wrong_session`, or `cannot_verify`) and a permitted next action; no ineligible outcome is auto-admitted.
- **AC C2.6 — generic unknown response:** Given an arbitrary token does not match a booking, when queried, then the response does not reveal whether it belongs to another guest or disclose guest identity.
- **AC C2.7 — connection loss:** Given the service cannot validate live, when staff scan or search, then the result is `cannot_verify`, no redemption is recorded, and the UI never shows a stale/offline success state.
- **AC C2.8 — audit and minimization:** Given any check-in attempt occurs, when its audit record is written, then it includes staff identity, time, session/location, outcome, and only an approved override reason; raw QR token and unnecessary guest contact data are excluded.
- **AC C2.9 — partial arrival gated:** Given party-level or partial-group check-in rules are unapproved, when a valid party arrives, then the whole-reservation redemption model is used only if explicitly approved; implementation must stop for this decision rather than invent partial counts.

### Story L1 — Use the journey in English and Egyptian Arabic

**As a guest or staff member,** I want the interface and outcomes understandable in both supported languages and directions.

- **AC L1.1 — locale and direction:** Given English or Egyptian Arabic is selected, when guest booking/pass routes render, then document direction is correct and date/time, currency, booking references, and codes remain legible; identifiers render LTR when needed.
- **AC L1.2 — accessible interactions:** Given keyboard or screen-reader input is used, when the guest completes a booking step or staff operates an available check-in control, then controls have accessible names, status changes are announced, focus is managed, and errors are expressed in text.
- **AC L1.3 — verified copy:** Given policies and operating instructions are not final, when localized copy is rendered, then it avoids unverified arrival promises, scarcity language, or confirmation claims; final Egyptian Arabic requires native editorial review.

### Story M1 — Measure without collecting sensitive data

**As a Waves operator,** I want aggregate funnel and operational outcomes without guest secrets in analytics.

- **AC M1.1 — permitted events:** Given analytics is approved, when journey events are emitted, then only approved dimensions such as destination, locale, step, and outcome are recorded.
- **AC M1.2 — prohibited fields:** Given any event, log, error report, or audit record is produced, when its payload is inspected, then guest contact data, payment details, and raw QR/pass tokens are absent.

## 4. Ordered vertical slices

The order follows capability dependencies, not feature preference. Each row is a candidate next behavior; after each GREEN, review the remaining scope before starting another slice.

| Order | Slice | First public evidence | Depends on / gate |
|---|---|---|---|
| 0 | Baseline and disabled states | Existing preview displays no live availability/request; staff UI is locked | Recheck repository commands/status; preserve current preview behavior |
| 1 | Booking HTTP request-only happy path | HTTP submission returns pending/request-received reference; no payment, confirmation event, or pass | Agree exact local route/schema; request fields and privacy terms approved for the fixture |
| 2 | Idempotency and payload conflict | Retry same key returns same request; changed payload conflicts | Slice 1 |
| 3 | Availability/quote safe outcomes | HTTP response distinguishes authoritative available, unavailable, incomplete, and stale quote | Inventory contract and test adapter; no live provider required |
| 4 | Timeout/unknown/service failure | Safe non-confirmed outcome; no unsafe implicit replay | Provider outcome mapping and reconciliation owner before live integration |
| 5 | Instant-mode disabled guard and future confirmation contract | Disabled instant path has no side effects; separate isolated tests cover approved future result mapping | Existing seven engine tests remain domain baseline; real instant mode requires provider/payment approval |
| 6 | Confirmed-only pass issuance | Pending/ineligible states cannot get pass; confirmed eligible state can | Booking confirmation contract; idempotent durable event boundary; pass lifecycle decisions |
| 7 | Staff authentication/authorization | Unauthenticated and unauthorized HTTP requests reveal no booking data or mutation | Staff identity provider, roles, location scope |
| 8 | Live validation, manual lookup, atomic redemption | Valid pass redeems once; second/concurrent attempt is already-used; invalid states are non-success | Isolated test DB/transaction support; actual session/location rules; no offline success |
| 9 | Browser localization/accessibility/privacy | E2E covers booking result and staff exception states in LTR/RTL; no sensitive analytics/log leakage | Stable HTTP contract, approved translations/copy, analytics event contract |
| 10 | Production readiness rehearsal | Provider sandbox + isolated DB + staff devices/network scenarios; checks and approvals recorded | All launch gates in §8; separate deployment/publishing approval |

Do not batch slices 1–5 into one test suite before the first RED/GREEN result. Do not build slices 6–10 until their prerequisite decisions and interfaces are approved.

## 5. Public seams, test levels, and commands

### Public seams and what they prove

| Seam | Assert | Does not prove |
|---|---|---|
| Local booking HTTP route | Request validation, user-visible result mapping, idempotency, safe response content, and observable adapter effects | Actual supplier capacity/prices, provider SLA, real-world payment settlement, production crash recovery |
| Booking engine contract (`createBookingEngine`) | Domain invariants with injected in-memory boundaries; current 24 tests cover request-only, disabled instant mode, payment outcomes/retries, event recovery, basic party validation, product/session caps and missing/null-limit fail-closed behavior, idempotency, sold-out, in-memory one-place concurrency, and price/policy snapshots | HTTP routing/auth, persistent/admin limit configuration, persistence durability, distributed concurrency, supplier contract correctness |
| Pass/check-in HTTP endpoints | Server-side authz, safe result mapping, eligibility and mutation behavior | Camera quality or field operations under real devices/network |
| Isolated DB/provider integration | Unique constraints, transaction/atomic redemption, outbox/replay behavior, provider mapping in approved sandbox | Production activation approval or real availability outside sandbox |
| Browser E2E | Guest-visible steps, bilingual direction/copy placement, keyboard/screen-reader flows, staff camera/manual fallback states | Backend security by itself; security is proved at the server/API boundary as well |

### Verification commands and baseline

Known focused domain test from workspace root:

```powershell
node --test .\website\tests\booking-engine\booking-engine.test.mjs
```

Known full current test fallback from `website/`:

```powershell
node --import tsx --test tests/v0/app.test.tsx tests/v0/server.test.tsx tests/v0/robots.test.tsx tests/booking-engine/booking-engine.test.mjs
node node_modules/typescript/bin/tsc --noEmit
```

Current verification on 2026-12-01: 24/24 focused booking-engine tests pass; the combined run reports 33/35 passing, with the same two local HTTP tests failing in this environment (loopback `EACCES` and a startup assertion despite a listening message); the TypeScript and booking-engine syntax checks pass. These in-memory tests do not prove MySQL durability, persistent/admin limit configuration, database uniqueness, distributed concurrency, or production worker recovery. Browser E2E, isolated DB/provider test commands, and build/lint checks must be verified when their runtimes exist. Do not report an unavailable or unrun check as passing.

## 6. Project boundaries

- **Always:** Preserve the request-only/no-payment default; use synthetic data; separate reservation and payment state; use authoritative data for availability and confirmation; enforce effective product/session party limits and fail closed when missing; snapshot accepted terms; keep pending/unknown outcomes non-confirmed; enforce staff auth and check-in server-side; make redemption atomic; redact sensitive values; keep offline success disabled.
- **Ask/decide first:** Inventory ownership/provider; product booking mode; provider/payment integration; price/fees/tax/currency and quote expiry; hold/retry/reconciliation/cancellation/refund rules; party/child and partial-arrival rules; guest fields, consent, contact channel, retention; staff identity/roles/location; pass delivery/expiry/reissue; connectivity fallback; database schema, migrations, and production activation.
- **Never:** Infer real price, availability, capacity, or policies; treat pending/unknown as confirmed; issue a pass from an ineligible state; silently repeat non-idempotent reservation/payment; expose PII in QR/logs/analytics; allow unauthenticated staff access; claim check-in while offline; write test data to shared/production records.

## 7. Out of scope for this TDD spec

- Choosing a provider or building a custom inventory/capacity system.
- Enabling production booking, payments, instant booking, or supplier credentials.
- Final product content, prices, schedules, access and arrival facts, legal/privacy wording, or Arabic translations.
- Staff identity integration, supervisory override design, offline/paper admission, partial-group arrival, refund automation, and pass delivery/reissue policy.
- Visual redesign or changes to the current preview UI beyond the behavior explicitly approved in a later implementation phase.

## 8. Open questions and release gates

Resolve each relevant item with its accountable Waves owner before the dependent slice is implemented or released:

1. **Inventory and booking provider:** Will Waves use an existing provider or own inventory? If a provider is selected, which one, and what sandbox/API contract is approved?
2. **Payment provider:** Which provider, if any, supports the intended Waves entity, payment methods, settlement currencies, refunds, and required reconciliation? Online payment remains disabled until this is approved.
3. **Products and modes:** Which exact Beach/Island products exist, and is each request-only, instant without payment, or payment-required?
4. **Request-mode lifecycle:** Who may approve or decline a request, what are the allowed transitions and guest notifications, when does a request expire, and does any request state hold capacity?
5. **Cancellation and refund lifecycle:** What reservation and payment states/transitions are valid, who initiates and reconciles them, what guest-visible outcomes apply, and what are the cancellation/refund rules?
6. **Payment-failure hold release:** If capacity is held or inventory is confirmed before payment fails, what compensation/release action is required, how quickly, and who reconciles an uncertain release? No hold/release behavior may be invented.
7. **Confirmation event outbox:** Which durable outbox/transaction design is approved, what are its delivery/retry/replay guarantees, and who monitors/reconciles undelivered events? Confirmed-only pass issuance depends on this contract.
8. **Operating facts:** Timezone, session boundaries, capacity rules, exact product/session party caps and child categories, access/pickup/check-in points, currency, prices, fees/taxes, inclusions, quote expiry, no-shows, and any inventory hold policy. Product/session scope and session-over-product precedence are decided; numeric values and production configuration management are still open.
9. **Request operations and privacy:** Which guest fields are necessary, who follows up and through what channel/response target, and what consent, retention, and deletion rules are approved?
10. **Arrival model:** One QR per reservation or individual passes? May party members arrive separately? What supervisor process applies to already-used or disputed passes?
11. **Staff and field operations:** Staff identity provider, roles, location permissions, check-in locations, network expectations, manifest freshness, and any approved non-digital fallback.
12. **Pass lifecycle:** Delivery channel, expiry, revocation, regeneration, and recovery rules.
13. **Production stack:** Which persistence/database, transaction and outbox mechanism, hosting/runtime, and provider adapters will own live booking operations? The existing visual website stack does not by itself settle the production booking architecture.
14. **Data and release controls:** Isolated test database/provider sandbox, log/analytics redaction, security review, operational rehearsal, and production activation owner.

### Definition of done for the specification

- [ ] Each independently observable capability has a user story and testable Given/When/Then criteria.
- [ ] The public local HTTP seam and its evidence limits are explicit; the domain engine is not mistaken for the end-to-end seam.
- [ ] Synthetic fixtures, test isolation, privacy protections, failure states, concurrency, and dependency order are covered.
- [ ] Existing behavior/tests and known baseline limitations are recorded as context, not claimed as newly verified.
- [ ] Open decisions and release gates are visible; no provider behavior or operating fact is invented.
- [ ] This specification is reviewed and approved before creating an implementation plan or changing code.
