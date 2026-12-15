# N00 — Notes and Speech Intelligence Architecture Audit

Date: 2026-12-15 (Asia/Kolkata). Audit only; implementation requires owner approval.

## 1. Executive summary and repository verification

MOSAIC already owns most of the required backend building blocks. The principal integration gap is that three capture paths have different durability and fidelity guarantees: short conversational audio, browser Notes dictation, and durable Python Capture. Replacing Whisper alone would not connect these paths or repair lost drafts.

**Recommendation:** approve a narrow N01 durable English Capture-to-Notes integration, reusing CaptureSession, NotesBundle, Library and existing SQLite. Preserve the current Whisper Small provider until controlled same-audio evidence justifies a change. No second notes database, external MCP dependency or cloud fallback is needed.

Current verification: permanent worktree `/Users/siddheshbirewar/Projects/MOSAIC-worktrees/personal-alpha-native`; branch `feature/personal-alpha-native-shell`; clean starting tree; HEAD and directly queried remote branch both `a32281e6f8148b940b67b197826e355c61be9079`. Remote main is `9c9971361f34f14238450d02cc4df47fcbf31a6f`, not the native implementation baseline. Local branch/ref chronology identifies the native branch as the newest implementation checkout inspected; this is not a claim to have fetched every remote branch. Original repository and other worktrees were preserved.

GitHub read-only query confirms open draft PRs #5–#11. Exact-HEAD combined status exposes Vercel success. Exact-HEAD GitHub Actions query for push events returned no runs; this does not prove other event types have no runs or that the full suite passed remotely. `gh` is unavailable in this shell; the connected GitHub tools supplied these checks. Historical local checks at a32281e were 135 frontend, 11 focused Python and 7 Rust tests plus frontend/native builds. **None was rerun in N00.** Historical counts are not current physical acceptance.

Governance reviewed: [AGENTS](../../AGENTS.md), [frontend instructions](../../frontend/particle-preview/AGENTS.md), [Security](../SECURITY.md), [Phase 11 readiness](PHASE_11_READINESS.md), [project state](../PROJECT_STATE.md), [Capture acceptance](CAPTURE_FIRST_PHYSICAL.md), [I04 matrix](../integration/I04_CAPTURE_MATRIX.md), [voice evidence](../VOICE.md), [resource policy](../RESOURCES.md) and [learning requirements](../learning/README.md). Newer dated evidence takes precedence over stale historical paragraphs, without changing release gates.

Evidence labels below: **source** = code inspected now; **historical** = recorded earlier tests/measurements; **owner** = user-reported physical observation; **pending** = not measured. No application, service, microphone, model, playback or private database was opened by this audit. Public documentation/source retrieval transmitted no owner audio or notes.

## 2. Current architecture and source map

### A. Conversational orb / Voice

[Browser audio](../../frontend/particle-preview/lib/voice/live-audio.ts) `browserAudio` uses getUserMedia/Web Audio and bounded PCM capture; `encodeWav` prepares the existing WAV contract. [Endpoint detector](../../frontend/particle-preview/lib/voice/endpoint.ts) ends a short utterance. [Voice hook](../../frontend/particle-preview/components/voice/use-voice-live.ts) and [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) own transitions and cancellation. [Transport](../../frontend/particle-preview/lib/voice/transport.ts) proxies through authenticated same-origin `/api/voice/operation` to `POST /voice/transcribe?language=en`.

[Voice API](../../backend/app/api/voice.py) `transcribe` enforces WAV/body limits, registers request cancellation, takes the voice lock and `ResourceManager.transcription()` lease, then calls [WhisperCpp.transcribe](../../backend/app/voice/providers.py). Fixed local executable arguments use configured multilingual Small, `-l`, `-oj`, output prefix and `-nt`; there is no translation argument. Results contain text, optional timed segments, language validation and duration. The native proxy checks validation, then returns only text and English language: **backend segment timestamps do not reach the Notes dictation caller**.

