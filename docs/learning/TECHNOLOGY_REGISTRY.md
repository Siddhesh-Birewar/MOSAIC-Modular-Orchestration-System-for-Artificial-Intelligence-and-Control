# Technology registry

**Current spoken-note slice:** [finishSpokenNote](../../frontend/particle-preview/lib/voice/note-save.ts) reuses existing React voice state, I02 Chat, I05 private productivity client, FastAPI Notes storage and SQLite. The [prompt rule](../../backend/app/core/prompts.py) adds no engine or model. No dependency, cloud API, new route, resource budget or wake model was added. The Arm UI is hidden while tap-to-Listen remains available; a physical native save is still unmeasured.

**Current Notes/voice slice:** existing Web Audio PCM, [encodeWav](../../frontend/particle-preview/lib/voice/live-audio.ts), authenticated local Whisper transport, private I05 Notes route, SQLite [Database](../../backend/app/database.py), Tauri debug supervisor and Keychain-backed desktop session are reused. The new [dictation controller](../../frontend/particle-preview/lib/voice/dictation.ts) and exact [personal path validator](../../scripts/native/personal_path.py) add no model, cloud service, database engine or dependency. No physical or resource benchmark was run.

**Current wake prototype:** existing browser `getUserMedia`, Web Audio PCM, [SpeechEndpoint](../../frontend/particle-preview/lib/voice/endpoint.ts), local whisper.cpp through the authenticated voice transport, [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) and Chat/ToolExecutor are reused. There is no wake-model package, cloud API, new backend route, new Tauri permission or new TTS provider. The per-session arm state is in React memory only; [tests](../../frontend/particle-preview/tests/wake-voice.test.mjs) are deterministic and do not exercise hardware.

**Current Task date integration:** the existing browser `datetime-local` input, JavaScript `Date`, typed Next transport, FastAPI/Pydantic offset validator and SQLite Task table are reused. No date library, model, native capability or notification dependency was added. See [conversion helper](../../frontend/particle-preview/lib/productivity/task-date.ts) and [backend Task contract](../../backend/app/personal/contracts.py).

**Current I05 integration:** existing FastAPI note listing/archive routes, Next same-origin I05 transport, React state and SQLite remain the only technologies used for archived-note recovery. No package, model, native permission or storage engine was added. See [planner](../../frontend/particle-preview/lib/productivity/operations.ts), [backend route](../../backend/app/api/personal_library.py) and [fixture](../../frontend/particle-preview/lib/productivity/fixture.ts).

**Current renderer optimization:** existing WebGL2 canvas and `ResizeObserver` remain; [haloCanvasSize](../../frontend/particle-preview/lib/halo-canvas-size.ts) calculates the backing-store dimensions from the existing adaptive scale. No new rendering dependency, model, KV setting or native capability was installed. [SilverParticleHalo](../../frontend/particle-preview/components/silver-particle-halo.tsx) now invokes that resize on tier changes as well as element changes.

**Current resource use:** existing psutil/macOS VM counters and [HostMonitor](../../backend/app/resources.py) supplied the denied 60-second baseline; the existing [owner harness](../../scripts/acceptance/i02_owner.py) required no new dependency. Python `asyncio.Event` now wakes [KokoroWorker._idle](../../backend/app/voice/neural.py) after synthesis, and the worker's own process exits on low headroom. Ollama KV-cache type is not configured by MOSAIC; no global runtime setting, model or dependency was changed.

**Current native follow-up:** Tauri 2 [assistant.rs](../../src-tauri/src/assistant.rs) uses its existing window drag API and a bounded custom navigation protocol for a pointer movement fallback; no remote IPC capability, shell, filesystem or audio permission was added. React [FocusConversation](../../frontend/particle-preview/components/chat/focus-conversation.tsx) reuses the existing Chat context. Existing psutil, macOS pressure sysctl, [HostMonitor](../../backend/app/resources.py) and [resource_sample.py](../../scripts/native/resource_sample.py) provide content-free point measurements. No dependency or model was installed.

