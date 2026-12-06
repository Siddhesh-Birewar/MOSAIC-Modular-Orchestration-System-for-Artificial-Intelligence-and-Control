# MOSAIC personal alpha integration candidate

**Status:** isolated work in progress on `integration/mosaic-personal-alpha`. This
record tracks source provenance and verification; it is not owner acceptance or a
production release. Base: `integration/mosaic-desktop-mvp` at `6e1d55c`.

## Incremental integration

1. I02 calibration preparation: cherry-picked `d539212` as `4d27d09` without
   changing resource budgets or starting inference. Existing project virtual
   environment ran 71 focused backend tests successfully. The system Python lacked
   pytest; no dependency was installed.
2. UI polish: reviewed source commits `c67efcf` and `5cbd406` at remote tip
   `5cbd406`. Ported the CSS, accessible chat presentation, safe formatting and
   draft recovery selectively. Kept the newer integration branch's authorization,
   canonical history reconciliation, empty-response guard, resource assessment
   and exact admission diagnostics. The polish branch itself was not merged.
   Initial symlinked dependencies failed the Next build's workspace-root check;
   a local copy of existing ignored dependencies resolved that build setup issue.
   The 25 frontend tests, TypeScript check and production build then passed.

## Operating modes and open gates

Live text chat remains protected by its separate expiring owner grant and resource
admission. Explicit demo data never substitutes for a live failure. Voice and
Capture are fixture-only pending physical/security acceptance; I05 private records
require their own grant and owner-data acceptance. This candidate cannot be merged
to `main` or tagged until the manual gates and consolidated browser/security review
are complete. See the [branch review](BRANCH_CONSOLIDATION_REVIEW.md) on the
independent documentation branch for the dependency order.