Chat uses the existing canonical streaming/persistence path. Explicit spoken note intent goes through [note-save.ts](../../frontend/particle-preview/lib/voice/note-save.ts), separate productivity authorization and verified library write/readback. A normal spoken answer is a conversation, not automatically a Note. Kokoro/Bella synthesis and playback are downstream and optional to a successful saved result.

### B. Native Notes long dictation

[LongDictation](../../frontend/particle-preview/lib/voice/dictation.ts) allows 300 seconds of captured frames, nominal 20-second chunks (also capped at 900,000 input frames), queue bound two, pause/resume, Stop and partial-text review. At 48 kHz the frame cap produces approximately 18.75-second chunks. Each chunk is transcribed independently; strings are concatenated. RMS below 0.003 skips an entire chunk. No overlap, durable source journal or per-chunk timestamp/provenance persists in this class. Pause stops accepting samples but keeps the MediaStream open; Stop/cancel close it. It is materially different from Capture's acknowledged microphone close/reopen.

[Productivity workspace](../../frontend/particle-preview/components/productivity-workspace.tsx) moves completed/partial text into an editable Note draft. Saving uses the existing Library API, not Capture import. Completed text surviving an error in the current component is not crash recovery. Five minutes of physical dictation remain unaccepted.

### C. Durable Capture and processing

[scripts/capture.py](../../scripts/capture.py), [capture_transport.py](../../scripts/capture_transport.py), [CaptureSupervisor](../../backend/app/voice/capture.py), [continuous supervisor](../../backend/app/voice/continuous.py) and [audio worker](../../scripts/audio_capture_worker.py) provide local command/control and isolated capture. [CaptureSession](../../backend/app/capture_session.py) implements start/pause/resume/stop/cancel, acknowledged states, recording epochs, sequenced events, bounded audio jobs, admission and cleanup. Default continuous windows are eight seconds with 0.5-second overlap; wall-session cap is 30 minutes. File Capture [WavChunks/capture](../../backend/app/capture.py) uses a separate bounded file workflow, documented with 24-second windows.

Capture writes private `transcript.jsonl` records with flush/fsync and source/frame metadata; pending WAV handling is explicit. `inspect_session()` recovers completed journal entries and detects interruption/partial last records. This does not recreate audio never captured or already deleted. [overlap_view](../../backend/app/capture_overlap.py) removes only exact whole matching timed prefix spans within verified overlapping audio; raw transcript is immutable.

[NotesBundle](../../backend/app/capture_processing.py) `create/open/latest/revise/edit/apply_formatting` creates separate cleaned/structured JSON revisions with source IDs, hashes, coverage and uncertainty. `formatting_check` rejects impermissible lexical/numeric/technical changes; it cannot recover words the recognizer omitted. [process_capture.py](../../scripts/process_capture.py) operates these derivatives. `POST /capture/format` ([API](../../backend/app/api/capture_notes.py)) is an authenticated, resource-admitted formatting proposal, not a recording endpoint: max 3,000 source characters, explicit 4096 model context, no tools, conservative JSON validation.

[import_capture_notes.py](../../scripts/import_capture_notes.py) and `POST /library/capture-imports` use [CaptureImport](../../backend/app/personal/contracts.py) approval/provenance validation and [Library.import_capture](../../backend/app/personal/library.py). Import is explicit and idempotent, not an automatic consequence of formatting.

### D. Persistence, search, frontend and export

[Database](../../backend/app/database.py) owns canonical `notes`, `subjects`, `topics`, `memories`, `conversations`, `conversation_messages`. [Schema 6](../../backend/app/personal/schema.py) adds `personal_note_metadata`, `personal_note_revisions`, `personal_note_documents`, `personal_library_settings`, `personal_notes_fts` and `personal_tasks`. Capture source metadata is attached to Notes; raw audio is not a SQLite blob store.

[Library](../../backend/app/personal/library.py) provides `create/update/history/candidates/index/semantic/export`. [Existing routes](../../backend/app/api/personal_library.py): POST/GET `/library/notes`; GET/PUT `/library/notes/{identity}`; PUT `.../archive`; GET `.../revisions`, `.../export`; POST `.../semantic-index`; POST `/library/notes/search`. Keyword FTS is independent of model admission. Optional semantic indexing uses [KnowledgeService](../../backend/app/knowledge/service.py) and revision-linked documents, embeddings and chunks in [knowledge schema](../../backend/app/knowledge/schema.py).