**Bounded-action implementation:** no new dependency was added. Existing FastAPI/Pydantic validate the owner-only [action API](../../backend/app/api/desktop_actions.py); standard-library `secrets`, `hashlib`, `asyncio` and `subprocess` bind tickets and bound Music output. Existing Node crypto derives a per-grant scope in the [Next route](../../frontend/particle-preview/app/api/desktop/action/route.ts). JXA uses a fixed reviewed [Music script](../../backend/app/plugins/music_control.js) with argv data; no arbitrary script source is accepted. Physical Apple Events consent is pending.

**Desktop cleanup components:** macOS Security.framework generic-password functions are called through Python standard-library `ctypes`; no framework/package was installed. Existing Tauri Cookie/WKWebView APIs set the native cookie; existing Next routes and Node crypto validate scope issuance. [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) now also accepts typed turns/read-aloud. MLX/Kokoro/Whisper and all resource budgets are reused.

**Recovered I03 components, read-only check:** `/opt/anaconda3/envs/mosaic-voice/bin/python` remains executable; installed metadata reports MLX Audio 0.6.8, MLX 0.32.5 and Misaki 0.9.4. The approved Kokoro cache includes config, model weights, `af_bella` and `hf_alpha`. [Native profile](../../scripts/acceptance/i11_native_real_backend.py) now resolves that cache explicitly; neither package nor model was installed or loaded for this correction.

**Audit tools, 2026-12-07:** Git refs/worktrees and the GitHub PR collection established provenance; `rg` mapped FastAPI decorators and React screen routing. Next's enumerated [productivity planner](../../frontend/particle-preview/lib/productivity/operations.ts) and [capability labels](../../frontend/particle-preview/lib/integration/capabilities.ts) were inspected as source. No runtime dependency was installed; see [guide](phases/NATIVE_FEATURE_AUDIT.md).

**I11 recovery tools:** `git worktree` restored pushed `baea872` without touching the original audit checkout; Python `venv` and pip installed `backend[dev]` from [pyproject.toml](../../backend/pyproject.toml), and pnpm installed the tracked [lockfile](../../frontend/particle-preview/pnpm-lock.yaml) with `--frozen-lockfile`. The runtime [Rust path check](../../src-tauri/src/main.rs) remains bound to Homebrew Python 3.14.

**I11 real-mode use:** FastAPI `create_app` and existing `OllamaClient` run in the [acceptance backend](../../scripts/acceptance/i11_native_real_backend.py); `tempfile.TemporaryDirectory` owns SQLite lifetime in the [supervisor](../../scripts/acceptance/i11_native_services.py). The [owner launcher](../../scripts/acceptance/i11_native_owner_launch.py) uses `getpass` and starts the native debug binary without credential arguments.

**I11 additions:** Node `http.createServer` accepts the inherited frontend socket in [native-server.mjs](../../frontend/particle-preview/native-server.mjs); Next Proxy adds a per-request nonce CSP to `/native` in [proxy.ts](../../frontend/particle-preview/proxy.ts); Tauri 2 WKWebView callbacks deny runtime navigation, windows, downloads and permissions in [main.rs](../../src-tauri/src/main.rs). These are debug-verified, not signed-package acceptance.

Roles below are verified from source/configuration. Selection explanations come from
existing decisions or are reconstructed engineering explanations. Dependency ranges are
requirements, not proof of every installed version; see
[pyproject.toml](../../backend/pyproject.toml).

- **Python >=3.11:** backend and CLI language. Type hints describe interfaces; they do not
  replace runtime input validation. Standard library supplies SQLite, queues, subprocesses,
  JSON, paths, wave audio, UUIDs, locks and temporary files.
- **FastAPI >=0.115,<1:** HTTP routes/dependency injection in
  [main.py](../../backend/app/main.py). Makes API boundaries explicit; it does not make
  routes authenticated automatically.
- **Pydantic (through FastAPI):** request/tool schemas and bounds. See
  [schemas.py](../../backend/app/schemas.py) and
  [tool schemas](../../backend/app/tools/schemas.py). It checks data shape, not permission.
