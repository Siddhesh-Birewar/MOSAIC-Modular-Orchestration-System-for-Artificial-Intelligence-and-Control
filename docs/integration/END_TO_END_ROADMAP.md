# End-to-end recovery roadmap

**Current bounded update:** `025faaf`/`7a13d49` implement automatic native scoped sessions with disposable data and simplify the existing application. Audible English Bella was owner-confirmed at `90c1cea`; new composer/cancellation/native session acceptance remains open. Complete the consolidated [owner session](I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data), then continue the existing Notes/Tasks/Memory and reminder slices below. Read-only project/plugin/automation lists do not close their mutation/permission gates. No roadmap was expanded.


This plan replaces percentage-driven feature expansion with one vertical slice at a time. The [inventory](FEATURE_INVENTORY.md), [matrix](FEATURE_TRACEABILITY_MATRIX.md) and [gaps](INTEGRATION_GAPS.md) are the status sources. Active baseline is `feature/personal-alpha-native-shell@2e03627`; the audit itself changes no application behavior. Keep `main`, draft PRs, production data, the 3072/512/4096 MiB Qwen3 1.7B profile and security gates intact.

## Slice rule

For each slice: confirm existing backend service and route; implement only the missing endpoint/adapter/UI link; enforce the correct unlock/permission and resource budget; exercise disposable persistence and failure/cancellation states; run focused tests and inspect the full diff; prepare one owner check; record owner versus fixture evidence; commit and push. Do not begin a new major feature before the current slice is integrated and tested or explicitly blocked with a documented reason. A blocked physical test may allow a separate safe slice only when its dependency is independent.

| Order | Slice and IDs | Existing code to reuse | Minimum acceptance and stop gate |
| ---: | --- | --- | --- |
| 1 | Resolve audible native voice, F09/F34/F35 | `VoiceSession`, `use-voice-live`, WAV diagnostics, prepared speaker test and replay | Owner reports Test speaker stages and physical audibility; one real English turn; playback Stop/no-late-Speaking. If blocked, record exact stage and stop voice work. |
| 2 | Real Notes UI, F05 | `personal/library.py`, enumerated productivity transport and `ProductivityWorkspace` | Disposable native create/edit/revisions/keyword search/export/archive, auth expiry and draft recovery; no LLM. |
| 3 | Manual Tasks UI, F06 | `personal/tasks.py`, existing task planner/UI | Disposable create/edit/complete/cancel, revision conflict; keep reminders null. |
| 4 | Manual Memory UI, F07 | `/memories` routes, private transport, confirmation UI | Disposable create/search/edit/disable/delete, separate unlock and protected identity checks. |
| 5 | Local Reminders/inbox, F13/F30 | Revision-bound task approval, scheduler, `/notifications` | Bounded due/remind UI, explicit approve/cancel, one-shot inbox, restart/no replay. Native OS delivery stays separate. |
| 6 | Capture session bridge and note review, F29/F10 | `CaptureSession`, journal, source-linked processing/import, typed fixture port | Live sequenced start/pause/resume/stop/cancel; raw/cleaned/provenance review; explicit import; device and cancellation owner gate. |
| 7 | Documents, OCR, keyword/semantic RAG, F14–F17/F31 | `KnowledgeService`, ingestion/OCR, search/RAG, existing keyword UI | Narrow source authorization, disposable indexing, citation/source display, resource deferral; OCR and semantic quality separately accepted. |
| 8 | Project intelligence, F18–F20 | Registry/index, read-only Git/GitHub, project tables | Scoped project registration, index/search/records, optional GitHub credential review; no arbitrary repository root. |
| 9 | Safe tools and permission console, F21/F22/F28 | `ToolExecutor`, registered tools, approval/audit APIs | Exact invocation and fresh approval, denial/expiry/replay/outcome receipts; no arbitrary command or broad root. |
| 10 | Plugins, MCP and Music, F23–F25 | Plugin manager, MCP stdio, fixed Music commands | Explicit enable/grant/discovery, bounded output and physical Music consent; fixture MCP before real server. |
| 11 | Automations, F26/F32 | Scheduler, templates, approvals, local inbox | Disposable create/approve/run/cancel/restart/no replay and content-free activity. |
| 12 | Native desktop controls, F36/F38–F42 | Tauri debug shell, existing visibility bridge, in-window orb | First true minimize investigation, then isolated floating orb/shortcuts/menu bar/notification gates; one capability at a time. |
| 13 | Settings and learning, F12/F27/F33/F37/F49 | Existing subject/topic CRUD, resource/model diagnostics, safe preferences | Separate cosmetic settings from policy; define tutor/quiz contract only after end-to-end data flows. |
| 14 | Packaging and release security, F41/F45/F46 | App-owned service supervisor, CSP, exact-origin checks | Signed/offline bundle, credential provisioning, install/upgrade/uninstall, all physical/security gates. No release tag until verified. |

Hindi/Hinglish voice (F47) needs a separate language-quality and audible gate after English I03. Daily briefing (F48) belongs to the automation slice and requires explicit review. External calendar sync (F43) has no backend or credential boundary and stays deferred. Unscoped filesystem access (F44) and model-directed arbitrary OS actions (F46) remain intentionally disabled. These are not backlog tasks to “finish” by removing protections.

## Recommended immediate implementation task

**Finish slice 1's owner-controlled Bella acceptance.** Code `8f71664` restores approved Kokoro/Bella and rejects macOS substitution. The existing speaker preview produces a fixed sentence without microphone or LLM inference. The owner should use the [Bella procedure](I03_VOICE_PREPARATION.md#owner-controlled-bella-acceptance) and report only configured/last verified voice, stage labels, synthesized WAV and memory/timing metrics, and whether the heard voice is Bella. Then verify one complete English voice turn and Stop/replay. If Kokoro is unavailable, record the exact category and stop; proceed to independent Notes slice 2 only after the voice blocker is documented.