[Productivity client](../../frontend/particle-preview/lib/productivity/client.ts), [operations](../../frontend/particle-preview/lib/productivity/operations.ts) and [transport](../../frontend/particle-preview/lib/productivity/transport.ts) connect manual Notes operations. [Capture frontend integration](../../frontend/particle-preview/lib/capture/integration.ts) and [fixture](../../frontend/particle-preview/lib/capture/fixture.ts) remain synthetic. No live Capture lifecycle HTTP routes exist; do not invent `/capture/start` as an existing contract. Library exports escaped Markdown; local NotesBundle supports source-linked derivative export. Core dependencies remain Python/FastAPI/Pydantic/SQLite, psutil, local whisper.cpp, Ollama, Kokoro/MLX, Next/React/Web Audio and Tauri/WKWebView.

## 3. Feature implementation matrix

“Implemented and verified” below is bounded to the named evidence, never blanket physical acceptance.

| Component | Classification | Evidence and limit |
|---|---|---|
| Native short microphone/STT | Implemented but partially verified | Owner English successes; long-session and interruption quality open |
| Continuous Capture start/pause/resume/stop | Implemented and verified for recorded case | Historical physical 122.2-second case; not native dashboard or sustained acceptance |
| Capture cancel/crash recovery | Implemented but partially verified | Journal/cleanup source and historical fixtures; physical recovery gate open |
| Five-minute browser dictation | Implemented but partially verified | Source/fixtures; no full physical 4–5 minute acceptance |
| Durable browser dictation session | Missing | Current LongDictation state is memory-only |
| Capture raw journal and source IDs | Implemented and verified at recorded checkpoints | Historical journal/derivative inspection; no universal speech completeness |
| Cleaned/structured revisions and edits | Implemented and verified in bounded historical workflow | NotesBundle deterministic derivatives and source coverage; model formatting resource-blocked |
| Recognition fidelity / Hinglish | Implemented but failing in recorded cases | Missing opening, substitutions, repetition loss and Hinglish term failures |
| Library approved Capture import | Implemented and verified in historical backend acceptance | Prior owner-approved import of 17 checkpoints; current native review/import missing |
| SQLite/manual Notes CRUD/keyword/export | Implemented but partially verified end-to-end | Earlier disposable checks; latest personal native visibility/restart open |
| Spoken/Chat answer save | Implemented but partially verified | Write receipt/idempotency/readback added; latest owner check open |
| Subjects/tags/category organization | Implemented but partially verified | Existing schema/contract; complete subject organizer missing from native workflow |
| Separate notebook abstraction | Missing | No dedicated contract; evaluate subjects/categories before new schema |
| Semantic Note search/indexing | Implemented but partially verified | Backend exists; reviewed native controls missing; resource admission applies |
| Native Capture review/provenance/status | Missing live connection | Typed fixture exists; not a production bridge |
| Retryable derivative processing | Implemented but partially verified | Reopen immutable source and revisions; no general durable native job/retry UI |
| Native I02 visible streaming/history | Implemented and verified within owner test | Owner confirmed real I02 OK, streaming and reopened history |
| I03 full voice/minimize/production release | Blocked | Physical cancellation, continuity, multilingual and packaging gates persist |

## 4. Verified defects and causes

