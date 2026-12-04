# Roadmap

1. Project foundation — 5% (complete): repository, backend skeleton, local runtime check, baseline docs.
2. Intelligence engine — 12% (complete): model routing and conversation behavior.
3. Safe tool execution — 20% (complete): validated tools, interactive CLI, deterministic filesystem boundary tests, and user-verified approval boundaries.
4. Persistent memory, notes and learning — 30% (complete): local SQLite-backed user data.
5. Desktop dashboard MVP — 40% (deferred; preserve prototypes): settings, permissions, plugins and chat UI.
6. Natural voice assistant — 50% (complete, v0.6.0): user-accepted practical English/Hindi/Hinglish voice, Small multilingual STT and Kokoro; optimization limits remain documented.
7. Knowledge base and RAG — 60% target (implementation in stacked draft; manual acceptance pending): local ingestion, bounded vectors/FTS hybrid retrieval, optional installed OCR and validated source metadata.
8. Project intelligence — 70% implementation target (stacked draft, acceptance pending): isolated registry/code/context, read-only Git/optional GitHub and project records.
9. Plugin ecosystem — 80% implementation target (stacked draft, acceptance pending): native plugins, bounded local MCP and exact approval review.
10. Automation and proactive intelligence — 88% implementation target (stacked draft, acceptance pending): local schedules, scoped workflows, reminders and inbox. Calendar remains a provider interface.
11. Advanced intelligence and optimization — 95%: model selection and resource tuning.
12. Production readiness — 100%: packaging, reliability, security and release checks; deferred voice overlap artifacts, language/vocabulary/pronunciation quality, answer length, transcription-driven answer errors, end-to-end/sustained-memory measurement and cancellation/error UX.

Backend-first strategy: Phase 5 dashboard/humanoid remains deferred with its prototypes preserved. Phase 6 is accepted for practical use at the 50% roadmap milestone; this milestone number is not a claim that deferred Phase 5 is complete or an audited percentage of delivered features. See VOICE_CLOSEOUT.md for the Phase 6 evidence and Phase 12 limitations.


Unreleased post-Phase-6 follow-up: playback modes/ordering and protected identity are
under verification on a separate branch. See
[VOICE_PLAYBACK.md](VOICE_PLAYBACK.md) and [IDENTITY_SECURITY.md](IDENTITY_SECURITY.md).

Phase 7 is now implemented on the stack above PR #5. Neither PR merges before combined acceptance; the latest released milestone stays 50%. See [KNOWLEDGE_ACCEPTANCE.md](KNOWLEDGE_ACCEPTANCE.md).

Phase 8 is implemented for combined testing on the Phase 7/PR #5 stack. Released progress remains 50%; see [PROJECTS_ACCEPTANCE.md](PROJECTS_ACCEPTANCE.md). The Phase 8 release remains pending.

Phase 9 is implemented for testing on the PR #5/#6/#7 stack. Target implementation progress is 80%. Released progress is 50%. [Combined checklist](PLUGINS_ACCEPTANCE.md).

Phase 10 extends PRs #5–#8. Latest released milestone is v0.6.0 / 50%. Phase 5 remains deferred. See [combined acceptance](AUTOMATION_ACCEPTANCE.md).

## Owner priorities after backend reliability closure — 2026-12-04

Planning only; **do not implement during physical acceptance**. Retain the
existing milestone gates, draft PR #10 and Phase 11 NO-GO. The next development
priorities are:

1. Adaptive memory, CPU, GPU and storage management.
2. Lightweight idle operation.
3. Resource-aware model selection and unloading.
4. MOSAIC Capture for extended English speech-to-text.
5. Comprehensive structured notes with transcript coverage verification.
6. Native MOSAIC reminders, tasks and notifications.

The successful but slow 88.792 s Stage 3 RAG request is an outstanding observation
for this future resource-management work, not an OCR investigation. Existing
notes/automation functionality is not evidence that these future priorities
have been implemented. Backend reliability/physical acceptance comes first.
