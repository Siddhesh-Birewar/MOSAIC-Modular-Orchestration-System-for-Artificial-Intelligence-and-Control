# I05 productivity integration — 20-topic guide

**Status:** isolated fixture-first work, private live path awaiting owner/security
acceptance. Read the [capability matrix](../../integration/I05_PRODUCTIVITY_MATRIX.md)
and [backend contracts](../../../backend/app/personal/contracts.py) with this guide.

1. **Problem:** Notes, memory, tasks and knowledge APIs exist, while the frontend primarily displays samples.
2. **Necessity:** Manual productivity should work without loading an AI model or exposing private records by default.
3. **Prerequisites:** Contract 1.0.3, local FastAPI, separate I05 unlock configuration and private-data review; I02 real chat remains open.
4. **Technologies:** Existing Next.js Node routes, TypeScript ports/React and FastAPI/SQLite; no new dependency or model.
5. **Selection rationale:** Enumerated [operation plans](../../../frontend/particle-preview/lib/productivity/operations.ts) and a server-only bearer boundary avoid generic forwarding.
6. **Alternatives/trade-offs:** Reusing the private-chat grant would silently broaden its authority. A separate unlock adds friction but keeps scope explicit. Fixtures cannot prove owner-data acceptance.
7. **Architecture/data flow:** Browser UI → I05 same-origin route → expiring I05 grant → server-held API token → enumerated backend route; fixture mode stays in memory.
8. **Algorithms/mathematics:** 15-minute grants, five failed unlocks per minute, 200 write IDs per grant, bounded 96 KiB request and 2 MiB response, fixed keyword top-k 5.
9. **Chronological implementation:** Inspected notes/library/task/memory/knowledge contracts; defined route matrix, separate auth, planner, transport, fixture and workspace; then ran synthetic checks.
10. **Important code:** `unlock` and `grant` in [auth](../../../frontend/particle-preview/lib/productivity/auth.ts); `plan` in [operations](../../../frontend/particle-preview/lib/productivity/operations.ts); `handle` in [transport](../../../frontend/particle-preview/lib/productivity/transport.ts); `ProductivityFixture` in [fixture](../../../frontend/particle-preview/lib/productivity/fixture.ts); and `ProductivityWorkspace` in the [React view](../../../frontend/particle-preview/components/productivity-workspace.tsx).
11. **Communication:** Only sanitized errors and projected records cross the frontend route; backend tokens, unlock phrases and private contents are never logged.
12. **Commands:** From `frontend/particle-preview`, run `npm run test:integration`, `npm run typecheck` and `npm run build`; fixture tests do not start a backend.
13. **Errors/root causes/solutions:** A first Node test failed because a TypeScript import lacked `.ts`; it was corrected. Stale note/task revisions return explicit conflicts rather than automatic overwrites.
14. **Performance experiments:** No owner-data, model, memory or native performance measurement occurred. Fixture timing is not a benchmark.
15. **Security:** Default empty fixture, separate expiring grant, same-origin and no-cookie requests, enumerated paths, anti-replay writes, secret/identity checks retained in backend, two-step deletion confirmation.
16. **Testing:** 29 frontend integration tests, TypeScript typecheck and Next production build passed. An isolated localhost browser at port 3159 showed synthetic note history, manual task creation/completion, two-step memory deletion, and a locked private mode with unlock disabled when unconfigured. Fixture/transport tests cover origin denial, grant expiry and payload restriction; live private-data acceptance remains open.
17. **Git milestones:** `feature/i05-productivity-fixtures` starts at verified integration `6e1d55c`; no merge or tag while gates remain.
18. **Limitations:** Subject selection, AI proposals, reminder approval, semantic indexing, hard library-note deletion and native notifications are not exposed. Live owner data was not tested.
19. **Rebuilding exercise:** Add a new synthetic note, force a stale revision, and show that the pending editor content survives the error without another write.
20. **Educational content idea:** Demonstrate how a manual task and a keyword note search work with no model load, then explain why reminders still need separate approval.
