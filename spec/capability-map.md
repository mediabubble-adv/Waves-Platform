# Waves V1 Capability Map

**Status:** Baseline for module-spec drafting, based on the reviewed product roadmap and the user's instruction on 2026-12-01.  
**Scope:** Waves Beach + Waves Island bilingual website, reservations, confirmed guest passes, staff check-in, and measurement.

| Module ID | Responsibility | Depends on | Provider boundary / main output |
|---|---|---|---|
| `brand-content` | Own verified Waves facts, destination/product content, bilingual copy, policies, assets, and editorial review | Named operations/content owners; approved assets | Canonical, reviewed content records for the other modules |
| `discovery-site` | Public website, destination choice, product comparison, arrival guidance, localized/accessible routes, SEO/AEO | `brand-content` | Discoverable pages and a safe route into booking |
| `inventory-booking` | Quote and availability lookup, reservation lifecycle, request/instant booking, price/terms snapshot, payment coordination and confirmation | Authoritative inventory/booking source; `brand-content` facts | Confirmed reservation or accurately pending/unavailable result |
| `guest-pass-checkin` | Confirmed-only QR pass, Waves-managed staff accounts, scan/manual lookup, atomic check-in and audit history | `inventory-booking` confirmation contract; Waves-managed staff account design (identity provider and access controls TBD) | Safe and auditable arrival outcome |
| `measurement-growth` | Privacy-aware analytics, metric definitions, search hygiene and evidence-led content iteration | Event contracts from `discovery-site`, `inventory-booking`, `guest-pass-checkin` | Trustworthy funnel/check-in reporting and prioritized improvements |

## Dependency order

1. `brand-content` establishes verified facts, ownership and locale records.
2. `discovery-site` and `inventory-booking` may progress in parallel after their shared content and product facts are approved; both consume canonical records rather than duplicating them.
3. `guest-pass-checkin` follows the booking/reservation-state contract so no pending reservation can issue a confirmed pass.
4. `measurement-growth` defines event names and privacy rules early; it completes instrumentation/reporting after the other modules stabilize their event contracts.

## Cross-module contracts

- Operational truth has one owner/source. Public pages render it; they do not create a competing schedule, price, inventory or policy database.
- Reservation status and payment status are separate. `reservation.confirmed` is emitted only after the booking source and any required payment condition are verified.
- Confirmation events go through a transactional outbox in the same MySQL database, with at-least-once delivery. Consumers, including pass issuance, deduplicate by stable event ID (owner decision, 1 December 2026).
- Pilot requests follow `pending_confirmation` → `confirmed`, `declined` or `expired`. Only `confirmed` may trigger pass issuance. Requests hold no capacity and take no payment in the pilot.
- Only confirmed reservations meeting the approved payment rule can be passed to `guest-pass-checkin` for pass issuance.
- Check-in redemption is server-authoritative and atomic. Offline success is excluded from V1.
- Analytics events exclude guest contact information, payment details and raw pass tokens.

## Decisions deliberately not embedded in this map

Decided by the owner on 1 December 2026 (see [OWNER-DECISION-RECOMMENDATIONS.md](OWNER-DECISION-RECOMMENDATIONS.md)): the pilot booking vendor is a Bókun demo evaluation with no production commitment; the pilot is request-only with no online payment; the stack is the current React, Vite, Express and MySQL, without Drizzle or tRPC; refunds are manual; guest data is retained for 12 months as a placeholder pending legal review; and party-size caps are adjustable per product and session, with a session cap overriding its product default.

Still open: production booking vendor and written confirmations, instant and payment-required booking modes, CMS, payment provider, staff identity provider and account/access design, island access model, exact products, prices, departure/check-in points, numeric party caps and child-category rules, production limit configuration management, cancellation terms, partial-arrival rules, and the outbox worker's hosting. Waves-managed staff accounts are the chosen ownership model; their identity provider, provisioning/offboarding, roles, location scopes, MFA, and session policy remain open. These decisions belong in the applicable module spec or launch gate; they must not be silently inferred from this map.
