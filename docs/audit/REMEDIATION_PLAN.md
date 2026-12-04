# UAT remediation order

## Revised sequencing proposal — assess before implementation

The owner now prioritizes usable English MVP progress over finishing every
language-quality issue first. [Priority groups, scope and branch proposal](../ROADMAP.md#proposed-mvp-development-sequence--planning-only)
preserve all release gates. No remediation begins in this assessment. Relevant
P0 reliability/security/integrity checks precede affected-path integration; then
resources/English speed, Capture, notes/reminders/tasks, desktop/avatar, language
quality and final production acceptance. Independent WIP branches do not mark
Phase 11 GO or allow merging unfinished PR #10 to main.

Hinglish attempt 2 completed speaking/idle with released transports; final spoken
language is confirmed Hindi rather than Hinglish; acoustic quality remains unverified. Add P1 excessive speech (388 tokens,
93.375 s), repair latency (20.032484 s) and 4 device underruns. Investigate later
within bounded voice/resource work; no assumed cause from these counters. Reuse
completed English/scoped security/RAG/OCR/project/recovery checks, and run focused
checks for new changes or specific remaining evidence only. Model comparisons,
decoder/endpoint tuning and resource changes are not authorized by this record.

## Current physical voice findings — consolidation only

**Findings/proposed future checks, NOT implementation authorization.** Two owner
Hinglish attempts failed recognition; UAT-06 remains OPEN. Attempt 1 rejection
returned idle; attempt 2 accepted incorrect text and produced a lengthy,
predominantly Hindi answer plus a recovery warning. Its final correction, acoustic
quality and idle/transport release remain unverified. [Separate attempts and source trace](PHYSICAL_HINGLISH_ATTEMPTS.md).
Preserve original UAT-01–14/OBS-01–02, UAT-15/16 dispositions, UAT-07, Hindi
acoustics, OBS-03 and all remaining physical gates. English functional PASS stands.
No fixes begin until the owner authorizes consolidated remediation; resource
optimization stays deferred.

1. **Hinglish STT/terminology — UAT-06, UAT-07 related.** Inspect
   [VoiceSession.once](../../scripts/voice.py),
   [API transcribe](../../backend/app/api/voice.py) and
   [WhisperCpp.transcribe](../../backend/app/voice/providers.py).
   Confirmed: selected hinglish becomes hi for STT/-l hi, while the response
   selector stays hinglish. Hypothesis: that pinning may affect English acronym
   spelling/preservation. No causal comparison exists. Future authorized work
   should compare eligible modes/settings on approved matched/held-out speech,
   measure CPU/RAM and other technical vocabulary/numbers as well as word errors,
   and separate correct transcription, transliteration and ambiguity. Never leak
   reference answers into prompts, silently repair ambiguous user meaning, change
   defaults or download models to manufacture a PASS. Preserve preview rejection
   and explicit language/safety handling. Regression proposals: query/argv and
   selected-response propagation, rejected transcript never reaches chat, accepted
   inaccurate fixture still has failed accuracy provenance; physical recognition
   requires fresh owner evidence. Do not run these experiments during collection.
2. **Response-language consistency — UAT-02/terminology.** Inspect
   [voice_instruction, language_issue, resolve_language](../../backend/app/voice/language.py),
   [stream_chat.speech_events and done](../../backend/app/api/intelligence.py),
   [repair_response](../../backend/app/voice/response.py) and
   [MosaicCLI.send_message](../../scripts/chat.py).
   Existing script checks do not certify technical term retention or natural
   Hinglish composition. Source/pure predicates allow Hindi-only text and reject
   a Latin-only technical fixture unless contextual segment rules exempt it;
   the actual warning-triggering segment is unknown. Plan a bounded policy and
   outcome diagnostics that distinguish recovery entry, completion, failure/notice
   and interruption without exposing response contents. Preserve script safety,
   one tool-free rewrite, factual/action receipts, single stored turn, segment IDs
   and no repeated approvals/actions. Test technical headings/mixed segments,
   Hindi-only text, unsupported scripts, repair success/failure/budget/disconnect,
   term preservation and missing/delayed done. A warning alone must never count
   as successful repair or played audio; history contains original text and may
   differ from a response-only spoken repair. Acoustic compliance needs the owner.
3. **Concise voice responses — UAT-05 concern.** Inspect `_messages`/voice additions
   in [stream_chat](../../backend/app/api/intelligence.py),
   [voice_instruction](../../backend/app/voice/language.py),
   [OllamaClient.stream_chat](../../backend/app/models/ollama_client.py) and repair.
   Current prompt requests concise speech, but plain voice has no dedicated
   word/sentence budget in this path. Safety length bounds are not concision.
   Future proposals should bound ordinary spoken explanations while honoring
   explicit teaching/detail requests and preserving facts, language and truthful
   approval/outcome notices. Do not blindly truncate safety/receipt text. Propose
   paired short/default and requested-long fixtures, consistent rewrite budgets
   and owner assessment. The owner supplied no full answer or word count here;
   preserve the qualitative lengthy-response finding without inventing a metric.

Implementation/decoder/model/endpoint changes, service restarts and broad suites
are NOT part of this recording task. Collect existing final attempt-2 output/status
if available before starting another physical case; do not replay recognition
just to fill missing fields. PR #10 draft; Phase 11 NO-GO.

Phase 10.7 work is now underway. See the
[finding checklist and package evidence](PHASE_10_7_REMEDIATION_REPORT.md).
The historical plan below remains the source of proposed acceptance checks.

1. Close privacy and authorization evidence for UAT-03 and approval denial
   behavior for UAT-11 using synthetic records and fresh explicit requests.
2. Diagnose physical audio defects UAT-08–10 with owner listening and status
   captures, then rerun cancellation and playback regression tests.
3. Reproduce language and transcription UAT-02, UAT-06 and UAT-07 with short
   synthetic speech. Preserve preview rejection and selected language.
4. Check identity and citation UAT-01 and UAT-12 with exact source text and
   references. Keep the Unicode matcher issue H-01 in the test harness.
5. Reassess latency and response length UAT-04 and UAT-05 with cold and warm
   timings after reliability and security issues are understood.

For OBS-01 and OBS-02, first let the owner finish the active acceptance CLI
request and verify its connection closes normally. Retry guest inference and
each project index/search separately on an idle backend. If the lock remains
occupied, investigate `app.api.intelligence.stream_chat`,
`app.api.guest.chat`, `Projects.index`, `Projects.search` and request cancellation
before changing implementation. The normal backend stays untouched.

The latest check found the CLI connection still open. The next diagnostic step
is a normal CLI completion, followed by an idle guest turn and separate Project
1 search and Project 2 index/search. A persistent 429 without an active client
would move cancellation cleanup to the highest-priority investigation. The
strict report remains red until the owner can confirm this idle state and
mandatory tests run.

Every implementation change belongs in a later remediation task with focused
tests. The [Phase 11 gate](PHASE_11_READINESS.md) stays closed until owner
acceptance and critical findings are resolved.

## Consolidated implementation packages from final targeted acceptance

1. **Streaming ownership and cancellation.** Inspect
   `app.api.intelligence.stream_chat` and its nested `events`,
   `app.models.ollama_client.OllamaClient.stream_chat`, and
   `scripts.chat.MosaicCLI.send_message`. Define an end-to-end wall-clock
   deadline covering generation, delivery and approval waits. Ensure client
   disconnect or cancellation closes the Ollama stream and releases
   `inference_lock`. Preserve launch receipts and single-use approvals.
   Test a stalled SSE reader, normal CLI exit, SIGTERM, mid-generation
   cancellation, approval wait and a subsequent guest turn. OBS-01's exact
   stale-stream cause remains unconfirmed. Do not change the lock until a
   controlled reproduction identifies the held task.
2. **Keyword retrieval independence, UAT-13.** In
   `app.projects.service.Projects.search`, take `knowledge.model_lock` only for
   semantic and hybrid modes. Verify `KnowledgeService._search` keyword path
   remains SQL-only and preserves project authorization, ready revision and
   stale reporting. Test keyword latency while a separate inference holds the
   model lock, plus concurrent index publication and removed-root denial.
3. **Original UAT-01–12.** Keep the [source targets and reproduction checks](UAT_DEFECT_REGISTER.md)
   open. Address security and approval findings first,
   then physical voice defects, multilingual transcription, citations and
   response quality. Each change needs a focused regression and renewed owner
   acceptance where sound or OS consent is involved.
4. **Recovery gate.** Run the existing disposable restart and restore procedure
   under owner supervision. Verify retained project IDs, notes, collections,
   automation records and a single active backend lease. Keep any synthetic
   workflow disabled before restart. Record physical audio and actual macOS
   consent separately from software tests.
