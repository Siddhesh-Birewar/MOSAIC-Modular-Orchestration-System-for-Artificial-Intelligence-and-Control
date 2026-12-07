# Native feature integration audit — 20-topic study guide

**Evidence level:** source/Git/document audit at `feature/personal-alpha-native-shell@2e03627` on 2026-12-07. No model, device, privileged action or owner data was accessed for this guide. The [feature matrix](../../integration/FEATURE_TRACEABILITY_MATRIX.md) is the primary artifact.

1. **Problem:** Many backend services and attractive frontend screens exist, but a native user can reach only a subset.
2. **Why needed:** A mock screen and passing unit test do not prove an end-to-end feature. Prior progress percentages hid this distinction.
3. **Prerequisites:** Read [AGENTS.md](../../../AGENTS.md), the [roadmap](../../ROADMAP.md), [project state](../../PROJECT_STATE.md) and current native I02/I03 acceptance records.
4. **Technologies:** FastAPI routes, Python services, SQLite, Next same-origin routes, React, Tauri/WKWebView and Git refs. No dependency was added.
5. **Selection rationale:** The native user's path is the unit of audit; start at the screen and trace through server transport, backend service, persistence and acceptance.
6. **Alternatives/trade-offs:** Counting endpoints is easy but overstates delivery. Counting only physically accepted paths understates integrated but unaccepted work. The A–I states make both visible.
7. **Architecture/data flow:** Browser React → enumerated Next API transport → local FastAPI → service/SQLite or Ollama/device. See [chat operation](../../../frontend/particle-preview/app/api/chat/operation/route.ts), [productivity operation](../../../frontend/particle-preview/app/api/productivity/operation/route.ts) and [route registration](../../../backend/app/main.py).
8. **Algorithm/counting:** Assign each feature one stable ID and one state by its complete native path, then sum states. The 49 rows total 2 A, 7 B, 21 C, 0 D, 5 E, 0 F, 3 G, 8 H, 3 I.
9. **Chronology:** Read branch/worktree/PR refs; recover original roadmap; inspect backend routes/schema; inspect dashboard, adapters and native shell; compare tests/owner records; write inventory, matrix, gaps and ordered slices.
10. **Important source symbols:** [create_app](../../../backend/app/main.py), [capabilityFor](../../../frontend/particle-preview/lib/integration/capabilities.ts), [FeatureWorkspace](../../../frontend/particle-preview/components/feature-workspace.tsx), [ProductivityWorkspace](../../../frontend/particle-preview/components/productivity-workspace.tsx), [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts).
11. **Communication:** Report owner-confirmed I02 progressive chat/history separately from owner-reported silent voice and synthetic tests. Do not imply physical audio passed.
12. **Commands/context:** From `~/Projects/MOSAIC-worktrees/personal-alpha-native`, run `git status --short --branch`, `git worktree list --porcelain`, `git branch -a`, `rg -n '^@router\\.' backend/app/api`, and `rg -n 'FeatureWorkspace|ProductivityWorkspace' frontend/particle-preview/components/mosaic-dashboard.tsx`. These are read-only.
13. **Errors/solutions:** Historical `docs/FEATURES.md` still described Phase 2; a current-inventory pointer now marks it historical. A sample Models radio does not choose the real chat model; the Chat selector does.
14. **Performance/measurements:** No runtime benchmark was run. The 49-feature count is a traceability count, not a performance or completion percentage.
15. **Security:** Keep distinct chat/productivity grants, server-held backend token, empty filesystem roots, exact-origin native transport and resource admission. Do not connect a backend route by bypassing these.
16. **Tests:** Documentation consistency and path checks can validate the audit. Existing chat/productivity/voice fixtures are cited as code evidence; they do not convert C/E/G into A.
17. **Git evidence:** Baseline native `2e03627`; personal alpha `5963925`; backend productivity `765421a`; I02 owner close `6fc6c9a`; I03 playback follow-up `137bf33`. Draft PRs #5–#11 remain unmerged.
18. **Limitations:** No physical test was rerun; owner acceptance, native minimize, output routing and packaging are open. Classification can change after a verified vertical slice.
19. **Rebuilding exercise:** Choose F13 Reminders. Trace `personal/tasks.py` and `/notifications` to the current Tasks UI, find where `remind_at` is forced null, and sketch the missing approval state without changing a policy.
20. **Educational content idea:** Show a three-column example of “backend route exists,” “UI sample exists,” and “real user flow works” using Notes, Capture and Chat, with synthetic data only.

See [integration gaps](../../integration/INTEGRATION_GAPS.md) for failed/unverified paths and [roadmap](../../integration/END_TO_END_ROADMAP.md) for the next slice. The silent voice run is an owner report; its audio-stage cause remains unknown. No new benchmark or failure cause is invented here.
