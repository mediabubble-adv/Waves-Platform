---
description: Implement one Waves feature or fix through a verified RED-GREEN-REFACTOR cycle
argument-hint: [behavior or bug to implement]
---

Implement the requested Waves change using strict test-driven development.

**Requested behavior:** $ARGUMENTS

If no behavior was supplied, ask what single behavior or bug to work on before editing. If the request depends on an unresolved product or operations decision, ask before choosing a default.

## Before editing

1. Read the applicable project instructions, the relevant module spec, existing tests, and the implementation involved. Treat recorded test evidence as historical: inspect the current files and rerun checks before relying on it.
2. Run `git status --short --branch`. Preserve all existing and untracked user work; do not stage, commit, push, reset, or discard changes unless explicitly requested.
3. Identify one observable behavior for this cycle and the focused test that should fail when that behavior is missing. Keep unrelated cleanup out of scope.

## RED → GREEN → REFACTOR

1. **RED — test first.** Add or update the smallest behavior-focused test before production code. Use a clear regression-oriented name and assertions on externally observable outcomes, not only mock calls.
2. Run the focused test. Confirm it fails for the intended missing behavior. A syntax/import error, unavailable runner, bad fixture, or other setup problem is not valid RED evidence; correct the test setup and rerun without changing production code.
3. **GREEN — minimal implementation.** Make only the production change needed to pass the focused test. Do not add adjacent behavior or speculative abstractions.
4. Run the focused test and confirm it passes. Then run the relevant complete suite and project typecheck. For the current Waves tree, the known direct commands from `website/` are:

   ```powershell
   node --import tsx --test tests/v0/app.test.tsx tests/booking-engine/booking-engine.test.mjs
   node node_modules/typescript/bin/tsc --noEmit
   ```

   For a focused test, use `node --import tsx --test <test-file>` when the installed TSX loader is needed, or `node --test <test-file>` for a dependency-free `.mjs` test. Prefer project scripts when their package manager works; if `pnpm` is blocked, use the installed direct commands above rather than changing dependencies or lockfiles.
5. **REFACTOR — only after green.** Improve structure without changing behavior, then rerun the affected test and relevant full checks. If a check cannot run, report it as blocked; never describe it as passed.

## Waves booking and guest-data safeguards

- The external booking/inventory source is not selected. Never invent availability, prices, capacity, provider behavior, or confirmation.
- Preserve request-only booking and no-online-payment defaults. Instant booking and live integrations remain disabled until the provider and operating rules are approved.
- Never treat a pending or unknown provider outcome as confirmed, silently retry a non-idempotent booking/payment, or issue a guest pass/QR without verified confirmation and approved payment conditions.
- Keep staff scanning and check-in disabled unless authentication and server-side validation are implemented and approved.
- Use synthetic `.test` guest data and in-memory adapters for unit/contract tests. Use only an explicitly isolated provider sandbox and test database for integration tests; do not write test data to shared or production booking records.
- Do not store raw card data, expose guest contact details, or place PII, payment details, or raw QR tokens in logs or analytics.

## Report back

Summarize:

- the behavior/test used for RED and the observed failure reason;
- the minimal implementation and files changed;
- focused/full tests and typecheck results, including any warning or blocker;
- anything intentionally left unresolved or disabled.
