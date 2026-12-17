# Changelog

## Autonomous desktop engineering checkpoint

- Add a separate fixed local listener pair for explicitly disposable native inspections.
- Stabilize collapsed Home navigation and open Chat for replies to the Home composer.
- Add local Calendar events, week navigation and explicit deletion on the existing SQLite database.
- Add a bounded technical term to Capture's existing recognizer hints after a synthetic reproduction.

## Obsidian Cobalt

- Replace purple workspace accents with cobalt and neutral charcoal.
- Remove the floating assistant's rectangular background and reveal its compact toolbar on hover or keyboard focus.
- Move the floating composer and model controls behind Chat. Keep Stop and microphone master-off within reach during active use.

## PA-STABILIZATION-03

- Apply the Obsidian Glass theme across full-width workspaces while retaining Home and native orb behavior.
- Show the authorized local agenda on Home and group actual Chat history by date.
- Give Notes a collection, reader, editor and optional inspector.
- Add local appearance controls and route fixed Music buttons through the existing authenticated action path.

## PA-STABILIZATION-02

- Give functional workspaces a full-width Midnight Aurora shell and keep the interactive particle stage on Home and the floating orb.
- Redesign Chat, searchable history, Notes and Capture review, Learning, Calendar agenda and Settings.
- Report exact model deferral and add authenticated release of an idle Bella worker.
- Guard against late wake claims after Stop, improve verified microphone cleanup and distinguish language validation failures.
- Reapply the personal screen capture setting after native window reparenting.

## PA-STABILIZATION-01

- Handle the registered global voice shortcut on key press and show registration feedback.
- Drain and verify microphone shutdown, including durable Capture handoff. Add a local microphone signal test.
- Share workspace controls, retain trusted Notes drafts during navigation, and improve model and deterministic command choices.

## PA-REPAIR-03

- Add a persistent Settings → Privacy & display preference for native screen capture.
- Add recording, review, retained clip playback, Markdown export, and recent-recording management to Capture.
- Preserve raw checkpoints while using verified overlap deduplication in cleaned review. Add private Notes and Capture lookup in Chat plus explicit local source-based synthesis.

## macOS microphone coexistence

- Use shared native input without requesting changes to hardware parameters. Pause passive wake during a microphone route change or exclusive hold and wait for the route and lease before reopening.
- Handle WebView track and audio-context interruptions, reject pending input after page exit, and provide a Siri/manual on-demand option without idle capture.

## Master microphone shutdown

- Add persistent microphone lockout through the dashboard, orb, Voice settings and five deterministic voice commands.
- Require ended browser tracks and a cleared backend lease before confirming shutdown. Keep completed Capture checkpoints for review.

## Wake command routing and idle capture

- Recognize RAM-status wording and report the actual local authorization and action result for wake commands.
- Read one native block per detector tick and avoid importing the full voice CLI in the passive worker.
- Show transient wake diagnostics and keep unmatched wake commands out of conversational inference.

## Persistent native wake · in progress

- Move passive wake detection into the app-owned microphone worker. Persist derived enrollment features, wake and continuous voice preferences locally.
- Pause wake for leased microphone activity and playback. Show the actual detector state and restore the orb on a confirmed wake event.

- Accept “caffeinate u r self” and its timed form in personal desktop commands.

## PA-REPAIR-02 · in progress

- Separate model selection from inference and add memory recovery with retained drafts.
- Add reviewed multilingual commands and explicit local action preferences.
- Expose wake setup and test in Voice and improve rearming after playback.
- Stop sustained repeated sentence loops in plain conversational streams.

## Dedicated Shortcuts

- Add a saved action workspace with search, a recorder, a detection-only test, explicit approval, recent execution results and timed display keep-awake.
- Preserve shortcuts in schema 9 and prompt local Whisper with bounded vocabulary from enabled shortcuts.

## PA-REPAIR-01 · in progress

- Add opt-in screenshots in a disposable debug profile.
- Route local commands before inference, add approved output volume and show remaining display keep-awake time.
- Expose Ollama recovery, personal model switching, voice input language and continuous listening. Keep the orb Stop button enabled during active turns.

## 2026-12-16 · Personal alpha in progress

- Restored dashboard-first startup and checked authenticated startup in the native app. The owner confirmed the floating orb opened and returned to the dashboard in the same session.
- Connected shortcut phrases, application access, timed display wake, task approvals, inbox reminders, subject notebooks and local document import.
- Connected built-in plugin access, automation history and authorized project status. Added bounded local Music requests and a cancellation guard for late wake transcriptions.
- Experimental wake matching and live Capture still need physical verification. No release or change to model budgets.

## Consolidated native acceptance preparation — 2026-12-11

The owner approved one native personal-data launch on base `9b14bc5`, with Stable default and owner-triggered physical/inference checks. Pre-launch ownership inspection found an already-running older native session: its authenticated backend lacks `/integration/session` and reports a temporary profile. The old session remains running pending owner confirmation that unsaved work is finished; the new launch approval has not been consumed. A private SQLite snapshot of that owned runtime passed integrity verification, without inspecting record contents or merging data. Its point telemetry was 6.957 GiB available, normal pressure, CPU 19.4%, no active model requests/reservations; this is not an admission result or benchmark.

Actual source defect: the owner launcher supplied application selections but `start_managed_services` dropped them at Rust `env_clear`. The corrected handoff preserves bounded selections for canonical Python validation. `--session-allow-app` adds an explicitly selected supported application for one launch without modifying saved selections; ToolExecutor approvals remain required. An owner-granted, bounded in-memory `/api/voice/timing` collector receives only validated UUIDs, numeric stage data and cold/context metadata. The VoiceSession posts these asynchronously to local diagnostics; no transcripts, audio or credentials are accepted. This enables later collection without reading Chat/Notes records.

