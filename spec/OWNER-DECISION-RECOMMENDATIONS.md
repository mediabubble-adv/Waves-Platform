# Waves Booking Decisions — Owner Decisions and Recommended Defaults

**Status:** Owner answers recorded 1 December 2026 (see below). These are approved design decisions for the pilot scope only. They are not a production authorization, a vendor contract, or a published operating policy. Items still marked open below block the stage named beside them.
**Purpose:** Record the Waves owner's booking and check-in decisions for the TDD work, and state what remains open.
**Date checked:** 1 December 2026. Vendor facts cited below were not re-verified against live vendor sites in this revision.

## Owner decisions recorded

| # | Decision | Owner answer | Effect |
|---|---|---|---|
| 1 | Booking vendor | Approve a Bókun demo evaluation with synthetic Beach and Island products. No production commitment. | Vendor test only. Production blocked until written confirmations are received. |
| 2 | Pilot mode | Request-only. No online payment, no capacity hold. Requests expire after 48 hours if unanswered. | Pilot launches with requests, not instant bookings. |
| 3 | Cancellations and refunds | Manual handling. No automated cancellation or refund in the pilot. | Reservation state and money state stay separate; staff process refunds by hand. |
| 4 | Stack | Keep the current stack: React, TypeScript, Vite, Express, MySQL. Do not adopt Drizzle or tRPC for now. | Booking tables and migrations are added within the existing server boundary. |
| 5 | Payment failure after capacity is confirmed | Store a non-confirmed record and reconcile. Never confirm a booking without capacity. | A failed attempt leaves an auditable, non-confirmed record. |
| 6 | Confirmation event delivery | MySQL transactional outbox plus a Node worker. Consumers deduplicate by event ID (at-least-once delivery). | A worker process must run continuously; see open item A. |
| 7 | Staff login | Waves-managed staff accounts. Manus OAuth is no longer the default. | Authentication, account provisioning and least-privilege roles must be designed for Waves-managed accounts. |
| 8 | Retention and consent | Retain guest data for 12 months, then delete. | Placeholder until legal review under Egypt's Personal Data Protection Law (Law No. 151 of 2020). |
| 9 | Party-size limits | Adjustable per product and per session; a session-specific cap overrides the product default. | Exact numeric values, production storage/admin management, and child-category rules remain open. |

## Recommendation in brief

For the pilot, use **Bókun as the evaluated booking and inventory authority**, keep the Waves website as the branded guest front end, and do not build a competing capacity ledger. The pilot is request-only with no online payment. A pass is issued only after the booking is authoritatively confirmed.

The first provider evaluation should use synthetic versions of two products: one date-based Beach pass and one scheduled Island departure. Bókun documents date-and-time, date-only and pass availability, limited-capacity and on-request modes; its on-request products require manual accept/reject within 48 hours.[1] Bókun provides a demo environment for API tests, and its API keys can be restricted by role and booking channel; credentials must stay server-side.[2] Confirm the exact API price: Bókun's current plan page lists $49/month + 1.5%, $149/month + 1.25%, and $499/month + 1%, while its API article says API bookings carry a 1.5% fee.[2] [3] Ask Bókun to state in writing which fee applies to Waves' custom website, along with Egypt onboarding and sandbox terms.

## Decision details

### 1. Request approval, decline and expiry

Treat a request as **an unconfirmed request, not a booking**. It holds no inventory and takes no payment. Reservation states for requests: `pending_confirmation` → `confirmed`, `declined`, or `expired`. A staff approval is not itself confirmation: before moving to `confirmed`, recheck the quote and have the authoritative booking provider confirm capacity and any approved payment condition. Record the actor, timestamp, reason, and terms snapshot for every decision. Notify the guest only after the transition is committed.

The 48-hour owner answer is the maximum expiry window. A request past its deadline expires without a capacity hold. Confirm whether Bókun's exact API state transitions and notifications match this model before implementing it.[1]

### 2. Reservation and payment states

Keep reservation state separate from money state.