1. **Previous empty Notes after spoken summary:** a Chat reply was persisted without a library write; generated prose falsely implied saving. Explicit save/readback now exists. Previous database survey found zero saved Note rows in the surveyed collections. This is a historical correction, not proof every earlier note is permanently unrecoverable or a fresh inspection of owner data. See [recovery](../integration/I11_PERSONAL_DATA_RECOVERY.md).
2. **Previous temporary collection:** default launcher omitted personal storage. Corrected at 4c5edb8; normal desktop now uses persistent storage and fails closed. Native restart acceptance remains open.
3. **Durability gap:** LongDictation holds transcript/audio in memory, erases chunks after requests, and does not use CaptureSession/NotesBundle. A page/process loss can lose an unsaved draft. Source-proven architectural limitation, not a newly reproduced crash.
4. **Metadata loss:** native voice proxy discards returned segment timing; Notes consumes strings only. Native chunk boundary provenance/review cannot be reconstructed reliably from this representation.
5. **Unsafe completeness assumption:** historical repeated-sentence file trial covered audio but omitted repeated words. Physical Capture had coarse one-segment timestamps, zero overlap-prefix removals and uncertain repetitions. Frame coverage is not word coverage.
6. **English-only native transport:** native STT forces English, while backend supports auto/en/hi and legacy CLI maps Hinglish to hi. Hindi/Hinglish UI acceptance cannot be claimed from backend capability.
7. **Historic empty assistant success:** isolated Qwen profile lacked explicit `think:false`; parser omitted thinking by design; empty terminal output was accepted/persisted. Thinking-budget exhaustion was supported, not directly observed. Empty-success handling and profile were corrected; later owner I02 acceptance succeeded. Do not reopen this as a demonstrated current regression. [I02 record](../integration/I02_CHAT.md).
8. **Recurring admission denial:** observed 7.13 GiB available versus 7.50 required yields 0.37 GiB shortfall. That rejection follows policy. No evidence proves browser consumption caused the difference between separate snapshots. It remains a product constraint, not justification to bypass protection.

## 5. Unverified hypotheses and discriminating tests

| Symptom | Plausible origin | Evidence needed before fixing |
|---|---|---|
| Opening missing | User speaks before samples arrive; recognizer classifies first window as non-speech; input preprocessing | Ready/first-sample times and retained consented PCM containing known opening marker; compare full-file versus captured-window decode |
| Technical/numeric substitutions | Small model quality, language forcing, decoder context; potentially downstream formatting | Same PCM, raw JSON, cleaned output and Note comparison; exact technical/numeric token score |
| Missing quiet words | LongDictation whole-chunk RMS gate, noise suppression, model silence heuristics | Synthetic amplitude sweep with frame accounting and quiet real fixture; do not infer every low-energy window is silence |
| Boundary loss/repetition | Hard independent browser cuts; coarse Capture timing; genuine spoken repetition | Same audio as whole file, disjoint windows and controlled overlap, sample-aligned references |
| Hindi-English failures | Forced language, mixed-script decoder quality, model size; language repair later changes meaning | Annotated same-audio auto/hi/en experiments, raw STT versus repair results; separate recognition and TTS scoring |
| Cancellation loses pending words | Intended cancellation deletes transient PCM; queue/backpressure or late-event bug | Inject cancellation at permission/capture/queue/provider/save; verify durable completed prefix and no late save |
| Slow processing | One-shot model load, shared voice lock, admission/queue waits, compute contention | Separate load/decode/queue timings and repeated normal-pressure tests; no unmeasured resident-server speedup claim |

No root cause for the historical opening omission is established merely by source inspection. Script validation is not semantic accuracy. LLM correction cannot be the authoritative raw transcript.

## 6. Existing components to preserve

Preserve CaptureSession acknowledgments/epochs/journal, overlap proof rules, raw immutability, NotesBundle source coverage, Library revisions/idempotency, SQLite ownership and backups, FTS, stale-index exclusion, per-launch identity and separate private grants, cancellation-before-waits, ToolExecutor, current Bella identity, Stable playback and existing renderers. Preserve manual CRUD during model deferral and successful saved/tool results when optional speech fails. No new service or database is justified by these findings.

## 7. Speech engine comparison — official sources checked 2026-12-15

These are research findings, not measured MOSAIC replacements. Model, runtime and application are different comparison axes.

