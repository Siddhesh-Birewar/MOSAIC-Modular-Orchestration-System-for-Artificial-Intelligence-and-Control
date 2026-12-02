# Phase 10.7 remediation record

Status: in progress on `audit/pre-phase-11-system-security` from `717f6e6`.
Phase 11 remains NO-GO. This report distinguishes deterministic code checks from
live owner acceptance. The running port 8001 backend may still contain older code.

## Finding checklist

| Finding | Package | Source and test target | Status |
|---|---|---|---|
| UAT-01 combined identity | D | `app.core.identity.identity_intent`; identity tests | OPEN |
| UAT-02 selected language | C | `app.voice.language.resolve_language`; language tests | OPEN |
| UAT-03 guest privacy/busy | A | `app.api.guest.chat`, streaming lifecycle; guest privacy replay | OWNER_ACCEPTANCE_PENDING |
| UAT-04 voice latency | E | voice pipeline and controlled timing | OPEN |
| UAT-05 requested brevity | E | prompts and response tests | OPEN |
| UAT-06 Hinglish transcript | C | Whisper.cpp and preview tests | OPEN |
| UAT-07 Hindi transcript | C | Whisper.cpp and preview tests | OPEN |
| UAT-08 audible Hindi distortion | B | Kokoro, PCM, playback and owner listening | OWNER_ACCEPTANCE_PENDING |
| UAT-09 Markdown spoken | B | `app.voice.text.normalize_speech`; text fixtures | IMPLEMENTED |
| UAT-10 cancellation status | A/B | `app.api.voice`, neural pipeline; cancellation tests | OPEN |
| UAT-11 repeat approval | A | `app.api.intelligence.stream_chat`; rejection regression | IMPLEMENTED |
| UAT-12 citation variants | D | `app.knowledge.rag.Evidence`; citation tests | OPEN |
| UAT-13 keyword lock | A | `Projects.search`, knowledge route; locked-search tests | IMPLEMENTED |
| OBS-01 stale CLI connection | A | stream sender, lock and upstream closure; owner recovery | OWNER_ACCEPTANCE_PENDING |
| OBS-02 project contention | A | keyword retrieval during held model lock | IMPLEMENTED |

`IMPLEMENTED` means source changed and a deterministic regression passed. It is
not a release or owner acceptance decision. Commit hashes are filled in after
each package commit.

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
