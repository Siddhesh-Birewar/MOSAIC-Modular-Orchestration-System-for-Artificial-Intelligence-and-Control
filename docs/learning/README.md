# Learn MOSAIC

**2026-12-09 owner correction:** the [I03 guide](phases/I03_VOICE.md) records working tap-to-Listen and a failed Arm check; Arm is hidden and wake development is postponed at the owner's request. The [I05 guide](phases/I05_PRODUCTIVITY.md) traces the explicit spoken-note write through separate Notes authorization and a verified record-ID receipt. Fixtures are not physical native acceptance; no owner note content was inspected.

The [I03 voice guide](phases/I03_VOICE.md) and [I05 productivity guide](phases/I05_PRODUCTIVITY.md) track the owner-reported Chat summary/Notes gap, five-minute chunked dictation, rolling wake capture and explicit native personal-data path. Synthetic source tests are separated from physical microphone, persistence and owner-data acceptance.

The [I03 voice guide](phases/I03_VOICE.md) now covers the owner-armed Hey MOSAIC source path and its physical acceptance gate. The [wake fixture](../../frontend/particle-preview/tests/wake-voice.test.mjs) is content-free; the native 4–5 minute dictation/automatic note gap is documented separately from wake activation.

The [I05 guide](phases/I05_PRODUCTIVITY.md) now includes the manual Task due-date path and its separate reminder boundary. The [source helper](../../frontend/particle-preview/lib/productivity/task-date.ts) and [fixtures](../../frontend/particle-preview/tests/productivity-fixture.test.mjs) distinguish local display time from UTC storage; native owner acceptance and scheduling remain open.

