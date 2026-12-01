# Waves — approved visual v0

User approved [Waves_Website_Implementation_Plan.md](../docs/product/Waves_Website_Implementation_Plan.md) and authorized creating a new Waves mark. Continue that plan, not a new design approval loop. The requested five-step delivery structure is Improvements, Settings, Backend, Marketing, Delivery. Complete only a reviewable visual v0 now and await feedback before full components/backend.

## Current implementation

The managed website is initialized locally in this directory using the flexible template to preserve the existing spec/capability map, tests, and visual-v0 work. Server and shared MySQL are provisioned, but no application tables or migrations have been applied by this task. Automatic publishing is false. Public publishing is not authorized.

React + TypeScript, Vite, Tailwind v4 and Express serve the visual v0. A provider-neutral booking-domain core now passes its in-memory contract tests, but it is not wired to a route, database, inventory provider, or payment provider. The reservation implementation keeps the current stack (Express and MySQL; Drizzle and tRPC are not adopted, per the owner decision of 1 December 2026) and waits for operational contract confirmation. No live booking, contact collection, payment, QR issuance, camera or check-in calls in v0.

## Design

Sun-washed Red Sea editorial: warm shell #F5F1E8, deep sea ink #103E45, current teal #16B8B0. Coast is sand-toned and Island is aqua-toned. The hero uses large left-aligned editorial serif text with two destination photo slots offset on the right; the two destinations remain equally easy to choose. No fabricated location photography, reviews, prices, weather, travel times or private-island claims. New paired-current mark commissioned for header and task screens.

Fraunces 400/500 display with DM Sans 400/500/600 Latin UI; IBM Plex Sans Arabic 400/500 for true RTL. A 4px base spacing scale expands through 8/12/16/24/32/48/64/96. Mostly flat composition with 2px or 8px controls; pills for tags/actions only; no universal card grid. Restrained 160–220ms state feedback, no v0 cinematic motion. Shell on ink and ink on shell have 10.37:1 contrast; ink on teal is 4.74:1. Dark ink button labels on teal, clear dark focus rings, reduced-motion path.

Design dials: variance 6, motion 4, density 5, asset-dependence 8, fidelity 4. Variance means one offset hero and a wide editorial journey strip, not complex forms. Asset-dependence means visibly labelled empty photo placements awaiting licensed Waves destination shots. Booking and staff surfaces use stable information density instead of oversized marketing layouts.

Home narrative: hero choice → two destination introductions → choose/reserve/arrive journey → FAQ with only process truths → footer. v0 routes: /, /book, /staff, /pass, /beach and /island, each with an equivalent /ar route (twelve in total). Booking shows local-only experience/date/party preference preview, explicitly no reservation or availability. Staff screen shows locked scan/manual controls and no simulated identity. Guest pass displays no QR until real confirmation is possible. Language links preserve the equivalent route and document lang/dir.

## Structure

client/src: route resolver, localized copy, shared header, homepage and direction screens, CSS tokens. client/public: actual generated mark, font assets/licensing, static route manifest. server: Express/Vite dev host and unauthenticated health; only production API disabled responses in v0. tests/v0: real SSR behavior/safety tests. Existing tests/booking-engine and spec/ are preserved. Later booking/pass/check-in modules follow the approved cross-module contracts and threat model.

## Review and delivery

Test-first route/localization/locked-operation rendering, typecheck, production build and HTTP manifest/asset checks. No browser tests/screenshots unless explicitly requested. Save a Manus version checkpoint (auto_publish false) and direct user to Preview for feedback. Native Arabic editorial review and licensed destination photos remain required for final build. Operating inventory/provider/terms/support/staff identity and security approval remain live-launch gates.
