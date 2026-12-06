# Controlled integration branch review

**Date:** 2026-12-06. **Status:** read-only review; no branch merged. Current
integration baseline is `6e1d55c`. I02 real-model and I03 physical acceptance remain
open, so `main` and draft PRs #10/#11 stay unchanged.

## Ancestry and source overlap

- `feature/i02-resource-calibration` (`d539212`), `feature/i03-voice-fixtures`
  (`19f9ad9`), `feature/i04-capture-fixtures` (`a9306c5`) and
  `docs/i11-desktop-architecture` (`d16bf37`) descend from `6e1d55c`.
- `feature/mosaic-ui-production-polish` (`5cbd406`) forked at `dad1466`, seven
  integration commits and two UI commits before the current tips. Its changes to
  `chat/state.tsx`, `chat/view.tsx`, `mosaic-dashboard.tsx`, CSS and the I02 local
  acceptance script must be reconciled with integration's later auth, empty-response
  and resource-diagnostic work.
- I03 also edits `mosaic-dashboard.tsx` to derive avatar/orb presence from one
  `VoiceSession`. I04 adds new Capture-only source files; it shares documentation
  files but no I03 production source. I05 will add a separate productivity
  component and minimal dashboard wiring, so dashboard semantics require review.
- Read-only `git merge-tree --write-tree` checks showed content conflicts when
  combining UI polish with integration: `chat/state.tsx`, `chat/view.tsx`, the
  I02 local acceptance script and shared release/learning records. The UI/I03
  comparison also conflicts in those inherited I02 files. `mosaic-dashboard.tsx`
  may auto-merge textually, but chat draft restoration, voice state and workspace
  routing must still be exercised together. No merge result was applied.

## Contract and lifecycle dependencies

1. Retain integration contract 1.0.3, server-side `MOSAIC_API_TOKEN`, same-origin
   checks, short-lived private-chat grants, empty-response rejection, resource
   admission and read-only diagnostics. Apply the isolated calibration harness
   without changing budgets or loading models.
2. Rebase or manually port UI polish onto that baseline, keeping its draft recovery
   and glass/dark visuals while resolving `chat/state.tsx`/`view.tsx` against the
   canonical I02 backend history rules. Never let a draft become a completed turn.
3. Add I03 fixture UI. The `VoiceSession` remains authoritative for fixture phases;
   the dashboard's chat phase remains authoritative for real text chat. An explicit
   arbiter chooses presence by active mode. `Speaking` requires playback-start.
4. Add I04 typed Capture fixture. It has no live bridge and must remain isolated
   from owner recordings. Add I05 productivity after UI routing is stable; its
   separate owner grant must not inherit a chat grant.
5. Reconcile documentation rather than choosing one branch's appended history.
   Add desktop ADR/spike records last. Keep all fixture-only features visibly labeled.

## Verification before any consolidated checkpoint

Run focused backend I02 auth/empty-stream/resource tests, the frontend chat,
resource, I03 voice, I04 Capture and I05 productivity fixture suites, TypeScript
typecheck and production build. Test same-origin denial, grant expiry/revocation,
live/demo separation, draft recovery, no blank assistant, no automatic resource
retry, no owner-data mutation and no microphone/recording. Use an isolated browser
session to inspect Notes/Memory/Tasks/Knowledge plus avatar/orb/halo and compact
layouts with synthetic data. Compare all routes to the generated backend contract;
no new route may be inferred from a fixture port. Owner real-model/physical/security
acceptance remains a separate gate before any main merge or milestone tag.
