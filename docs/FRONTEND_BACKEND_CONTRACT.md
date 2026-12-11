# Backend integration reference — contract 1.0.2

This describes the implemented backend, not a new API or a frontend implementation.
The v0 frontend and visual branches are independent and were not changed. Runtime
application version remains 0.6.0; contract 1.0.2 is a contract-artifact version, not a
release. PR #10/#11 remain draft and Phase 11 NO-GO.

## Generated references and their limits

- [OpenAPI snapshot](contracts/openapi.v1.json): all **99 paths / 132 operations**,
  actual request/query schemas, declared response models and status codes.
- [Interface inventory](contracts/interface.v1.json): each operation's source
  function/line and dependency-derived owner/guest/public classification; literal
  response/event field inventories; actual VoiceEvent/CaptureEvent JSON schemas;
  diagnostic categories and source hashes.
- [Personal library/task contract](PERSONAL_KNOWLEDGE_PRODUCTIVITY.md): detailed
  approval, revision, import and search semantics.

Generate from the MVP repository root with the existing Python environment:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/export_frontend_contract.py
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/export_frontend_contract.py --check
```

Generation does not enter application lifespan, open a DB, start workers, request
inference or inspect private fixtures. Snapshots contain definitions, not runtime
settings/tokens/data. Source hashes detect drift; source line links describe this
snapshot and can move. Regenerate after definition changes; review semantic changes
before incrementing the contract version.

**Important gaps in native OpenAPI:** many handlers return untyped dictionaries;
the response schema can be `{}`. Request streams and StreamingResponse are not
accurately described as binary/SSE: `/chat/stream` currently advertises JSON, and
`/voice/transcribe` has no generated binary request body. Default 422 documentation
also differs from the sanitized runtime error handler. Do not generate a client
that blindly assumes all responses are JSON or all bodies are declared models.
Use the wire rules below. Literal AST key inventories are source navigation aids,
not complete response schemas or a promise that dynamic keys are always present.
No new response validators or competing runtime definitions were added.

## Transport, authentication and permissions

All requests must reach a loopback listener with exactly one valid local Host
(`localhost`, `127.0.0.1`, `[::1]`, optional port). A browser Origin must exactly
match the backend's scheme/Host. Cross-origin requests receive 403; no permissive
CORS policy or desktop IPC bridge is implemented. A hosted v0 preview cannot
currently call this backend directly. Packaging/same-origin routing or a narrow,
authenticated desktop bridge is future integration work, requiring security review;
this milestone does not add or authorize one.

Use exactly one `Authorization: Bearer <owner-token>` header on owner routes.
Missing/incorrect credentials return 401; a disabled capability returns 503.
The guest token is distinct and only authorizes `POST /guest/chat`, which is
stateless with no private memory, history, RAG, projects or tools. Owner tokens do
not replace guest credentials. Do not embed either token in frontend source,
public build variables, URLs, prompts, logs, analytics or committed configuration.
Future desktop credential provisioning/storage is not implemented here.

Dependency-derived public routes: `GET /health`, `/health/ollama`, `/models`,
`/models/running`, `/models/{model_name}/availability`, `/tools`. They remain
loopback-bound; discovery is not execution authority. FastAPI's `/openapi.json`,
`/docs`, `/docs/oauth2-redirect`, `/redoc` are generated documentation surfaces,
not additional application capabilities. Other operations in the inventory require
owner auth; permissions/capability configuration still apply after authentication.

Filesystem access requires explicit narrow allowed roots. Native launches/Music
and sensitive plugins require existing tool validation/approval; a general owner
token never grants identity administration. No conversational identity-edit API
exists. Tools go through ToolExecutor, not client-generated shell commands.

JSON bodies are limited to 256 KiB; automation POST/PUT has a further 16 KiB limit.
Knowledge octet-stream uploads allow 10,000,000 bytes; WAV is limited to the existing
2 MB ceiling and decoder validation. Do not log raw error/response bodies containing
personal information. Library/private errors and exports use no-store where
implemented; chat SSE uses no-cache. Do not assume every legacy response has a
uniform cache header.

## Route groups and concrete request contracts

The generated inventory is the exhaustive method/path list; OpenAPI `$ref` schemas
contain actual field bounds/defaults and required fields. Main families:

- Conversations: `POST /conversations`, `GET /conversations`,
  `GET/DELETE /conversations/{conversation_id}`, `POST .../reset`, `PATCH ...`.
  Create takes optional `model`; patch takes required `model`. Reset clears messages and preserves
  the conversation ID; use the returned state. Model selection is explicit.
- Chat: `POST /chat` and `POST /chat/stream` share `ChatRequest`. Required `message`;
  optional `conversation_id`, `model`, `reasoning`, RAG/project and voice controls.
  Explicit `rag`/`project_context` defaults false. Reasoning modes are capability-
  validated; unsupported settings are rejected, not silently changed.
- Tools: `GET /tools`, `POST /tools/invoke` (`tool_id`, structured `arguments`,
  `conversation_id`, optional `approval_id`), `GET /approvals`,
  `POST /approvals/{approval_id}/decision` (`approved`), `/permissions`, `/audit`.
  New requests need fresh approvals where required. Do not preapprove or replay.
- Personal data: existing `/notes`, `/memories`, `/learning/subjects` and topics;
  richer `/library/notes` and `/productivity/tasks` reuse their persistent store.
  Do not create a separate frontend memory/database authority.
- Knowledge/projects/plugins/automation: `/knowledge/*`, `/projects/*`, `/plugins/*`,
  `/automations/*`; exact operation schemas are in the generated reference. Scope,
  allowlists, project isolation, disabled-by-default definitions and fresh action
  approvals remain enforced. A successful API response is not proof of human
  approval or a real physical side effect unless its status says so.
- Notifications: **`GET /notifications?unread=true|false`**, `PUT
  /notifications/{identity}/read` and `DELETE /notifications/{identity}`. There is
  no `/automations/inbox`, notification stream or native OS notification bridge.
- Resource status: owner-only `GET /resources`, through the registered status tool.
  No frontend route to change budgets or arbitrarily unload shared models is added.

For binary ingestion, `POST /knowledge/documents` uses
`Content-Type: application/octet-stream`, raw bytes and query `filename`,
`collection_id`, optional `ocr`; replacing uses `PUT /knowledge/documents/{document_id}`.
Do not send multipart/form-data. Existing path ingestion remains permission-checked.

## Response shapes for desktop workflows

These field descriptions follow runtime code. JSON object notation here describes
field types; it is not an additional server schema. Consult declared ChatResponse
and all request schemas in OpenAPI; tolerate optional/dynamic fields rather than
fabricating values.

**Conversation:** `id`, `model`, `created_at` strings; `messages` ordered objects
with `role` and `content`. List returns `{conversations: [...]}`. ChatResponse has
`conversation_id`, `model`, `response` strings, `metrics` object, `citations` and
`retrieved_sources` arrays, nullable `rag` and `automation_proposal` objects.
Metrics may contain null timings/token counts; do not display null as zero or as
physical audible latency.

**Library note:** `id`, `title`, `content`, `created_at`, `updated_at` strings;
nullable `category`, `subject_id`, `subject`; `tags: string[]`, `archived: boolean`,
`revision: integer`; nullable `capture` object; nullable `semantic_document_id`;
`semantic_state: ready | archived | unindexed_or_stale`. Creation/import additionally
returns `duplicate: boolean`. Lists return `{notes: [...]}`; history returns
`{revisions: [...]}` snapshots with `note_id`, revision, title/content/category,
subject_id/tags/archived/capture/created_at (not current computed semantic fields).
Keyword search returns `{mode: "keyword", results: [notes]}`; semantic/hybrid
returns knowledge result chunks with `note_id`/`note_revision` and
`unindexed_notes`. These are different result shapes; do not render a chunk as a
whole note. Export is `text/markdown` with attachment disposition, not JSON.

Capture provenance follows generated CaptureSource: session UUID, raw/source
references and SHA-256 digests, notes/cleaned revisions, checkpoint source IDs,
raw record sequence/frame bounds/text digest and `linguistic_completeness:
"unverified"`. References are owner-attested opaque identifiers, not clickable
filesystem/remote URLs or proof of complete recognition. Do not fetch arbitrary
raw_reference values.

**Personal task:** `id`, `title`, `description`, `origin: manual | ai_proposal`,
`state: proposed | open | completed | cancelled | rejected`, `priority: low | normal |
high`, `revision: integer`; nullable `note_id`, `note_revision`, `automation_id`;
ISO UTC `created_at`/`updated_at`, nullable `due_at`/`remind_at`/`approved_at`;
`reminder_enabled: boolean`, nullable `reminder_next_run`,
`reminder_state: scheduled | notification_recorded | needs_approval | inactive`.
Lists return `{tasks: [...]}`. Inputs require offset-aware ISO dates, not epoch
numbers or ambiguous naive local times. A due date does not schedule a reminder.

Library/task PUT is full replacement with current `revision`, not a patch;
retain optional fields you intend to preserve. Stale revision returns 409: refetch
and ask the owner to resolve rather than auto-overwriting. AI tasks remain proposals;
`POST .../approve` requires current revision and strict boolean `approved`.
Reminders require explicit approval even for manual tasks. Edits revoke prior
approval/schedule; complete/cancel disarm it. Generic automation enable/run/edit/
delete cannot bypass task approval; safe disable is allowed. No extracted task
text executes automatically. Subject deletion/note deletion retain existing FK
semantics; archive is not secure erasure.

**Notification:** `/notifications` returns `{notifications: [...]}` persisted inbox
records with id, automation_id, nullable run_id, title, message, severity, created
UTC timestamp and read boolean; fields are defined by Store.notifications in
[store.py](../backend/app/automation/store.py). This is local publication, not a
native banner, wake-from-sleep guarantee or proof the owner read it. Managed task
reminder status reports the current schedule revision, not older notices.

## Streaming chat and truthful action status

Use an authenticated POST with JSON body and incremental SSE parsing (for example,
fetch plus a streaming reader). Browser EventSource does not provide this POST/
Authorization request shape. Frames are `event: NAME\ndata: JSON\n\n`; network
chunks can split UTF-8, JSON and frame boundaries. Do not treat a network chunk as
one complete event. No replay cursor, SSE `id`, resumable turn or auto-reconnect
protocol is implemented.

- `start`: `conversation_id`, `model`, `turn_id`.
- `token`: `text`; append display text, never infer a tool completed from prose.
- `approval_required`: `approval_id`, `tool_id`, safe `arguments`,
  `expires_in_seconds`. Show a fresh explicit decision using the approvals API.
- `tool_failure`: `tool_id`, safe `category`. Do not announce success.
- `tool_outcome`: `tool_id`, `status`; `launch_requested` means a launch request
  was submitted, while `apple_event_returned_success` is Music Apple-event success.
  Neither proves the user heard playback or saw a particular window.
- `speech_segment`: ordered `sequence`, unique `segment_id`, `text`, `language`,
  `safety` (`tool_free` or `completed_orchestration`). Only these committed text
  segments are eligible for synthesis, not arbitrary token fragments. Deduplicate
  by ID, retain order and never replay actions on a speech/language repair.
- `voice_warning`: `category: response_language_mismatch`,
  `recovery: one_tool_free_rewrite`. This is bounded response-only repair, not a
  retry of tools or the user message.
- `done`: conversation/model, metrics, tool count; optional evidence metadata or
  `source`/`automation_proposal`. A local protected-policy answer may have empty
  metrics; proposal text is not an active schedule.
- `error`: `detail`, which can be a safe category or human-readable message.
  An SSE error can arrive after HTTP 200. EOF without `done` is not success.

ClosingStreamingResponse bounds total orchestration duration and closes its
producer on cancellation/disconnect/stalled send. A duration expiry may close the
stream without an error frame. Abort the transport, stop local capture/playback and
send the voice session cancellation when relevant; do not silently resubmit a turn
or tool action. Refetch conversation state to resolve interrupted-turn ambiguity.
Physical cancellation/recovery gates are still outstanding.

## Voice wire format and local states

`POST /voice/transcribe?language=auto|en|hi` takes raw PCM WAV
(`audio/wav` or `audio/x-wav`), mono 16 kHz PCM16 and at most 30 seconds per request.
Hinglish CLI recognition currently maps to `hi`; `hinglish` is not accepted by this
transcription query. Response: `text`, `language`, `requested_language`, `segments`
(start/end in seconds, plus text), `language_source`, `validation` (`accepted`, nullable
`category`, `scripts`) and `transcription_seconds`. Do not submit inaccurate or
script-rejected text as a confirmed user turn without owner review. Hindi/Hinglish
recognition/terminology and language quality remain open findings.

`POST /voice/synthesize` takes SpeechRequest JSON (text up to 1,000 characters,
provider, language, detected_language, voice, speed). Success is complete
`audio/wav`, not streamed waveform samples. Headers include `X-Synthesis-Seconds`,
`X-TTS-Provider`, `X-TTS-Fallback`, `X-Sample-Rate`, `X-Audio-Duration`.
`POST /voice/warmup` can load a worker; do not warm automatically under resource
pressure. `GET /voice/status`/`voices` describe configured capabilities/availability.
Status is not authorization to begin recording or evidence of heard audio.

Send a UUID `X-Voice-Session` on connected voice operations. `POST
/voice/cancel/{session_id}` cancels currently registered operations and records a
60-second cancellation tombstone; response is `{cancelled_requests: integer}`.
Registration now includes shared voice-lock waits for transcription, voice listing
and the default macOS synthesis path. Cancellation/disconnect removes queued work
before provider/admission entry; an active transcription releases its admission
lease and lock during cleanup. A successful cancel response counts cancellation
requests, not proof cleanup or hardware release already completed.

The CLI tags each utterance transcription and sends a best-effort matching cancel
when the HTTP call is interrupted. Its control request has a two-second timeout;
provider/inference timeouts and memory budgets are unchanged. It does not retry the
transcript or turn. The endpoint does not stop a desktop microphone/playback device
or replace aborting the chat stream. The client must own those local lifecycles
and wait for cleanup.

[VoiceSession](../scripts/voice.py) exposes local callbacks with `kind`,
`state: idle | listening | transcribing | thinking | speaking | cancelling | error`,
`elapsed_seconds`, nullable `segment_id`, `amplitude`, `playback_seconds` and
currently-null `phonemes`/`visemes`. Kinds include state/cancellation,
input_amplitude/capture_stopping, speech_start/speech_end, playback_started/ended,
segment_started/ended, playback_amplitude/underrun. The CLI keeps state `error` while an old transport thread or capture process is
still releasing, rather than announcing idle; a new voice turn is refused until
transport cleanup finishes. This is a Python callback, **not a backend event
endpoint**. Stable playback remains the default; Fast/Balanced
are existing optional modes, with physical quality gates retained. Software
playback start, device continuity and independently heard onset are different
measurements. Acoustic barge-in and phoneme/viseme alignment are unsupported.

## Capture session interface — local controller, not HTTP recording routes

[CaptureSession](../backend/app/capture_session.py) has start/pause/resume/stop/cancel,
snapshot(), events_after(cursor), wait() and a local event_sink. The CLI owns the
supervised microphone and uses authenticated chunk transcription. There are no
`/capture/start`, `/capture/stop`, recording-upload session or event-subscription
routes. `/capture/format` only returns a bounded review-required formatting proposal;
it does not start capture, save a library note or create tasks.

CaptureEvent fields are generated from the actual dataclass: `version` (currently
1), `session_id`, monotonic `sequence`, `kind`, `elapsed_seconds`, `data`. Kinds:
state, audio_progress, transcript_checkpoint, finished. State includes idle,
starting, recording, pausing, paused, resuming, stopping, draining, cancelling,
releasing, completed, cancelled and failed. Control requests return pending states;
worker acknowledgment confirms paused/recording. Do not show pause success solely
from a queued request. Terminal states are completed/cancelled/failed; unresolved
releasing must not permit another recording.

snapshot includes captured_frames, transcribed_through_frame, chunks,
pending_chunks, last_event_sequence, audio_coverage_complete,
linguistic_completeness and worker_reaped. events_after returns version/events and
history_truncated (in-memory history holds 256 events); a cursor gap requires a
fresh snapshot/private journal inspection, not fabricated replay. Frames use
16,000 samples/second. Full frame coverage never proves every word was recognized.
Raw transcripts/checkpoints remain immutable/private; source-linked cleaned notes
are separate revisions. Silence does not stop continuous Capture; explicit stop
and the 30-minute wall cap do. Untranscribed audio retention is explicit opt-in;
no source audio owned by the user is deleted by an export/import workflow.

## Errors, deferral and remaining integration gates

Runtime errors generally use `{detail: string}`; KnowledgeError adds a safe code
and sometimes document_id. Validation is HTTP 422 with `{detail: [{loc: ["body" |
"query" | "path" | "header"], type: string}]}`; it intentionally omits submitted
values/full locations. Do not depend on native OpenAPI's default ValidationError
message/input fields. Authorization 401/403, not-found 404, conflicts/cancellation
409, size 413, media 415, capacity/busy 429 or 503 and timeouts 504 are distinct;
voice disconnect can be 499. Never interpret every 503 as OOM or an Ollama bug.

Voice diagnostic failures include `diagnostic` and `X-Voice-Error-Category`:
memory_limit, worker_exit, timeout, invalid_ipc, synthesis_failure, audio_limit,
cancelled, queue_full, unavailable, restart_limit. Optional numeric exit/memory
fields are content-free; worker exit alone does not prove memory exhaustion.

Resource codes such as resource_memory_budget, resource_memory_pressure,
resource_cpu_busy, resource_storage_budget, resource_residency_budget and
resource_residency_unavailable mean defer/check status. Keep saved notes/tasks/raw
checkpoints and let the owner retry later; do not lower budgets, unload shared
models or continuously auto-retry. See actual codes in
[resources.py](../backend/app/resources.py) and
[error mappings](../backend/app/knowledge/errors.py). `/resources` returns host,
policy, residency, active_model_requests, reserved_bytes, counters and last_reason;
unknown measurements remain null/unknown, not zero. No automatic model selection
or dedicated-runtime configuration was enabled here.

Not implemented by this contract: desktop bridge/auth provisioning, cross-origin
hosted integration, frontend/avatar code, native reminders, background OS wake,
streamed WAV/phonemes, automatic approved task extraction, cloud sync or a public
server. Existing physical cancellation/recovery/native approval, playback timing,
multilingual and production security/packaging gates remain open. This document
makes integration reviewable without waiving them or repeating OCR/RAG audits.

## I02 optional text-only isolation (1.0.2)

`ChatRequest.text_only` is a strict boolean, default false. When true, chat/stream require enabled resource admission, reject voice/RAG/project/non-default reasoning, skip saved memories and automation proposals, and expose/execute no tools. Action requests receive the existing unperformed-action notice. The integration proxy requires this guard before live chat; older servers remain blocked. No backend path was added. See [I02 private authorization and owner test](integration/I02_CHAT.md).


### Additive native latency extension (2026-12-11)

Owner-only `GET /integration/session` returns per-app `instance_id`, revision 1, text-only/completed-response capabilities and configured admission enabled/exclusive flags. No model/status sampling occurs. Revalidate schema on identity/revision change; retain backend admission on execution. SSE `done.completed_response` is emitted after canonical persistence and must match visible streamed content. Optional UUID header `X-Mosaic-Note-Request` on `POST /library/notes` supplies a durable Note idempotency key: same key/content returns the same receipt, changed content conflicts. Authentication and private productivity scope still apply.


### Sentence/timing extension — session revision 2 (2026-12-11)

`GET /integration/session` now advertises revision 2 and `speech_segments:true`; instance/revision changes invalidate schema reuse. `ChatRequest.speech_segments` is a strict boolean permitted only for streaming isolated `text_only:true`, `voice_tools:false`, `voice_language:en` requests. `voice_mode`, RAG, project context and nondefault reasoning remain rejected by the text-only gate. Native `speech` is enumerated as Stable/Balanced; no caller-selected tool, path or model option is forwarded.

Speech SSE uses the existing `speech_segment` with contiguous `sequence`, matching `{turn_id}:{sequence}`, English language and tool-free/completed safety tags. Native parsing caps individual segments at 500 characters, total speech at 1000, and count at 64. Stable emits after generation/persistence; Balanced can emit released complete segments during generation. `queue` events report waiting/running and numeric wait_ms. Terminal numeric metrics are strictly projected to timing events; no reasoning, tool definitions, credentials or raw diagnostics pass through. `X-Mosaic-Request-ID` correlates the UUID turn with local voice timings and has no authorization meaning. Server-Timing reports compatibility preflight milliseconds; actual resource admission is still backend-side at dispatch. Cold admission/context diagnostics are optional and never inferred from throughput.


### Owner acceptance timing projection

Same-origin Next `GET/POST /api/voice/timing` uses the existing I02 private grant and desktop cookie boundary. POST accepts only `{mode:stable|balanced,event:{requestId:UUID,stage,durationMs,offsetMs,context?}}`; context is limited to cold:boolean and bounded contextTokens. Stage names are enumerated; numeric offsets/durations are finite, nonnegative and at most one hour. Unknown fields/content are rejected. GET returns version 1 with eight bounded request reports for the current owner scope; no model, database-record or tool operation is available. Reports live only for the app-owned frontend process.