The [I05 phase guide](phases/I05_PRODUCTIVITY.md) now traces active/archived Notes and revision-checked restore through real source links, with synthetic resource-deferral evidence and the native personal-data gate still open. The [resource campaign](../integration/I02_CALIBRATION_CAMPAIGN.md#staged-normal-pressure-campaign--not-yet-run) separates future shell, model and voice workloads from the blocked entry samples.

The [I11 guide](phases/I11_NATIVE_SHELL.md) now includes a source-linked adaptive halo backing-store correction and keeps host-memory/visual verification open. Its [fixture](../../frontend/particle-preview/tests/halo-canvas-size.test.mjs) calculates pixels; it does not benchmark native WKWebView or model admission.

The [2026-12-09 resource follow-up](../integration/I02_CALIBRATION_CAMPAIGN.md#2026-12-09-authorized-session--stopped-at-preflight) records an owner-approved session that stopped before inference at warning pressure. The [I03 guide](phases/I03_VOICE.md) traces the app-owned Kokoro idle release improvement with fixture evidence; host memory savings and physical Bella timing remain pending. The [I11 guide](phases/I11_NATIVE_SHELL.md) retains the native resource and durable-data boundaries.

The [current native guide](phases/I11_NATIVE_SHELL.md#core-usability-follow-up--owner-gated) traces Focus presentation, the single shared Chat state, the validated orb drag fallback and read-only resource evidence. The [I03 guide](phases/I03_VOICE.md) traces why a completed tool answer remains visible when Bella synthesis defers. Six physical/owner checks remain open; no new resource budget or profile was accepted.

The [bounded desktop action follow-up](phases/I11_NATIVE_SHELL.md#bounded-desktop-actions--implementation-verified-owner-gate-open) traces explicit text → same-origin private route → deterministic intent → `ToolExecutor` → scope-bound approval → verified conversation receipt. It reuses the existing stack; physical Music, application and Bella checks are pending.

The unreleased [I11 floating assistant follow-up](phases/I11_NATIVE_SHELL.md#floating-assistant-follow-up-after-6699bfe--acceptance-open) records one-WebView native window handoff, the fixture sizing failure/correction and remaining owner checks. The [I03 guide](phases/I03_VOICE.md) distinguishes automatic speech endpoint detection from a persistent wake word; neither a fixture frame sample nor PCM test proves physical voice quality.

The [native shell follow-up](phases/I11_NATIVE_SHELL.md) now covers the trusted disposable session and product cleanup at `025faaf`/`7a13d49`. The [current owner procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data) distinguishes tested synthetic behavior, owner-confirmed earlier Bella audio, and pending native Keychain/physical cancellation/performance results.

The [I03 Bella restoration update](phases/I03_VOICE.md) and [native acceptance record](../integration/I03_VOICE_PREPARATION.md) trace the approved neural voice through settings, cache, worker, proxy, playback and physical acceptance. This follow-up retains the phase guide's 20 topics and separates source/fixture facts from unmeasured owner audio.

The current [native feature audit guide](phases/NATIVE_FEATURE_AUDIT.md) covers all 20 learning topics and links to the [authoritative native capability matrix](../integration/FEATURE_TRACEABILITY_MATRIX.md). It separates source findings, owner observations and unverified physical work.

MOSAIC is both a local AI assistant and a project you can study and rebuild. Start with
[the learning roadmap](LEARNING_ROADMAP.md), then read a phase guide with the code open.
You do not need to understand every library before beginning.

## Evidence and honesty

This directory was first reconstructed on **2026-11-26**, during Phase 6. It is not a
diary written during Phases 1–4. Historical evidence comes from tagged source,
`docs/PROJECT_STATE.md` at each tag, commit diffs and PRs #1–4. Current source references
describe the Phase 6 branch; use `git show TAG:path` when studying an older implementation.
For example, today's conversation store uses SQLite; Phase 2 used memory only.

Labels used throughout:

- **Historical fact:** supported by a named commit, tag, test record or merged PR.
- **User-reported:** a manual observation recorded by the owner; not an automated rerun.
- **Reconstructed explanation:** a teaching explanation inferred from source behavior.
  It is not a claim about what the developer thought or tried at that time.
- **Current verification:** a check actually executed during this documentation update.
- **Pending / not measured:** evidence is absent or acceptance is outstanding.

Do not treat test counts as coverage percentages. A mocked test verifies controlled
behavior; it does not establish model accuracy, audible quality or hardware performance.
Benchmark numbers are samples with conditions, not promises.

## Records

- [Learning roadmap](LEARNING_ROADMAP.md): study order and exercises.
- [Development journal](DEVELOPMENT_JOURNAL.md): evidence-backed chronology.
- [Architecture decisions](ARCHITECTURE_DECISIONS.md): reasons and trade-offs.
- [Technology registry](TECHNOLOGY_REGISTRY.md): each dependency's role.
- [Command reference](COMMAND_REFERENCE.md): commands, directories and effects.
- [Errors and solutions](ERRORS_AND_SOLUTIONS.md): diagnosed defects and unknown causes.
- [Benchmark history](BENCHMARK_HISTORY.md): measured results and missing measurements.
- [Concept glossary](CONCEPT_GLOSSARY.md): terms connected to the implementation.
- [Instagram content ideas](INSTAGRAM_CONTENT_IDEAS.md): accurate teaching/demo prompts.

## Phase guides and status

- [Phase 1: foundation](phases/PHASE_01_FOUNDATION.md) — complete, v0.1.0, 5% roadmap.
- [Phase 2: intelligence](phases/PHASE_02_INTELLIGENCE.md) — complete, v0.2.0, 12%.
- [Phase 3: safe tools](phases/PHASE_03_SAFE_TOOLS.md) — complete, v0.3.0, 20%.
- [Phase 4: persistence](phases/PHASE_04_PERSISTENCE.md) — complete, v0.4.0, 30%.
- Phase 5 dashboard/humanoid — deferred; no completion claimed.
- [Phase 6: voice](phases/PHASE_06_VOICE.md) — complete for accepted practical use, v0.6.0 / 50%; see [closeout](../VOICE_CLOSEOUT.md).

Latest completed roadmap milestone is **50%**; deferred Phase 5 is not claimed complete. Phases 7–10 have implementation drafts awaiting combined manual acceptance; they are not released milestones.

- [Independent MVP: resource foundation](phases/MVP_RESOURCE_FOUNDATION.md) — implementation tested, live activation pending; no Phase 11 completion.

- [Independent MVP: Capture foundation](phases/MVP_CAPTURE.md) — file + continuous English Core; first physical microphone/word-accuracy acceptance pending.

- [Independent MVP: Capture processing and notes](phases/MVP_CAPTURE_PROCESSING.md) — source-linked derivatives; local grammar resource-deferred, recognition gates open.

## Required phase coverage and review

Every guide uses these 20 numbered subjects: problem, necessity, prerequisites,
technologies, selection rationale, alternatives/trade-offs, architecture/data flow,
algorithms/mathematics, chronological implementation, important code, communication,
commands, errors/root causes/solutions, performance experiments, security, testing,
Git milestones, limitations, rebuilding exercises, and educational content.

Before a milestone, check all 20 subjects, verify local links and named symbols against
the intended revision, verify command working directories, and attach evidence to test
and performance claims. Review for secrets/private content. Keep incomplete acceptance
items visible. Learning documentation supplements the existing milestone workflow;
it never authorizes a merge or changes phase completion by itself.


The Phase 6 reliability follow-up adds measured failed Hindi-recognition trials, safe
structured diagnostics, bounded response-only correction, VAD/metric explanations and
new rebuilding exercises. The original intermittent worker stop remains unconfirmed;
those were historical blockers before Small selection and the owner's practical-use acceptance. Remaining quality/overlap/physical/sustained optimization is Phase 12 work, with no permanent-fix claim.


## Active post-release study guide

[Playback and identity follow-up](phases/POST_PHASE_06_GUARDRAILS.md) covers the current
unreleased branch in the same 20-topic format. It does not change historical milestone
acceptance. All current acoustic checks remain pending; benchmarks separate generated,
simulated stream-start and physical clocks.


## Phase 7 knowledge implementation — acceptance pending

[Phase 7 knowledge guide](phases/PHASE_07_KNOWLEDGE.md) covers all 20 subjects with actual code/fixture/benchmark evidence. It is a stacked draft based on PR #5, not a completed milestone; combined manual acceptance is pending.


## Phase 8 implementation — acceptance pending

[Phase 8 project intelligence](phases/PHASE_08_PROJECT_INTELLIGENCE.md) covers the current stacked implementation in all 20 subjects. It is not a released milestone. Combined acceptance for PR #5/Phase 7/Phase 8 is pending.

[Phase 9 plugins and MCP](phases/PHASE_09_PLUGINS_MCP.md) covers the current draft and the disposable fixture in all 20 topics.

[Phase 10 automation](phases/PHASE_10_AUTOMATION.md) covers scheduling, authorization,
local notification delivery, recovery and benchmarks. Owner acceptance remains pending.

[System audit before Phase 11](phases/SYSTEM_AUDIT.md) explains threat modeling,
independent tests, dependency checks, performance and the readiness decision.

[Phase 10.5 audit closure](phases/PHASE_10_5_AUDIT_CLOSURE.md) follows the system audit.

[Phase 10.7 remediation](phases/PHASE_10_7_REMEDIATION.md) records the current
unreleased acceptance fixes and all 20 learning topics. Physical audio and
owner recovery checks remain pending; Phase 11 is blocked.

[Phase 10.8 live verification](../audit/PHASE_10_8_LIVE_VERIFICATION.md) adds restarted-process and recovery evidence to the Phase 10.7 study guide. Owner physical and consent acceptance remains pending.

[UAT-10 native microphone recovery](phases/UAT_10_CAPTURE_RECOVERY.md) explains the verified native stall, per-utterance process supervision, synthetic recovery tests and pending physical acceptance.

[Phase 10.9 reliability](phases/PHASE_10_9_RELIABILITY.md) covers tool exposure, approvals, background audio, input parsing, timing and remaining owner gates in all 20 topics. It is unreleased and does not authorize Phase 11.

- [Independent MVP: personal knowledge/productivity](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md)
  — canonical library/tasks and targeted owner import/export verified; physical release gates open.

- [Independent MVP: Priority 1 lifecycle](phases/MVP_LIFECYCLE_RELIABILITY.md) — targeted fixes verified; deployment/physical gates open.

## Integration foundation

[I01: connection/auth/health/resources](phases/I01_INTEGRATION_FOUNDATION.md) records the verified backend/frontend source provenance, constrained local transport, focused fixture tests and pending owner-environment acceptance. Phase 11 remains NO-GO.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). The owner-reported real-model attempt was safely deferred before inference; acceptance remains blocked.

## I02 lightweight calibration and authentication follow-up

[20-topic study guide](phases/I02_LIGHTWEIGHT_MODEL.md), [20-topic chat/auth guide](phases/I02_CHAT.md),
[owner calibration record](../integration/I02_LIGHTWEIGHT_CALIBRATION.md) and
[auth investigation](../integration/I02_CHAT.md#owner-reported-unlock-failure--2026-12-06)
cover the isolated Qwen3 1.7B profile and the `unlock_rejected` report. The owner reports a
completed calibration at 58.271 tokens/second; frontend streaming and visible content remain
unverified. Disposable auth fixtures passed without loading Ollama.

I02 empty-response follow-up: see [I02 chat guide](phases/I02_CHAT.md), [lightweight profile](phases/I02_LIGHTWEIGHT_MODEL.md) and [integration evidence](../integration/I02_CHAT.md) for source links, verified fixture tests and the pending owner frontend retest.

I02 resource admission reliability: [source-linked resource report](../integration/I02_RESOURCE_RELIABILITY.md), [I02 phase guide](phases/I02_CHAT.md) and [lightweight model guide](phases/I02_LIGHTWEIGHT_MODEL.md) separate owner observations, synthetic decision tests and pending real calibration.

I02 controlled calibration: [campaign and measured preflight](../integration/I02_CALIBRATION_CAMPAIGN.md) distinguish owner-reported admission, fresh read-only verification, synthetic frontend profiling and future owner-triggered inference.

I03 preparation: [20-topic guide](phases/I03_VOICE.md) and [integration record](../integration/I03_VOICE_PREPARATION.md) cover typed ports, deterministic fixtures and pending real-device gates.

## I03 voice frontend fixture — physical acceptance pending

[The 20-topic guide](phases/I03_VOICE.md) and [integration record](../integration/I03_VOICE_PREPARATION.md) cover the labeled push-to-talk UI, one lifecycle state and playback-gated Speaking. No real device/backend voice is enabled.

## I04 Capture preparation — acceptance pending

[The 20-topic I04 guide](phases/I04_CAPTURE.md) and [integration matrix](../integration/I04_CAPTURE_MATRIX.md) explain the typed, synthetic boundary. They do not enable recording or close I02/I03 gates.

## I05 productivity integration — owner-data acceptance pending

[The 20-topic guide](phases/I05_PRODUCTIVITY.md) and [capability matrix](../integration/I05_PRODUCTIVITY_MATRIX.md) separate manual no-model operations, explicit approvals and unsupported native/AI capabilities.

## Personal alpha candidate — acceptance open

The [20-topic guide](phases/PERSONAL_ALPHA.md), [integration record](../integration/PERSONAL_ALPHA_CANDIDATE.md) and [owner checklist](../integration/PERSONAL_ALPHA_ACCEPTANCE.md) distinguish source-verified changes, synthetic browser checks and unmeasured native/physical results.

## I11 native shell feasibility — production acceptance open

The [20-topic native guide](phases/I11_NATIVE_SHELL.md) and [measured Tauri
spike](../spikes/I11_PERSONAL_ALPHA_NATIVE.md) document the isolated real macOS
WebView, actual native visual observations and bounded Chrome/WebKit comparison.
Minimized rendering cost, process supervision and security gates remain open.

The [native lifecycle/performance follow-up](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md)
records measured mask-transfer cost, a debug-only synthetic service supervisor,
failed experiments and unresolved physical/runtime gates. The
[I11 guide](phases/I11_NATIVE_SHELL.md) now has a current 20-topic appendix.

The [secure desktop follow-up](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md)
records owner fixture checks, inherited sockets, actual WKWebView security
probes and an unresolved true-minimize signal. Signed packaging and real-chat
acceptance remain open.

The [real native owner procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md)
records a no-inference live-backend launch, disposable productivity checks and
the still-open visible-stream gate. The [I11 20-topic guide](phases/I11_NATIVE_SHELL.md)
now includes this acceptance preparation.

The current [native recovery record](../integration/I11_NATIVE_REAL_ACCEPTANCE.md)
uses a permanent worktree and ignored local dependencies. Historical commands
under `/private/tmp` document earlier runs and are no longer current launch
instructions; no inference was used to verify recovery.

## Current native voice learning path

[The I03 guide](phases/I03_VOICE.md) now includes the opt-in debug adapter and its source symbols. [The integration record](../integration/I03_VOICE_PREPARATION.md) separates synthetic verification from the pending owner microphone and audible test. I02 native chat is owner-confirmed; I03 physical acceptance is still open.

## Native audio follow-up

[The I03 guide](phases/I03_VOICE.md) and [integration record](../integration/I03_VOICE_PREPARATION.md) now distinguish the owner silent-output report, source-supported possibilities, deterministic playback fixtures and the still-pending audible owner test.


## Personal persistence correction — 2026-12-11

The personal persistence correction is traced in the I05 guide and the reviewed recovery procedure. Synthetic backend recreation is verified; actual native restart/preferences remain owner-gated. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


The [I03 guide](phases/I03_VOICE.md) now traces the restricted native sentence extension, bounded shared VoiceSession, interactive inference priority and content-free timing. Automated results: 133 frontend tests, 281 focused backend tests, TypeScript and production build pass; native audible/latency/Notes restart remain owner acceptance gates. No new physical measurement was made.


[N00 Notes and Speech audit guide](phases/N00_NOTES_SPEECH.md) records the 2026-12-15 source review and proposed durable Capture integration. No implementation or physical acceptance was performed.


[N01 guide](phases/N01_CAPTURE_NOTES.md) records recovery-first implementation and the live microphone blocker; no physical acceptance is claimed.


[N01B guide](phases/N01B_LIVE_CAPTURE.md) traces shared microphone ownership and live durable Notes, with fake-device evidence and physical gates open.


[Independent product-controls guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md) covers desktop text Notes, persisted typed shortcuts, owned keep-awake control and safe acknowledgment retry, with physical gates open.