Verification: 135 frontend tests, 11 focused Python tests, 7 Rust tests, Next production/TypeScript build and offline native build pass. No new native app, microphone, inference or playback has been started. Physical Bella/latency/Stop/replay, direct tools, synthetic Tasks/Notes visibility and restart gates remain open. No second launch/restart is authorized by this preparation. Main and milestone tags remain unchanged.

## Sentence voice and interactive scheduling — 2026-12-11

Checkpoint A/B is `72f3633` on the native branch, following permanent-data correction `4c5edb8`. The existing backend Segmenter now supplies a restricted English, text-only `speech_segments` extension (no tools, RAG, saved-memory retrieval or proposals). Stable remains the default: generate first, then synthesize/play bounded sentences. Experimental Balanced is explicit per-session opt-in in Advanced playback. The one VoiceSession queues at most three text jobs with one active synthesis/playback; segments remain ordered, replay combines validated PCM, and Stop aborts generation, synthesis and queued playback. A concurrent TTS admission denial is deferred once until generation completes; no model/action is retried. Spoken Notes bypass early speech so save/readback precedes any saved claim. Private Note readback/cancellation retain their idempotency identity.

Interactive waiters now receive the next shared inference slot before queued background work, without preemption. Wait status is visible and the existing 15-second ceiling remains. Endpoint silence remains 1.1 seconds by default with the existing 0.8/1.5/2-second choices now retained in personal preferences. Installed Whisper server 1.9.6 was discovered without starting it; current one-shot transcription is retained because a resident HTTP worker needs reviewed service authentication, cancellation and calibrated residency before replacing the bounded CLI path.

Content-free, correlated in-memory diagnostics cover endpoint silence estimate, STT, routing, preflight, queue delay, first visible token, generation, Note save, first WAV and player `playing`, plus full response completion. Cold/resident admission and context are attached when actually reported by the model lease. Browser playback start is not independently measured physical audible onset. There are no new real-model/device before/after measurements, medians or tail claims. Automated verification is recorded below; owner-controlled native testing remains pending. No main merge/tag, resource-budget change, wake work, model download or automatic fallback voice.

## Low-latency integration checkpoint A/B — 2026-12-11

On base `4c5edb8`, ordinary chat skips the desktop-action probe, canonical done events remove the post-stream conversation read, and epoch-guarded history refresh runs independently of speech. An authenticated instance/revision handshake caches OpenAPI validation until service restart/contract change; model admission remains fresh. Notes writes reuse durable request IDs, read back the saved record, and invalidate mounted Notes lists. A repeated save with changed content is a conflict, not a second Note. Synthetic backend recreation verifies persistence. Hey MOSAIC remains deferred; actual native Notes restart and audible latency are still owner gates. Initial accumulated-context fixture used a prompt that no longer fit after earlier system-prompt growth; its bounded size was corrected while retaining overflow rejection.

## Unreleased — personal storage default and guarded recovery

- Default trusted desktop launches to the existing personal SQLite profile; require `--disposable-data` for temporary developer collections.
- Snapshot existing personal SQLite/WAL data before backend migrations; provide content-free inspection, staging and explicitly fingerprint-approved conversation imports with conflict rejection.
- Retain supported local voice/appearance preferences in personal WebViews and explicit application selections in a private validated profile. Keep fresh per-launch credentials and per-action approvals.
- Preserve four discovered databases in private integrity-checked backups. Found zero stored Notes; prior conversation text requires owner review before becoming Notes. Synthetic restart checks pass; physical native restart remains open.

## Unreleased — verified spoken Notes handoff

- Hide the nonworking Hey MOSAIC Arm controls at the owner's request; keep tap-to-Listen and postpone wake development.
- Route explicit spoken note requests through the separate private Notes authorization after Chat drafting. Show a save receipt only when Notes returns a record ID; show failure or uncertain completion otherwise.
- Add visible orb, Voice and Chat note-save states, a View Notes action, and an explicit system-prompt rule against claiming that Chat text was saved. Physical native acceptance remains open.

## Unreleased — Notes recovery and long voice capture

- Add explicit Chat answer review and Save to Notes through the separate private productivity authorization; show the storage profile in Notes.
- Add opt-in native `--personal-data` SQLite profile with exact owner-held path checks; keep the existing disposable debug launch unchanged and do not migrate its data.
- Add a bounded five-minute Notes dictation draft using local Whisper in short chunks, and keep wake audio rolling across idle periods to avoid splitting the phrase at the former 2.5-second boundary. Native microphone and restart acceptance remain open.

## Unreleased — owner-armed Hey MOSAIC prototype

- Expose wake sample, speech, and transcription stages plus sanitized errors in the floating orb after a second owner test could not identify the failed stage. Label manual disarming as cancellation; physical wake acceptance remains open.
- After the first native owner check armed the mic but returned no result, add a Web Audio context start check and a no-sample timeout with an actionable UI error. The exact failed stage remains unconfirmed until a fresh physical check.
- Add an off-by-default, session-only local wake listener to Voice settings and the floating orb. Only a leading “Hey MOSAIC” phrase can route the following command into the existing Chat/Voice session; silent periods do not call Whisper. The microphone closes during response, cancellation, hidden-window state and error.
- Record the still-open 4–5 minute dictation and automatic voice-to-note gap. Physical wake recognition and audible hands-free response have not been accepted.

## Unreleased — dated manual tasks

- Add optional local due dates to the existing Tasks workspace and pass an explicit UTC timestamp to the reviewed backend route. The reminder field remains null; scheduling and inbox approval are separate.

## Unreleased — manual note recovery

- Connect the existing archived-note listing and revision-checked restore path to the private Notes workspace. Keep active and archived views separate in disposable fixtures and live transport.
- Verify manual Notes, Tasks and Memory operations under synthetic model resource deferral without Ollama calls. The native personal-data gate remains open.

