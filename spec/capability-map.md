# Waves V1 Capability Map

**Status:** Baseline for module-spec drafting, based on the reviewed product roadmap and the user's instruction on 2026-12-01.  
**Scope:** Waves Beach + Waves Island bilingual website, reservations, confirmed guest passes, staff check-in, and measurement.

| Module ID | Responsibility | Depends on | Provider boundary / main output |
|---|---|---|---|
| `brand-content` | Own verified Waves facts, destination/product content, bilingual copy, policies, assets, and editorial review | Named operations/content owners; approved assets | Canonical, reviewed content records for the other modules |
| `discovery-site` | Public website, destination choice, product comparison, arrival guidance, localized/accessible routes, SEO/AEO | `brand-content` | Discoverable pages and a safe route into booking |
| `inventory-booking` | Quote and availability lookup, reservation lifecycle, request/instant booking, price/terms snapshot, payment coordination and confirmation | Authoritative inventory/booking source; `brand-content` facts | Confirmed reservation or accurately pending/unavailable result |
| `guest-pass-checkin` | Confirmed-only QR pass, staff authentication, scan/manual lookup, atomic check-in and audit history | `inventory-booking` confirmation contract; staff identity provider | Safe and auditable arrival outcome |
| `measurement-growth` | Privacy-aware analytics, metric definitions, search hygiene and evidence-led content iteration | Event contracts from `discovery-site`, `inventory-booking`, `guest-pass-checkin` | Trustworthy funnel/check-in reporting and prioritized improvements |

## Dependency order

1. `brand-content` establishes verified facts, ownership and locale records.
2. `discovery-site` and `inventory-booking` may progress in parallel after their shared content and product facts are approved; both consume canonical records rather than duplicating them.
3. `guest-pass-checkin` follows the booking/reservation-state contract so no pending reservation can issue a confirmed pass.
4. `measurement-growth` defines event names and privacy rules early; it completes instrumentation/reporting after the other modules stabilize their event contracts.

## Cross-module contracts

- Operational truth has one owner/source. Public pages render it; they do not create a competing schedule, price, inventory or policy database.
- Reservation status and payment status are separate. `reservation.confirmed` is emitted only after the booking source and any required payment condition are verified.
- Only confirmed reservations meeting the approved payment rule can be passed to `guest-pass-checkin` for pass issuance.
- Check-in redemption is server-authoritative and atomic. Offline success is excluded from V1.
- Analytics events exclude guest contact information, payment details and raw pass tokens.

## Decisions deliberately not embedded in this map

Booking vendor, CMS, frontend/backend framework, database, payment provider, staff identity provider, booking mode per product, island access model, exact products, prices, departure/check-in points, party/child rules, cancellation terms, partial-arrival rules, and privacy/retention policy remain open until Waves supplies the relevant facts. These decisions belong in the applicable module spec or launch gate; they must not be silently inferred from this map.