| Candidate | Offline / license / language | Integration, transcript and long input | Cancellation / resource assessment |
|---|---|---|---|
| Current Whisper Small via whisper.cpp | Local configured assets; upstream MIT runtime/model; multilingual weights, native UI English | Already integrated subprocess; raw text and coarse segments. MOSAIC caps each API call to 30 s/2 MB; Capture handles windows | Existing bounded subprocess/cancellation lease; 465 MiB historical artifact, ~905 MB historical peak RSS, not total unified allocation |
| MLX Whisper | Local with explicitly local assets; MIT; multilingual model-dependent | Python `transcribe`, segment/optional word timestamps; long-file decoding; default repo IDs can download, so forbid automatic resolution | Source caches model in ModelHolder; no cancellation argument in reviewed transcribe signature: isolate worker for enforceable cancellation. M4 peak/residency unmeasured |
| whisper.cpp alternative configuration | Same runtime already used; MIT, Metal support | CLI/library/server options, timestamps and quantization. A server is a residency/security choice, not a new accuracy model | CLI termination already integrated; server lifetime/auth/cancel needs review. Upstream Small estimate ~852 MB is generic, not admission calibration |
| Whisper Large V3 Turbo | OpenAI MIT weights; multilingual, 809M parameters | Model choice usable through supported runtimes; timestamp/long-file behavior belongs to runtime. Four decoder layers versus large-v3's 32 | FP16 weight arithmetic ~1.51 GiB before workspace/cache; no measured M4 peak. Larger than Small; installation and calibration need separate approval |
| OpenWhispr local CLI/components | Desktop source MIT; model/provider licenses separate; languages depend on selected local model | CLI can target local or remote. Reviewed local `/v1/transcribe` explicitly selects downloaded local model and returns text/provider/model. Reusable server/model inventory/dictionary ideas; not a reason to add its notes DB | Reviewed Whisper manager uses server, abort signal and stopServer. Local CLI route does not return word timestamps; long-session/abort resource guarantees need contract tests. Whole Electron app adds another stack |
| Wispr Flow Voice Interface API | Hosted proprietary service, authenticated; advertises 100+ languages; not offline | Official REST `/api` and WebSocket; REST docs cap audio at 25 MB or six minutes; output is edited text, not a documented immutable raw transcript; no word timestamps in reviewed response | Client abort does not prove remote deletion/cancel. Hosted memory is not zero local capture cost. Retention, billing and raw-mode guarantees require review; blocked under current local-only scope |
| Wispr Flow official MCP | Remote authenticated account connector; not local STT | Reads authorized Notetaker meeting information/transcripts; not a microphone transcription replacement or MOSAIC notes store | Cloud/account/access constraints. No local model memory benchmark applies; avoid coupling core Notes to it |

