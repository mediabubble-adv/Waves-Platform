# Spec: `measurement-growth` — V1

**Status:** Draft for review.  
**Capability:** `measurement-growth` in `capability-map.md`.

## Objective

Provide reliable, privacy-aware evidence for improving guest discovery, reservation completion, and arrival/check-in. Keep content and search work tied to approved facts and measured guest needs rather than vanity traffic or invented claims.

**Users:** Waves leadership, marketing, booking/operations, content editors, and product owners.

## Assumptions

- Analytics vendor, consent regime, baseline, currency/time-zone convention, and reporting users remain undecided.
- The website is the factual source of truth; social channels support discovery but do not replace accurate booking/arrival information.
- Use a 30-day launch baseline before treating growth goals as commitments.
- Candidate metrics in the roadmap are proposals: booking completion, direct share, QR first-pass success, scan response time, exception counts, mobile performance, and language parity.

## Scope and behavior

- Define a versioned allowlist of events across discovery, booking, pass retrieval, check-in and support outcomes.
- Permitted event properties should be low-risk categories such as locale, destination/package ID, device class, booking mode, state/reason code, and elapsed time buckets. Do not send guest identity, contact, payment details, raw token, unrestricted search query, or booking reference.
- Define numerator, denominator, timezone, currency, cancellation/refund treatment, and cohort segmentation for each KPI.
- Separate inquiry submissions from confirmed reservations; treat payment state separately; do not count scans as people without a defensible denominator.
- Provide an operational view for scan latency and exception categories, with freshness/last-updated indication where appropriate.
- Maintain technical SEO basics: canonical routes, metadata, sitemap/robots behavior, locale alternates, descriptive alt text, and structured data only for visible verified facts.
- Defer A/B testing until measurement quality, traffic volume, and a hypothesis are adequate; defer broad SEO expansion until facts and core conversion flow are stable.

## Tech stack

Analytics, tag management, reporting/dashboard, consent manager, search-console properties, and deployment provider are unselected. Choose privacy controls and event retention with Waves owners before instrumenting live guest behavior.

## Commands

- Current booking test command from workspace root: `node --test .\website\tests\booking-engine\booking-engine.test.mjs`.
- Event schema/analytics validation and build commands: define once the event platform and application stack are selected.

## Project structure

```text
website/
  shared/analytics/                 event names, safe schemas, filtering
  client/src/analytics/             route and funnel event adapters
  server/analytics/                 server-confirmed outcome events, if selected
  tests/measurement-growth/         schema, privacy-redaction, metric tests
  docs/metrics/                     metric dictionary and reporting notes
```

## Code and event style

Use stable snake_case or provider-normalized names (choose once), versioned schemas, explicit enums, and no free-text PII. Example event contract:

```json
{
  "name": "booking_outcome",
  "version": 1,
  "properties": {
    "destination": "beach",
    "locale": "en",
    "outcome": "request_received"
  }
}
```

This is illustrative; provider schema and final event names remain unselected.

## Testing strategy

- Schema tests reject unknown fields that may contain PII and invalid event properties.
- Redaction tests submit representative guest/contact/token/payment data and prove it is not emitted or persisted in analytics payloads/logs.
- Metric tests verify calculations against literal fixtures, including request-vs-confirmed separation, cancelled/refunded handling, and timezone boundaries.
- SEO tests compare JSON-LD and metadata against approved visible facts; unverified facts cannot appear in structured data.
- Reconciliation tests compare provider/server-confirmed booking outcomes with measurement events without exposing identity.
- Dashboard freshness and missing-data states are tested before operational use; no empty data is rendered as zero performance.

## Boundaries

- **Always:** Document formulas and event version; minimize fields; redact identifiers; separate booking requests from confirmations; label estimates and freshness.
- **Ask first:** Analytics vendor, consent/cookie behavior, retention, cross-device attribution, user-level tracking, recordings, experimentation, or new conversion KPI.
- **Never:** Put PII/payment/QR tokens in analytics, expose unreviewed offer claims through SEO/schema, infer guest count from raw scan count, or run an experiment without adequate sample/guardrails.

## Success criteria

- Every tracked event is documented, versioned, purpose-limited, and passes a privacy schema test.
- Booking completion is calculated from confirmed bookings, not inquiries.
- Check-in outcomes include exception categories and latency with a documented denominator.
- Search metadata and structured data match reviewed on-page content.
- Reports show freshness and do not confuse missing data with a zero value.
- Growth recommendations use a stable baseline and a specific guest/business hypothesis.

## Out of scope (deferred)

- AI-based targeting, cross-device identity stitching, session replay, expansive A/B testing, automated CRM marketing, and an advanced executive BI platform.

## Open questions

- Which analytics and search properties can Waves access, and who owns them?
- What consent/retention rules apply and who approves them?
- Which baseline booking/arrival data is available and how are channels defined?
- Which timezone, currency, refund and cancellation rules should drive reporting?