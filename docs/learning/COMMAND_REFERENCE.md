# Command reference

**Current spoken-note fixture check:** from the permanent native worktree run (cd frontend/particle-preview && npm run typecheck && npm run test:integration) and backend/.venv/bin/python -m pytest backend/tests/test_identity_policy.py backend/tests/test_personal_productivity.py -q. These use synthetic note content and no device or model inference. The [native owner procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#spoken-note-owner-check--pending-rebuilt-native-launch) requires closing the earlier app, a verified build, and fresh approval before a new application launch. Do not use the superseded Arm wake procedure while wake is deferred.

**Current fixture/build checks:** from the permanent native worktree, run `(cd frontend/particle-preview && npm run typecheck && npm run test:integration && npm run build)`, `backend/.venv/bin/python -m pytest scripts/acceptance/test_i11_native_real_backend.py scripts/acceptance/test_i11_native_services.py backend/tests/test_personal_productivity.py backend/tests/test_voice.py backend/tests/test_voice_reliability.py -q`, `cargo test --manifest-path src-tauri/Cargo.toml --quiet`, and `cargo build --manifest-path src-tauri/Cargo.toml --quiet`. These use synthetic data and no device. The explicit future personal launch command is in [owner acceptance](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#combined-notes-and-voice-owner-check--pending-fresh-launch-approval); `AGENTS.md` requires a fresh approval for each application launch.

**Wake fixture check:** from the permanent native worktree run `(cd frontend/particle-preview && npm run typecheck && npm run test:integration && npm run build)`. The [wake fixture](../../frontend/particle-preview/tests/wake-voice.test.mjs) injects synthetic transcripts/audio bytes and never opens a microphone, model or network route. Physical verification requires a fresh owner-approved launch of `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice` after building, with [bounded owner steps](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#hey-mosaic-physical-owner-check--open). Do not run that command as an unattended test.

**Dated manual Task synthetic check:** from the permanent native worktree run `(cd frontend/particle-preview && npm run typecheck && npm run test:integration && npm run build)` and `backend/.venv/bin/python -m pytest backend/tests/test_personal_productivity.py -q`. The [frontend fixture](../../frontend/particle-preview/tests/productivity-fixture.test.mjs) checks local/UTC round-trip and no reminder field; backend tests use disposable data and no Ollama call. These commands do not launch the native app.

**Current synthetic productivity check:** from the permanent native worktree, run `(cd frontend/particle-preview && npm run typecheck && npm run test:integration && npm run build)` and `backend/.venv/bin/python -m pytest backend/tests/test_personal_productivity.py -q`. These use disposable fixtures and do not launch MOSAIC, load Qwen or read personal records. The owner-only future resource stages are listed in the [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md#staged-normal-pressure-campaign--not-yet-run).

**Current halo check:** from `~/Projects/MOSAIC-worktrees/personal-alpha-native/frontend/particle-preview`, run `npm run typecheck && node --experimental-strip-types --test tests/halo-canvas-size.test.mjs && npm run build`; `npm run test:integration` covers the complete frontend fixture suite. These commands use synthetic canvas dimensions and never launch the native app, load a model or activate audio. The [future owner comparison](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#resource-and-rendering-comparison--future-owner-session) needs a new app-launch approval because the previous approved session ended at its pressure stop.

**2026-12-09 guarded run:** from `~/Projects/MOSAIC-worktrees/personal-alpha-native`, `backend/.venv/bin/python scripts/acceptance/i02_owner.py --preflight-only --model qwen3:1.7b --context-window 2048` reads a 60-second isolated baseline and does not infer. It returned exit 2 at warning pressure and 4.99 GiB minimum available; do not repeat it automatically. `backend/.venv/bin/python scripts/native/resource_sample.py --seconds 4` is read-only. Run `backend/.venv/bin/python -m pytest backend/tests/test_neural_voice.py backend/tests/test_resources.py backend/tests/test_personal_productivity.py backend/tests/test_desktop_actions.py scripts/acceptance/test_i11_native_real_backend.py -q` for synthetic lifecycle, admission and durable SQLite regressions. Future `--calibrate` commands require new owner supervision and the harness's exact terminal phrase; no inference command ran in this session.

**Current core-usability checks, from `~/Projects/MOSAIC-worktrees/personal-alpha-native`:** `backend/.venv/bin/python -m pytest backend/tests/test_resources.py backend/tests/test_desktop_actions.py backend/tests/test_personal_productivity.py -q` tests protected reservations and non-inference operations. From `frontend/particle-preview`, `npm run typecheck && npm run test:integration && npm run build` checks Focus and shared Chat. From the worktree root, `cargo fmt --manifest-path src-tauri/Cargo.toml --check && cargo test --manifest-path src-tauri/Cargo.toml && cargo build --manifest-path src-tauri/Cargo.toml` checks the native drag protocol. `backend/.venv/bin/python scripts/native/resource_sample.py --seconds 4` and `ollama ps` are read-only. The [six-check owner procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#core-usability-owner-session--six-checks) is a separate application/device/model step; agent runs of these build/tests do not activate it.

**2026-12-09 focused check:** from `~/Projects/MOSAIC-worktrees/personal-alpha-native`, `backend/.venv/bin/python scripts/native/resource_sample.py --seconds 4` reads host/process metrics without inference or device use; `ollama ps` reads residency without loading a model. Run `backend/.venv/bin/python -m pytest backend/tests/test_resources.py backend/tests/test_desktop_actions.py -q`, then from `frontend/particle-preview` run `node --test tests/voice-session.test.mjs tests/connection.test.mjs` and `npm run build`; from the worktree root run `cargo test --manifest-path src-tauri/Cargo.toml`. Only the owner launches the [three-check native procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#orb-and-memory-follow-up--three-owner-checks). The existing Qwen calibration harness requires a separate owner-triggered confirmation for each inference run.

**Bounded-action development check:** in the permanent worktree run `backend/.venv/bin/python -m pytest -q backend/tests/test_desktop_actions.py scripts/acceptance/test_i11_native_real_backend.py scripts/acceptance/test_i11_native_owner_launch.py scripts/acceptance/test_i11_native_services.py`; then from `frontend/particle-preview` run `npm run test:integration`, `npm run typecheck` and `npm run build`. These fixtures do not perform Music, app launch, inference, capture or audio playback. Owner-only native debug launch may add `--desktop --voice --allow-app Calculator` after the build; each later tool action still prompts separately. [Procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#bounded-desktop-action-owner-check--pending).

**Trusted disposable desktop:** from `~/Projects/MOSAIC-worktrees/personal-alpha-native`, build with `(cd frontend/particle-preview && pnpm run build)` and `cargo build --locked --manifest-path src-tauri/Cargo.toml`; owner launches `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice`. After building, `scripts/native/MOSAIC.command` is the same fixed owner double-click launch (`f0871b6`). This touches the owner Keychain only when the owner runs it. Synthetic HTTP check: `backend/.venv/bin/python scripts/native/desktop_check.py`; read-only sample: `backend/.venv/bin/python scripts/native/resource_sample.py --seconds 4`. These last two commands do not load models or activate physical devices. [Procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data).

**Owner-only Bella acceptance:** from `~/Projects/MOSAIC-worktrees/personal-alpha-native`, run `(cd frontend/particle-preview && pnpm run build)`, `cargo build --locked --manifest-path src-tauri/Cargo.toml`, then `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --voice`. Enter unlocks in Terminal, not chat. The [I03 procedure](../integration/I03_VOICE_PREPARATION.md#owner-controlled-bella-acceptance) separates the no-microphone speaker preview from a later full voice turn. The agent did not run these owner-triggered speech actions.

**Read-only native audit commands (2026-12-07):** from `~/Projects/MOSAIC-worktrees/personal-alpha-native`, use `git status --short --branch`, `git worktree list --porcelain`, `git branch -a`, `git tag --list`, `rg -n '^@router\\.' backend/app/api`, and `rg -n 'FeatureWorkspace|ProductivityWorkspace' frontend/particle-preview/components/mosaic-dashboard.tsx`. The [audit guide](phases/NATIVE_FEATURE_AUDIT.md) explains how to compare a route with its UI path. These commands do not launch services or models.

**Current I11 owner real-mode command:** from `~/Projects/MOSAIC-worktrees/personal-alpha-native`, install frontend dependencies with `cd frontend/particle-preview && pnpm install --frozen-lockfile && pnpm run build`, return to the worktree root, run `cargo build --locked --manifest-path src-tauri/Cargo.toml`, then `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py`. Recreate the ignored venv from `backend/pyproject.toml` if absent. The launcher prompts for two distinct unlocks and performs no inference; [exact steps](../integration/I11_NATIVE_REAL_ACCEPTANCE.md). Fixture remains `MOSAIC_NATIVE_MANAGED_FIXTURE=1 src-tauri/target/debug/mosaic-native-spike`.

**Current I11 synthetic checks:** from the permanent native worktree, run `backend/.venv/bin/python -m unittest scripts.acceptance.test_i11_native_services scripts.acceptance.test_i11_native_real_backend scripts.acceptance.test_i11_native_owner_launch`; `cargo fmt --check --manifest-path src-tauri/Cargo.toml && cargo test --locked --manifest-path src-tauri/Cargo.toml`; and `cd frontend/particle-preview && pnpm run test:integration && pnpm run build`. Older `/private/tmp` commands below are historical and invalid after reboot. Runtime probes and outcomes are in the [record](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

Commands below record earlier phases and may contain temporary paths that no longer
exist. Use the current I11 commands above for native acceptance. Historical commands
were instructions for deliberate use, not a record that every command ran.
Use existing environments where available; do not reinstall packages or download weights
just to read this guide. Never paste secret-bearing output into documentation or videos.

## Setup and start

For a new backend environment only:

```sh
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -e 'backend[dev]'
```

The environment isolates packages; editable installation uses the checked-out source.
Review [`.env.example`](../../.env.example) and create private `.env` locally. Keep its
token/paths out of Git. Add optional audio packages only when needed; reuse the separately
configured neural environment. See [VOICE.md](../VOICE.md) for actual voice prerequisites.

From **backend/**, load private configuration and bind only to this computer:

```sh
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

`app.main:app` selects the application object. The env-file path is relative to this
directory. One backend worker is required by process-local inference coordination.
`curl http://127.0.0.1:8000/health` checks backend health; it does not prove model readiness.

In a second terminal from the **repository root**:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

`set -a` exports sourced values for the CLI's environment. Source only your trusted local
file: a shell-sourced file can execute code. Never use `cat .env` in recorded demos.

Text commands include `/help`, `/new`, `/clear`, `/model MODEL`, `/models`, `/metrics` and
`/exit`; read [MosaicCLI.command](../../scripts/chat.py) for exact argument handling.
Voice: `/tts kokoro`, `/voice-status`, `/voices`, `/mic`, `/mic INDEX`, `/language auto`,
`/language en|hi|hinglish`, `/speed 1`, `/reasoning low`, `/voice-tools off`, `/voice`,
`/voice on`, `/voice off`. Enter each separately; `|` here means choose one value.
`/voice-tools on` restores safe tool turns and typed approvals. Ctrl+C cancels active voice
work. Tool-free mode supports earlier speech but cannot execute tools.

## Verification

```sh
backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q
backend/.venv/bin/python -m compileall -q backend/app scripts
git diff --check
```

The I02 disposable HTTP fixture also requires backend Python dependencies; run it with the
backend environment (`backend/.venv/bin/python scripts/acceptance/i02_local_check.py`)
after the frontend production build. It uses temporary credentials and a synthetic backend.

Pytest exercises behavior; compileall compiles Python to bytecode without executing
imports or proving runtime correctness. `git diff --check` catches whitespace errors. The explicit config
selects the intended test path and integration marker. For existing cached neural assets:

```sh
MOSAIC_TEST_NEURAL=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q -m integration
```

This loads a real model and consumes memory. It is separate from deterministic tests.
Neural-interpreter syntax check (when that configured interpreter exists):

```sh
/opt/anaconda3/envs/mosaic-voice/bin/python -m py_compile backend/app/voice/neural_worker.py
```

## Optional experiments

```sh
backend/.venv/bin/python scripts/benchmark_models.py --help
backend/.venv/bin/python scripts/benchmark_voice.py --help
backend/.venv/bin/python scripts/benchmark_neural_voice.py --llm
backend/.venv/bin/python scripts/benchmark_neural_voice.py --cold-start --skip-stt
```

`--llm` performs real concurrent inference. These experiments are opt-in and do not
measure physical audible onset. Use [benchmark history](BENCHMARK_HISTORY.md) to interpret
cache, memory and cold/warm effects before comparing numbers.

## Inspect history safely

```sh
git status --short --branch
git diff --stat
git diff
git log --oneline --decorate -12
git show v0.2.0:docs/PROJECT_STATE.md
git show v0.2.0:backend/app/conversations.py
git tag -n
git ls-remote origin refs/heads/feature/phase-6-voice-intelligence
```

These inspect work/history without resetting files. `git fetch origin` refreshes remote
references without merging. Review tracked paths with `git ls-files`; ignored files can
still be tracked if previously added. Follow [AGENTS.md](../../AGENTS.md) for commits,
pushes, merges and tags. That gate applied before the recorded 2026-11-28 practical-use acceptance; the same workflow still applies to future milestones.


## Voice reliability follow-up

After exporting trusted `.env` values in the CLI terminal, these override capture defaults
without editing the file:

```sh
export MOSAIC_VAD_THRESHOLD=0.010
export MOSAIC_VAD_SILENCE_SECONDS=2.0
export MOSAIC_TRANSCRIPT_PREVIEW=0
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

Use `/transcript-preview on` for local recognized-text display and confirmation; turn it
off with `/transcript-preview off`. Invalid scripts remain rejected even with preview.
`/language hi` and `/language hinglish` both force Whisper hi; `/language auto` detects.
Preview is terminal-visible and may remain in scrollback, but creates no additional log.

```sh
backend/.venv/bin/python scripts/benchmark_neural_voice.py --llm --language-check --stress-rounds 4
```

This uses cached synthetic speech and existing Base, prints script counts without transcript
contents, and runs 12 mixed TTS requests with partial short-LLM overlap. It does not open
hardware, test full wall-time playback or establish accuracy. See [VOICE.md](../VOICE.md)
for the exact manual sequence, metric clocks and safe diagnostic fields to report.

## Current accepted configuration — v0.6.0

From backend/ use the same startup command with `--env-file ../.env`. The reviewed local
model setting is `MOSAIC_WHISPER_MODEL="${HOME}/AI-Models/Whisper/ggml-small.bin"`.
Export trusted `.env` in the CLI terminal, then use `/tts kokoro`, `/reasoning low`,
`/voice-tools on`, `/voice-status` and `/voice`. Restart an existing CLI to load changes.
Preview remains optional. Tools-off commands above are diagnostic experiments, not the
stable playback recommendation. Current model-selection options:

```sh
backend/.venv/bin/python scripts/benchmark_neural_voice.py --language-check --skip-stt --whisper-model "$HOME/AI-Models/Whisper/ggml-small.bin"
```

This generates synthetic samples; it does not replay the owner's private Hindi clip or
measure physical playback. Run standalone neural integration after stopping your backend
normally or after its worker idles; the per-model lock intentionally prevents duplication.
Do not bypass that lock or terminate unrelated processes to get a test result.

For a deliberately chosen disposable audio conversion, installed macOS tooling supports:

```sh
afconvert -f WAVE -d LEI16@16000 -c 1 input.aiff output.wav
```

This is a conversion example, not a command executed on private audio here. No FFmpeg
install is necessary. The exact optional Base removal command is in
[closeout](../VOICE_CLOSEOUT.md); it requires explicit owner approval and was not run.


## Current follow-up: repeatable playback/identity checks

From repository root, `backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q`
runs all deterministic tests. `MOSAIC_TEST_NEURAL=1 backend/.venv/bin/python -m pytest
-c backend/pyproject.toml -m integration -q` explicitly loads existing cached neural assets;
ensure the live backend's model lease is idle/free. No download is authorized.

`PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_voice_playback.py` uses
synthetic providers and normal-rate simulated consumption; `--real` uses existing local
models, excluded Kokoro warm-up and disposable data. Neither opens a speaker/mic. Faster
`--playback-scale 0.1` changes continuity conditions and must be labeled accelerated.

[Exact backend/CLI/manual sequence](../VOICE_PLAYBACK.md) includes `--env-file ../.env`,
`/playback`, `/prebuffer`, `/buffer-segments`, languages and separate tool approvals.
`/voice-status` reports aggregate clocks/counters; never publish personal input, secrets
or raw audio. Return to Stable and tools-on afterwards. Restart a non-reloading backend
normally to load branch changes; editing files alone does not update a running server.

## Phase 7 exact operations

From repository root: `backend/.venv/bin/python scripts/benchmark_knowledge.py --real
--ocr --answer` exercises only installed local models using disposable synthetic data.
It never opens a microphone/speaker; it can alter residency and take tens of seconds.
`backend/.venv/bin/python scripts/create_knowledge_demo.py --output NEW_DIRECTORY`
creates a new explicitly chosen fixture directory and refuses overwriting it. Use its
printed canonical root in the [combined acceptance setup](../KNOWLEDGE_ACCEPTANCE.md),
including backend `--env-file ../.env` and a session-only narrow root override.

CLI: `/collections`, `/collection create NAME`, `/collection select ID|all`,
`/add-document "/canonical/path/file.pdf" [--ocr]`, `/documents [QUERY]`,
`/knowledge-search QUERY`, `/rag on|off|semantic|keyword|hybrid`, `/knowledge-status`,
`/reindex DOCUMENT_ID`, `/remove-document DOCUMENT_ID`. Selection needs an actual ID;
CLI does not expand shell variables. RAG is off by default and read-only when enabled.
Turn it off before ordinary approved tool actions. Deleting an index entry preserves
its original file. See [API/bounds/storage](../KNOWLEDGE.md) for upload/update semantics.


## Phase 8 project intelligence — 2026-11-29, draft

From root, `backend/.venv/bin/python scripts/benchmark_projects.py` uses deterministic model simulation and a disposable synthetic two-commit repository; `--real --answer` explicitly exercises installed local models without audio/GitHub. `--create-demo NEW_DIRECTORY` creates a new fixture, refuses overwrite and disables hooks for its deliberate setup Git writes. Runtime project Git remains read-only.

Exact startup/CLI/JSON and all accumulated manual checks are in [PROJECTS_ACCEPTANCE.md](../PROJECTS_ACCEPTANCE.md). Commands: `/projects`, `/project create "NAME" "/canonical/path"`, `/project select ID`, `/project status|index|refresh|off`, `/code-search QUERY`, `/symbols QUALIFIED_NAME`, `/git status|branch|branches|revision|log|commit|changed|diff|remotes`, `/github status|branches|commits|pulls|issues|labels|milestones`, `/tasks`, `/task add TITLE`, `/task update ID JSON`, `/project-memories`, `/project-memory add JSON`, `/milestones`, `/milestone add TITLE`. Rich records use authenticated full PUT APIs or CLI merging; no arbitrary Git command is accepted. Restore project/RAG off for separate approved tool actions.

## Phase 9 plugin architecture

Use [the exact Phase 9 manual commands](../PLUGINS_ACCEPTANCE.md). The fixture config creator writes a new ignored file only. `/mcp refresh fixture` negotiates/discovers without granting. `/mcp grant` takes a shown fingerprint. `/plugin call` uses the existing typed approval flow. `/mcp cancel fixture` stops the tracked call. Run `backend/.venv/bin/python scripts/benchmark_plugins.py` for the synthetic benchmark.

## Phase 10 automation

From the repository root run `backend/.venv/bin/python scripts/automation_fixture.py gate`
for a paste-ready CLI definition. Run
`PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_automation.py`
for isolated timings. Use `/automation status`, `/automations`, `/automation approvals`
and `/notifications unread` for inspection. Startup uses `--env-file ../.env` from
`backend/`. See [the complete commands](../AUTOMATION_ACCEPTANCE.md).


## Pre-Phase-11 audit

Use the audit baseline pytest commands, run scripts/audit_repository.py --history for local Git scans and scripts/audit_dependencies.py for public-version OSV queries. See the audit report for work directories and optional fixture flags.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

Run the named audit pytest suite or follow the exact two-terminal guest and startup commands in combined acceptance. Use fdesetup status to check only FileVault state.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.7 verification commands

From repository root, run `backend/.venv/bin/python -m pytest -c
backend/pyproject.toml -q` for deterministic regressions; add
`MOSAIC_TEST_NEURAL=1 MOSAIC_TEST_RAG=1` before that command and `-m
integration` at the end for existing cached-model tests. Run `backend/.venv/bin/python
-m compileall -q backend/app backend/tests scripts`, `backend/.venv/bin/python
-m pip check` and `git diff --check`. These commands do not validate a
previously started backend process. See [the guide](phases/PHASE_10_7_REMEDIATION.md).

## Phase 10.8 live verification

From repository root run `backend/.venv/bin/python scripts/acceptance/run_all.py --fixture "$mosaic_fixture" --real-model --strict-gate` only with the verified disposable fixture on port 8001. Exit 1 with REVIEW/SKIP entries preserves the gate. The [current checklist](../audit/OWNER_FINAL_CHECKLIST.md) provides CLI commands for owner audio and consent tests. Check process/database binding and source startup provenance before attributing live results to a commit.

## UAT-10 native microphone recovery

From repository root: `backend/.venv/bin/python -m pytest -c backend/pyproject.toml backend/tests/test_capture_isolation.py -q`. The full suite omits the individual test path. Start a fresh CLI with `backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001` after loading credentials privately. Keep existing backends. Use `/voice-status` for content-free capture metrics and `pgrep -fl audio_capture_worker.py` for surviving workers.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

From repository root run `backend/.venv/bin/python scripts/benchmark_reliability.py --tts --repeats 3` for synthetic local timing. It does not open devices, invoke tools or force model unload. Owner-only play/pause and restart commands are in [the checklist](../audit/OWNER_FINAL_CHECKLIST.md). Use one CLI command per prompt; wrapped multiline text is rejected.

## Phase 10.9.1 RAG compatibility

The exact port 8001 supervised startup and strict runner command with a distinct output path are in the targeted report. Use /project refresh or /reindex ID only on explicit owner request; status never silently reindexes.

See [the evidence report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md). No release or Phase 11 completion claimed.

## Phase 10.9.1 targeted live follow-up — 2026-12-04

**Current verification:** disposable PID 78419 serves `3a6852c`, with new
compatibility metadata. Twelve scoped checks passed, including both projects'
semantic/hybrid isolation and a below-23-percent RAG answer genuinely citing
research.pdf page 1 in ordinary and streamed chat. Original PDF evidence and
unchanged index/source snapshots were checked. Ordinary/stream times were
60.951/11.975 s; these are individual software observations, not a controlled
performance comparison or physical onset.

**Separate failure:** a single disposable cached OCR diagnostic passed tags/show
and failed at OCR chat after 28.178 s with knowledge_model_unavailable. The
previous HTTP 504 is not erased. Precise upstream cause is unconfirmed. No
new model, timeout increase, backend restart or broad acceptance repeat was
performed. Study [the report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md) and
content-free JSON evidence to distinguish model metadata, execution and
citation entailment. Physical release gates and Phase 11 NO-GO remain.

## Phase 10.9.2 — targeted OCR investigation, 2026-12-04

From repository root: `cd backend`, then
`.venv/bin/python -m pytest -q tests/test_ocr_contract.py tests/test_knowledge.py tests/test_rag_compatibility.py`.
This runs synthetic regressions; the real OCR opt-in stays skipped. Use the
linked report's exact standalone Python command for a single installed-model
probe only when no legitimate inference is active. It prints fixed categories
and times, never arbitrary upstream content. No pull/restart command is implied.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

The proposal lists version-supported local blob upload/create operations, but Stage 1 executed only metadata GET/HEAD and source reads. Do not run ollama pull against a mutable bf16/latest tag as an assumed correction. No installation command is authorized yet; later rollback uses supported tag copy/removal operations, never shared-blob deletion.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

Stage 2 used the existing Ollama local blob upload/create APIs, then chat
with stream=false, candidate num_ctx=4096/num_predict=2048/keep_alive=60s for
cold/warm measurement. Candidate-only unload followed its completed requests;
GPT/Nomic used request-only keep_alive=0. That expiry is asynchronous: wait for
metadata convergence rather than asserting immediate absence or forcing a stop.
MOSAIC's application default and retention policy were not changed.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

After owner approval, from the existing fixture terminal's backend directory:
`MOSAIC_OCR_MODEL=mosaic-glm-ocr:native-bf16-10-9-3 .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8001`.
Preserve all other fixture variables, stop only its old Uvicorn normally and keep
the owner CLI closed during automated inference. The inline selector is process
local. From repository root full deterministic verification is
`backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml -m 'not integration'`.
Do not mix root-relative Python paths with a backend working directory.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

From the repository root, the focused command is recorded in the investigation's
verification section. It selects voice/CLI/Ollama/capture/playback/tool regressions
with `-m 'not integration'`; it does not rerun live OCR/RAG or physical tests.
Compile with `backend/.venv/bin/python -m compileall -q backend/app scripts backend/tests`.
Check installed dependencies with `backend/.venv/bin/python -m pip check` and diff
whitespace with `git diff --check`. None loads new code into an already-running
backend. Do not restart PID 99535 during this task. Load credentials privately;
never paste .env or diagnostic output as a chat message.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — targeted voice deployment verification

The one authorized restart used the existing fixture terminal with startup-only
MOSAIC_OCR_MODEL=mosaic-glm-ocr:native-bf16-10-9-3 and uvicorn --env-file ../.env
on 127.0.0.1:8001; no daemon or port 8000 restart. The one-off local synthetic
harness invocation was PYTHONPATH=backend:. backend/.venv/bin/python
/tmp/mosaic_verify_voice_deploy.py, requiring its pre-captured fixture baseline.
Durable regressions are test_voice_http_compatibility.py and test_terminal_input.py.
The [single physical English procedure](../audit/MANUAL_ACCEPTANCE.md#next-single-physical-test-english)
loads the token privately and enters each CLI command separately. Never paste
multiline diagnostic output into the conversation.

[Evidence, source functions and limits](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification). PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

Read-only inspection resolves the existing executable/model from the backend's
startup --env-file plus inherited overrides; never print the file or credentials.
The resolved whisper executable was invoked with **--help** and **--version** only;
no model or audio arguments were supplied. A separate 48-byte binary header read
verified architecture. The installed CLI advertises beam-size 5, best-of 5,
temperature 0 and fallback enabled; the adapter does not override them. No decoding
command, package install, download, endpoint change or new physical retry is needed
to record the observation. Preserve the existing fixture terminal environment.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — one independent Hinglish case (owner action pending)

In the existing port 8001 acceptance CLI, enter /new, then /language hinglish,
then /voice as separate submissions. This creates a fresh conversation without
restarting a service or changing model/decoder/endpoint configuration. Keep all
existing tools-off/Stable/preview-on settings. The Hindi part is rendered in
Devanagari; technical vocabulary belongs in English. Preview acceptance checks
meaning, not just script. [Spoken prompt, stop conditions and expected result](../audit/MANUAL_ACCEPTANCE.md#next-single-physical-test-hinglish).
Do not run later cases as a batch or approve a native action automatically.

## 2026-12-04 — separate Hinglish failures and repair uncertainty

No new microphone/LLM command was run for this update. Source inspection traced
VoiceSession.once → /voice/transcribe → WhisperCpp -l hi, while _reply still sends
voice_language=hinglish. Three direct language_issue/resolve_language calls on
fictional Hindi-only, Latin-technical and mixed text inspected predicate scope
without a test suite or inference. Do not replay failed speech or switch language/
decoding/model settings to fill unknown outcomes. Existing final attempt-2 output
and safe /voice-status metrics, if available later, can add completion evidence
without starting another turn.

[Owner provenance, source functions and limits](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md). Findings only; PR #10 draft, Phase 11 NO-GO.


## Resource foundation verification

Run from the isolated MVP worktree root. Reuse the original existing venv;
`PYTHONPATH` ensures imports use this checkout. No service or model calls are needed.

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_resources.py backend/tests/test_resource_integrations.py
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml -m 'not integration'
../MOSAIC/backend/.venv/bin/python -m compileall -q backend/app backend/tests scripts
../MOSAIC/backend/.venv/bin/python -m pip check
git diff --check
../MOSAIC/backend/.venv/bin/python scripts/audit_repository.py
```

The first command selects resource regressions; the second is the single final
cross-layer deterministic run, not a command to repeat after documentation edits.
The last script checks indexed content: stage only intended files first. Never
print credentials or copy acceptance/production `.env` into the worktree.


## English and Capture follow-up commands

From the MVP root: `PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_english_conversation.py backend/tests/test_capture.py`.
Use `/reasoning off` only with an installed verified boolean-thinking model;
GPT-OSS uses supported low/medium/high. Defaults and model selection remain unchanged.
[Capture CLI invocation/requirements](../CAPTURE.md) requires explicit localhost,
existing WAV and a new private output path, with token already in environment.
Do not run cold-load comparisons until admission permits; no service restart or
model download is part of these commands.


## Continuous Capture commands and first physical gate

[Exact isolated-backend and 3-minute commands](../CAPTURE_CORE.md#isolated-backend-setup-for-the-first-physical-case).
Use a new private `*.capture/` directory and explicit localhost backend. CLI starts
idle; `start`, `pause`, `resume`, `stop`, `cancel`, `status`. Pause acknowledgment
means native input closed. Ctrl+C cancels, preserves completed raw text and waits
for release. Default never retains unsuccessful audio after clean shutdown; opt in
only if recovery requires it. No port 8000/8001 restart, LLM test or model download.


## Capture processing commands

[Exact create/enhance/edit/verify/export usage](../CAPTURE_PROCESSING.md). Create and
export are local deterministic operations; choose new private `.capture/` outputs.
Enhance requires an updated approved disposable backend and owner token already in
environment; it does not restart services or bypass admission. Owner edits enter via
private `--text-file`, avoiding personal corrections in shell arguments. Existing
notes API remains unchanged; no automatic import/task execution.

## Approved Capture-to-library import

From the isolated MVP worktree, use existing Python and `PYTHONPATH=backend:.`.
`python scripts/import_capture_notes.py --help` is read-only. Actual import requires
a reviewed bundle, matching owner token in the terminal environment and explicit
`--approve`; it must target a separately authorized backend running the new code.
[Exact command and limits](../PERSONAL_KNOWLEDGE_PRODUCTIVITY.md#owner-command-for-the-isolated-acceptance-backend).
No deployment/restart or real owner import was performed for this increment.

## Reproduce/check frontend contract

From MVP worktree root, existing environment:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/export_frontend_contract.py
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/export_frontend_contract.py --check
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_frontend_contract.py
```

Export overwrites only the named contract snapshots; --check is read-only. No DB,
worker, model or live service request. Private owner acceptance environment/export
paths and credentials are intentionally supplied outside repository documentation.

## Next independent cancellation case

[One short owner Capture case](../BACKEND_LIFECYCLE.md#next-single-owner-case--continuous-capture-cancellation)
uses the private existing port-8003 environment and a new disposable session.
Do not auto-start the microphone, source production credentials or restart services.
The guide distinguishes queued backend deployment from this local-controller check.

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). Owner Qwen3 acceptance returned a safe pre-inference deferral; only focused frontend checks are appropriate until host headroom is restored.


## Isolated Qwen3 calibration (owner-supervised)

Run from the repository root. The model pull was authorized and completed; do not repeat
it merely to read the repo. The preflight command runs health, metadata and resource reads
for one minute and exits without inference:

```sh
PYTHONPATH=backend python scripts/acceptance/i02_owner.py --model qwen3:1.7b --preflight-only
```

For a future one-shot cold calibration, use `--calibrate`. After the fresh baseline, the
runner asks for the exact phrase `LOAD QWEN3:1.7B ONCE`; otherwise it exits without sending
inference. It sends one fixed calibration prompt, keeps output to 128 tokens, and prints
numeric metrics only. After successful calibration, separate frontend acceptance uses:

```sh
PYTHONPATH=backend python scripts/acceptance/i02_owner.py --serve --model qwen3:1.7b
```

Use a new chat, explicitly select the candidate, then enter the approved I02 prompt once.
The owner reports cold calibration completed; the frontend acceptance command returned
`unlock_rejected` before chat submission. Auth-only regression uses
`python scripts/acceptance/i02_local_check.py`, which binds only free localhost ports and
uses a synthetic backend runtime. It does not load Ollama. The auth follow-up never unloads
shared models or retries inference. Full details:
[calibration procedure](../integration/I02_LIGHTWEIGHT_CALIBRATION.md).

I02 empty-response check from the integration worktree: run `backend/.venv/bin/python -m pytest backend/tests/test_i02_text_only.py backend/tests/test_ollama_client.py -q`, then `npm --prefix frontend/particle-preview run test:integration`, `npm --prefix frontend/particle-preview run typecheck` and `npm --prefix frontend/particle-preview run build`. These use fake streams and do not load a model. A later owner-triggered test uses `PYTHONPATH=backend:. backend/.venv/bin/python scripts/acceptance/i02_owner.py --serve --model qwen3:1.7b`; submit exactly `Reply with exactly I02 OK.` once after unlocking at the printed URL.

For the I02 resource follow-up, run the read-only baseline from the integration checkout with `PYTHONPATH=backend:. backend/.venv/bin/python scripts/acceptance/i02_owner.py --preflight-only --model qwen3:1.7b`. One owner-confirmed inference per separate invocation uses `--calibrate --model qwen3:1.7b --prompt-profile short|medium|long` (choose one profile; do not type the pipe characters). The runner prompts for explicit authorization after preflight. [Procedure](../integration/I02_RESOURCE_RELIABILITY.md).

Add `--warm` only when the candidate is already resident and a warm measurement is intended. The warm preflight checks residency throughout and refuses a cold load. The owner must type the warm confirmation phrase printed by the runner; no inference begins from the flag alone.

I02 read-only command, from `/private/tmp/mosaic-resource-calibration`: `PYTHONPATH=backend:. /private/tmp/mosaic-i01-venv/bin/python scripts/acceptance/i02_owner.py --preflight-only --model qwen3:1.7b`. Owner-confirmed `--calibrate` is separate; see [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md).

I03 fixture command, from `/private/tmp/mosaic-i03-fixtures/frontend/particle-preview`: `npm run typecheck && npm run test:integration`. This command does not use microphone, speakers or an Ollama model.

I03 frontend fixture checks from `feature/i03-voice-fixtures/frontend/particle-preview`: `npm run test:integration`, `npm run typecheck` and `npm run build`. An isolated `next start --hostname 127.0.0.1 --port 3158` browser flow exercised only synthetic UI; it did not call the backend voice API or request device access.

I04 fixture checks from `feature/i04-capture-fixtures/frontend/particle-preview`: `node --experimental-strip-types --test tests/capture-fixture.test.mjs`, `npm run typecheck`, and `npm run test:integration`. They use in-memory synthetic events and do not access a microphone, backend or model.

I05 synthetic checks from `feature/i05-productivity-fixtures/frontend/particle-preview`: `npm run test:integration`, `npm run typecheck`, `npm run build`. The test fetcher is disposable; do not point it at an owner backend or populate `MOSAIC_PRODUCTIVITY_UNLOCK` during fixture verification.

Personal alpha candidate commands: from `frontend/particle-preview`, run `npm run test:integration`, `npm run typecheck`, `npm run build`. From `backend`, run `/private/tmp/mosaic-i01-venv/bin/python -m pytest -q tests/test_i02_text_only.py tests/test_ollama_client.py tests/test_qwen3_calibration.py tests/test_resources.py`. The [owner checklist](../integration/PERSONAL_ALPHA_ACCEPTANCE.md) separates later authorized inference, private-data, native and device steps.

I11 native spike commands, from repository root: `cargo test --manifest-path src-tauri/Cargo.toml` and `cargo build --manifest-path src-tauri/Cargo.toml`. From `frontend/particle-preview`, use `NEXT_TELEMETRY_DISABLED=1 npm run build`, then the fixed disposable `next start` command in [src-tauri/README.md](../../src-tauri/README.md). The optional `MOSAIC_NATIVE_FRAME_PROBE=1` prints only numeric frame metrics; it does not authorize a model or device. The localhost backend port is intentionally unused.

I11 follow-up, from the isolated native worktree: in `frontend/particle-preview`,
run `node --test tests/*.test.mjs`, `npm run typecheck`, and
`NEXT_TELEMETRY_DISABLED=1 npm run build`. At repository root run
`cargo test --manifest-path src-tauri/Cargo.toml` and
`cargo build --manifest-path src-tauri/Cargo.toml`. Only after confirming
ports 3162/18082 are free, run
`MOSAIC_NATIVE_MANAGED_FIXTURE=1 src-tauri/target/debug/mosaic-native-spike`
for synthetic, app-owned services. Exit the app before reusing those ports.
Optional `MOSAIC_NATIVE_LIFECYCLE_PROBE=1` emits numeric visibility/render
counters; `MOSAIC_NATIVE_SIGNAL_PROBE=1` simulates pause/resume and is not a
real minimize test. See [procedure and limits](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md).

## I03 disposable native voice trial

From `/Users/siddheshbirewar/Projects/MOSAIC-worktrees/personal-alpha-native`, rebuild with `cd frontend/particle-preview && pnpm run build` and `cd src-tauri && cargo build`. The owner alone starts `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --voice` from the worktree root. The command enables a disposable debug app; it does not initiate recording or inference on launch. Full physical steps: [I03 record](../integration/I03_VOICE_PREPARATION.md).

## I03 speaker-output acceptance

From the permanent native worktree, run `cd frontend/particle-preview && pnpm run build`, then launch with `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --voice` from the worktree root. After the separate private chat unlock, use **Check voice & prepare speaker test**, **Test speaker**, then one short push-to-talk turn. Inspect Audio diagnostics before using **Speak response** or **Replay response**. Full owner procedure: [I03 record](../integration/I03_VOICE_PREPARATION.md).
## Unreleased floating-assistant checks (working directory `~/Projects/MOSAIC-worktrees/personal-alpha-native`): `(cd frontend/particle-preview && pnpm run test:integration && pnpm run typecheck && pnpm run build)` checks the client; `cargo test --locked --offline --manifest-path src-tauri/Cargo.toml` and `cargo build --locked --offline --manifest-path src-tauri/Cargo.toml` check the shell. Owner-only `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice` launches the trusted disposable app; it does not send a model request by itself. The fixture probe used alternate ports 3163/18083 and never activated audio or inference. See [I11 guide](phases/I11_NATIVE_SHELL.md).


## Personal persistence correction — 2026-12-11

From the permanent native worktree: scripts/native/MOSAIC.command launches personal mode; --disposable-data explicitly opts into developer storage. The recovery procedure documents module commands and reviewed SHA-256 conversation imports. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Use the existing personal native launcher only after fresh approval. I03 acceptance records the exact fixed prompt and six-turn Stable/Balanced maximum; no inference benchmark command was executed. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** The one approved personal launch can add --session-allow-app Calculator without rewriting saved application selections. Existing old session closure and a later restart remain distinct owner decisions. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

Audit-only checks: from the permanent native worktree, git status --short --branch and git ls-remote origin refs/heads/feature/personal-alpha-native-shell refs/heads/main. gh was absent; connected GitHub reads checked PR/status data. No launch commands executed.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

From the permanent native worktree, backend/.venv/bin/python -m pytest backend/tests/test_capture_recovery.py -q exercises synthetic data only. Owner staging and separately approved launch commands are in the N01 procedure.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

The exact separately approved native launch is in the N01B procedure: permanent worktree, backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data. Do not print per-launch environment or manually remove ownership markers. No physical command was executed during development.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Prepared owner launch remains backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data from the permanent worktree, after fresh approval. Run shortcut NAME, Keep display awake, Keep awake status and Stop keeping display awake route deterministic actions. Application/power Start still need explicit runtime approval.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — From the configured permanent native worktree, the owner can run `scripts/native/MOSAIC.command`. It opens the personal database. Agents need separate approval per launch.


- PA-REPAIR-01 · The acceptance procedure records the inspection and personal launcher commands. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · Use the existing disposable inspection launch for synthetic shortcut checks. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Use --model-idle-seconds 5..300 for the personal owner launch. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Launch from the permanent worktree using the normal personal launcher and test through Voice. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · Use the native owner launcher and Voice diagnostics for the grouped check. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

Run the native wake fixture from the repository root with `PYTHONPATH=backend:. backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_native_wake.py`. It uses synthetic audio and starts no app.


## macOS microphone coexistence

Run `PYTHONPATH=backend:. backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_native_wake.py backend/tests/test_continuous_capture.py` from the repository root. The fixtures simulate input changes without a recording device.


## PA-REPAIR-03

Run `PYTHONPATH=backend:. backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_capture_recovery.py backend/tests/test_desktop_actions.py backend/tests/test_i02_text_only.py` from the worktree root. These fixtures use synthetic sources.


## PA-STABILIZATION-01

Run `PYTHONPATH=backend:. backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_live_capture.py backend/tests/test_native_wake.py` from the worktree. Use the grouped owner procedure for native startup.

## PA-STABILIZATION-02

From the native worktree, run `cd frontend/particle-preview && npm run typecheck && npm run test:integration` for frontend verification. From the worktree root, run `cargo test --manifest-path src-tauri/Cargo.toml` for native tests. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

From the permanent worktree, build the frontend inside `frontend/particle-preview` with `npm run build`. For the owner-run disposable native launch command, see [visual review](../integration/PA_STABILIZATION_03.md#short-visual-review). [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

Use `npm run typecheck` and `npm run test:integration` from `frontend/particle-preview`. See the [disposable review launch command](../integration/OBSIDIAN_COBALT.md#native-review). [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

Use [the normal launcher and alternate disposable profile](../integration/FINAL_ENGINEERING.md#safe-native-review). Run the Calendar and supervisor fixtures before adjusting either permission boundary. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
