# Roadmap

For current end-user capability status and the next vertical slices, use the [native feature inventory](integration/FEATURE_INVENTORY.md) and [end-to-end recovery roadmap](integration/END_TO_END_ROADMAP.md). The numbered percentages below are historical milestone labels, not a measured fraction of usable native features.

<a id="proposed-mvp-development-sequence--planning-only"></a>

## Approved independent MVP development sequence

Targeted library acceptance now runs independently on private port 8003; the
owner-approved Capture import and final human note review are confirmed.
[Desktop contract](FRONTEND_BACKEND_CONTRACT.md) documents current backend/wire
capabilities and same-origin/bridge gaps. Frontend is developed independently in
v0; no frontend/prototype code is part of this branch or acceptance increment.


Personal knowledge/productivity is now implemented and tested on the existing MVP
branch: approved Capture notes → canonical library → linked tasks → explicitly
approved one-shot inbox reminders. This reuses existing stores/scheduler and does
not declare native delivery, production acceptance or dashboard implementation.
[Current contract and pending deployment](PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).


Owner approved independent Milestone 1 resource implementation in an isolated
worktree on `codex/mvp-resource-foundation`, from baseline `5a2f88c`, in dependent
draft PR #11. [Implemented scope and pending activation](RESOURCES.md).
Priority changes work order, not failed/unverified statuses or mandatory gates.
PR #10 stays draft; Phase 11 remains NO-GO; main/releases remain unchanged.

Resource foundation now has bounded live API/idle/background/synthesis evidence;
cold chat comparisons remain resource-blocked with unchanged safeguards. English
controls and independent continuous Capture Core are in draft development; no physical microphone,
production or phase-completion claim. [Current results](MVP_RESOURCE_ENGLISH_CAPTURE.md).

Capture has first physical lifecycle/pause/resume PASS with recognition still open;
source-linked processing/notes now work deterministically and defer local grammar
when admission is unavailable. This is not a production/Phase 11 acceptance waiver.
[Current evidence](audit/CAPTURE_FIRST_PHYSICAL.md).

### Remaining findings by development impact

- **Critical safety/reliability blockers (P0):** missing physical endpoint-shutdown/
  cancellation/no-stale-work evidence (UAT-10/lifecycle); new voice/native/Music
  consent, fresh approval/denial/no replay and truthful outcomes (UAT-11 paths).
  Any leakage, corruption, unsafe action or unrecoverable crash blocks affected
  integration/use. Retain auth/guest privacy, narrow/inert filesystem sources,
  RAG/MCP isolation, single-writer/backup/persistence and automation cancel/restart/
  replay invariants. Reuse their verified scoped evidence; do not call every
  missing owner check a newly confirmed security defect.
- **MVP usability blockers (P1):** memory/idle footprint, model/worker lifecycle,
  English latency, excessive ordinary speech, repair delay and device underruns/
  continuity (UAT-04/05 and playback aspects of UAT-08). Latest Hinglish case:
  93.375 s audio/388 tokens, 20.032484 s repair, 4 underruns. Real-world schedule/
  condition/sleep-resume usefulness also needs evidence; unsafe replay stays P0.
- **Production-release blockers:** every outstanding mandatory language/auto,
  technical-vocabulary and acoustic gate (UAT-02/06/07/08/14), independent heard
  onset, required playback-mode checks, remaining consent/recovery/automation
  evidence, runtime/native advisory/provenance, reproducible packaging/notices and
  repository protection/required checks. These are cross-cutting release gates,
  not a lower severity. Hindi/Hinglish quality need not block unrelated English
  WIP development, but remains required for the existing production milestone.
- **Noncritical improvements (P2/P3 for English MVP):** language style/pronunciation
  refinement and OBS-03 visible paste-marker echo, plus non-safety presentation/
  avatar polish. Failed multilingual acceptance remains failed; actual recognition
  ambiguity affecting an action escalates to P0 safety. Hindi acoustic stability
  is still outstanding, not dismissed as cosmetic. Keep Stable default pending
  required owner verification of other modes.

Known scoped guest/source/project/RAG/configured-OCR/persistence checks are reused;
old unconditional runner REVIEW/SKIP groups do not justify another broad cycle.
Any genuinely uncovered assertion keeps its original gate. No new advisory or
packaging/legal-compliance assertion is made by this planning review.

### Dependency order

Prerequisite: fix confirmed critical defects and close the smallest missing P0
proof for a path before integrating/enabling that path. Unrelated pure/mocked
modules do not depend on all multilingual acceptance being finished.

1. **Adaptive resources:** bounded memory/idle/model/worker lifecycle; preserve
   admission limits, locks, cancellation and owner-controlled shared services.
2. **Faster English voice:** depends on safe lifecycle and resource budgets;
   bound ordinary reply length and measure continuity/actual onset separately.
3. **MOSAIC Capture:** long-form English dictation depends on safe capture/cancel,
   bounded buffering and transcript coverage/durable storage evidence.
4. **Structured notes, reminders, tasks:** reuse existing persistence/automation;
   depend on integrity, provenance and authorization, not Hindi quality.
5. **Functional desktop dashboard:** use stable backend contracts/authentication;
   keep backend UI-independent. No frontend code/dependencies are started here.
6. **Avatar integration:** depends on stable UI and voice event contracts;
   visual polish follows functional behavior.
7. **Hindi/Hinglish quality:** retain STT, terminology, response-language, acoustic
   and auto-switching gates; comparisons/tuning require a separately scoped task.

### Branch and release boundary

The approved **codex/mvp-resource-foundation** branch builds on the recorded audit
stack in an isolated worktree/disposable data, with dependent draft PR #11; no
merge of unfinished PR #10 into main is needed. Resource implementation approval
does not clear Phase 11 or approve live integration with owner services.
Keep unverified privileged paths disabled in any proposed preview. Do not alter
production/owner services or shared model settings for experiments without approval.
All existing mandatory gates remain required for production/phase completion;
independent development does not authorize a merge, release tag or Phase 11 GO.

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

## Earlier priorities after backend reliability closure — 2026-12-04 (historical)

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