- **Uvicorn[standard] >=0.30,<1:** ASGI development server; `--env-file` loads local settings.
  ASGI connects asynchronous Python applications to an HTTP server. Bind to loopback.
- **HTTPX >=0.27,<1:** synchronous CLI and asynchronous Ollama HTTP streaming. Mock transports
  make protocol tests deterministic without loading a model.
- **Ollama:** local model runtime accessed through HTTP. Installed version was verified as
  0.40.16 during Phase 6 work. GPT-OSS 20B is default; Qwen3 8B is explicit optional routing.
  Neither model is bundled in Git. Thinking support is queried, not assumed.
- **psutil >=5.9,<8:** read-only CPU/RAM/disk/battery metrics and voice memory admission.
  Availability is a point-in-time observation, not reserved future memory.
- **SQLite/sqlite3:** standard-library embedded database, introduced Phase 4. Transactions,
  foreign keys and numbered schema migrations; no application-level encryption.
- **pytest >=8,<9:** deterministic tests and separately marked real-model integration.
  TestClient drives the API without starting a public service.
- **sounddevice >=0.5,<0.6 (optional voice extra):** PortAudio-backed microphone/output
  streams in [AudioDevice](../../scripts/voice.py). Needs OS permission/hardware; mocks do
  not test acoustic quality.
- **Whisper.cpp + multilingual Small (current recommendation):** local STT executable/weights, configured paths only.
  [WhisperCpp](../../backend/app/voice/providers.py) uses fixed arguments and private
  temporary audio. Current implementation launches it per transcription.
- **macOS say/afconvert:** installed native TTS/fallback in
  [MacOSTTS](../../backend/app/voice/providers.py). Avoids a new model; voice quality differs.
- **MLX Audio 0.6.8, MLX 0.32.5, Misaki 0.9.4:** verified existing neural environment,
  Python 3.12.16. MLX runs neural computation on Apple Silicon; MLX Audio integrates Kokoro;
  Misaki helps convert text into pronunciation units. Isolated worker avoids mixing them
  with the backend environment. These are observed versions, not backend dependencies.
- **Cached Kokoro-82M assets:** `mlx-community/Kokoro-82M-bf16`, cached revision
  `a71e4d38b236d968966a2002c4c895dbd12b1c3c`. Header contains 548 F32 tensors despite the
  repository name. English af_bella; Hindi/Hinglish hf_alpha. No conversion/download made.
- **Git/GitHub:** reproducible history, feature branches, draft PR gates and annotated
  milestones. A pushed branch does not imply its phase is accepted or released.

React/TypeScript/Tailwind/Tauri are dashboard plans/prototypes, not backend dependencies
or completed Phase 5. Vector retrieval, RAG and Phase 7 are not implemented here.


Reliability follow-up verified installed Whisper.cpp **1.9.6** and the existing Base file's
147,951,465-byte size/SHA-256 against its published pointer. The artifact is multilingual;
forced-language metadata does not prove independently detected language or correct script.
CPU/no-flash/greedy/prompt trials did not establish a reliable Hindi fix. No dependency/model
replacement was made. [Benchmark history](BENCHMARK_HISTORY.md) records the exact evidence.
The new script/diagnostic/recovery modules use only existing dependencies and stdlib.

## 2026-11-28 accepted stack

Whisper **Small multilingual** is the current recommendation and active configured file:
487,601,967 bytes (about 465 MiB). Base 147,951,465 bytes (about 141 MiB) is retained only
for optional historical comparisons and was not deleted. Benchmark tooling accepts
`--whisper-model` and respects configured paths, so no runtime requires Base.

GPT-OSS 20B stays primary, low reasoning is recommended, af_bella serves English and
hf_alpha serves Hindi/Hinglish. Tools-on is the stable playback recommendation, not a
permission override. Installed macOS **afconvert** was used for the owner's audio conversion;
no FFmpeg installation was needed. The reported ~1.14 GB Anaconda archive/index cleanup
did not remove the working neural environment. See [closeout](../VOICE_CLOSEOUT.md).


