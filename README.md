# MOSAIC

Local Calendar events support creation, editing, weekly navigation and confirmed deletion. Sending from the Home composer opens Chat so the response stays visible. [Current desktop verification](docs/integration/FINAL_ENGINEERING.md).

**Obsidian Cobalt** uses neutral glass and cobalt highlights. In the floating assistant, hover or Tab to the controls and choose **Chat** to show the composer. [Preview with disposable data](docs/integration/OBSIDIAN_COBALT.md).

**Obsidian Glass** keeps the interactive assistant on Home and the ambient face and halo behind full-width workspaces. Use **Settings → Appearance** for visibility, blur, glass opacity, accent and text size. [Disposable visual review](docs/integration/PA_STABILIZATION_03.md).

Home contains the interactive assistant. Chat and productivity workspaces fill the area beside the navigation rail. Use **Settings → Appearance** to change text size. Chat can refresh a resource assessment or release the idle MOSAIC speech worker while retaining the draft. [PA-STABILIZATION-02 owner checks](docs/integration/PA_STABILIZATION_02.md).

Use **Voice → Test microphone** for a local signal check. Use **⌘⇧Space** for voice activation where global registration is available. The [stabilization owner check](docs/integration/PA_STABILIZATION_01.md) covers microphone release, screenshots, Capture, Notes and restart persistence.

**Settings → Privacy & display** controls screen capture for the personal dashboard and floating orb. **Capture** records locally and opens timed transcript review after finalization. Save a raw, cleaned, or structured draft to Notes. In private Chat, try **Find my Docker notes** or **Show my latest lecture recording**. [PA-REPAIR-03 owner checks](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-03-owner-check).