## Unreleased — halo backing-store efficiency

- Resize the existing silver halo canvas when adaptive quality changes and apply the lightweight backing-store scale in the existing Efficiency graphics setting. Keep particle geometry, mask, animation time and Bella unchanged.
- At 1440×900 CSS/DPR 2, the calculated halo backing store falls from 2,916,000 to 1,511,460 pixels in Efficiency mode. Host/GPU memory savings and the owner visual check remain unmeasured.

## Unreleased — guarded resource lifecycle follow-up

- Stop the owner-approved Qwen calibration at its one-minute preflight after warning pressure and a 4.99 GiB minimum available reading; no inference, voice device or budget change followed.
- Wake the app-owned Kokoro worker's idle release check when a request finishes and end its idle polling after the worker stops. Preserve Bella and the admission floor; no host memory saving is claimed without a permitted workload comparison.

## Unreleased — core usability follow-up (owner verification open)

- Keep text and microphone execution in Focus and render the shared conversation, approvals, cancellation, recoverable input and resource errors there.
- Use a validated native orb drag protocol with actual position observation and a bounded movement fallback; remove the unused remote drag capability. Physical movement remains unverified.
- Verify sequential STT/LLM/TTS reservation release and deterministic system execution without model admission in fixtures. Three read-only host samples showed warning pressure and 5.83–6.01 GiB available; no model/voice calibration or policy change is claimed.

## Unreleased — orb drag and staged resource diagnostics (owner acceptance open)

- Earlier implementation added a dedicated native drag grip and session pin control, bounded to Tauri's window-drag permission on app-owned loopback content. The current core-usability follow-up above removes that permission and supplies position fallback. Report fixed native control failures without private data.
- Record separate Whisper and Kokoro admission decisions with exact sampled requirement, available memory, reserve, reservations, pressure and residency context. Keep existing Qwen budgets and protection.
- Return failed/deferred voice presence to standby while retaining the reason and any completed answer; permit deterministic registered system commands without a selected model. Physical drag and spoken acceptance remain open.

## Unreleased — bounded desktop actions (owner acceptance open)

- Route explicit system questions through existing registered read-only tools without LLM inference; store only verified, canonical turn receipts.
- Add a private Chat and floating-orb action path with short-lived scope-bound approvals, fixed Apple Music local-library operations, and an opt-in reviewed app allowlist. Preserve the separate voice session and playback-driven Speaking.
- Keep Music disabled until explicit session enablement; require a second fresh approval for each operation. Catalog playback, physical Music permission, named-track sound, app launch, and native owner acceptance remain open.

## Unreleased — floating assistant foundation

- Reuse one authenticated WebView between the dashboard and transparent native orb hosts, with fixed menu actions, ⌘⇧Space activation and session-only optional pinning.
- Add a bounded local speech endpoint to the existing VoiceSession while retaining manual push-to-talk and explicit Stop. No wake word or idle microphone is enabled.
- Correct the native WebView reparenting size regression found by an isolated fixture probe. Native owner visual, device and shortcut acceptance remain open.

## Unreleased — trusted desktop and product cleanup

- Record owner-confirmed audible English Bella conversation, without claiming cancellation or performance acceptance (`86910e9`).
- Add opt-in Keychain identity/native HttpOnly session provisioning, short scoped grants, bounded revocation, and supervisor SIGTERM cleanup (`025faaf`). Preserve the separate manual disposable developer launcher.
- Simplify navigation and normal presentation, move technical information to Settings → Advanced → Diagnostics, connect existing productivity adapters by default and add read-only project/plugin/automation lists (`7a13d49`).
- Preserve Demo isolation across productivity/list views, align the presence caption with actual playback state, and remove duplicate diagnostic connection controls (`9fddae7`).
- Add a fixed double-click owner launcher and keep CRUD connected when optional voice components are missing (`f0871b6`).
- Reuse canonical chat/VoiceSession for composer microphone, optional speech, read-aloud, replay and Stop; readiness never synthesizes speech. Add a read-only resource sampler. Native owner verification and persistent storage remain open.

## Unreleased — restore approved native Bella voice

- Replace the native acceptance profile and voice proxy's macOS TTS override with the existing offline Kokoro/MLX worker and explicit English `af_bella` at speed 1.0. Preserve `hf_alpha` for separate Hindi/Hinglish acceptance.
- Resolve the owner Kokoro cache and worker lock across disposable native launches; keep fallback off, resource admission and cancellation intact.
- Show configured versus last verified synthesis identity, sanitized Kokoro availability errors, timing and sampled memory diagnostics while retaining the speaker preview/replay and playback-driven Speaking state. Physical Bella acceptance remains open.

## Unreleased — native feature integration audit

- Add a 49-feature source-linked inventory, end-to-end traceability matrix, exact integration gaps and vertical-slice recovery roadmap. Preserve owner-confirmed I02 separately from fixture and backend-only work; no runtime capability or acceptance gate changed.

## Unreleased — native voice playback follow-up

- Add content-free synthesis, WAV and playback stage diagnostics with exact sanitized media error categories and cancellation source.
- Keep the existing voice session at Audio ready when automatic playback is blocked; an owner click can speak the synthesized response.
- Add a prepared local speaker test and response replay without microphone capture or model inference. Physical audible acceptance remains open.

## Unreleased — opt-in native English voice acceptance

- Add an explicit `--voice` debug launch path using existing local Whisper Small, Qwen3 1.7B admission, macOS speech and disposable app-owned services.
- Add authenticated, bounded same-origin voice operations and push-to-talk capture/playback; Speaking follows the actual playback-start event.
- Keep fixture mode and normal real-chat mode separate. Physical microphone and audible acceptance remain owner-controlled and pending.

## Unreleased — owner real-chat observation

