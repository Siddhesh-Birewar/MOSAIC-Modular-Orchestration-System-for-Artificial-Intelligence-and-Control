# I05 productivity integration — 20-topic guide

**2026-12-10 spoken Note continuation (topics 1–20 below):** the owner's orb-generated short notes were visible in Chat but absent from Notes. [sendForVoice](../../../frontend/particle-preview/components/chat/state.tsx) persisted the conversation only. The new [explicit intent and receipt path](../../../frontend/particle-preview/lib/voice/note-save.ts) uses the separate I05 [client](../../../frontend/particle-preview/lib/productivity/client.ts) and returns an actual Note ID before speaking success. The [orb](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) displays saved, failed and uncertain outcomes and can open the Notes workspace. A [fixture](../../../frontend/particle-preview/tests/voice-note-save.test.mjs) verifies the item appears in the synthetic Notes list; no owner record, restart persistence or physical native save was inspected. Trade-off: ordinary conversational answers still need the reviewed Save to Notes action, preventing unintended writes. Rebuild by simulating an explicit request and asserting no success line on a failed I05 write.

**2026-12-09 Notes handoff continuation (topics 1–20 below):** a completed orb answer is a Chat message, not an automatically stored Note. The explicit [save helper](../../../frontend/particle-preview/lib/chat/save-note.ts) checks a separate private productivity grant and creates a reviewed Summary note through the existing [client](../../../frontend/particle-preview/lib/productivity/client.ts). The [Chat view](../../../frontend/particle-preview/components/chat/view.tsx) displays the storage profile, and the [Notes workspace](../../../frontend/particle-preview/components/productivity-workspace.tsx) handles long dictation review. The [fixture test](../../../frontend/particle-preview/tests/chat-note-save.test.mjs) verifies authorization and exact text without owner data. The prior disposable native database cannot be restored after its temporary directory was deleted; opt-in [personal storage](../../../scripts/native/personal_path.py) is a new path, with no implicit migration. Actual restart persistence and owner-visible notes remain pending. Rebuild with synthetic text, save through the private route, restart the disposable test service with the same synthetic database, and inspect Notes after a fresh grant.

**2026-12-09 manual due-date continuation (topics 1–20 below):** the existing backend Task model accepts offset-aware `due_at`; the [planner](../../../frontend/particle-preview/lib/productivity/operations.ts) now validates it and continues to set `remind_at=null`. The [task-date helper](../../../frontend/particle-preview/lib/productivity/task-date.ts) round-trips a local calendar value through UTC; the [Tasks workspace](../../../frontend/particle-preview/components/productivity-workspace.tsx) displays the due date without claiming a reminder. A synthetic [fixture test](../../../frontend/particle-preview/tests/productivity-fixture.test.mjs) and [critical-pressure backend test](../../../backend/tests/test_personal_productivity.py) verify this path with no model call. Trade-off: users can organize dated manual tasks now, while scheduler approval and inbox remain a distinct later integration. No native owner data or device was used; repeat with a disposable due date and check `reminder_state=inactive` to rebuild the result.

**2026-12-09 archive recovery continuation (topics 1–20 below):** the backend already supported archived listing and revision-checked restore; the private [operation planner](../../../frontend/particle-preview/lib/productivity/operations.ts), [client](../../../frontend/particle-preview/lib/productivity/client.ts), [fixture](../../../frontend/particle-preview/lib/productivity/fixture.ts) and [Notes workspace](../../../frontend/particle-preview/components/productivity-workspace.tsx) now expose both views. The isolated [frontend tests](../../../frontend/particle-preview/tests/productivity-fixture.test.mjs) and [critical-pressure backend test](../../../backend/tests/test_personal_productivity.py) cover restoration and manual CRUD without Ollama calls. No personal data, native durable profile, notification, physical device or model workload was used. The trade-off is another explicit archive view rather than silently mixing archived results into active search; the existing 15-minute productivity grant and revision conflict rule remain. Rebuild by archiving a synthetic note, retrieving it with `archived=true`, restoring with its new revision, and verifying active listing plus zero model calls. Owner acceptance remains open; no I05 completion tag follows.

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


## Personal persistence recovery continuation — 2026-12-11 (topics 1–20)

1. Problem: normal native launch selected temporary data; the owner saw empty Notes.
2. Scope: correct storage selection and recover existing files; no voice/visual redesign.
3. Prior knowledge: SQLite persistence needs a permanent path and a committed write.
4. Requirements: keep owner data, credentials, authorization and resource protection separate.
5. Architecture: reuse Database, personal_database and existing productivity routes.
6. Alternatives: blindly replacing/merging databases was rejected; snapshots and reviewed insertion preserve evidence.
7. Flow: launcher selects personal profile → validate owner path → snapshot existing DB → backend lease/migration → existing API.
8. Algorithm: read-only inspection, SQLite backup, SHA-256 conversation plan and transaction-conflict rejection.
9. Chronology: count files → back up originals → fix launcher/incognito policy → fixtures/build → document open physical gate.
10. Source: [launcher](../../../scripts/acceptance/i11_native_owner_launch.py), [permissions](../../../scripts/native/personal_permissions.py), [recovery](../../../scripts/native/recovery.py), [native window](../../../src-tauri/src/main.rs).
11. Communication: zero Note rows were found; 1/16, 1/20 and 1/8 conversation/message counts are per-file and not deduplicated.
12. Commands: use the exact commands and variable definitions in the [recovery procedure](../../integration/I11_PERSONAL_DATA_RECOVERY.md).
13. Failures: initial tests caught unsupported Path.open(opener=...) and wrong /memory fixture route; use built-in open and /memories.
14. Measurements: record counts and integrity only; no latency/memory/audio benchmark or inferred benefit.
15. Security: 0700 directories, 0600 files, no symlink DB, exclusive backend ownership; no secret storage in preferences or imports of permissions.
16. Tests: [focused recovery fixtures](../../../scripts/native/test_personal_recovery.py) plus persistence, productivity and native profile regressions; no physical hardware used.
17. Git: base 9c0208a on feature/personal-alpha-native-shell; commit this correction independently, no main merge/tag until manual gate.
18. Limits: deleted temporary files may be unrecoverable; current Notes contain no saved rows; owner conversation imports and WKWebView restart remain unverified.
19. Exercise: create only synthetic records, close/recreate the backend, snapshot, stage and inspect; assert duplicate import rolls back.
20. Educational content: demonstrate how a wrong lifetime for a data directory defeats otherwise-correct database writes.
