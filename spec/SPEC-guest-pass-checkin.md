# Spec: `guest-pass-checkin` — V1

**Status:** Draft for review.  
**Capability:** `guest-pass-checkin` in `capability-map.md`.

## Objective

Give eligible confirmed guests a retrievable pass and give authorized staff a fast, dependable way to verify and redeem it once. The staff surface is a separate phone-friendly PWA with camera and manual-reference paths, clear exceptions, and an audit history.

**Users:** Confirmed guests, front-desk/boarding staff, supervisors, support, and security/operations owners.

## Assumptions

- The reservation module emits a durable event or exposes an authoritative query after booking confirmation.
- Staff authentication provider, roles, real check-in locations, local network conditions, and partial-group rules are open decisions.
- V1 requires live server validation; offline success is excluded.
- Guest contact details are not required in the normal scan result.

## Scope and behavior

### Guest pass

- Issue only when reservation status is confirmed and any approved payment condition is satisfied.
- Create an opaque, high-entropy, revocable token; store a digest/reference where feasible. Do not encode guest name, phone, email, payment details, or party data in the QR payload.
- Guest-facing pass displays booking reference, destination/product, session date/local time, party count where useful, verified check-in point, and support/arrival instructions.
- Provide accessible text alternative/manual reference. Do not expose pass routes to search crawlers or third-party analytics; prevent tokens from leaking through logs/referrers.
- Support revoke/expire and regenerate rules only after operational policy is approved.

### Staff PWA

- Staff authenticate before viewing manifest/booking information; permissions are least-privilege and optionally scoped by role/location.
- Staff select the actual check-in location/session where required. Show manifest source and freshness.
- Camera permission is requested only after staff initiates scanning. If permission is denied/unavailable, manual booking-reference search remains usable.
- The server validates the pass, reservation status, session/date, location/product rule, expiry/revocation, and previous redemption.
- A valid pass is atomically redeemed once. Two concurrent scans cannot both succeed. Partial group arrival is not assumed; it requires a confirmed operational rule and explicit count handling.
- Return clear `valid`, `already_checked_in`, `unknown_or_invalid`, `cancelled`, `expired`, `wrong_session`, and `cannot_verify` outcomes with a next action. Do not reveal whether an arbitrary token belongs to a different guest.
- Connectivity failure must say it cannot verify; never show stale offline success. Any supervisor/paper fallback is documented separately and later reconciled with an audit record.
- Audit staff identity, time, location/session, result, and permitted override reason; mask PII by default.

## Tech stack

PWA framework, staff identity provider, QR library, backend authorization, and persistence are undecided. Select only after confirming the hosting/starter and staff sign-in realities. No camera library or offline storage dependency is approved here.

## Commands

- Current booking test command from workspace root: `node --test .\website\tests\booking-engine\booking-engine.test.mjs`.
- Check-in unit/E2E/build commands: define after staff identity, PWA runtime and application stack are selected.

## Project structure

```text
website/
  client/src/features/guest-pass/       guest pass route and accessible QR display
  client/src/features/staff-check-in/   scanner, manifest and manual lookup UI
  server/passes/                        token issuance, validation and revocation
  server/check-in/                      authz, atomic redemption and audit
  tests/guest-pass-checkin/              token, role, concurrency and route tests
```

Use the eventual starter's conventions while maintaining the public/staff boundary.

## Code style

Use explicit discriminated results and stable reason codes; keep UI-message mapping separate from server truth. Example contract shape:

```ts
type CheckInResult =
  | { status: 'valid'; reservationRef: string; sessionId: string }
  | { status: 'already_checked_in' | 'wrong_session' | 'cannot_verify' };
```

The final language/API representation may differ, but no result may imply success without server confirmation.

## Testing strategy

- Unit tests for token generation/expiry/revocation, role policies, status mapping, and redaction.
- Integration tests for token lookup and atomic redemption using the actual persistence/transaction layer in an isolated test database.
- Concurrency test submits two scans for the same reservation and proves exactly one normal redemption.
- Route tests prove unauthenticated users cannot access staff booking data or mutate check-in state.
- PWA/E2E tests cover camera allowed/denied/unavailable, manual lookup, duplicate/cancelled/expired/wrong-session, weak network, and screen-reader/keyboard operation.
- Security tests cover token guessing/rate limits, generic unknown-token response, log/analytics redaction, session expiry and access revocation.
- Operational rehearsal uses real staff devices/locations, bright light, connectivity loss, escalation, and reconciliation. No offline-green state is permitted.

## Boundaries

- **Always:** Issue passes only from eligible confirmed reservations; validate/redeem server-side; make redemption atomic; provide reference fallback; record audit events; minimize data.
- **Ask first:** Staff identity provider, supervisor override, name lookup, per-location permissions, partial check-in, token expiry, guest pass delivery channel, or offline/queued redemption.
- **Never:** Put PII/payment data in QR; allow unauthenticated staff access; grant success from stale/offline state; show sensitive guest details to all roles; issue a pass for inquiry/pending booking.

## Success criteria

- Only eligible confirmed reservations can obtain a pass.
- A valid connected check-in returns a server-confirmed result and at most one normal redemption succeeds.
- Manual reference search works without a camera and returns no unnecessary guest PII.
- Every specified exception has a textual reason and safe staff next action.
- Staff access is authenticated/authorized; audit history captures actor and session/location.
- Logs and analytics do not contain raw pass tokens or unnecessary guest details.

## Out of scope (deferred)

- Native iOS/Android staff app, disconnected offline redemption, automatic partial-group check-in, facial recognition, unrestricted guest-name search, public pass indexing, and self-service policy overrides.

## Open questions

- Which staff identity system and roles can Waves support?
- What are the actual check-in locations and session boundaries?
- Can part of a party arrive separately, and who may authorize exceptions?
- What should pass expiry/reissue/revocation rules be?
- What supervisor procedure is approved when the network is unavailable?