- Record the owner-confirmed native Qwen3 1.7B visible `I02 OK` reply and Ready state, followed by owner confirmation of progressive display and reopened canonical history. The bounded I02 native chat gate is closed by owner and fixture evidence.
- Correct the warm resource breakdown so a resident model's cold-load budget is informational rather than added to the 4.50 GiB threshold.

## Unreleased — permanent native development recovery

- Recover pushed native checkpoint `baea872` in a permanent Git worktree and recreate ignored Python/frontend dependencies from their manifests.
- Resolve the native Python runtime from the worktree's `backend/.venv` while retaining the Homebrew executable identity check; update owner commands and permanent-workspace guidance.
- Rebuild Next and Rust and verify a disposable real-mode launch without inference. Owner chat acceptance remains open.

## Unreleased — I11 owner-controlled real native acceptance

- Add an opt-in debug native launcher for actual FastAPI/Ollama with Qwen3 1.7B,
  preserved resource budgets, temporary SQLite and separate private unlocks.
- Show a real-mode label and complete pre-submit resource advisory. Keep fixture
  mode explicit and fail closed when the real runtime or model is unavailable.
- Verify real service startup, contract 1.0.3, synthetic productivity CRUD and
  grant revocation without generating model text. Owner streaming is pending.

## Unreleased — I11 secure native fixture follow-up

- Record owner manual fixture checks; retain native minimize/CPU acceptance as open.
- Hold bound loopback sockets through child startup, validate debug asset paths,
  reject wrong readiness proof and show accessible startup/crash failures.
- Add a native-only nonce CSP and actual WKWebView security probe. Real service
  mode, signed packaging, native orb window and model inference remain disabled.

## Unreleased — I11 native rendering and disposable lifecycle

- Add a boolean-only native minimize signal and pause decorative render loops,
  CSS motion and nonessential health polling while hidden; preserve chat state.
- Profile the face, orb, halo and mask separately. Reduce settled-face
  silhouette texture updates to 180 ms, retaining 66 ms during interaction;
  document repeated Chrome/WebKit samples and remaining gaps.
- Add a debug-only fixed-executable supervisor for synthetic Next/FastAPI
  services with per-launch readiness proofs, occupied-port refusal and
  owned-child cleanup. Release launch remains disabled.
- Keep the approved visual design, model budgets, authentication and other
  acceptance gates unchanged. No private data, inference or device use.

## Unreleased — isolated Qwen3 1.7B calibration preparation

- Install and verify the official `qwen3:1.7b` Q4_K_M artifact by full digest, size,
  architecture and published context. The installation and preflight did not load the model;
  a later owner-supervised cold calibration is reported separately below.
- Add a profile only to the isolated I02 owner harness: 3,072 MiB provisional estimate,
  4,096 context, 128 output tokens, prompt-capacity guard and explicit request options.
- Add content-free one-minute/two-second calibration telemetry and a single
  owner-confirmed request path with admission preflight and cancellation cleanup checks.
- Defer two existing class annotations so focused tests collect under the repository's
  supported Python 3.13 environment.
- The one-minute baseline passed: 8.19 GiB minimum available, normal pressure, CPU
  20.0–21.3%, no resident model or reservations. Real allocation/performance and I02
  frontend acceptance remain pending. Qwen3 8B, GPT-OSS 20B and production defaults are unchanged.
- Focused verification passed 102 tests with one existing framework telemetry integration
  skipped; see the owner-reported calibration record for the later inference result.

## Unreleased — I02 unlock diagnostics and recovery copy

- Trace `unlock_rejected` to the private-chat unlock POST before conversation submission;
  passphrase mismatch and rate-limit causes remain intentionally indistinguishable in the
  sanitized owner report.
- Give unlock/session/backend-origin failures direct instructions, clear stale local grant
  state, and check session status after incomplete streams before calling them auth failures.
- Exercise grant, refresh lock state, expiry, revocation and matching frontend/backend
  instances with disposable credentials, free localhost ports and a synthetic runtime.
- Owner reports the separate cold calibration returned 128 generated tokens at 58.271
  tokens/second; visible text remains unverified because the calibration runner omits token
  payloads by design. No model was loaded for this auth investigation.
- Frontend: 20 integration tests, typecheck, production build and disposable HTTP fixture
  passed. Real-model frontend acceptance remains blocked at unlock.

## Unreleased — I02 resource admission clarity

- Record the owner-reported Qwen3 8B resource deferral as successful protection but
  blocked real-model acceptance; document the 11.5 GiB cold threshold and uncalibrated
  estimates without changing backend policy.
- Replace the small internal resource code with a readable glass-style explanation,
  latest available-memory sample, protected headroom and an explicit unavailable
  requirement when the backend omits denial-time bytes. Refresh remains read-only.
- Add focused frontend decoder/copy checks. No model was loaded or inference retried.

## Unreleased — Priority 1 lifecycle reliability

- Register voice queue waits before cancellation/disconnect monitoring; preserve
  provider serialization and transcription resource leases on active cancellation.
- Tag utterance transcription and send a bounded best-effort cancel on interruption;
  never retry a turn. Keep error rather than idle while transport cleanup is pending.
- Add 9 deterministic regressions; affected 88 + 11 stream/CLI/contract checks pass.
- Refresh backward-compatible contract 1.0.1; prepare one continuous Capture cancel
  case. Existing services/data untouched; deployment/physical gates remain open.


## Unreleased — targeted library acceptance and desktop contract

- Verify actual schema-5→6 migration, private auth, source-linked import/edit/export,
  stale-write rejection and real-time one-shot inbox delivery/cancellation on new
  isolated port 8003; preserve all existing services/fixtures and resource defaults.
- Import owner-reviewed Capture notes only after explicit approval; verify 17 source
  references, history, search/export and unchanged originals without committing data.