In Voice settings, choose **Use Siri or manual activation** to turn off passive wake and continuous rearming. Use **Listen** or **⌘⇧Space** on the current debug build. On an installed build available to macOS Shortcuts, an **Open App** shortcut can bring MOSAIC forward through Siri. [Siri setup and coexistence checks](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#microphone-coexistence-owner-check).

Use **Turn off microphone** in the dashboard, orb or Voice settings, or say **“Stop listening completely.”** This also disables Hey MOSAIC and continuous listening across restarts. A manual mic start, the existing activation shortcut, or **Re-enable microphone** in Voice settings restores manual input. To resume passive wake, separately enable Hey MOSAIC. [Microphone shutdown checks](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#master-microphone-shutdown-owner-check).

## Wake command diagnostics

Open Voice → Hey MOSAIC → Last wake command diagnostics after a test. The view shows the most recent command and its local execution result for one minute. Wake runs registered commands and asks for clarification if it cannot match one. Use Chat or manual voice for open-ended conversation.

## Hey MOSAIC

Open Voice in the native personal app. Enable Hey MOSAIC and record two examples to enroll. The saved profile can restore listening on the next authenticated launch. [Owner checks](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-wake-owner-check).

## Model recovery and local permissions

The personal model picker commits a choice without starting Ollama or loading a model. Chat shows incremental admission cost and offers Retry and a lightweight choice. Settings → Local action permissions controls when supported direct actions ask. Voice exposes session-only wake setup. [Native acceptance](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02-owner-checks).

## Shortcuts

Open **Shortcuts** above Automations. Assign Control + Option + a letter, then use **Test Shortcut** to check detection without performing an action. Custom shortcuts work while the MOSAIC window is focused. [Native acceptance steps](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts-owner-check).

## Native inspection

Use the [disposable inspection profile](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01-owner-verification) to test the native dashboard and orb with screenshots. The normal personal launcher protects window contents.

## Run the personal alpha on the configured Mac

From the permanent worktree, run [scripts/native/MOSAIC.command](scripts/native/MOSAIC.command) once. It opens the dashboard with persistent storage. **Float assistant** switches the same session to the orb. Use **Open MOSAIC** to return. An agent needs fresh owner approval for each launch.

For a local task try “Add review slides to my tasks” and confirm the exact change. Reminders arrive in the in-app inbox while MOSAIC is open. Library import uses local indexing. Keyword search needs no generative model. See [current acceptance limits](docs/PROJECT_STATE.md#personal-alpha-startup-check).

## Personal desktop data

The normal `scripts/native/MOSAIC.command` launcher and `--desktop` owner launcher retain Notes, Tasks, Memory and conversation history in `~/Library/Application Support/MOSAIC/personal-alpha/mosaic.sqlite3`. Use `--disposable-data` only for explicit developer testing. Startup never falls back from personal to temporary storage. Backups and reviewed recovery are documented in [personal data recovery](docs/integration/I11_PERSONAL_DATA_RECOVERY.md). Native restart acceptance is pending.

**Current native Notes path:** an explicit spoken request to make notes now drafts a Chat answer and writes it through the separately authorized private Notes route before MOSAIC says it was saved. The orb shows the verified result and can open Notes. Other Chat answers have a reviewed **Save to Notes** action. Notes also has a five-minute local dictation draft, subject to physical voice acceptance. The normal `--desktop --voice` launcher now retains the personal collection; `--disposable-data` explicitly selects temporary developer data. Existing temporary records require reviewed recovery and are never silently imported. A fresh native launch requires owner approval under `AGENTS.md`. The new spoken-save flow is fixture tested but has not been physically checked in a rebuilt app. [Details](docs/PROJECT_STATE.md#owner-reported-orb-note-save-gap-and-wake-deferral--2026-12-10).

**Hey MOSAIC is paused.** The owner confirmed that tapping Listen on the orb works, while Arm Hey MOSAIC does not. The nonworking Arm controls are removed from the orb and Voice settings; the inactive source is retained for later investigation. This change does not provide always-on wake. [Current state](docs/PROJECT_STATE.md#owner-reported-orb-note-save-gap-and-wake-deferral--2026-12-10).

Manual Tasks can now carry an optional due date and show it in local time. A due date does not activate a reminder, and the workflow stays available without Qwen inference. Native personal records remain disposable until the durable-storage gate is reviewed. [Implementation status](docs/PROJECT_STATE.md#manual-task-due-dates--scheduling-remains-gated-2026-12-09).

Notes now offers Active and Archived views with revision-checked Restore through the existing local backend. A synthetic critical-pressure check confirms manual Notes, Tasks and Memory operations remain available with no model call. Native personal storage still uses disposable data pending its separate security and owner gate. See [current state](docs/PROJECT_STATE.md#non-inference-productivity-continuation--archiverestore-connected-owner-gate-open-2026-12-09).

The existing Efficiency graphics setting now reduces the silver halo's **actual canvas backing-store resolution**, and adaptive tier changes resize that canvas immediately. A 1440×900/DPR 2 fixture calculates 48.2% fewer halo backing pixels at the lightweight tier while keeping particle geometry and animation time. Host-memory and native visual effects await an owner session; the [resource record](docs/PROJECT_STATE.md#halo-backing-store-efficiency-follow-up--owner-visual-and-host-memory-check-open-2026-12-09) keeps the 7.50 GiB cold admission policy unchanged.

The current resource follow-up stopped at the approved cold Qwen preflight: one-minute samples reached 4.99 GiB available with warning memory pressure, below the unchanged 7.50 GiB threshold. No inference or device stage ran. The app-owned Kokoro worker now checks low headroom immediately after a request and stops idle polling after release; actual host savings remain unmeasured. [Measured record and remaining gates](docs/PROJECT_STATE.md#resource-optimization-sprint--guarded-preflight-stopped-owned-voice-lifecycle-improved-2026-12-09).

The unreleased native branch contains a transparent floating assistant window, fixed menu/shortcut controls and automatic end-of-utterance detection. The owner confirmed appearance, dashboard hide/restore, click-to-listen and automatic speech stopping. Focus now keeps the current workspace during text and voice execution and shows the shared conversation in place. Native orb dragging uses the existing native drag call with a bounded position fallback; actual movement still needs the owner's check. Repeated read-only samples showed warning memory pressure and less than the unchanged 7.50 GiB cold Qwen threshold, so a calibrated daily-use memory profile remains open. The exact system action path continues without model admission. See the [six owner checks](docs/integration/I11_NATIVE_REAL_ACCEPTANCE.md#core-usability-owner-session--six-checks). No wake word is enabled.

The current native branch includes a minimal trusted-session **debug preview** with temporary data: `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice` from the permanent worktree. It uses Keychain provisioning instead of manual Chat/productivity passphrases. Close the earlier MOSAIC window first. The [consolidated owner check](docs/integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data) covers native session setup and the shared text/voice composer. Persistent personal storage and production acceptance are still gated.

The native English voice path is configured for the previously approved offline Kokoro `af_bella` voice at speed 1.0. The owner confirmed audible English Bella in an earlier native conversation; Stop, the updated shared composer and automatic endpoint still need physical checks. See the [I03 owner procedure](docs/integration/I03_VOICE_PREPARATION.md).

The current native alpha's actual capability status is tracked in the [feature inventory](docs/integration/FEATURE_INVENTORY.md), [traceability matrix](docs/integration/FEATURE_TRACEABILITY_MATRIX.md) and [end-to-end roadmap](docs/integration/END_TO_END_ROADMAP.md). These records distinguish owner-confirmed chat/history from live paths awaiting acceptance, backend-only services and fixture screens. Earlier roadmap percentages and phase reports remain historical records.

The isolated [I11 native follow-up](docs/spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md)
measures Chrome and WKWebView rendering, pauses decorative work when hidden,
and prototypes a disposable app-owned Next/Python lifecycle. It is a debug
spike; native minimize/security/packaging and I02–I05 acceptance remain open.

I02 owner-supervised Qwen3 8B acceptance was safely deferred by
`resource_memory_budget` before inference. Treat this as successful resource
protection with real-model acceptance still blocked; see the
[admission investigation](docs/integration/I02_RESOURCE_ADMISSION.md). The frontend
now explains the deferral and reports the latest host memory sample without claiming
it was captured at denial time. Budgets and backend policy remain unchanged.

The isolated Qwen3 1.7B Q4_K_M profile uses 4,096-token context, a 128-token output limit
and a provisional 3,072 MiB cold-model estimate. The one-minute preflight passed at
8.19 GiB minimum available memory with normal pressure. The owner reports the calibration
completed at 58.271 tokens/second with 128 generated tokens; its runner does not retain
token text, so visible content remains unverified. An earlier frontend acceptance stopped
at `unlock_rejected`; a later attempt unlocked and submitted but produced no visible answer; see the [calibration and auth record](docs/integration/I02_LIGHTWEIGHT_CALIBRATION.md).

[Priority 1 lifecycle follow-up](docs/BACKEND_LIFECYCLE.md) fixes cancellation of
queued voice work, tags interrupted transcription and keeps unresolved transport
cleanup out of idle. Deterministic checks pass; existing services were not restarted.
One short physical Capture cancellation case is prepared; all other gates remain.


[Frontend/backend contract 1.0.1](docs/FRONTEND_BACKEND_CONTRACT.md) now includes
sanitized source-generated API/event references, auth and current desktop limits.
No frontend code changed. [Targeted library acceptance](docs/PERSONAL_PRODUCTIVITY_ACCEPTANCE.md)
passed on a new private port 8003 deployment; the owner explicitly approved personal
Capture import and confirmed its export. Existing physical/release gates remain.


[Personal knowledge and productivity](docs/PERSONAL_KNOWLEDGE_PRODUCTIVITY.md) now
connects explicitly approved Capture notes to the existing notes library, with
provenance/revisions, subjects/tags, keyword search, optional admitted semantic
indexing, Markdown export and linked local tasks. Reminders use explicit approval
and the existing scheduler/inbox. Basic operations need no LLM. Synthetic tests pass;
isolated deployment/import/inbox checks passed; native delivery gates remain open. PR #10/#11 draft.


Capture first physical lifecycle/pause/resume passed; recognition remains open.
[Source-linked cleaned transcripts and editable notes](docs/CAPTURE_PROCESSING.md)
preserve raw evidence; local grammar processing defers when resources are unavailable.

[Capture Core](docs/CAPTURE_CORE.md) adds explicit continuous English microphone
controls, bounded spool and durable raw checkpoints; the first 2–3 minute physical
case now has lifecycle evidence linked above. No model-budget reduction, decoder tuning or release-gate waiver.

Independent MVP work now includes [bounded resource/English evidence](docs/MVP_RESOURCE_ENGLISH_CAPTURE.md)
and a [file-based English Capture foundation](docs/CAPTURE.md). Cold chat comparisons
remain resource-blocked; no automatic model switch or physical acceptance is claimed.

Latest Hinglish evidence: STT failed; attempt 2 completed 10 segments and returned
idle, but the owner heard Hindi rather than Hinglish. Acoustic quality and human
heard onset remain unverified; 4 device underruns and long speech/repair are tracked.
[Evidence](docs/audit/PHYSICAL_HINGLISH_ATTEMPTS.md). An [MVP-first roadmap](docs/ROADMAP.md#approved-independent-mvp-development-sequence)
now has an independent [resource foundation](docs/RESOURCES.md) in dependent draft
PR #11. Policy defaults off pending isolated live activation; no gates are waived.
PR #10 draft; Phase 11 NO-GO.

Hindi physical acceptance remains partial: recognition was inaccurate despite an
accepted preview and appropriate Hindi reply. Configured STT is Whisper Small
multilingual; no model/configuration changes were made. Visible paste-marker echo
is tracked separately. [Evidence and options](docs/audit/PHYSICAL_HINDI_STT_OBSERVATION.md).
English functional PASS is retained; PR #10 draft, Phase 11 NO-GO.

Physical Test 1 follow-up: legacy GPT-OSS reasoning compatibility, safe HTTP
errors and terminal-paste protection are deployed. Owner-restarted port 8001
(PID 21700) passed synthetic low-reasoning generation and actual Kokoro synthesis.
[Evidence and physical limits](docs/audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification).
Owner-confirmed English functional acceptance passed; independent audible-onset
timing and remaining physical gates are pending. Phase 11 NO-GO, PR #10 draft.

The unreleased [Phase 10.9 reliability follow-up](docs/audit/PHASE_10_9_RELIABILITY_REPORT.md)
adds explicit approved Music play/pause, truthful compound-action outcomes,
single-line paste handling and clearer voice clocks. Physical owner gates remain
open; PR #10 stays draft and Phase 11 is blocked.

The unreleased [UAT-10 microphone recovery fix](docs/VOICE_CAPTURE_RECOVERY.md)
isolates native capture in a supervised process. Owner microphone cancellation
verification remains pending. Restart the CLI to use it; existing backends can
remain running. Phase 11 remains blocked.

Modular Orchestration System for Artificial Intelligence and Control.

A local-first personal AI assistant.

Phase 10 local automation is implemented on a stacked draft. The voice follow-up and Phases 7–10 await combined manual acceptance. The latest release is v0.6.0 (50%), and Phase 5 remains deferred.

Phase 10.7 remediation is in progress on the audit branch. Deterministic
regressions pass, while supervised disposable-backend validation, physical
audio checks and owner acceptance remain open. See the
[finding report](docs/audit/PHASE_10_7_REMEDIATION_REPORT.md). Phase 11 is blocked.

## Learn the codebase

The [learning documentation](docs/learning/README.md) provides a study roadmap,
evidence-backed guides to completed Phases 1–4 and 6, source/function references,
commands, troubleshooting, benchmark history, rebuilding exercises and educational
content ideas. Historical facts and reconstructed explanations are labeled separately.
These records are maintained during every future development phase and verified at
milestone closeout. They distinguish historical experiments, user reports and current verification.

## Backend quick start

From the repository root, create an isolated environment and install the backend:

```sh
python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -e 'backend[dev]'
```

Copy `.env.example` to `.env` to override local Ollama settings. Then run the API:

```sh
cd backend
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

If the backend virtual environment is active, `uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000` is equivalent. In either case, run from `backend/` so `--env-file ../.env` resolves to the repository-root configuration.

The API exposes health and model discovery endpoints, persistent conversation management,
`POST /chat`, and `POST /chat/stream` (SSE). See `docs/ARCHITECTURE.md` for route and
configuration details. Set `MOSAIC_API_TOKEN` in `.env` before using personal or chat
endpoints; those routes require bearer authentication.

## Local persistence

Phase 4 stores conversations, notes, learning records, and curated memories in SQLite.
`MOSAIC_DB_PATH` optionally selects the database file. The default is outside the
repository: `~/Library/Application Support/MOSAIC/mosaic.sqlite3` on macOS,
and `~/.local/share/MOSAIC/mosaic.sqlite3` on Linux. Persistent startup requires POSIX
file ownership and a local filesystem. The backend takes an exclusive database lease
before migrations. Use an owner-controlled path and leave its lock files in place.
See [Phase 10.5 storage ownership](docs/audit/PHASE_10_5_CLOSURE.md#persistent-ownership).

Optional stateless educational chat uses `POST /guest/chat` and a distinct
`MOSAIC_GUEST_API_TOKEN` in ignored local configuration. It starts disabled.
See [guest authorization](docs/audit/PHASE_10_5_CLOSURE.md#guest-authorization).

Back up the database only while MOSAIC is stopped, or use SQLite's online backup API; do
not copy a live database file without accounting for journal state. The database contains
personal conversation and note content, so protect backups like the original. Verify
restart persistence locally by creating a conversation or note, stopping the backend,
restarting it with the same `MOSAIC_DB_PATH`, and fetching that record using the bearer
token. Do not use real personal content in automated tests.

Manual verification on macOS confirmed bearer authentication (unauthenticated personal
requests return 401), note creation (201), stable note UUID/content/timestamps after restart,
ordered conversation history after restart, curated memory recall in a fresh conversation,
and learning topic status/progress persistence. Invalid subject IDs return 404.
Phase 4 closed with 53 passing tests. SQLite remains unencrypted at rest; memory retrieval uses
keywords only. Run one backend worker: inference and conversation mutations share a
process-local lock. Access logging is suppressed to keep personal URL search terms out of logs.

## Interactive CLI and safe tools

Create `.env` from `.env.example`, set `MOSAIC_API_TOKEN` to a locally generated random
value of at least 32 characters, and start the backend with `--env-file ../.env` from
`backend/`. The token is required for conversations, chat, notes, learning, memories, tool
invocation, approvals, permission inspection, and audit history. The CLI supplies it to
personal routes and model-selected tools. Keep the token only in local
configuration; it is never included in prompts or logs.

Generate a token locally with `python -c 'import secrets; print(secrets.token_urlsafe(32))'`
and place it in the ignored `.env` file. Export `.env` values in the shell before starting
the CLI:

```sh
set -a
source .env
set +a
```

Filesystem tools are disabled until `MOSAIC_ALLOWED_ROOTS` names specific directories.
Do not use the whole home folder or this repository as a default. Values are separated by
the platform path separator. On macOS, `/tmp` commonly resolves to `/private/tmp`; use the
canonical path (for example, inspect it with `pwd -P`) consistently in both the allowed
root and tool request. MOSAIC may reject a `/tmp/...` spelling when the configured root
is `/private/tmp/...`; do not disable canonical-path or no-follow checks to work around
this. Reads are UTF-8 text only, bounded to 256 KB; directory listings and searches inspect
at most 2,000 entries, and tool results are capped at 32 KB. No write or delete operation exists. Application launches are
allowlisted and require a separate CLI approval each time.

Run the terminal client from the repository root:

```sh
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

The CLI supports `/help`, `/new`, `/clear`, `/models`, `/model MODEL`, `/status`,
`/metrics`, and `/exit`. The model can use registered structured tools only when the CLI
provides the local bearer token. Prose is never parsed as an executable command.

Run checks from the `backend/` directory with `.venv/bin/python -m pytest`. To deliberately compare the
installed models, start the API and run `python scripts/benchmark_models.py` from the
repository root. This makes ten model inferences by default and is not run automatically;
use `--model qwen3:8b` to limit the run.

## Neural voice CLI (Phase 6 — v0.6.0)

Phase 5 dashboard/humanoid remains deferred. The existing isolated `mosaic-voice` environment
runs a persistent offline Kokoro worker; backend dependencies remain isolated. English uses
af_bella; Hindi/Hinglish use hf_alpha. Installed macOS TTS remains explicitly selectable.
Use existing Whisper Small multilingual (`ggml-small.bin`), GPT-OSS 20B, `/reasoning low`
and `/voice-tools on`. Transcript preview stays optional. No new model download is required.
Do not reinstall packages or download the already cached model unnecessarily. The cached
repository name includes BF16 but its weight header is F32; status reports runtime dtypes.

See [docs/VOICE.md](docs/VOICE.md) for verified environments, cache resolution, IPC/lifecycle
limits, exact configuration, benchmarks and manual acceptance. Start the backend using the
existing command above (`--env-file ../.env`), export `.env` locally and run:

```sh
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

Use `/tts kokoro` to warm the engine, `/voice-status`, `/voices`, `/mic [INDEX]`, `/voice`,
`/voice on`, `/voice off`, `/language auto|en|hi|hinglish`, `/speed 0.5–2`,
`/reasoning default|low|medium|high`, `/voice-tools on|off`, and `/tts macos`.
`/transcript-preview on|off` optionally displays recognized text locally and asks for
confirmation; it is off by default and creates no additional persistent log. Hindi and
Hinglish force Whisper's Hindi argument. Wrong/unsupported scripts stop before chat;
Whisper Small multilingual is now recommended after the controlled Base/Small comparison. Explicit response
language settings override old conversation preferences; one bounded tool-free correction
may repair unspoken response text without repeating actions or adding history turns.
Ctrl+C interrupts; the microphone closes during responses. Tools stay on by default and
speech waits for completed orchestration. Explicit tools-off mode streams eligible speech
segments while the model generates; synthesis/playback queues are bounded and ordered.
Existing text commands, persisted history and typed approvals are preserved.

The reliability update passes 160 deterministic tests; the separately identified real-model
integration also passes. Worker failures now expose safe categories/stages/exit codes or
memory counters while retaining memory limits. New VAD defaults are 0.010 / 2.0 seconds;
existing `.env` overrides are preserved. First-audio metrics now follow actual output-stream
start rather than staying null. See the voice guide for clock boundaries and retest commands.

Earlier short warm neural synthesis measured 0.130–0.171 s;
concurrent synthesis measured 0.596–0.875 s. The earlier live HTTP probe reached generated audio in
4.074 s, which misses the ideal three-second target even before playback. The owner confirmed practical English/Hindi/Hinglish use and voice system tools. End-to-end
latency, sustained pressure and overlap artifacts remain Phase 12 optimization work; tools-on
is the stable playback recommendation. No acoustic barge-in or phoneme/viseme alignment is
claimed. See [Phase 6 closeout](docs/VOICE_CLOSEOUT.md) for acceptance boundaries, controlled
benchmarks, unresolved limitations and optional Base removal (no local model was deleted).

## Playback and protected-identity follow-up (unreleased)

The separate `feature/voice-buffering-identity-guardrails` branch adds Fast, Balanced
and Stable playback, ordered bounded audio delivery and one output stream per turn.
**Stable remains the default** until manual Balanced audio verification. Tools-on always
waits for completed orchestration. See [setup, metrics and exact manual checks](docs/VOICE_PLAYBACK.md).

MOSAIC's protected identity and approved public creator profile are independent of the
selected foundation model. Common identity questions use deterministic English/Hindi/
Hinglish answers; shared context/output guards complement existing authentication and
tool permissions. See [identity, privacy and security limits](docs/IDENTITY_SECURITY.md).
No new models/dependencies, frontend work, Phase 7 implementation or milestone changes.
This follow-up requires its own manual verification before merge.


## Knowledge and RAG (Phase 7 — draft, manual acceptance pending)

Explicitly ingest PDF, TXT, Markdown and DOCX into private local collections. Existing
Nomic embeddings, SQLite/FTS5 hybrid retrieval, structured source/page metadata and
read-only RAG integrate with chat, SSE and voice. RAG is off by default; use `/collections`,
`/collection create NAME`, `/collection select ID`, `/add-document PATH [--ocr]`,
`/documents`, `/knowledge-search QUERY`, `/rag on|off|semantic|keyword|hybrid`,
`/knowledge-status`, `/reindex ID` and `/remove-document ID`.

[Architecture/API/security/storage](docs/KNOWLEDGE.md) and [exact combined manual commands](docs/KNOWLEDGE_ACCEPTANCE.md)
explain narrow path authorization, optional installed GLM-OCR, citations versus supplied
context, dependency/storage costs and limits. Do not trust similarity as confidence or
source metadata as proof of every generated claim. No new model/download/cloud service.
PR #5 is the unmerged dependency; Stable playback and released v0.6.0 / 50% remain unchanged.


## Project intelligence (Phase 8 — stacked draft)

Register only explicitly authorized project roots. Python AST symbols/file-line citations,
shared Nomic/SQLite code retrieval, incremental embedding reuse, read-only Git snapshots,
optional explicitly enabled read-only GitHub, project memories/tasks/milestones and scoped
text/voice context are available. Selection is per CLI session/request; managed project
collections and tagged history stay out of unrelated RAG/conversations. No new dependencies.

Use `/projects`, `/project create NAME PATH`, `/project select ID`, `/project index`,
`/project refresh`, `/code-search QUERY`, `/symbols QUALIFIED_NAME`, `/git status|log|diff`,
`/tasks`, `/task add TITLE`, `/project off`. [Full API/architecture/limitations](docs/PROJECTS.md),
[exact combined manual commands](docs/PROJECTS_ACCEPTANCE.md) and the
[20-topic learning guide](docs/learning/phases/PHASE_08_PROJECT_INTELLIGENCE.md) cover details.
Phase 8 was the 70% implementation target. Phase 5 remains deferred.

## Plugin architecture (Phase 9 draft)

Native integrations retain existing permissions. Local MCP is opt-in and uses reviewed executable configuration, explicit capability grants and per-call approval. The exact setup, CLI commands and combined acceptance checks are documented. [Plugin architecture](docs/PLUGIN_SPEC.md) and [fixture and manual checks](docs/PLUGINS_ACCEPTANCE.md).


## Automation (Phase 10 draft)

MOSAIC schedules local reminders and runs bounded, owner-enabled workflows using
an existing SQLite database and a single scheduler owner. Start with
`/automation propose Remind me to revise every day at 8 PM`, review the definition,
then use `/automation confirm` to save it disabled. Use `/automation enable ID REV`
to enable the reviewed revision and `/notifications` to check the local inbox.
Sensitive plugin invocations still need fresh approval. The backend must be running
and the Mac awake to execute on time. See [automation](docs/AUTOMATION.md) and
[combined acceptance](docs/AUTOMATION_ACCEPTANCE.md).

The [pre-Phase-11 audit](docs/audit/AUDIT_SUMMARY.md) records security fixes,
independent verification and the outstanding owner acceptance gate.

The [targeted OCR investigation](docs/audit/PHASE_10_9_2_OCR_INVESTIGATION.md)
records the original default GLM-OCR/Ollama tensor-load incompatibility. The
configured native recovery described below now passes targeted integration;
Phase 10.9.1 RAG behavior is preserved. No timeout workaround was added.

The [Phase 10.9.3 recovery proposal](docs/audit/PHASE_10_9_3_OCR_RECOVERY.md)
retains Ollama 0.24.0 and proposes a pinned native OCR artifact under a separate
tag. It records the now-completed isolated and configured integration checks.

The owner-approved native candidate now passes isolated cold/warm OCR and
GPT-OSS/Nomic smoke checks. [Stage 2 results](docs/audit/PHASE_10_9_3_OCR_RECOVERY.md)
are followed by successful Stage 3 integration using a startup-only selector.
The legacy default remains unchanged; native selection is an explicit owner choice.

## Startup-only OCR selection

`MOSAIC_OCR_MODEL` selects an already installed local vision model. The default
is `glm-ocr:latest`. Use the exact installed name/tag; the selector never adds a
default tag, pulls a model or falls back. Names are bounded to 128 ASCII
characters, with one optional local namespace and tag. URI/host/path/traversal,
whitespace/control and cloud-token selectors are rejected; runtime metadata must
also report local vision capability. Chat, memories and API requests cannot
change this owner startup setting. Embeddings and other safeguards are unchanged.

For the existing disposable acceptance fixture, preserve its current environment,
stop only its old Uvicorn normally, and run from the `backend` directory:

```sh
MOSAIC_OCR_MODEL=mosaic-glm-ocr:native-bf16-10-9-3 .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8001
```

The inline selector affects this process only. Keep the actual `.env`, Ollama,
original tags and port 8000 unchanged. [Targeted Stage 3 verification](docs/audit/PHASE_10_9_3_OCR_RECOVERY.md)
passed; the old default artifact still has the documented runtime incompatibility.
No more OCR development is planned in this acceptance task.

## I01 integration foundation (2026-12-05)

Isolated branch `integration/mosaic-desktop-mvp` combines backend e5b71a7 with approved frontend 6e2db1e in `frontend/particle-preview`. A constrained same-origin adapter connects only health, authentication evidence, Ollama discovery and resources; other workspaces remain previews. See [I01 integration record](docs/integration/I01_FOUNDATION.md). PR #10/#11 remain drafts; Phase 11 remains NO-GO. No merge or release tag.

## I02 private text chat integration (2026-12-05)

Conversation CRUD/model/context and ordered SSE text streaming are connected behind a separate expiring local owner grant. Global composer supports cancellation and preserves drafts on failure; explicit demo stays isolated. Optional text_only guard in contract 1.0.2 excludes tools, memory and proposals and requires resource admission. See [I02 verification and owner instructions](docs/integration/I02_CHAT.md). Real-model supervised acceptance remains pending; no main merge/tag, PR #10/#11 draft and Phase 11 NO-GO.

The latest owner frontend attempt unlocked and submitted successfully but returned an empty assistant response. The isolated Qwen3 1.7B profile now sends `think: false`; empty completions become visible errors and do not persist blank turns. The 128-token calibration result supports thinking exhaustion but did not record hidden-reasoning length, so the exact generation content remains unmeasured until the next owner test. See [I02 chat evidence](docs/integration/I02_CHAT.md).

Repeated Qwen3 1.7B memory deferrals are now diagnosable at admission time. The frontend displays the backend’s exact memory requirement and shortfall, with a read-only assessment refresh. The 3 GiB model estimate and 4 GiB host reserve remain unchanged pending repeated owner calibration. See [I02 resource reliability](docs/integration/I02_RESOURCE_RELIABILITY.md).

The [I02 calibration campaign](docs/integration/I02_CALIBRATION_CAMPAIGN.md) records the owner-triggered cold/warm measurement matrix and frontend resource evidence. No production budget or model selection changes are included.

[I03 voice preparation](docs/integration/I03_VOICE_PREPARATION.md) contains typed, fixture-only lifecycle scaffolding. Real microphone and playback remain disabled pending I02 and physical/security acceptance.

The [I03 voice fixture](docs/integration/I03_VOICE_PREPARATION.md) adds a clearly labeled synthetic push-to-talk preview. Avatar/orb Speaking follows only a simulated playback-start event; live microphone and audio remain disabled pending I02 and physical acceptance.

I04 Capture preparation remains fixture-only: the [integration matrix](docs/integration/I04_CAPTURE_MATRIX.md) maps local controller operations and real HTTP endpoints without enabling recording or data import.

[I05 productivity preparation](docs/integration/I05_PRODUCTIVITY_MATRIX.md) adds fixture-first Notes, Tasks, Memory and Knowledge workflows and a separately unlocked, enumerated local transport for manual no-model operations. Owner private-data acceptance remains pending.

The [personal alpha integration candidate](docs/integration/PERSONAL_ALPHA_CANDIDATE.md) combines the reviewed UI, I02 calibration preparation and I03–I05 fixtures on `integration/mosaic-personal-alpha`. Its [owner checklist](docs/integration/PERSONAL_ALPHA_ACCEPTANCE.md) keeps real chat, private data, native and physical acceptance open; main is unchanged.

An isolated [Tauri macOS feasibility shell](src-tauri/README.md) now loads this
same dynamic Next frontend from a fixed disposable loopback origin. The
[native spike record](docs/spikes/I11_PERSONAL_ALPHA_NATIVE.md) reports actual
WebView rendering and a bounded Chrome/WebKit comparison. It is a debug
prototype; native performance, local process supervision, private data and
owner acceptance remain open.

The [secure native fixture follow-up](docs/spikes/I11_SECURE_DESKTOP_INTEGRATION.md)
records owner visual evidence, inherited loopback listeners, CSP and native
runtime denial checks. The debug shell still uses disposable services only;
native minimize signaling, signed packaging and real-chat acceptance are open.

The [real native acceptance procedure](docs/integration/I11_NATIVE_REAL_ACCEPTANCE.md)
now offers an explicit, owner-triggered debug mode with the actual local backend,
Qwen3 1.7B, protected resource admission and disposable data. No real inference
was initiated during preparation; visible streaming acceptance remains open.
The owner later reported a real visible `I02 OK` reply and Ready state, then
confirmed progressive text and reopened history. The bounded I02 native chat
gate is closed; physical voice and native minimize acceptance remain open.

An explicit [English native voice acceptance mode](docs/integration/I03_VOICE_PREPARATION.md)
now adds push-to-talk, the installed local Whisper Small model, the existing
authenticated text chat and macOS playback to the disposable debug app. Launch
requires `--voice`; no microphone request or inference starts on launch.
Physical voice quality, audible playback and cancellation still require owner verification.

The owner subsequently verified capture, transcription and a visible Qwen3 answer, but
heard no speech. The [playback follow-up](docs/integration/I03_VOICE_PREPARATION.md)
adds a speaker test, direct-click response playback and sanitized stage diagnostics.
Audible playback and output-device routing still need owner verification.

After a restart removed the earlier temporary checkout, the native branch was
restored at `~/Projects/MOSAIC-worktrees/personal-alpha-native`. Its ignored
Python environment is `backend/.venv`; frontend packages come from the tracked
`pnpm-lock.yaml`. Use the updated [owner launch steps](docs/integration/I11_NATIVE_REAL_ACCEPTANCE.md).


Voice latency follow-up: the shared controller delivers verified completed answers before history refresh. Notes save retries are idempotent and confirmed by readback; physical native verification remains open. See [project state](docs/PROJECT_STATE.md).


English voice now uses the existing safe sentence events with Stable playback as default. Advanced offers per-session experimental Balanced overlap, guarded by resource admission and sequential fallback; owner audible verification is pending. Timing diagnostics remain content-free.


For an explicitly approved native acceptance launch, `--session-allow-app Calculator` makes only that supported app available for this session while preserving remembered selections; actual execution still needs its one-time approval. Owner-only local timing collection accepts no content. See [native owner procedure](docs/integration/I03_VOICE_PREPARATION.md).


## N00 audit — 2026-12-15

The [N00 Notes and Speech audit](docs/audit/N00_NOTES_SPEECH_ARCHITECTURE.md) traces current capture, transcription and Notes integration. Its proposed N01 milestone awaits owner approval; no new speech provider or production acceptance is claimed.


## N01 recovery-first increment — 2026-12-15

[Implementation and acceptance boundary](docs/integration/N01_CAPTURE_NOTES.md): native Notes can review explicitly staged durable Capture journals and approve idempotent canonical Library imports without inference. Raw checkpoints/available timing/epochs and deterministic NotesBundle views are preserved; existing edit/history/search/export are reused. Live recording remains blocked on shared microphone ownership and an authenticated lifecycle bridge. No physical acceptance, device use, model/budget change, merge or tag.


## N01B live Capture — physical gate open

[Ownership, implementation and owner procedure](docs/integration/N01B_LIVE_CAPTURE.md): durable kernel-locked ownership now precedes browser and supervised Python input. Native Notes has live Capture controls, sequenced durable checkpoints and verified finalized review/import. Pause retains ownership; uncertain cleanup blocks acquisition. The existing explicit desktop voice profile opts in; generic settings remain disabled. Browser cleanup acknowledgment loss and physical five-minute/restart/permission checks remain open. No inference, device, native launch, model/budget change, merge or tag was performed during development.


## Independent product controls — 2026-12-16

[Implemented paths and acceptance boundaries](docs/integration/INDEPENDENT_PRODUCT_CONTROLS.md): desktop-inserted text can enter durable Notes review/import without a recorder or LLM; typed named actions and focused-app key bindings persist in canonical schema-7 SQLite; fixed display-only caffeinate has approved Start, owned Status/Stop and duplicate prevention. Verified ended-track cleanup acknowledgments can be retried without overriding another lease. Base 1c7d73b and N01B are preserved; N01 physical recording/review/save/restart acceptance remains open and Hey MOSAIC deferred. No owner data, native launch, real power process, device or inference was accessed/executed during implementation.