## Current follow-up technologies (no installations)

Frozen `dataclasses` hold identity/packets; `re` and Unicode normalization recognize bounded
question patterns and common disclosure hazards. `queue.Queue` gives bounded producer/
consumer backpressure; `uuid` gives turn/segment scope; `threading.Lock`, POSIX `fcntl.flock`
and restrictive `os.open` flags provide playback ownership. Existing sounddevice blocking
writes return an underflow boolean. Existing FastAPI, Ollama SSE, MLX Kokoro, SQLite and
pytest are reused. No new package/model/license replacement. See `app.voice.playback`,
`app.security.policy` and `scripts.voice` for actual use and Windows lease limitations.

## Phase 7 verified inventory and added libraries

Backend Python 3.14 environment lacked PDF/DOCX/NumPy libraries; SQLite FTS5 was available.
Added pypdf 6.21.4 (4,124,103 installed bytes), NumPy 2.5.5 (33,134,886 bytes), pypdfium2
5.15.2 (8,653,022 bytes). Measurements sum package-distribution files, not virtualenv-wide
or compressed-download size. Preserve their upstream notices. DOCX uses stdlib zipfile/
ElementTree instead of python-docx; safe subset only. No paid service/vector server/model download.

Existing Nomic model 274,302,450 bytes, installed digest
`0a109f422b47e3a30ba2b10eca18548e944e8a23073ee3f3e947efcf3c45e59f`, embedding capability,
metadata and actual response both 768 dimensions. Existing GLM-OCR 2,655,025,740 bytes,
vision capability and synthetic image recognition verified. Actual tag/digest is the
version key; the upstream Nomic model card supplies query/document task-prefix guidance,
not a claim of independent training-provenance verification. GPT-OSS/Qwen/Small/Kokoro remain.


## Phase 8 project intelligence — 2026-11-29, draft

Phase 8 adds no dependency/model. Verified existing Git 2.54.0 (Apple Git-157), FastAPI 0.165.0, httpx 0.28.1 and NumPy 2.5.5. Uses stdlib ast, hashlib, os descriptors, pathlib, fnmatch, configparser, tempfile, asyncio/subprocess and existing psutil. Existing Nomic/GPT-OSS/Kokoro/Whisper/GLM remain; no Graphify, Tree-sitter, Git SDK, graph database or paid service. SQLite schema 3 reuses dense vectors/FTS and adds project/source/record tables plus scoped conversation tags.

## Phase 9 plugin architecture

Verified jsonschema 4.26.0, attrs 26.1.0, jsonschema-specifications 2025.9.1, referencing 0.37.0 and rpds-py 2026.9.1. Installed distribution files total 2,763,490 bytes. MCP uses asyncio stdio and the 2025-11-25 handshake revision, without an SDK dependency. Read-only Calendar, Reminder and WebSearch provider protocols have no live adapter.

## Phase 10 additions to the stack in use

Python `zoneinfo` supplies civil-time rules, asyncio manages waits and two task pools,
and `fcntl.flock` supplies a process-level ownership guard on the supported local
filesystem. Existing SQLite and FastAPI/Pydantic support the registry, inbox and API.
Existing psutil supplies system readings and benchmark samples. No packages were added.


## Pre-Phase-11 audit

Audit additions are OSV package-version queries, a disposable pytest/pip overlay, pinned CI, bounded ASGI and child process helpers. No new runtime dependency or model was added.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

Phase 10.5 reuses Python flock, SQLite online backup and FastAPI. The audit used pip 26.3 and pytest 9.2.0 in an isolated overlay.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.7 reused components

No new dependency or model was added. Python `asyncio.timeout` bounds stream
delivery and lock waiting. Existing pytest fixtures isolate concurrency.
Installed macOS `afconvert` resampled disposable Kokoro output to 16 kHz for
the short Whisper Small comparison. The experiment did not write owner audio
or change application decoding defaults.

## Phase 10.8 live verification