- Add deterministic contract 1.0.0 exporter/snapshots from real definitions: 99 paths,
  132 operations, auth classification, SSE and local Voice/Capture event shapes.
- Document raw media/OpenAPI gaps, revisions/approvals/error/deferral and same-origin
  desktop constraints; correct inbox documentation to `/notifications`.
- No backend application or frontend changes, model loading or release-gate waiver.


## Unreleased — personal knowledge and productivity

- Reuse canonical notes/subjects with schema-6 metadata, revisions and exact keyword
  search; add explicit Capture import with source digests/checkpoint links.
- Add authenticated library edit/archive/export and opt-in resource-admitted
  semantic/hybrid retrieval; invalidate stale note indexes on legacy/new edits.
- Add note-linked local tasks and explicit AI-proposal approval; approved one-shot
  reminders reuse the existing scheduler/inbox and are revoked by edits/completion.
- Verify migration/restart, guest denial, inference-independent CRUD/search,
  scoped embeddings, cancellation and no approval bypass. No real owner notes
  imported, services restarted or native notifications claimed; gates stay open.


## Unreleased — Capture transcript processing and structured notes

- Record first physical lifecycle/pause/resume PASS separately from recognition
  defects and unverified linguistic completeness; never commit personal transcripts.
- Add private revisioned cleaned transcripts/notes, uncertainty/source coverage,
  explicit edits and escaped Markdown exports while preserving raw bytes.
- Add bounded owner-only local formatting proposals with shared admission/policy,
  no tools and conservative content/number/term/repetition checks.
- Preserve deterministic notes when memory admission defers grammar processing.
  Existing release/cancellation/recognition gates remain; no merge or release.

## Unreleased — Capture Core

- Add supervised continuous English microphone mode: explicit controls, silence-safe
  recording, 30-minute wall cap, bounded spool/queue and durable private transcripts.
- Preserve Whisper segment offsets; deduplicate only a derived whole-segment prefix
  with matching source times/text/shared audio. Raw repetition evidence stays intact.
- Add cancellable local transport, resource checks, microphone ownership and
  partial-checkpoint inspection. Audio retention is opt-in after clean shutdown.
- Investigate repeated-source loss upstream without decoder/model changes; linguistic
  completeness and first physical case remain open. PR #10/#11 draft; no release.

## Unreleased — bounded English interaction and Capture foundation

- Verify isolated resource/auth/idle/synthesis and controlled background recovery;
  keep unchanged cold budgets and record blocked model comparisons/component limits.
- Prefer brief English voice answers while preserving requested detail; support
  explicit capability-validated Qwen reasoning off, with no automatic model switch.
- Add bounded existing-WAV English Capture, private verbatim checkpoint artifacts,
  audio-frame coverage/review warnings and local transcription resource admission.
- Record failed repeated-speech completeness separately from a successful synthetic
  nonrepeating path. Microphone/physical/production gates remain open; no release.

## Unreleased — independent MVP resource foundation

- Add private, content-free host/model telemetry and validated optional budgets.
- Reuse registered system tools/executor for dashboard resource status.
- Preserve existing defaults and separate shared-daemon control from monitoring.
- Coordinate chat/embedding/OCR/Kokoro admission; optionally shorten owned-model
  retention and request idle/pressure unloading on a dedicated daemon only.
- Defer indexing before publication and optional condition polls under pressure;
  preserve due notifications, approvals, cancellation and existing memory floors.
- Disable native FastAPI request telemetry/auto-export to preserve local privacy
  and avoid the confirmed fresh-install OpenTelemetry logger API incompatibility.
- Synthetic safety verification passes; policy/live coexistence remain unverified.
  Defaults off, dependent draft PR #11; no release or Phase 11 GO.

## Unreleased — physical voice HTTP and terminal reliability

- Recognize native GPT-OSS reasoning levels on legacy Ollama metadata, preserving
  explicit selection and fail-closed checks for unknown/remote models.
- Report safe HTTP status/category for failed voice chat before synthesis.
- Reject whole multiline terminal pastes before dispatch, including confirmations;
  add actual PTY regressions rather than only whole-string command tests.
- Record the owner's failed physical English checkpoint. Backend deployment and
  physical verification remain pending; no restart, merge, release or OCR change.

## Unreleased — Phase 10.9.3 configurable OCR integration

- Add validated, startup-only MOSAIC_OCR_MODEL with glm-ocr:latest unchanged as
  default. Require exact installed local vision selection; reject remote/cloud
  selectors without downloads or fallback.
- Verify native two-page raster ingestion, exact text/numbers/page attribution,
  keyword/semantic/hybrid retrieval and accurate cited RAG on port 8001.
- Preserve existing indexes/sources, original tags/runtime and port 8000. Stop
  OCR work after targeted PASS; physical acceptance and Phase 11 NO-GO remain.

## Unreleased — Phase 10.9.3 isolated candidate verification

- Verify and import the owner-approved native BF16 blob under a separate tag;
  preserve original model identities, runtime, fixture and application code.
- Record exact cold/warm synthetic OCR, memory/residency and existing-model
  smoke results, including a corrected asynchronous-unload harness assumption.
- Recommend startup-only OCR selection with unchanged default for a separately
  approved integration; no shared-alias replacement or release.

## Unreleased — Phase 10.9.3 compatibility research

- Compare current official OCR artifacts with a pinned native `glmocr` candidate
  supported by the existing runtime; record exact sizes and metadata provenance.
- Prepare separate-tag import, memory estimates, rollback and targeted acceptance
  gates. Download, installation and inference remain unapproved and unexecuted.

## Unreleased — Phase 10.9.2 OCR investigation

- Reproduce the installed GLM-OCR/Ollama tensor-shape load incompatibility with
  a standalone synthetic image and the disposable ingestion endpoint.
