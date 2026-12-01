# Spec: `brand-content` — V1

**Status:** Draft for review.  
**Capability:** `brand-content` in `capability-map.md`.

## Objective

Provide one governed source for Waves brand rules and factual content used by the public site, booking flow, guest pass, and staff surfaces. Guests should receive consistent English and Egyptian Arabic information; staff and editors should know who verified each operational fact and when it was last reviewed.

**Users:** Guest-facing editors, operations owners, brand/design owners, customer-support staff, and downstream website/booking modules.

## Assumptions

- Waves is one master brand with Waves Beach and Waves Island as linked experience identities.
- The working public languages are English and Egyptian Arabic; final route tags and review workflow require owner confirmation.
- The CMS/content provider has not been selected. Do not select a vendor in this specification.
- Island destination, access model, products, schedule, prices, policies, contacts, and photography are not yet verified for publication.

## Scope and behavior

- Maintain reusable, versioned records for destinations, experiences/packages, inclusions/exclusions, policies, FAQs, arrival/location facts, contact routes, media assets, and localized strings.
- Mark operational claims with an owner, evidence/source, verification date, effective date where relevant, and publication state. Support `draft`, `needs_review`, `approved`, `expired`, and `archived` editorial states or a provider-equivalent mapping.
- Store English and Arabic as paired locale entries with independent review status; Arabic is authored for natural Egyptian guest communication and receives native-editor review for booking, safety, arrival, payment, and cancellation language.
- Expose approved, currently effective content through a stable read contract to `discovery-site` and `inventory-booking`. Draft or expired operational facts must not silently render as current.
- Keep operational facts distinct from marketing description: packages reference the authoritative operational product/session source for prices, capacity, and schedules.
- Preserve attribution/usage rights for photos, logo, reviews, and guest-generated media; unapproved or generated imagery must not be presented as a real location.

## Tech stack

No CMS, application framework, database, or publishing provider has been selected. Reuse an existing Waves content source if present; otherwise compare a lightweight structured CMS with repository-managed content only after the hosting/runtime choice is known. The content contract must remain provider-neutral.

## Commands

- Current verification available: run the booking contract tests from the workspace root with `node --test .\website\tests\booking-engine\booking-engine.test.mjs`.
- Content-schema test command: to be selected after the CMS/schema format is selected.
- Build, lint, typecheck, and dev commands: not defined because no application stack or package configuration exists yet.

## Project structure

```text
website/
  spec/                  capability map and module specifications
  content/                optional source-controlled editorial fixtures/schema
  client/src/content/     consumer/read adapters (if the chosen stack uses a client app)
  server/content/         validated content read API (if server-backed)
  tests/content/          schema, publication-state, locale, and consumer-contract tests
```

This is a proposed structure; adopt the selected starter's conventions where they differ without changing module boundaries.

## Code and content style

Use stable kebab-case content IDs, explicit locale keys, schema-validated records, and plain guest language. Never encode unpublished facts as attractive-sounding copy. Example record shape (illustrative, not verified Waves content):

```json
{
  "id": "experience-example",
  "publicationState": "needs_review",
  "factOwner": "operations",
  "lastVerifiedAt": null,
  "locales": {
    "en": { "title": "Draft title", "reviewState": "needs_review" },
    "ar-EG": { "title": "عنوان مبدئي", "reviewState": "needs_review" }
  }
}
```

## Testing strategy

- Schema tests reject missing IDs, invalid publication state, malformed locale entries, and operational claims without an owner/review state.
- Publication tests prove that draft, expired, or unreviewed critical facts are not exposed as current.
- Locale parity tests enumerate all launch-critical routes/terms and report missing or stale English/Arabic counterparts.
- Contract tests verify that consumers receive approved canonical records and cannot substitute page-local copies for price, capacity, schedule, or policy facts.
- Asset tests/owner review verify rights/approval metadata and correct alt-text/caption presence for non-decorative destination images.
- Do not write a database-backed test until the provider and isolated test environment are selected.

## Boundaries

- **Always:** Keep a named owner and review date on changing operational facts; preserve locale and asset-rights metadata; label unverified concepts as drafts.
- **Ask first:** Changing master/sub-brand architecture, public destination naming, language scope, canonical package definitions, or publication authority.
- **Never:** Invent prices, capacity, facilities, access rights, departure points, safety claims, reviews, or marine-life guarantees; publish generated/unrelated imagery as a real Waves location; store payment-card data.

## Success criteria

- Every public operational fact is traceable to a named source/owner and a current review state.
- Launch-critical content has approved English and native-reviewed Egyptian Arabic equivalents.
- The discovery and booking modules consume the same canonical product/policy facts.
- A draft or stale operational fact cannot appear as verified availability, price, access, schedule, or policy.
- Asset ownership/usage rights and alt-text are recorded for every published destination image.

## Out of scope (deferred)

- AI copy generation or an autonomous guest concierge; no verified operational corpus or evaluation gate exists yet.
- Broad editorial/blog workflow automation and multi-market locale expansion.
- Storing live availability, price or capacity as duplicate CMS facts.

## Open questions

- Which content/CMS source already exists, if any, and who can edit/publish it?
- Who signs off English and Egyptian Arabic operational/legal copy?
- What official logo, images, reviews, social profiles, domain, and usage permissions may be used?
- What is the verified operating model and permitted public naming for Waves Island?