Phase 10.8 reused installed httpx, SQLite online backup, psutil, pytest and the existing local model service. No dependency or model was installed. Temporary read-only MCP fixtures exercised protocol authority without launching applications.

## UAT-10 native microphone recovery

Reused standard-library subprocess, selectors, signal, JSON/base64 and monotonic time. Installed sounddevice is 0.5.6; PortAudio reports 19.7.0-devel, revision unknown. Neither was upgraded. Existing dependencies and models are unchanged.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

No dependency or model added. Existing GPT-OSS, Whisper Small, Kokoro, sounddevice and standard-library parsing/timing remain. Installed sounddevice exposes no CoreAudio voice-processing flag; Music scripting dictionary declares separate play/pause/toggle. Optional AEC/denoising proposals were not installed.

## Phase 10.9.1 RAG compatibility

No new dependencies/models. Existing Ollama /api/show provides general.architecture and architecture.context_length. Original RoPE context is a different metadata property and cannot establish supported capacity.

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

**Verified environment:** Ollama API version 0.24.0; installed glm-ocr:latest is a
split model/projector GGUF with `general.architecture=glm4`. Tag-level vision
capability succeeds, but the GLM4 loader rejects its attention tensor. Local
blob hashes match the manifest. No dependency/model was installed. httpx mock
transport exercises the existing request contract without inference.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

Native glmocr registration is present in 0.24.0; retained config declares requires=0.15.5 and renderer/parser glm-ocr. Current official tags use split glm4/llama.cpp. These architecture names describe different loading paths. Native data remains a candidate, not an Apple Silicon compatibility result. No software/model installed.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

The imported native glmocr candidate uses renderer/parser glm-ocr and model
parameters temperature 0, num_ctx 4096. Candidate manifest digest is recorded
in the report; installed weight SHA matches the authorized official artifact.
Existing GPT-OSS and Nomic still execute with unchanged identities. No runtime,
additional model or dependency was installed.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

Only Python standard-library re and the existing settings/client interfaces
were needed. MOSAIC_OCR_MODEL is documented in .env.example, not written to .env.
The local native candidate and Ollama 0.24.0 are unchanged. Existing PDF renderer,
Nomic vectors, FTS5/hybrid retrieval and RAG output policy passed actual scoped
integration. No download, dependency, frontend or extra service was introduced.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Existing technologies reused:** httpx streaming responses (`CLIHTTPError` in
[errors.py](../../backend/app/knowledge/errors.py)); Ollama versioned architecture
and capability metadata (`thinking_levels` in
[ollama_client.py](../../backend/app/models/ollama_client.py)); Python POSIX
termios/select/os.read and bracketed-paste terminal markers
([terminal_input.py](../../scripts/terminal_input.py)). pytest subprocess PTYs
verify terminal behavior without models, microphones or application actions.
macOS uses editline for readline; importing it alone failed the paste experiment.
No dependency was installed or upgraded.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

Current startup configuration and the local GGML header identify **Whisper Small
multilingual**, ggml-small.bin, 487,601,967 bytes, ftype 1; audio layers 12/state
768/heads 12/vocab 51,865/mels 80. Installed whisper-cli reports 1.9.6. The adapter
pins -l hi without translation and leaves decoder defaults untouched. Larger
multilingual candidates are untested future options requiring approval/resource
budget; no model or runtime was changed. Canonical terminal echo explains the
reproduced visible-marker display while the normalized status command dispatches.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.


## Resource foundation — existing dependencies only

Python ctypes reads XNU pressure through sysctlbyname with no writable value;
psutil supplies nonblocking CPU/memory and own-RSS metrics; shutil supplies storage;
asyncio/contextlib supply cancellation-safe leases. Existing HTTPX/Ollama methods
report residency and request unload. No package/model install. Reported model size
is not GPU utilization. [Code and caveats](phases/MVP_RESOURCE_FOUNDATION.md).


## Capture and English control follow-up