- Add OCR payload, privacy/error-mapping and local-capability regression tests.
- Record failed cold timings and blocked OCR accuracy/retrieval/citation gates;
  no production code, model replacement, timeout increase or release.

## Unreleased — Phase 10.9 reliability

- Advertise explicit Music play/pause/status only when enabled, retaining fresh
  approval and direct-only toggle/track controls. Preserve receipts and report
  safe terminal failures without automatic action retries.
- Explain unsupported Calculator controls and avoid unexecuted action promises.
- Reject whole non-speech annotations and unsafe multiline/control paste;
  preserve raw transcript names/numbers and refine Hinglish answer vocabulary.
- Separate confirmation, model-content, released-answer and software-stage
  timing. Record controlled cold/warm synthesis trials without physical claims.
- Add inert-source and condition-restart regressions. Acoustic interference,
  native playback resilience and remaining physical acceptance stay open.

## Unreleased — UAT-10 native microphone recovery

- Isolate one microphone utterance per supervised subprocess with private,
  bounded IPC, cancellation, shutdown deadlines and child-only escalation.
- Return capture success only after worker exit; preserve error status and
  block recapture if cleanup cannot reap the worker.
- Preserve VAD, language, local transcript preview and Stable playback defaults.
- Add synthetic native-hang, interruption and process-cleanup regressions.
  Physical owner cancellation acceptance remains pending.

## Unreleased — Phase 10.7 remediation in progress

- Bound owner inference queue waits and streaming response delivery; close
  interrupted producers and terminate rejected tool turns.
- Let keyword-only knowledge and project search run independently of model
  inference while preserving scoped retrieval.
- Validate neural PCM samples and chunk rates, count clipping, and normalize
  orphaned Markdown speech markers.
- Recognize combined public identity questions, normalize verified citation
  brackets and clarify requested response length.
- Add focused regressions and cached-model measurements. Hinglish recognition,
  audible Hindi quality, live recovery and owner acceptance remain open.

## Unreleased — Phase 10.5 audit closure

- Acquire exclusive backend ownership before opening persistent SQLite storage.
- Add default-off stateless guest chat with an isolated bearer and public context.
- Recheck automation approvals and dispatch after cancellation or revocation, and
  report verified application launch submission before model continuation.
- Document runtime provenance, the targeted dependency plan and combined owner acceptance.

## Unreleased — pre-Phase-11 audit

- Harden HTTP loopback, local model and CLI transport, filesystem descriptor checks,
  direct tool credential release, subprocess IPC and approval outcome ordering.
- Add independent regression fixtures, an expanded synthetic retrieval corpus,
  audit learning records and a least-privilege deterministic CI workflow.
- Record a NO-GO readiness gate for pending owner and deployment verification.

## Unreleased — Phase 10 automation

- Added an owner-enabled registry, timezone-aware schedules and deterministic conditions, bounded local workflows, exact revision grants and fresh plugin approvals.
- Added crash and missed-run recovery, private inbox, authenticated API, CLI and deterministic text/voice reminder proposals.
- Added disposable fixtures, benchmark and combined manual acceptance. Phase 10 remains a stacked draft.

## Unreleased — Phase 9 plugin architecture

- Added authenticated plugin lifecycle, reviewed local MCP stdio capabilities, exact approvals, persistent content-free audit and owner CLI controls.
- Grouped existing native tools and added four optional bounded Music playback commands. Added provider interfaces for Calendar, reminders and web search.
- Added the disposable fixture, regressions, measurements and combined acceptance instructions. Phase 9 remains draft.

## Unreleased — Phase 8 project intelligence (stacked on Phase 7)
- Added persistent authorized project registry, isolated managed code collections/history, bounded discovery, Python AST symbols/relationships and transactional incremental vector reuse.
- Added restricted read-only Git metadata/text snapshots, optional opt-in GitHub REST/cache/backoff, scoped memories/tasks/milestones with dependency-cycle checks, context orchestration and CLI/API controls.
- Added disposable code/Git fixtures, tests/real-model probes and learning/manual documentation. No new dependencies/models, write tools, frontend, graph server or Phase 9.
- All accumulated manual acceptance remains pending. No merge/tag/released-progress change; implementation target 70%, released v0.6.0 / 50%.

## Unreleased — Phase 7 knowledge foundation (stacked on PR #5)
- Added bounded explicit PDF/TXT/Markdown/DOCX ingestion, optional existing GLM-OCR, source/page chunks, compatible persistent Nomic vectors, SQLite schema 2/FTS5 and filtered semantic/keyword/hybrid retrieval.
- Added collection/document CRUD, duplicate/cache reuse, reindex/delete, read-only RAG in chat/SSE/voice, server-validated source metadata and CLI knowledge commands. Missing inline references are labeled provided context, not claimed model citations.
- Added deterministic/synthetic tests, real installed-model probes, combined manual checklist and Phase 7 learning records. pypdf/NumPy/PDFium are the only new libraries; no model download or frontend.
- Implementation is draft, pending combined manual acceptance with PR #5. No merge, v0.7.0 tag, roadmap-completion claim or Phase 8 work.

## Unreleased — playback buffering and protected identity follow-up
- Added Stable (default), Fast and Balanced CLI modes, bounded configurable prebuffering,
  turn/segment IDs, sequence validation, a single output stream/owner and continuity metrics.
  Tools-on remains completed-orchestration only; manual acoustic verification is pending.
- Centralized immutable MOSAIC identity/public creator profile, conservative deterministic
  English/Hindi/Hinglish identity handling, independent style preferences and shared
  context/output guards. Added secret/protected-memory write checks and regression coverage.
- Reused existing streaming LLM/Kokoro, dependencies, authentication, tools and persistence.
  No claim that echo/static is fixed or injection universally prevented. v0.6.0 remains intact.
- Recorded reproducible silent simulations, local-model samples and security limitations
  in the learning records. Added separate follow-up documentation and manual commands.

