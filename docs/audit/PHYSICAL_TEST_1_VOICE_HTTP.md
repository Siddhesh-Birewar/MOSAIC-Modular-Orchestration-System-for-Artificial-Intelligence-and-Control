# Physical Test 1 — voice HTTP rejection and terminal paste

2026-12-04; base `e2d2e368ca437789a1ca8898f545ee99934848e8`,
`audit/pre-phase-11-system-security`, draft PR #10. Phase 11 remains **NO-GO**.
Physical Test 1 is **FAIL after confirmed transcription**, not a playback PASS.
This is a targeted investigation, not another acceptance cycle or OCR change.

## Confirmed cause: UAT-15

The disposable backend rejects `POST /chat/stream` with **HTTP 422** and the
fixed detail `Selected reasoning mode is not advertised by the installed model`.
The safe CLI category is `reasoning_mode_unsupported`. It happens before the
SSE generator acquires inference resources or dispatches speech synthesis.

The installed GPT-OSS metadata identifies architecture `gpt-oss` and capabilities
`completion`, `tools`, `thinking`, but has no top-level `thinking` field.
`OllamaClient.thinking_levels` previously understood only `thinking.values`, so
it returned an empty list and rejected explicit `low` reasoning. This is a
MOSAIC metadata compatibility defect, not evidence of an Ollama inference bug.
The version-pinned [Ollama 0.24 ShowResponse](https://github.com/ollama/ollama/blob/v0.24.0/api/types.go)
lacks that field; its [thinking documentation](https://github.com/ollama/ollama/blob/v0.24.0/docs/capabilities/thinking.mdx)
explicitly documents GPT-OSS string levels `low`, `medium`, `high`.

### Trace and comparison

- `VoiceSession.once` posts captured audio to `/voice/transcribe` with the same
  bearer-header helper used for chat. Transcription and explicit preview
  confirmation succeeded in the owner's physical trial.
- `VoiceSession._reply` adds voice mode, English language, tools off, Stable
  playback and explicit reasoning to `MosaicCLI.send_message`. Both ordinary
  text and voice use `/chat/stream`, the same conversation and bearer headers.
  RAG/project were off; neither was involved in this failure.
- Backend `stream_chat` authenticates, resolves the model/conversation and then
  validates explicit voice reasoning. Ordinary text skips that reasoning check.
- Stable playback waits for that chat stream before starting synthesis. A 422
  therefore leaves Kokoro completed requests at zero, as the owner observed.
  RAM admission and warm-worker evidence do not identify the cause of this 422.
- `raise_for_status` previously lost actionable HTTP details in generic voice
  exception handling. The body of an unread streaming response must be examined
  safely before its context closes.

### Synthetic live evidence, unchanged port 8001

Three fresh synthetic conversations used the same fictional notebook prompt
and owner authentication; each was deleted afterward with HTTP 204:

- Voice `reasoning=low`: **422**, **0.030528 s**, fixed unsupported-reasoning detail.
- Ordinary text stream: **200**, **4.455965 s**, expected sentence, start/token/done.
- Voice with explicitly selected `reasoning=default`: **200**, **15.254302 s**,
  expected sentence and one speech segment. This was a diagnostic comparison,
  not an automatic fallback or an audio measurement.

A fourth short probe used the corrected CLI against the still-old backend:
422/category was displayed safely, `/voice-status` metrics retained status and
category, final state was idle; its synthetic conversation was deleted with 204.
No physical capture or playback was requested by these probes.

## Confirmed terminal boundary defect: UAT-16

A real POSIX pseudo-terminal ran `MosaicCLI.run` with a fake client and dispatch
counter, so no pasted material reached a model. One write containing three
synthetic terminal-error lines produced **3 chat dispatches** unbracketed, and
**2 dispatches plus 2 rejected fragments** with bracketed-paste markers.
`normalize_cli_line` rejects a whole multiline string correctly, but Python
`input()` had already split the terminal paste into separate submissions.
Earlier direct `command(multiline)` tests did not exercise that boundary.
The defect is reproducible; the historical commit that introduced it was not
established, so this is not attributed to an assumed regression revision.

An import-only `readline` experiment did not fix it: 3 unbracketed and 4 bracketed
dispatches on this Mac's editline backend. No dependency or runtime was installed.
The final tests use a real PTY, including fragmented bracketed paste, cancellation,
EOF, oversized input, fresh follow-up input and confirmation prompts.

## Small corrections and boundaries

- `OllamaClient.thinking_levels` honors explicit advertised metadata first. When
  that field is absent, native GPT-OSS architecture plus `thinking` capability
  permits its documented three levels. A tag name alone, unknown architecture,
  missing capability, remote metadata or malformed explicit metadata cannot
  activate the legacy compatibility path. No requested level is silently changed.
- `CLIHTTPError` consumes at most 8 KiB of an HTTP error body, retaining only an
  allowlisted category and numeric status. Unknown text/validation contents are
  never echoed. Stable, Fast and Balanced preserve these diagnostics; SSE and
  tool approval behavior are otherwise unchanged.
- `terminal_input` enables bracketed paste and assembles a terminal submission
  before normalization. It consumes queued unbracketed bursts and waits for the
  end marker on fragmented bracketed paste. Multiline/control input is rejected
  as a whole, including at confirmation prompts. Input memory is bounded to
  64 KiB. Canonical editing, Ctrl+C and terminal flags are preserved/restored.
  macOS PENDIN bookkeeping is excluded from exact flag comparisons in tests.
- Unbracketed input separated by more than the 50 ms quiet window cannot reliably
  be distinguished from separate Enter presses. Non-TTY piped input retains its
  existing line-oriented behavior. Do not paste diagnostic output as chat input;
  these boundaries are not an arbitrary terminal-history parser.

Source study links: [reasoning metadata](../../backend/app/models/ollama_client.py)
(`thinking_levels`), [backend gate](../../backend/app/api/intelligence.py)
(`stream_chat`), [CLI](../../scripts/chat.py) (`send_message`, `_terminal_input`),
[voice](../../scripts/voice.py) (`once`, `_reply`, `run`),
[safe errors](../../backend/app/knowledge/errors.py) (`CLIHTTPError`),
[terminal reader](../../scripts/terminal_input.py) (`terminal_input`).

## Verification and deployment limit

Regression checks and exact commands are recorded below and in the
[content-free evidence](physical_test_1_voice_http.json). API tests use an
in-memory database, fake generation and disabled neural warmup/scheduler;
terminal tests use fake clients. Existing tools, approval, capture recovery and
playback tests are included. No broad live suite, OCR/RAG/project retrieval or
standalone model benchmark was repeated.

**No service was restarted.** Port 8001 remains PID 99535 and its running Python
process still contains the old backend method. The corrected method now reads
`low/medium/high` from actual installed metadata, and deterministic API tests
verify exact `think=low`, one inference, one stored turn and no tool dispatch.
Successful live `low` voice generation on the corrected backend is **pending a
separately authorized owner-controlled deployment** preserving the existing
fixture and OCR selector. New CLI processes can display the old backend's 422
correctly now; they cannot hot-load the backend fix. No new microphone retest is
requested by this report. `/reasoning default` is an explicit optional workaround,
not proof that the requested low-reasoning path has passed physical acceptance.

Owner-reported STT time **0.827947 s**, capture reaping and warm Kokoro state are
preserved as observations, not repeated physical tests. English/Hindi/Hinglish
quality, endpoint shutdown/cancellation, Stable acoustics/audible latency, Music
consent/outcomes and native application control retain their existing gates.
The **88.791964 s RAG** sample remains deferred resource-management performance
work; it is unrelated to the identified pre-inference 422. All UAT-01–14 and
OBS-01/02 remain intact. No merge, tag, Phase 11 or new feature work is authorized.

### Executed focused verification

From `/Users/siddheshbirewar/Projects/MOSAIC`:

```sh
backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_voice_http_compatibility.py backend/tests/test_terminal_input.py backend/tests/test_cli.py backend/tests/test_ollama_client.py backend/tests/test_voice_reliability.py backend/tests/test_neural_voice.py backend/tests/test_voice.py backend/tests/test_playback_modes.py backend/tests/test_capture_isolation.py backend/tests/test_tools.py backend/tests/test_phase109_tools.py -m 'not integration'
backend/.venv/bin/python -m compileall -q backend/app scripts backend/tests
backend/.venv/bin/python -m pip check
git diff --check
```

**243 passed, 1 opt-in integration deselected, 11.04 s.** One pre-existing
Starlette/httpx TestClient deprecation warning; no dependency was installed in
response. The new HTTP/terminal files contribute 34 passing cases. Compilation,
installed-dependency consistency and whitespace checks pass. Credential/artifact
triage and known-local-credential comparisons are performed against the staged
commit without printing values. Pre-existing edits to live_acceptance.md/json
and the untracked cd file are preserved outside this change.

Security triage **PASS**: 228 indexed names and 1,079 historical blobs,
including private comparison with known local credential values; no findings.
34 newly added local documentation links resolve. No credentials, .env, database,
model/audio artifacts or unrelated work are included in the staged change.
The live backend remains PID 99535 on 127.0.0.1:8001; PR #10 was verified open/draft.
