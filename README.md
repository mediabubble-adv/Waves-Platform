# Waves Beach & Island — visual v0

Sun-washed Red Sea editorial website direction in English and draft Egyptian Arabic. Includes homepage, local-only booking preference screen, locked staff screen and unissued guest-pass state. This is not a live reservation service. No availability provider, guest data, payment, QR issuance, auth bypass or check-in writes are connected.

## Local development

Project is pinned to pnpm 10.18.0; pnpm-lock.yaml and reviewed lifecycle permissions are committed. On this Windows desktop the global pnpm shims and native language-server launcher are access-denied. A local pnpm launcher works, but migration of npm's bootstrap tree hit an EPERM on node_modules/.ignored/@types. The current working dependencies were restored using the bundled npm CLI. The lockfile was resolved using project-local pnpm --lockfile-only, without replacing the working tree. Avoid reinstalling user/global tools or migrating node_modules merely to run checks.

Run project scripts with the local tools or a functioning pinned pnpm. TypeScript fallback is `node node_modules/typescript/bin/tsc --noEmit`. v0 tests are `node node_modules/tsx/dist/cli.mjs --test tests/v0/*.test.tsx`; its isolated HTTP test needs loopback network permission. A separately added provider-neutral booking core now passes 24 in-memory contract tests (focused run, 2026-12-01), including adjustable product/session party limits. It is not wired to a live route, database, inventory provider or payment provider. The full test script includes both v0 and retained booking-core contracts.

The platform declares the resident dev command and Session PORT; the app binds exactly once and does not select another port. No temporary local port is saved in the shared package/build settings. The container serves the frontend and health endpoint on its supplied PORT (default 3000 in production).

## Assets and delivery gates

Generated new symbol and self-hosted SIL OFL fonts are in client/public/assets; sourcing and rights notes are in brand-spec.md. Two honest photo slots await licensed photographs of the actual Waves venues. Rates, facilities, access, schedules and policies are not invented. Native Arabic copy review is still required.

The ordinary logo uploader returned an expiring signed HTTPS address; this was deliberately not placed in app.config.ts. Its --webdev alternative returned a root storage path despite strict-public-only gateway configuration. Platform thumbnail metadata needs a genuinely stable public HTTPS logo URL; the in-site local logo works independently. Do not strip signatures, fabricate CDN URLs, or silently promote unknown private objects.

The initialized managed database is shared with published versions. No migration or fake guest seed was applied. Public publication is not authorized. Visual direction approval is the next checkpoint before full components and operational integration.

## Operational switches and source assets

- `WAVES_INDEXABLE` controls search indexing. It is unset by default, which sends `noindex, nofollow` in both the `X-Robots-Tag` header and the HTML robots meta tag. Set it to `true` only for a deployment that has passed the launch gates in the implementation plan.
- Static files under `/assets/` are cached for one day. HTML and API responses are never cached.
- `brand-assets/` holds source files that are not served: the full-resolution mark (`waves-mark.png`) and the original TTF font sources. The served WOFF2 fonts in `client/public/assets/fonts/` were converted from them without subsetting, so Arabic glyph coverage is unchanged.
- Payment failure after inventory confirmation is recorded as a non-confirmed attempt; the provider-specific hold release/reconciliation policy remains open, so live payment/booking stays disabled.