## v0.6.0 — Phase 6 Voice Intelligence (2026-11-28)
- Closed practical-use acceptance after owner-reported English/Hindi/Hinglish and voice system-tool tests. Recommended existing Small multilingual, GPT-OSS 20B, Kokoro language voices, low reasoning and tools-on; preview remains optional.
- Recorded the controlled 9.495 s Hindi comparison: Base 0.905 s total/0.638 s internal with lost intent/wrong English; Small 3.268 s/3.124 s with Hindi/intent retained and phonetic errors. No generalized accuracy guarantee.
- Preserved overlap static/repetition/echo, imperfect recognition/pronunciation, long answers, transcript-driven answer errors, latency/sustained-memory and cancellation-UX limitations for Phase 12. Tools-on symptom absence is not proof of a permanent fix.
- Recorded owner-reported ~1.14 GB Anaconda cache cleanup and afconvert use without FFmpeg installation. No model/environment/personal-file deletion; Base removal is optional and requires explicit approval.
- Updated versions, current recommendations, benchmark model selection and all learning records. Security/approval mechanisms and deferred Phase 5 work remain intact.

### Phase 6 implementation and verification history
- Added content-free worker diagnostic categories/stages/exit and memory counters, healthy-worker preservation on rejected admission/queue timeout, bounded PCM accumulation and unused MLX cache release. The owner's intermittent worker failure remains unconfirmed.
- Fixed Hinglish Whisper language forwarding, added transcript script/language validation and opt-in local preview/confirmation. Existing verified Base weights/runtime still fail synthetic Hindi script checks; no model/dependency replacement was made.
- Enforced current voice response language independently of old history, blocked unsupported Kokoro scripts and added one bounded tool-free rewrite of unspoken mismatches without repeated tools/history. Added pause-tolerant VAD defaults/onset filtering and corrected first-audio/device-stream timing.
- Expanded deterministic regression coverage to 160 passing cases and extended silent mixed-language/Whisper benchmark tooling. Updated learning records with both failed recognition trials and successful synthesis samples; physical and sustained acceptance remain pending.
- Added `docs/learning/` with evidence-backed Phase 1–4 reconstruction, an active Phase 6 guide, study roadmap, journal, architecture/technology/command records, error and benchmark history, glossary, exercises and educational content ideas. Added permanent learning maintenance and verification requirements to AGENTS.md without changing milestone acceptance gates.
- Added persistent offline MLX Kokoro worker using the existing isolated neural environment and cached assets, with warm-up, bounded IPC/queues/restarts, cancellation, retention, readiness/dtype/resource reporting and explicit native fallback.
- Added spoken normalization, English/Hindi/Hinglish routing, bounded segmentation and ordered streaming synthesis/playback. Tool-enabled speech remains buffered until completed orchestration; failed actions receive deterministic noncompletion notices.
- Added language/provider/speed/reasoning/tool-mode CLI controls, UUID-scoped cancellation, validated installed Ollama thinking levels and real-model benchmark tooling. Preserve original transcripts and typed approvals.
- 116 deterministic tests plus one explicit real-model integration test pass. Component and real HTTP experiments confirm streaming overlap but concurrent synthesis and first-generated-audio targets are not universally met; audible/continuous/sustained-load acceptance remains pending.

## Earlier Phase 6 preview
- Deferred Phase 5 dashboard/humanoid and retained phase numbering for backend-first development.
- Added authenticated local speech APIs, Whisper.cpp and installed macOS TTS adapters, bounded PCM validation, cancellation, temporary-file cleanup, and optional sounddevice capture/playback.
- Added explicit voice CLI modes, energy VAD, state/amplitude/playback events, sentence synthesis, and an opt-in benchmark script. Existing persistence and typed tool approval paths are reused.
- Voice quality/end-to-end hardware verification is pending; stable metadata remains 0.4.0. Do not merge/tag Phase 6 until user confirmation.


## v0.4.0 — Phase 4
- Completed local SQLite conversations, notes, learning subjects/topics, and explicitly curated memories. Personal APIs require bearer authentication.
- User verified restart persistence for notes (UUID/content/timestamps), ordered conversation history, curated memory recall in a fresh conversation, and learning status/progress. Verified 401, 201 and invalid-subject 404 responses.
- Suppressed transport/access URL logs and validation input echoes; sanitized integrity conflicts and rejected null required learning fields.
- Serialized conversation reset/delete with inference and refreshed queued context to prevent stale history and writes after reset.
- 53 automated tests, compile and diff checks passed. Updated package and API versions to 0.4.0.
- Known limitations: unencrypted SQLite, keyword-only memory retrieval, single backend worker.

## Earlier milestones
- Established the Phase 1 backend foundation, local Ollama API integration, tests, and project documentation.
- Closed Phase 1 after successful user-verified live `gpt-oss:20b` inference. The cause of the earlier transient Ollama HTTP 500 was not determined.
- Implemented Phase 2 identity prompting, in-memory conversations, SSE streaming, model selection/status/unloading, inference metrics, and an opt-in local benchmark.
- Completed Phase 3 safe tools and CLI: typed permission-gated tools, default-deny filesystem access, explicit app-launch approval, authenticated action endpoints, bounded audit history, Ollama streamed tool-call aggregation, and terminal SSE client. Manual checks and deterministic security tests passed.

## I01 integration foundation (2026-12-05)

Isolated branch `integration/mosaic-desktop-mvp` combines backend e5b71a7 with approved frontend 6e2db1e in `frontend/particle-preview`. A constrained same-origin adapter connects only health, authentication evidence, Ollama discovery and resources; other workspaces remain previews. See [I01 integration record](docs/integration/I01_FOUNDATION.md). PR #10/#11 remain drafts; Phase 11 remains NO-GO. No merge or release tag.

