# Phase 10.7 remediation record

## Phase 10.8 live follow-up

The owner restarted the disposable backend into `64275f5`. PID 30143,
database binding and source/startup provenance were checked. The strict runner
returned 55 PASS, 0 FAIL, 5 REVIEW, 1 SKIP; separate exact-table backup/restore,
live rejection, Markdown speech, populated RAG, guest privacy and keyword
contention checks passed. A transient post-disconnect 429 resolved without
restart. See [the full follow-up](PHASE_10_8_LIVE_VERIFICATION.md) for all 13
finding statuses, evidence limits and owner gates. Historical pending-process
statements below describe the state at Phase 10.7 publication.

Status: in progress on `audit/pre-phase-11-system-security` from `717f6e6`.
Phase 11 remains NO-GO. This report distinguishes deterministic code checks from
live owner acceptance. The running port 8001 backend may still contain older code.
Package A commit: `43f611c`. Package B commit: `706580c`.
Package C investigation commit: `d5ac302`.
Package D commit: `bdca32e`.
Package E commit: `85e0371`.

## Finding checklist

| Finding | Package | Source and test target | Status |
|---|---|---|---|
| UAT-01 combined identity | D | `app.core.identity.identity_intent`; identity tests | IMPLEMENTED |
| UAT-02 selected language | C | `app.voice.language.resolve_language`; language tests | OWNER_ACCEPTANCE_PENDING |
| UAT-03 guest privacy/busy | A | `app.api.guest.chat`, streaming lifecycle; guest privacy replay | OWNER_ACCEPTANCE_PENDING |
| UAT-04 voice latency | E | voice pipeline and controlled timing | OWNER_ACCEPTANCE_PENDING |
| UAT-05 requested brevity | E | prompts and response tests | IMPLEMENTED |
| UAT-06 Hinglish transcript | C | Whisper.cpp and preview tests | OPEN |
| UAT-07 Hindi transcript | C | Whisper.cpp and preview tests | OPEN |
| UAT-08 audible Hindi distortion | B | Kokoro, PCM, playback and owner listening | OWNER_ACCEPTANCE_PENDING |
| UAT-09 Markdown spoken | B | `app.voice.text.normalize_speech`; text fixtures | IMPLEMENTED |
| UAT-10 cancellation status | A/B | `app.api.voice`, neural pipeline; cancellation tests | OPEN |
| UAT-11 repeat approval | A | `app.api.intelligence.stream_chat`; rejection regression | IMPLEMENTED |
| UAT-12 citation variants | D | `app.knowledge.rag.Evidence`; citation tests | IMPLEMENTED |
| UAT-13 keyword lock | A | `Projects.search`, knowledge route; locked-search tests | IMPLEMENTED |
| OBS-01 stale CLI connection | A | stream sender, lock and upstream closure; owner recovery | OWNER_ACCEPTANCE_PENDING |
| OBS-02 project contention | A | keyword retrieval during held model lock | IMPLEMENTED |

`IMPLEMENTED` means source changed and a deterministic regression passed. It is
not a release or owner acceptance decision. Package commit hashes above are
implementation checkpoints, not completion tags.

## Package A implementation and evidence

**Confirmed source cause for UAT-13:** `Projects.search` and the standalone
knowledge search route acquired the shared model lock for SQLite-only keyword
search. Both now bypass that lock for keyword mode. Semantic and hybrid search
still acquire it. `test_keyword_search_uses_ready_index_while_model_lock_is_held`
and `test_keyword_search_does_not_wait_for_model_lock` verify isolated ready
results while another task owns the lock. Existing scope, revoked-root and
index publication tests are included in the focused suite.

**Confirmed control-flow cause for UAT-11:** after a rejected approval, the
streaming orchestration could continue to another model iteration. The new
terminal denial path emits a failure notice and ends that turn. The regression
checks one approval request, no completed plugin action and no repeat tool
iteration. A new explicit turn remains eligible for a fresh approval.

**Lifecycle investigation:** Starlette's current `StreamingResponse` sender
does not explicitly close an async response iterator when an ASGI send is
interrupted. The new `ClosingStreamingResponse` closes its producer on send
cancellation or deadline, allowing the upstream Ollama stream and inference
lock to unwind. The stream and synchronous chat also use a bounded 15-second
maximum inference-lock wait. The sender uses the configured orchestration
limit as an end-to-end delivery deadline. Deterministic tests cover stalled
send cleanup, bounded wait without releasing the other task's lock, manual
iterator closure, and approval-wait cancellation with grant revocation.

**Historical observation, not proven root cause:** owner termination of CLI
PID 10133 freed guest inference without a backend restart. These tests expose
and close a plausible stalled-send cleanup gap. They do not prove it caused
that particular CLI connection. No forced lock release or uncertain tool
replay was added.

Current focused regression: **169 passed, 1 opt-in skip** across backend,
projects, knowledge, plugins and tools. Compilation and `git diff --check`
passed. No live new-code test or physical owner check is claimed. Guest
synthetic private-note challenge previously passed on the old disposable
backend, and must be repeated after a supervised restart into this code.

## Remaining evidence and constraints

- Re-run guest private-canary, owner stream disconnect, CLI SIGTERM/Ctrl+C and
  actual stalled-consumer behavior on a supervised disposable backend running
  this revision. Distinguish legitimate long inference from abandoned streams.
- Verify Project 1 and Project 2 searches, semantic/hybrid coordination,
  concurrent index publication and revoked-root denial on that process.
- Complete Packages B through E and full regression before any readiness
  decision. Physical Hindi listening and owner cancellation/status checks
  remain mandatory. No merge or milestone tag is authorized by this record.

