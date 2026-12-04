# Phase 10.7: targeted acceptance remediation

This guide describes **unreleased work in progress** from audit head
`717f6e6`. The released milestone remains v0.6.0. Historical owner findings,
current deterministic tests and pending physical checks have different evidence
levels. Use the [finding report](../../audit/PHASE_10_7_REMEDIATION_REPORT.md)
for exact acceptance status.

## 1. Problem

The combined acceptance run found 13 issues, including an owner stream that
blocked guest inference, keyword search waiting behind model inference,
repeated permission requests, multilingual recognition errors, speech static,
identity ambiguity and inconsistent citation brackets.

## 2. Why it matters

An assistant must release shared resources when a request ends, respect denied
actions, keep private context isolated and speak only text it can safely
render. A passing unit test cannot substitute for a person hearing the audio.

## 3. Prerequisites

Learn Python async generators, `asyncio.Lock`, cancellation, SSE, SQLite FTS,
PCM sample rates, Whisper language hints, Markdown, and RAG source labels.
The [learning roadmap](../LEARNING_ROADMAP.md) links earlier phase guides.

## 4. Technologies used

The work reuses Python, FastAPI/Starlette, `httpx`, Ollama, SQLite FTS,
Whisper.cpp Small, the cached Kokoro/MLX worker, pytest and macOS
`afconvert`. No dependency or model was added.

## 5. Why these were selected

These are the installed local components. Reusing them keeps owner data on
the Mac and lets tests compare behavior without changing model families.

## 6. Alternatives and trade-offs

A forced lock release could break another request, so the stream producer is
closed by its own sender. A larger Whisper beam and generic initial prompt
were tried on one synthetic mixed-language sample; neither restored English
technical terms. No decoding default was changed. Fast/Balanced playback
could reduce onset, but Stable remains default until owner audio acceptance.

## 7. Architecture and data flow

[CLI](../../../scripts/chat.py) sends authenticated turns to
[stream_chat](../../../backend/app/api/intelligence.py). Its SSE generator
acquires the shared inference lock, streams from
[OllamaClient](../../../backend/app/models/ollama_client.py), and yields
text or approved tool events. `ClosingStreamingResponse` closes the generator
if delivery stops. Keyword search uses SQLite through
[Projects.search](../../../backend/app/projects/service.py) or the
[knowledge route](../../../backend/app/api/knowledge.py) without the model
lock. Voice routes through
[WhisperCpp](../../../backend/app/voice/providers.py), sentence splitting,
Kokoro and the single-stream playback device.

## 8. Algorithms and mathematics

The queue wait uses a 15-second maximum and releases only a lock acquired by
that task. The response sender has a configured wall-clock deadline. PCM
conversion checks `isfinite`, clips samples outside [-1,1], counts them,
and encodes little-endian signed 16-bit samples at 24 kHz. RMS is the square
root of mean squared normalized PCM amplitude. Citation validation matches
only provided `K`-number labels; source-ID validity is not factual entailment.

## 9. Implementation chronology

Package A fixed stream cleanup, lock scope and denial handling in `43f611c`.
Package B fixed speech formatting and PCM validation in `706580c`. Package C
recorded language-routing tests and negative Whisper experiments in
`d5ac302`. Package D fixed identity and citation forms in `bdca32e`.
Package E clarified response-length guidance in `85e0371`. Later doc updates
and owner checks remain unreleased.

## 10. Important files and functions

Read `ClosingStreamingResponse.stream_response` and `_inference_slot` in
[intelligence.py](../../../backend/app/api/intelligence.py),
[normalize_speech](../../../backend/app/voice/text.py),
[pcm_block](../../../backend/app/voice/neural_worker.py),
[resolve_language](../../../backend/app/voice/language.py),
[identity_intent](../../../backend/app/core/identity.py) and
[Evidence.validate](../../../backend/app/knowledge/rag.py).

## 11. Component communication

The CLI exchanges HTTP and SSE with FastAPI. FastAPI exchanges local HTTP
with Ollama and private JSON lines with the Kokoro subprocess. SQL retrieves
keyword chunks. The model never grants filesystem, app or plugin authority.
The owner approves a tool through the existing single-use approval manager.

## 12. Commands and purpose

From the repository root, run
`backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q` for the
deterministic suite. Run `MOSAIC_TEST_NEURAL=1 MOSAIC_TEST_RAG=1
backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q -m
integration` for already cached local-model checks. `git diff --check`
checks whitespace. Do not run the strict live fixture against an old backend
revision. The supervised restart and fixture commands are in the
[owner checklist](../../audit/OWNER_FINAL_CHECKLIST.md).

## 13. Errors, causes and solutions

The combined identity question missed an exact intent pattern. A rejected
approval exited one loop but initially entered the next model iteration;
the regression exposed and corrected it. An incomplete streamed emphasis
pair left `**` for speech. The original long-lived CLI request and Hindi
static still have unconfirmed causes. See
[errors and solutions](../ERRORS_AND_SOLUTIONS.md).

## 14. Performance experiments

Two short warm Kokoro samples generated 1.950 and 2.925 seconds of audio in
0.133 and 0.176 seconds. Both were 24 kHz and had zero clipped samples.
One synthetic Whisper Small comparison failed to preserve English terms in
Hinglish under auto/hi hints, a generic prompt and a larger beam. These
are single-sample software measurements, not physical listening or a
statistical benchmark. See [benchmark history](../BENCHMARK_HISTORY.md).

## 15. Security

The stream closes its own upstream and lock; it never force-releases another
task's lock. Rejection ends the current action without replay. Guest chat
remains stateless and isolated. Speech diagnostics contain numeric values,
not transcripts or raw audio. RAG and memories remain untrusted context.

## 16. Testing method

Deterministic tests hold an independent inference lock, stall an ASGI sender,
cancel approval wait, split citation and Markdown markers across chunks,
and validate fake model samples. At Package E head, 465 tests passed with
two opt-in skips. Two cached integrations passed separately. The old port
8001 backend has not yet validated this code.

## 17. Git and milestones

The five package commits above are on `audit/pre-phase-11-system-security`
as work in progress. No merge or release tag was created. The latest released
tag remains v0.6.0. PR status is checked separately before publication.

## 18. Limits

Whisper Small lost English technical vocabulary in a synthetic mixed turn.
Physical Hindi static, acoustic playback continuity, actual first audible
onset, supervised process recovery and the original stale CLI cause remain
unverified. Prompt brevity guidance is not guaranteed model behavior.

## 19. Rebuilding exercises

In a scratch app, build an async generator holding a lock and a fake sender
that stops consuming. Add `aclose` in a `finally` block and prove the lock
is freed. Then build a tiny citation validator that accepts `[K1]` and
`【K1】` only when K1 is present in the supplied evidence. Use synthetic data.

## 20. Educational content ideas

Explain why a network sender must close its async producer, show the
difference between a generated WAV and heard sound, and compare Hindi
language hints without claiming one short test proves recognition accuracy.

## Phase 10.8 verification follow-up

**Current verification:** the owner restarted the disposable backend and the
new-code live checks were executed. See [the report](../../audit/PHASE_10_8_LIVE_VERIFICATION.md)
for process provenance, restored-table comparison, controlled contention,
negative fixture trials, warm timing samples and the 13 finding statuses.
The same architecture and technologies above apply; no application code changed.
The strict suite returned 55 PASS/0 FAIL/5 REVIEW/1 SKIP. Focused regression
passed 285 with one opt-in skip. Physical and consent gates still prevent
completion. Exercise: explain why a restored snapshot can match current data
without proving every field equals an unavailable pre-restart snapshot.