Existing wave/JSONL/os exclusive-create/fsync provide bounded PCM reads and private
checkpoints; existing HTTPX authenticates local sequential uploads with redirects
disabled per request. Whisper Small remains installed/configured; no new package,
model, decoder or frontend. Existing NumPy was used only to resample generated
synthetic verification audio. Local Qwen3 legacy capability metadata admits boolean
think=false; GPT-OSS levels remain separate. [Evidence](../MVP_RESOURCE_ENGLISH_CAPTURE.md).


## Capture Core implementation tools

Existing threading/queue/selectors for independent control, recording and bounded
STT work; existing HTTPX asyncio transport for cancellable request headers/body.
Existing file-lock helper protects new microphone workers. Whisper JSON `offsets`
are milliseconds; optional validated segment spans are returned without changing
flags/model. wave/json/fsync remain the private artifact path. No new dependencies.
[Whisper primary source](https://github.com/ggml-org/whisper.cpp/blob/master/examples/cli/cli.cpp).


## Capture processing — existing libraries only

Python hashlib ties derivatives to exact raw bytes; difflib SequenceMatcher and
regex check ordered lexical changes; JSON exclusive-create/fsync preserves revisions;
html/Markdown escaping keeps exports inert. Existing FastAPI/Pydantic/HTTPX/Ollama
and ApplicationPolicy provide bounded local proposals. No new dependencies, model,
notes DB, frontend or automatic scheduler integration. [Guide](phases/MVP_CAPTURE_PROCESSING.md).

## Personal library/productivity — existing dependencies

SQLite FTS5 unicode61 indexes whole tokens; JSON metadata and triggers keep legacy
notes compatible. SHA-256 supplies import fingerprints, not authenticity/accuracy.
Pydantic rejects extra activation fields/naive dates. Existing asyncio scheduler
and notification store persist approved one-shot reminders. No new dependency,
model, daemon or OS-notification service. [Code guide](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

## Integration reference — existing introspection tools

Existing FastAPI OpenAPI, inspect/ast/hashlib/json and Pydantic TypeAdapter generate
versioned sanitized snapshots. New FastAPI deferred included routers are traversed
without entering app lifespan. No new schema generator dependency, frontend package,
proxy or bridge. [Exporter](../../scripts/export_frontend_contract.py).

## Lifecycle follow-up — existing tools

Existing asyncio tasks/locks/context managers and HTTPX cancellation control;
thread liveness guards idle in VoiceSession.run. UUID correlation reuses existing
voice cancellation protocol; no dependency/model/desktop transport introduced.

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). Local psutil/macOS available memory and Ollama metadata were inspected read-only; no model load or Apple Silicon peak calibration was performed.


## Lightweight calibration tools (2026-12-05)

- **Ollama on owner host:** CLI version `0.24.0`; `qwen3:1.7b` is local Q4_K_M,
  digest `8f68893c685c3ddff2aa3fffce2aa60a30bb2da65ca488b61fff134a4d1730e7`, size
  1,359,293,444 bytes. Metadata was verified without loading; an owner later reports a
  bounded cold calibration at 58.271 tokens/second with 128 generated tokens.
- **ModelRuntimeProfile:** source-local settings map for context, output and prompt margin.
  The candidate entry is injected only by the isolated owner runner.
- **macOS `vm_stat`:** fixed read-only command used to sample compressor pages and
  pageout/swapout counters. Interval deltas are measurements; compressed memory is not
  added to backend RSS or Ollama's reported GPU allocation.
- **Next.js 16.4.6 auth fixture:** same-origin Node route handlers used for disposable
  unlock/refresh/revoke checks. Frontend/backend fixture ports are selected at runtime;
  credentials are ephemeral and logs are checked for credential absence.

I02 follow-up: installed Ollama 0.24.0 `/api/show` reported qwen3 architecture, Q4_K_M and `thinking` capability for qwen3:1.7b without loading it. Official Ollama API documentation supports top-level `think: false`. The isolated owner profile now uses that flag; existing model budgets and host reserve remain unchanged. [Ollama client](../../backend/app/models/ollama_client.py).

I02 resource diagnostics: `psutil.virtual_memory().available` supplies both backend telemetry and fresh admission reads, with distinct timestamps; macOS pressure comes from `kern.memorystatus_vm_pressure_level`, and Ollama `/api/ps` supplies residency. Frontend contract 1.0.3 carries `admission_diagnostics.version=1`. RSS and `size_vram` are overlapping unified-memory signals and are not added to available-memory arithmetic. [Implementation](../../backend/app/resources.py).

I02 measurement: `psutil` supplies host available memory; macOS pressure comes from XNU; `vm_stat` supplies compressor and pageout/swapout counters in the [owner harness](../../scripts/acceptance/i02_owner.py). Browser `performance.memory` is only a volatile JavaScript-heap signal.

I03 fixture layer uses TypeScript types, `AbortController` and the existing Node test runner; it introduces no device library, cloud service or runtime dependency. See [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts).

I03 frontend preparation uses existing React state and TypeScript ports in [useVoiceFixture](../../frontend/particle-preview/components/voice/use-voice-fixture.ts), with Node deterministic tests. No browser microphone, audio package or new service dependency was added.

I04 preparation uses only existing TypeScript and Node test runner dependencies for [Capture projections](../../frontend/particle-preview/lib/capture/integration.ts). Python [CaptureSession](../../backend/app/capture_session.py) remains the local implementation; no desktop framework, audio package or HTTP Capture-control service was installed.

I05 adds no dependency: existing Next.js server routes, React/TypeScript, Node deterministic tests and backend FastAPI/SQLite implement the [productivity boundary](../integration/I05_PRODUCTIVITY_MATRIX.md). No model, native notification framework or cloud service is used.

Personal alpha adds no runtime dependency: existing Next.js/React, FastAPI, Node tests and Chrome fixture browser cover the [candidate](../integration/PERSONAL_ALPHA_CANDIDATE.md). Rust/Tauri remain absent from the host; no native package or CLI was installed.

The later isolated [I11 native spike](../spikes/I11_PERSONAL_ALPHA_NATIVE.md)
adds Tauri 2/Rust only to `src-tauri`; Cargo locked the native dependencies.
macOS WKWebView renders the same Next app. The existing Python backend is not
bundled or started. Rust 1.100.1 and the arm64 target were owner-installed
before this spike; no model or Tauri CLI was installed here.
# I11 native follow-up dependencies — 2026-12-06

Existing Tauri/WKWebView hosts the unchanged Next frontend; Python standard
library `subprocess`, `secrets` and `hmac` implement the debug-only synthetic
service supervisor. The Next Node crypto module implements its readiness proof.
No Electron, cloud service, model or device dependency was added. Source:
[supervisor](../../scripts/acceptance/i11_native_services.py),
[readiness route](../../frontend/particle-preview/app/api/native/ready/route.ts),
[Rust host](../../src-tauri/src/main.rs).

## I03 native voice adapter — current branch

Existing Web Audio APIs encode bounded PCM WAV in [live-audio.ts](../../frontend/particle-preview/lib/voice/live-audio.ts); existing HTML audio reports actual playback start. Existing Tauri/WKWebView grants microphone only in the debug opt-in [shell](../../src-tauri/src/main.rs). Existing Whisper Small, `whisper-cli`, macOS `say`, FastAPI and Qwen3 1.7B remain local. No new runtime dependency or model download was added. Physical device compatibility is pending.

## I03 playback follow-up

Existing browser `HTMLAudioElement`, Blob URLs and `DataView` inspect returned WAV in [audio-diagnostics.ts](../../frontend/particle-preview/lib/voice/audio-diagnostics.ts); existing macOS `say` remains the speech provider. No new package, model or WebView permission was added. Physical output device behavior remains pending.
## Unreleased native additions: existing Tauri 2 tray and macOS private transparency features support the window/menu in [`assistant.rs`](../../src-tauri/src/assistant.rs); a fixed Carbon hotkey registers only ⌘⇧Space. No new package or model was installed. Existing Web Audio PCM blocks feed [`SpeechEndpoint`](../../frontend/particle-preview/lib/voice/endpoint.ts); Whisper and Kokoro remain the approved input/output providers. Actual shortcut/device behavior is pending owner verification.


## Personal persistence correction — 2026-12-11

SQLite Connection.backup copies committed WAL data consistently. O_EXCL prevents snapshot replacement; owner-only atomic JSON stores explicit app selections. No new dependency was added. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Existing asyncio futures/heapq implement bounded owner scheduling. Existing browser PCM WAVs are joined for replay; no new dependency, model or public listener was installed. Existing Whisper server binary 1.9.6 was discovered but never started. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** Existing Rust Command environment forwarding, Next request handlers and SQLite backup were reused. No package/model was installed. Timing reports remain bounded process-local metadata. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

No technology installed. Current STT is whisper.cpp Small. MLX Whisper is an alternative runtime; Large V3 Turbo is a different model; OpenWhispr is an application/tooling stack; Wispr API and remote MCP are distinct hosted interfaces.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

Only existing stdlib tempfile/pathlib/os/hashlib, FastAPI/Pydantic, SQLite and React/Next are used. No provider, decoder or dependency changed.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

Reuse fcntl, existing psutil, CaptureSession/ContinuousSupervisor, current WhisperCpp, NotesBundle and Library. The backend venv lacks sounddevice; the existing approved voice Python runtime has it and is reused for the existing worker. No installation or model change.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

No dependency/model/provider installed. Existing SQLite/Pydantic/React and asyncio subprocess control are reused. /usr/bin/caffeinate -d has a fixed -w owned-backend lifetime; manual semantics were read without executing it. Wispr desktop insertion is external text input, not an API integration.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — Existing CoreGraphics window metadata verified window presence without reading personal screen content. The local acoustic gate uses frequency-band features and time alignment.


- PA-REPAIR-01 · The installed whisper-cli supports explicit input language and initial prompting. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · React keyboard events expose modifier flags and physical codes in WKWebView. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Ollama process metadata can report resident model bytes and context length separately. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · The existing sounddevice module loads in the native worker interpreter. NumPy computes the enrollment features. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · Use macOS App Intents for supported shortcut discovery in a packaged app. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

[MediaStreamTrack.stop](../../frontend/particle-preview/lib/voice/microphone.ts) ends WebView capture. The [native wake supervisor](../../backend/app/voice/native_wake.py) waits for the supervised worker and checks shared ownership.


## macOS microphone coexistence

The [Core Audio adapter](../../backend/app/voice/core_audio.py) reads system audio properties and configures PortAudio through sounddevice. The [WebView microphone helper](../../frontend/particle-preview/lib/voice/microphone.ts) observes ended tracks and interrupted audio contexts.


## PA-REPAIR-03

[Tauri window privacy](../../src-tauri/src/display_privacy.rs) applies the same preference to both windows. [Canonical FTS](../../backend/app/personal/library.py) searches Note titles and bodies. [Capture recovery](../../backend/app/personal/capture_recovery.py) projects durable journal evidence into review.


## PA-STABILIZATION-01

[Carbon event handling](../../src-tauri/src/assistant.rs), the [workspace primitives](../../frontend/particle-preview/components/workspace-ui.tsx), and [verified Capture handoff](../../backend/app/personal/live_capture.py) are the main implementation boundaries.

## PA-STABILIZATION-02

React keeps particle presence mounted. CSS Grid and scoped custom properties control workspaces. FastAPI exposes the idle release action and Tauri reapplies window capture policy. System fonts keep the UI offline. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

CSS custom properties carry the glass palette. A validated local storage record restores bounded appearance values. The existing native shell and local service contracts continue to serve the app. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

Use CSS alpha fills, focus-within, reduced-motion media queries and React inert state. Existing Tauri window options and native controls are reused. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

SQLite schema 10 adds the indexed event collection. FastAPI receives offset-aware dates. The frontend renders local week ranges and exposes the local timezone. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