## Package B implementation and evidence

**UAT-09 source cause:** a streaming sentence could be released before its
matching closing Markdown emphasis marker arrived. The complete-pair pattern
then left `**` at a sentence edge. `normalize_speech` now removes only
orphaned emphasis markers at word or sentence boundaries, while retaining
operators and identifier underscores. The display answer is unchanged.
Synthetic English, Hindi and mixed-script fixtures cover bold, italic,
headings, lists, links, inline code, fenced code and streamed chunks.

**UAT-08 software investigation:** the worker produces 16-bit mono PCM and
expects 24 kHz. It now rejects nonfinite samples and an unexpected rate in
any generated part before encoding. It reports a numeric clipped-sample
count. This detects two possible waveform faults; it does not prove the
historical static was caused by either. `PlaybackLease` and `AudioDevice`
already use one device stream and report driver underruns. No filter, silence
insertion or playback policy change was made.

The existing cached-model integration passed offline. A separate single-run
synthetic sample measurement after warmup gave English 1.950 s generated
audio, 0.133 s synthesis, 24 kHz, RMS 0.0470, 0 clipped samples; Hindi
2.925 s generated audio, 0.176 s synthesis, 24 kHz, RMS 0.1099, 0 clipped
samples. These are **generated-waveform** measurements, not speaker output or
physical audible timing. Focused voice regression: 109 passed, 1 opt-in
skip. Physical Hindi listening and a playback-underrun capture are still
required before UAT-08 can be verified. The intermittent static root cause
remains unknown.

## Package C investigation and evidence

**UAT-02:** the existing CLI retains `/language` on its `VoiceSession` until
the owner changes it, and maps Hinglish to Whisper's Hindi hint. The API passes
the selected hint as `whisper-cli -l`. A new regression checks an explicit
Hindi turn after English text and auto-mode switching Hindi to English in the
same conversation. The current turn's voice instruction wins over older
history in this deterministic test. Manual multilingual dialogue still needs
owner acceptance.

**UAT-06 and UAT-07, measured limitation:** the installed multilingual Small
model was compared on two synthetic Kokoro sentences converted from 24 to
16 kHz with macOS `afconvert`. The Hindi sentence produced the same imperfect
Devanagari transcript with `-l auto` and `-l hi` (machine-learning spelling
was wrong). The mixed Hindi/English sentence produced a Devanagari transcript
that lost English technical vocabulary with both hints. A generic initial
prompt improved one spelling but did not restore the English terms; beam size
8 also failed to restore them. These are single synthetic samples, not human
microphone accuracy estimates. No decoding change is justified by this
evidence. Transcript preview and explicit rejection remain the safe owner
path; the model can produce a valid script with inaccurate meaning. Neither
UAT-06 nor UAT-07 is closed.

## Package D implementation and evidence

**UAT-01 confirmed cause:** `identity_intent` used full-question patterns for
single identity or creator requests, so the combined public question missed
deterministic routing. It now recognizes the observed combined forms in
either order. `identity_answer` returns the protected MOSAIC name and public
creator. Tests cover text, stream and voice, plus a RAG-enabled turn with an
untrusted model response that must not be consulted. Existing model-attribution,
private-creator refusal and identity-override tests remain in the focused
regression.

**UAT-12 confirmed cause:** `Evidence.validate`, `cited` and `spoken` only
recognized ASCII `[K#]`. They now normalize the observed `【K#】` and explicit
fullwidth `［K#］` forms to `[K#]`, then validate against retrieved source
labels. Tests cover an invalid K999 ID, a source PDF page, model-reference
metadata, text/stream/voice and citation text split across model chunks.
Validation proves that a cited ID was supplied; it does not prove that the
model's factual claim follows from that source. Speech omits citation labels.
Focused identity/knowledge regression: **149 passed, 1 opt-in skip**.

**Harness H-01:** the Unicode nonbreaking-hyphen mismatch was recorded in an
earlier manual assertion. The current repository's strict runner has no such
B-tree answer-text assertion to repair. The owner must normalize hyphen
variants in that manual comparison. H-02 unique synthetic replacement has
existing regression coverage; no application code changed for either harness
issue.

## Package E response quality and performance investigation

**UAT-05:** the base prompt asked for step-by-step explanation even when the
owner requested a brief answer. It now explicitly follows the requested
length while preserving uncertainty and action outcomes. A deterministic
prompt regression verifies both clauses. The model's real response length
must be checked after supervised restart; a prompt is guidance, not a
guarantee. No hard truncation was added.

**UAT-04:** Stable playback remains the safe default and waits for complete
answer generation. Fast and Balanced remain optional pending owner audio
checks. `scripts.voice` already separates transcript time, first answer
token, first safe segment, generated audio and device stream start. The
historical 9.272558 s guest arithmetic and owner-reported voice onset above
10 s warm/40 s cold are not comparable before-and-after samples. No new
LLM loading or physical onset benchmark was run against this code. The two
Package B synthesis samples showed short generated-audio times but did not
measure model first-token delay or speaker onset. No latency gain is claimed.

## Combined automated gate after Package E

At the Package E head, the full deterministic suite passed **465 tests** with
**2 opt-in skips**. Both cached-model integrations passed separately. Backend
and neural-worker compilation, `git diff --check` and backend `pip check`
passed. These checks do not verify the old port 8001 process is running the
new code. The strict acceptance runner was not repeated against that old
process; its latest verified baseline remains 55 PASS, 0 FAIL, 5 REVIEW,
1 SKIP, 0 BLOCKED. Supervised restart and new-code live acceptance are still
required. Phase 11 remains NO-GO.
