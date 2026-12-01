# Spec: `discovery-site` — V1

**Status:** Draft for review.  
**Capability:** `discovery-site` in `capability-map.md`.

## Objective

Help guests choose between Waves Beach and Waves Island, understand verified experience details and arrival requirements, and enter the correct reservation path. One mobile-first Waves site should retain a shared master brand while giving each destination a distinct mood and practical explanation.

**Users:** International/regional travelers, domestic weekenders, Hurghada locals/expats, guests using assistive technology, and content editors.

## Assumptions

- Public launch languages are English and Egyptian Arabic, subject to language-owner confirmation.
- Guests primarily discover and book on mobile; the staff experience is a separate module.
- Availability, price and operating facts come from the canonical content/booking source and are not authored as duplicate page copy.
- No brand assets or stack/provider should be treated as final until supplied/selected.

## Scope and behavior

- Routes: home; Beach; Island; experiences/comparison; canonical experience detail; how-it-works/arrival; location/contact; FAQ; booking entry; and localized equivalents.
- Home makes the Beach/Island choice immediately visible and offers a comparison; combined offers appear only if `inventory-booking` exposes a valid product.
- Experience pages answer what is included, what is not, how guests arrive, price/currency when verified, the main applicable policy, and the next action before collecting guest contact details.
- Booking CTA carries selected product/context into the booking flow and preserves safe locale/selection state.
- Render only currently approved, verified operational facts. If critical facts are absent, show an honest help/request path rather than a false detail.
- Use real approved destination imagery, labeled placeholders until available, accurate alt text/captions, and responsive crops.
- Provide unique route metadata, canonical URL, sitemap/robots behavior, English/Arabic alternates, and structured data only for visible verified entities/facts.
- Do not add large blog or programmatic location-page scope to V1.

## Tech stack

Frontend framework, rendering mode, CMS integration, hosting, and analytics provider remain open. Choose from the actual initialized website environment after its capabilities are inspected. The source must support accessible semantic markup, route-level metadata, bilingual/RTL layout, and mobile performance.

## Commands

- Current booking-test command from workspace root: `node --test .\website\tests\booking-engine\booking-engine.test.mjs`.
- Site build/dev/lint/typecheck commands: pending framework/starter selection; do not invent `package.json` scripts.
- Future acceptance commands should be recorded here once the actual starter is selected.

## Project structure

```text
website/
  client/src/pages/             public, localized routes
  client/src/components/        shared navigation, comparison, facts, FAQ and CTA
  client/src/features/          discovery and booking-entry journeys
  client/src/content/           canonical content consumer/adapter
  public/                       approved images, locale and SEO assets
  tests/discovery-site/         route, content, accessibility and SEO behavior tests
  spec/                         capability and module contracts
```

Follow the eventual starter's established route/component conventions while preserving this feature boundary.

## Code style

Prefer semantic elements, stable route IDs, explicit content props, logical CSS properties, and no hidden factual fallbacks. Example component contract (framework-neutral HTML behavior):

```html
<main>
  <h1>Choose your kind of day</h1>
  <nav aria-label="Experiences">
    <a href="/en/beach">Explore Waves Beach</a>
    <a href="/en/island">Explore Waves Island</a>
  </nav>
</main>
```

Final copy is pending brand/content approval; the example is structural, not approved production wording.

## Testing strategy

- Route tests verify each launch route resolves to the correct locale and canonical product data.
- Content tests verify absent/stale facts are not fabricated or presented as current.
- Responsive visual checks cover narrow guest phones, tablet, and desktop without horizontal overflow or obscured sticky controls.
- Accessibility tests cover landmark/headings, keyboard/focus order, visible focus, contrast, 200% zoom, reduced motion, field errors, screen-reader status and 44 px preferred touch targets.
- Arabic tests cover `lang`/`dir`, mirrored directional affordances, flexible text expansion, and LTR references/contact strings.
- SEO tests check route metadata, canonical/hreflang, crawl directives, sitemap, and structured data against visible approved content.
- Performance tests target LCP <2.5 s, INP <200 ms, and CLS <0.1 on key routes, confirmed using representative field/lab evidence.

## Boundaries

- **Always:** Make Beach and Island choice clear; show verified product/arrival details; preserve accessible and correct locale behavior; measure only privacy-safe events.
- **Ask first:** Adding a public offer, combined product, new locale, collection of personal data, new marketing claim, or live weather/transfer indicator.
- **Never:** Present a request as confirmed; fabricate price, schedule, capacity, review, safety or destination claim; expose staff check-in in public navigation; mark up unverified offers/reviews.

## Success criteria

- A guest can reach Beach, Island, comparison, or booking entry from the home route without an ambiguous dead end.
- A product detail page displays canonical inclusions, exclusions, applicable price/terms, and arrival facts or explicitly says the fact needs confirmation.
- English and Arabic page variants are equivalent for every launch-critical user action and retain the correct direction/language semantics.
- No horizontal page overflow, keyboard trap, hidden focused control, or color-only status appears in supported layouts.
- Search metadata and structured data match the visible verified page content.

## Out of scope (deferred)

- Native app, offline booking, AI concierge, advanced personalization, broad programmatic SEO, and unverified live sea/weather data.
- Online-payment UI beyond the provider-supported booking path specified by `inventory-booking`.

## Open questions

- What are the official domain, route/locale convention, brand assets, and public contact channel?
- Which pages/products are approved at launch, and what is the exact Island identity/access wording?
- Which hosting/rendering/CMS/analytics stack is available in the actual website initializer?