## I02 private text chat integration (2026-12-05)

Conversation CRUD/model/context and ordered SSE text streaming are connected behind a separate expiring local owner grant. Global composer supports cancellation and preserves drafts on failure; explicit demo stays isolated. Optional text_only guard in contract 1.0.2 excludes tools, memory and proposals and requires resource admission. See [I02 verification and owner instructions](docs/integration/I02_CHAT.md). Real-model supervised acceptance remains pending; no main merge/tag, PR #10/#11 draft and Phase 11 NO-GO.

## Unreleased — I02 empty response recovery

- Scope the isolated qwen3:1.7b conversation profile to Ollama `think: false`, retaining the 4096 context, 128 output limit and existing admission budgets.
- Count hidden reasoning characters without retaining their text; report sanitized output limit, reasoning only or empty response errors. Blank assistant turns no longer persist or complete successfully.
- Preserve the draft and restore canonical history after failed streaming; make the error readable. Deterministic backend and frontend checks passed; owner real-model acceptance remains open.

## Unreleased — I02 resource admission diagnostics

- Add versioned admission decision snapshots with exact required, available and shortfall bytes, cold/warm status, context and timestamps; frontend contract 1.0.3.
- Add read-only selected-model shortfall advisory and exact deferral display; refresh does not retry inference.
- Add bounded synthetic short/medium/long prompt profiles to the owner calibration harness. Existing budgets and render quality remain unchanged. See `docs/integration/I02_RESOURCE_RELIABILITY.md`.

### I02 resource calibration campaign (open)
- Added an isolated 2048/4096-token owner calibration selector with bounded prompt validation; kept the 3 GiB model estimate and 4 GiB reserve. Recorded a read-only blocked preflight and synthetic frontend measurement limits.

### I03 voice preparation (fixture-only, open)
- Added typed permission/capture/transcription/response/synthesis/playback ports, a cancellable one-utterance lifecycle and deterministic frontend fixtures. No live device or backend connection was enabled.

## Unreleased — I03 voice frontend fixtures

- Add a labeled synthetic push-to-talk panel with permission, transcription, thinking, synthesis, playback, cancellation, resource and disconnect states.
- Drive avatar/orb from the same `VoiceSession`; enter Speaking only on playback-start and ignore late events after cancellation.
- Keep live microphone, backend voice and audible playback disabled.

## Unreleased — I04 Capture integration preparation

- Add a typed Capture session projection and memory-only deterministic fixture on an isolated branch.
- Document existing local controls and authenticated format/library routes; no session-control HTTP routes were added.
- Keep recording, owner data mutation and physical acceptance disabled.

## Unreleased — I05 productivity integration preparation

- Add default empty synthetic Notes/Tasks/Memory/Knowledge workflows and deterministic contract fixtures.
- Add a separate expiring private-data grant and enumerated same-origin server transport; ordinary manual operations do not load a model.
- Keep AI proposals, reminders, semantic indexing and owner-data acceptance gated.

## Unreleased — personal alpha integration candidate

- Reconciled I02 calibration preparation, selected UI polish, I03 Voice, I04 Capture and I05 Productivity in an isolated branch. Retained independent chat/productivity grants, resource admission, canonical chat history and fixture-only device flows.
- Added explicit capability status labels and a bounded owner acceptance checklist. No real inference, owner-data access, native build, microphone or recording occurred.

## Unreleased — isolated personal alpha native shell feasibility

- Added a minimal Tauri 2 macOS WebView for the existing dynamic Next frontend, with one exact loopback origin, denied new windows and no native renderer capabilities.
- Verified native face, orb, halo, synthetic navigation and compact resize; recorded matched Chrome/WebKit frame samples and the unresolved minimized WebKit CPU cost.
- Kept the shell on an isolated branch without model, owner data, microphone, backend supervision, packaging or production acceptance.


## N00 audit — 2026-12-15

Documentation only: N00 Notes and Speech architecture audit, official provider comparison, controlled benchmark proposal and learning guide. No application behavior, dependencies, storage schema or resource budgets changed.


## N01 recovery-first increment — 2026-12-15

[Implementation and acceptance boundary](docs/integration/N01_CAPTURE_NOTES.md): native Notes can review explicitly staged durable Capture journals and approve idempotent canonical Library imports without inference. Raw checkpoints/available timing/epochs and deterministic NotesBundle views are preserved; existing edit/history/search/export are reused. Live recording remains blocked on shared microphone ownership and an authenticated lifecycle bridge. No physical acceptance, device use, model/budget change, merge or tag.


## N01B live Capture — physical gate open

[Ownership, implementation and owner procedure](docs/integration/N01B_LIVE_CAPTURE.md): durable kernel-locked ownership now precedes browser and supervised Python input. Native Notes has live Capture controls, sequenced durable checkpoints and verified finalized review/import. Pause retains ownership; uncertain cleanup blocks acquisition. The existing explicit desktop voice profile opts in; generic settings remain disabled. Browser cleanup acknowledgment loss and physical five-minute/restart/permission checks remain open. No inference, device, native launch, model/budget change, merge or tag was performed during development.


## Independent product controls — 2026-12-16

[Implemented paths and acceptance boundaries](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md): desktop-inserted text can enter durable Notes review/import without a recorder or LLM; typed named actions and focused-app key bindings persist in canonical schema-7 SQLite; fixed display-only caffeinate has approved Start, owned Status/Stop and duplicate prevention. Verified ended-track cleanup acknowledgments can be retried without overriding another lease. Base 1c7d73b and N01B are preserved; N01 physical recording/review/save/restart acceptance remains open and Hey MOSAIC deferred. No owner data, native launch, real power process, device or inference was accessed/executed during implementation.

- Explain native wake enrollment failures and recognize bounded punctuation and spelling variations in “Hey MOSAIC.”