- **Reservation states:** `pending_confirmation`, `confirmed`, `declined`, `expired`, `cancellation_pending`, `cancelled`, `completed`, `no_show`.
- **Payment states:** `not_required`, `pending`, `authorized`, `paid`, `failed`, `unknown`, `refunded` (the spec's list), plus `refund_pending` and `partially_refunded`, which are added for the later paid-launch refund process.

For the pilot, cancellations and refunds are manual. A pending request can be declined or expire, and there is no payment to refund. Do not treat `cancelled` as synonymous with `refunded`. Bókun documents that recording a refund may only create a credit record and may not return money to the guest; the actual refund may need to be processed with the payment provider and then reconciled in Bókun.[4][5]

### 3. Capacity hold and payment failure

Do not hold capacity for request-only requests. For any later payment-required mode, require the selected booking provider to confirm it supports an atomic, time-limited hold or an equivalent safe checkout sequence, and use the provider's documented hold expiry rather than a Waves-invented duration.

- On a **definitive payment failure** after capacity is confirmed: store a **non-confirmed record** of the attempt (status not `confirmed`, payment `failed`), release the hold, and verify the release.
- On a **pending or unknown** payment result: do not show confirmation or blindly release or retake capacity; reconcile the authoritative payment and booking states, and keep the record non-confirmed until reconciled.
- If a payment succeeds after the hold has expired, do not confirm against unavailable capacity; route to a defined refund or reconciliation outcome.

Timeout values and this policy require sandbox proof before payment is enabled. Online payment is not in the pilot.

### 4. Confirmation event outbox and worker

Use a **transactional outbox in the same MySQL database** as the reservation. In one database transaction, save the verified reservation confirmation and one uniquely identified `reservation.confirmed` outbox event. A Node worker publishes pending events and marks delivery. Assume at-least-once delivery: consumers, including pass issuance, must deduplicate by stable event ID.[6] Do not start without Kafka or another broker. The worker must run as a durable process; an in-memory timer inside the web process is not acceptable.

### 5. Booking provider and payment provider

**Booking:** Bókun demo evaluation only. Verify product modeling, Arabic guest flow, quote and availability reads, request approval, decline and expiry, cancellation and refund synchronization, payment-failure hold behaviour, webhook delivery, and staff check-in. Bókun says 5xx webhook failures are retried every 60 seconds, 4xx failures are not retried, and ten consecutive failures disable the webhook; Waves must therefore use an idempotent receiver, return appropriate responses, monitor failures, and reconcile gaps.[7]

**Payment:** Online payment is disabled for the pilot. Bókun documents payment on arrival and lists Rapyd among providers available in "almost all locations," but also says availability must be confirmed with the payment provider.[8] Ask Bókun and Rapyd to confirm Egypt merchant onboarding, the Waves legal entity, settlement currencies, local payment methods, fees, refunds, and direct API compatibility. Paymob's official docs describe hosted/embedded checkout, Egypt mobile wallets, test/live environments, and HMAC-verified callbacks; Paymob is not on Bókun's current built-in provider list, so it may need a separate custom integration.[9][10] Do not select Paymob or Rapyd until the vendors confirm the exact combination. Stripe is not on Bókun's Egypt provider list, and Egypt is absent from Stripe's current direct-account country list; do not plan on a Stripe account held by an Egyptian entity without direct written confirmation.[8][11]

### 6. Stack

Keep the current React + TypeScript + Vite front end, Express/Node server, and provisioned MySQL. Drizzle and tRPC are not adopted for now. Add provider adapters and booking/outbox tables within the existing server boundary; keep the existing dependency-free booking core as the domain layer. No custom inventory service, microservice split, or new message broker in V1. The MySQL database has no booking schema or migrations yet. Do not store card data; use provider-hosted checkout if online payment is approved later.

### 7. Staff login

Staff sign in with **Waves-managed accounts**. Manus OAuth is not the default. Still to design before Stage 4: account provisioning and offboarding, password and second-factor policy, least-privilege roles, and session expiry. Check-in must still validate on the server and log an audit event for each attempt.

### 8. Retention and consent

Guest data is retained for 12 months and then deleted. This is a placeholder until legal review under Law No. 151 of 2020 confirms the period, the lawful basis, and the consent wording. Until then, no guest data is collected by a live flow.

## Open items (blocking stated stages)

- **A. Worker hosting (blocks Stage 3).** The current [Dockerfile](../Dockerfile) starts only the web server. Choose a host that runs the outbox worker as a second durable process or service, and show it can restart after a crash.
- **B. Bókun written confirmations (blocks production).** Egypt onboarding of the Waves entity, payment methods and settlement currency, API fee for the custom website, and request-status behaviour.
- **C. Payment provider (blocks any online payment).** Confirm the Bókun and Rapyd combination, or select a custom path. Not needed for the pilot.
- **D. Party-size limits, quote expiry and child rules (blocks Stage 3).** Product/session scope and session-over-product precedence are decided. Exact numeric values, production configuration management, quote expiry and child rules still need owner approval.
- **E. Legal review (blocks public launch).** Retention period, consent wording and name clearance for "Waves Beach & Island".
- **F. Staff-account design (blocks Stage 4).** See decision 7.
- **G. Indexing switch and launch checklist (blocks public launch).** The `WAVES_INDEXABLE` switch is implemented; the launch checklist is not yet approved.

Until open items A–G are resolved for a given stage, the current preview-only API, no-payment mode, pass issuance, and staff check-in remain disabled.

## References

[1]: https://docs.bokun.io/en/articles/121-how-to-add-availability-to-experiences "Bókun availability, capacity, and on-request products"
[2]: https://docs.bokun.io/en/articles/327-using-bokun-s-api-and-web-services "Bókun API access, fees, and demo environment"
[3]: https://www.bokun.io/pricing "Bókun plan pricing"
[4]: https://docs.bokun.io/en/articles/78-how-to-cancel-bookings "Bókun cancellation workflow"
[5]: https://docs.bokun.io/en/articles/85-how-to-log-a-refund-against-a-booking "Bókun refund recording versus actual refund"
[6]: https://microservices.io/patterns/data/transactional-outbox.html "Transactional outbox pattern"
[7]: https://docs.bokun.io/en/articles/320-webhooks "Bókun webhook delivery, retries, and deactivation"
[8]: https://docs.bokun.io/en/articles/375-payment-providers "Bókun payment providers and payment-on-arrival option"
[9]: https://developers.paymob.com/paymob-docs "Paymob payment methods and integration overview"
[10]: https://developers.paymob.com/paymob-docs/integration-paths/apis "Paymob hosted checkout and callback guidance"
[11]: https://stripe.com/global "Stripe supported countries for direct accounts"