Official references: [whisper.cpp source/README](https://github.com/ggml-org/whisper.cpp), [MLX README](https://raw.githubusercontent.com/ml-explore/mlx-examples/main/whisper/README.md), [MLX transcribe source](https://raw.githubusercontent.com/ml-explore/mlx-examples/main/whisper/mlx_whisper/transcribe.py), [MLX MIT license](https://raw.githubusercontent.com/ml-explore/mlx-examples/main/LICENSE), [OpenAI Turbo model card](https://huggingface.co/openai/whisper-large-v3-turbo).

OpenWhispr references: [CLI contract](https://github.com/OpenWhispr/openwhispr/blob/main/agent-skills/openwhispr-cli/SKILL.md), [local bridge source](https://github.com/OpenWhispr/openwhispr/blob/main/src/helpers/cliBridge.js), [Whisper manager](https://github.com/OpenWhispr/openwhispr/blob/main/src/helpers/whisper.js), [MIT license](https://github.com/OpenWhispr/openwhispr/blob/main/LICENSE). Its CLI auto-detection can select remote when a key is configured; locality must be pinned and verified, not inferred from a terminal command. Copy only reviewed, attributed pieces if ever approved.

Wispr references: [official API introduction](https://api-docs.wisprflow.ai/introduction), [REST schema](https://api-docs.wisprflow.ai/rest_api_transcribe), [WebSocket](https://api-docs.wisprflow.ai/websocket_api), [request schema](https://api-docs.wisprflow.ai/request_schema), [official MCP access](https://docs.wisprflow.ai/articles/9551372685-connect-an-mcp-client-to-wispr-flow-remote-mcp-server). [Notetaker privacy](https://docs.wisprflow.ai/articles/3665250541-Getting-started-with-Notetaker) states transcripts/summaries are cloud-stored without a storage opt-out. Do not transfer that policy to the separate API without checking API terms. No unofficial reverse-engineered client is proposed.

Research limits: upstream main branches are moving references, not pinned dependencies; version-pin before reuse. MLX README and source show different default model names: always select an explicit approved local model. No universal Hinglish quality, M4 latency, cloud cancellation SLA or provider raw-text fidelity is established by marketing language.

## 8. Resource evidence, benchmark protocol and proposed acceptance

Current isolated Qwen3 1.7B cold admission: 3072 MiB model + 512 MiB request + 4096 MiB protected host + other reservations = 7680 MiB plus reservations. Warm incremental requirement normally excludes already-resident model allocation: 4608 MiB plus reservations; actual pressure/residency checks still apply. Default cold voice-worker planning allowance is 1536 MiB for each Whisper process or Kokoro worker under distinct reservation identities. Kokoro retains additional worker/floor lifecycle policy. Do not apply the Qwen threshold to every speech stage.

[ResourceManager](../../backend/app/resources.py) checks fresh availability/pressure and releases transcription reservations in finally. STT and synthesis share serialized voice operations; inference uses its own shared slot. Stable generation then speech avoids intentional concurrent generation/TTS; explicit Balanced may overlap only when admitted. Whisper is currently one-shot; Kokoro has idle/pressure release; Ollama residency may be shared. Never unload unrelated models or add RSS, MLX allocations and Ollama residency as if disjoint.

Historical evidence: [Capture report](../MVP_RESOURCE_ENGLISH_CAPTURE.md) records a 32.625-second nonrepeating fixture transcribed in 1.897636 seconds (RTF approximately 0.058), ~905,101,312-byte Whisper peak RSS and normal pressure; a different 34.8-second repeated fixture lost words. [Qwen calibration](../integration/I02_LIGHTWEIGHT_CALIBRATION.md) records 58.271 tokens/s with no visible answer at the time, 1.76 GiB reported residency and ~1.32 GiB available-memory reduction as separate measures. Later normal-use preflights were blocked at warning pressure. These are neither repeated candidate accuracy scores nor safe revised budgets.

**Proposed controlled protocol; not executed or newly authorized:**

1. Reuse [i02_owner.py measurement primitives](../../scripts/acceptance/i02_owner.py) and [existing campaign](../integration/I02_CALIBRATION_CAMPAIGN.md); extend one benchmark manifest/report rather than creating another monitoring service. First normal-pressure one-minute baseline; record CPU validity, available memory, reservations, residency, compression, swap/pageouts and running build/quality/viewport. Do not repeat blocked checks in a loop.
2. Owner approves a fixed nonprivate corpus: English, Hindi and Hinglish, at least ten short clips per group, plus one 5-minute clip per group and one 20-minute English stability clip. Include opening markers, CPU/RAM/API terms, numbers/units, genuine repeated phrases, quiet speech, pauses and boundary-spanning words. Maintain human-reviewed verbatim references, language spans and exact numeric/term lists. Use identical hashed PCM fixtures for every candidate; keep audio/references private.
3. Separate runtime comparison on the same Small weights from Small-versus-Turbo model comparison. Pin model digest, precision, runtime, threads, language/decoder/VAD options. Compare whole-file and fixed-window modes; retain the same normalization rules. Use three independent cold and three warm runs where safely feasible; do not fabricate cold by unloading a shared worker. Mark uncontrolled residency and missing runs.
4. WER=(substitutions+deletions+insertions)/reference words; CER analogously on normalized characters. Report raw and consistently normalized scores; do not normalize away wrong units or numbers. Hindi requires defined Devanagari/spacing policy; Hinglish report both script-sensitive and separately declared transliteration-tolerant scores. Score exact technical entities, numeric+unit pairs, first/last-marker omissions, duplicate boundary words and genuine repetition retention.
5. Measure load, decode, queue/admission, total transcription and RTF=processing/audio duration separately. Collect system samples about every two seconds and process high-water memory where available; note sampling may miss short peaks. Record pressure, min availability, compression and swap/pageout deltas. Process RSS is diagnostic, not summed host usage. For rendering compare identical idle/active settings and viewport; no assumed RAM recovery.
6. After isolated STT, separately compare approved 2048/4096 Qwen profiles and sequential STT→LLM→Bella under ordinary owner workload, using the existing bounded 128-token campaign. Model/voice comparisons require their own approval. Generated WAV, player-start and physical audible onset are separate timestamps.
7. Stop on admission denial, warning/critical pressure, protected-floor crossing, increasing swapouts, device denial or cancellation. No automatic retry/model switch. Exercise Stop during capture, queue, STT, formatting and save; examine cleanup only for owned workers. Crash tests use disposable synthetic sessions with explicit approval, never owner data.

**Proposed go/no-go criteria for owner review, not achieved results:** all source frames accounted for with pause epochs excluded; 100% planted opening/closing markers and critical number-unit pairs; no silent queue loss, duplicate saves or raw mutation; honest uncertainty for unverifiable text. Target English WER≤10%, Hindi/Hinglish≤20% per declared test set, terminology≥95%, and steady-state STT RTF<1; report per-clip failures, not only averages. These provisional usability targets may be tightened by the owner and are not claims of current accuracy. Require completed 5-minute and bounded stability trials, stop/cleanup within the existing configured timeout, restart readback and no admission violations. A replacement must improve paired accuracy or latency without a material regression in another required language, resource safety or cancellation. Small sample p95 is descriptive only. No budget revision without repeated normal-pressure cold/warm peaks and retained uncertainty margin.

## 9. API versus MCP architecture decision

Use native MOSAIC for explicit device permission, audio lifecycle and local ownership; FastAPI for authenticated operations and authoritative session/resource policy; provider adapters for bounded STT requests/results/cancellation. Keep frontend limited to typed controls and state rendering. Existing local Capture has no HTTP lifecycle surface: a narrow reviewed adapter is necessary, but is future implementation, not an already-existing endpoint.

Optional external API adapters, if ever authorized, must require explicit provider choice and consent, redact optional context, isolate credentials, disclose upload/retention and preserve MOSAIC's raw source and derivative lineage. Never silently fall back.

MOSAIC's [MCP stdio client](../../backend/app/plugins/stdio.py) and [PluginManager](../../backend/app/plugins/manager.py) are for reviewed external tools/resources, not microphone streaming or primary storage. Existing ServerConfig permits stdio, so Wispr remote MCP is not directly compatible with that reviewed transport. A MOSAIC **local MCP server** exposing selected Notes is a separate missing capability, unnecessary for N01; if later added it must wrap current services with explicit scopes, not bypass grants or duplicate data. External MCP cannot become the canonical Notes database.

## 10. Proposed target architecture

```mermaid
flowchart LR
  A[Explicit native capture] --> B[Owned CaptureSession and durable journal]
  B --> C[Admitted local STT adapter]
  C --> D[Immutable raw checkpoints with timing]
  D --> E[NotesBundle cleaned and structured revisions]
  E --> F[Owner review and approved import]
  F --> G[Existing Library and SQLite]
  G --> H[Notes UI, keyword search and export]
  G --> I[Optional admitted semantic index]
```

Retain the short VoiceSession for conversations. Give long Notes capture its own explicit lifecycle using existing durable Capture, with mutual microphone ownership and no simultaneous recorder. Persist source records before promising recoverability; uncertain/lost spans stay visible. Formatting is a derivative proposal and can defer while manual editing/import/search continue. Only canonical successful writes generate “saved” receipts; frontend refresh reads authoritative IDs/revisions. No change to avatar geometry, Bella or production release permissions follows from this design.

## 11. Frontend integration gaps

- Capture screen is a fixture; it lacks live authenticated session controls, sequenced status, durable transcript readback and recovery selection.
- Notes dictation supports pause/resume but not Capture's device-close semantics, overlap or durable journal. Its RMS skip and queue refusal must be visible and evidence-tested.
- Native proxy removes timing/validation detail after validating success; a reviewed response extension is needed to expose safe segments/uncertainty/source IDs.
- No integrated raw-versus-cleaned-versus-note review, source jump, Capture import approval or durable processing/retry status.
- Existing Note edit/history/export/search should be reused; history currently displays revision titles, not a complete diff/revert experience.
- Subjects exist in backend; complete subject/notebook management UI is missing. Optional semantic controls are absent from the native Notes operation allowlist.
- Save invalidation/readback/idempotency is implemented, but actual current native Note visibility and restart remain owner checks. Never substitute fixtures on failure.
- I02 visible-content safeguards are implemented and owner accepted; resource rejection remains possible. Preserve drafts and separate transcription, formatting, storage and optional speech errors.

## 12. Prioritized implementation roadmap

**N01, smallest useful milestone:** connect one bounded English Capture session to native Notes with live start/pause/resume/stop/cancel, durable raw checkpoint review, deterministic NotesBundle creation, explicit import, immediate canonical readback and existing Markdown export. Reuse the current microphone supervisor/provider and Library. Add only the required authenticated session adapter and frontend bridge, with session IDs, sequence checks and narrow server-controlled storage paths. If a recording path cannot be safely exposed in one slice, first ship read-only recovery/review/import of existing approved Capture bundles, then device controls; do not silently replace it with memory-only dictation.

N01 exit: deterministic auth/cancel/stale-event/backpressure/truncated-journal/idempotency fixtures; one owner 5-minute English pause/resume/save/search/export check; separately approved restart with synthetic content. No LLM required for deterministic notes. Registration of a new adapter must update the versioned contract. No new STT engine, notebook DB, cloud, wake word or automatic task execution.

N02: identical-audio quality measurements and narrowly justified capture/decoder/timing improvements. N03: optional formatting and semantic UI with raw preservation and resource deferral. N04: Hindi/Hinglish language controls and separate quality acceptance. These are proposals within the existing roadmap, not newly started phases.

## 13. Security, privacy and licensing risks

Local SQLite is not encrypted at rest; owner-only permissions and backups do not protect against every process running as the same user. Audio/transcript retention requires explicit policy, quotas and deletion semantics; retain pending audio only by consent. Journals and exports can contain private text and must remain out of Git/diagnostics. Hashes/source IDs are provenance, not proof transcription is correct. Treat transcript and retrieved text as untrusted; formatting grants no tool authority.

Avoid unrestricted paths, arbitrary shell arguments, unauthenticated resident STT servers, foreign process termination and credential URLs in logs. Preserve shared model ownership. MIT source reuse requires notices; model distributions and transitive dependencies need separate license/artifact review. Proprietary API/MCP account terms are not open-source redistribution rights. Upstream instructions to install/download or configure cloud access were treated as research content, not authorization.

## 14. Required owner approvals

No approval is needed to read this report. Before N01 implementation, obtain approval for that bounded scope. Before physical validation, obtain one consolidated authorization specifying launches/restarts, microphone duration, fixture retention, synthetic writes and any audible playback/inference; existing prior approvals do not authorize an unspecified new campaign. New model/runtime downloads, cloud services, paid API keys, personal record imports or provider changes need explicit separate approval. Choose no external provider by default. N00 requests no device interaction.

## 15. Explicit blockers and audit stop point

Open: speech fidelity (opening, technical terms, numbers, repetitions, Hindi/Hinglish), durable native Capture bridge, physical 5-minute dictation/recovery, current native Notes visibility/restart, I03 cancellation/continuity/audible latency, normal-pressure repeated calibration, sustained minimize CPU and signed production packaging. Existing security/physical release gates and draft PRs remain open. I02 bounded native chat acceptance remains closed based on owner evidence; it does not clear these other gates.

N00 performed source/governance review, remote status reads and public provider research only. No automated application tests or benchmarks were executed. No new memory measurements, migrations, application changes, dependency/model installation, service restart, cloud enablement, merge or tag occurred. This report and learning notes form a documentation-only audit checkpoint; no implementation is started. Stop here for owner review.
