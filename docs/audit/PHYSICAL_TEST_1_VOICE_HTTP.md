# Physical Test 1 — voice HTTP rejection and terminal paste

**Current result:** physical English Test 1 is an
[owner-confirmed functional PASS](#owner-confirmed-physical-english-test-1) on
PID **21700**, after targeted deployment verification. Independent human audible
onset and other physical gates remain pending; PR #10 draft, Phase 11 NO-GO.
Earlier failure/deployment checkpoints below are retained as history.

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

## Predeployment verification and deployment limit (historical)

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

## Owner-supervised targeted live verification

2026-12-04; application fix 923242c, checkout 06a26f5 (the intervening change
contains the workflow skill/learning README only). The owner exited the CLI
and normally restarted only disposable port 8001, replacing PID 99535 with
**21700**. Independent listener/process/configuration checks confirm the new PID,
backend working directory, owner authentication, health 200 and CLI closure.
Fixture environment fingerprints, existing database device/inode and MCP file
hash match the pre-restart baseline. The configured OCR selector is still
mosaic-glm-ocr:native-bf16-10-9-3; no OCR test was repeated. No agent restart,
Ollama daemon/configuration change or port 8000 operation was performed.

### Actual synthetic generation and synthesis

A fresh disposable conversation injected the synthetic notebook transcription
at the post-confirmation boundary of `VoiceSession._reply`. The real CLI sent
voice_mode=true, reasoning=low, language=en, Stable, tools=false, with RAG/project
off. This did not capture audio or mock the model/TTS. The real SSE generation
completed with the expected sentence and exactly one stored user/assistant turn.
Actual `/voice/synthesize` returned **HTTP 200, provider kokoro, fallback false**:
one valid, non-silent mono PCM segment, **24,000 Hz, 2.9 seconds**. Worker completed
requests went **0 → 1**, ready remained true and no worker error was reported.
All transport threads released; zero duplicate segments or sequence errors.

Measured from synthetic post-confirmation dispatch: first answer token
**13.470385 s**, first speech segment **13.477796 s**, first generated audio
**19.221869 s**, total through generated-audio consumption **19.227860 s**.
The server synthesis header was **5.629344 s**; client synthesis including transport
and decode **5.743954 s**, generated-audio RTF **1.980674**. This is one first
synthesis after backend restart, including possible initialization; it is not a
controlled cold/warm comparison or a performance improvement claim. Post-request
worker RSS **405,749,760 bytes** excludes other processes and dedicated GPU accounting.

The sink checked audio and sequence without calling any microphone or playback
driver. `time_to_first_audio_seconds` correctly remains null because no device
playback-start event occurred. These results prove generation/synthesis, **not**
physical audible quality, device continuity or actual audible latency.

### Error handling, paste boundary and preservation

Real rejected requests verified safe `401 authentication_required` without a
bearer token and `422 invalid_request` for an invalid reasoning enum. Both were
caught as CLIHTTPError with numeric status and allowlisted category/instruction,
without echoing credentials or arbitrary response bodies. These failures did not
repeat inference or synthesize audio. The earlier exact unsupported-reasoning
mapping remains covered by prior regressions and its predeployment live probe.

All **8 actual-PTY paste tests passed in 1.86 s** during deployment preparation:
whole multiline rejection, fragmented markers, fresh follow-up, normal editing,
confirmation prompts, oversize, Ctrl+C and EOF. Application source has not changed
since those checks. The previous 243 focused/611 CI regressions are reused evidence;
no full suite or unrelated acceptance/audit was repeated.

The new synthetic conversation was deleted with **204**. All **31 logical table
hashes** matched the baseline afterward and foreign-key errors were zero. No
existing fixture rows or configuration were replaced. The [content-free result](physical_test_1_voice_deployment.json)
contains measured fields without transcript, WAV or credentials. The one-off
local harness was `/tmp/mosaic_verify_voice_deploy.py` with
`PYTHONPATH=backend:. backend/.venv/bin/python /tmp/mosaic_verify_voice_deploy.py`;
it requires the independently captured fixture baseline and performs no hardware
playback. Durable HTTP and PTY regression sources are linked above.

### Next gate

UAT-15 is deployed and targeted-live verified; UAT-16 is PTY verified. Physical
acceptance remains pending. Resume only one English recognition/Stable playback
case using the [current owner instructions](MANUAL_ACCEPTANCE.md#next-single-physical-test-english).
Do not repeat completed OCR/RAG/project checks. Original UAT-01–14 and OBS-01/02
are preserved. The 88.792 s RAG sample stays deferred resource-management work.
PR #10 remains draft; no merge/tag or Phase 11 work.

## Owner-confirmed physical English Test 1

2026-12-04, backend PID 21700. **Provenance: owner confirmation and owner-supplied
diagnostics**, not an agent microphone/speaker rerun. English functional case
**PASS**: correct transcription and spoken response, clear natural voice, no
static, distortion, echo, repetition or missing words, and idle recovery without
freezing. This result supersedes the earlier failed English attempt for the
corrected deployed path; it does not erase that failure's history.

Owner diagnostics: Whisper **0.825921 s**; capture reaped true, capture/transport
releasing false; Kokoro fallback false and error null; audio **2.975 s**, synthesis
**1.820499 s**. Clipped samples, duplicate segments, sequence errors, device
underruns and buffer starvations were all zero. Software time_to_first_audio_seconds
**25.306228 s**, end_to_end_seconds **28.477013 s**; model loading **11.727462 s**,
prompt processing **2.969371 s**, generation **1.051563 s**. Reported available
memory **1,919,467,520 bytes** does not by itself establish a memory failure.

**Independent human audible latency was not recorded.** A software playback-start
callback does not measure sound reaching a listener. Its clock may also include
endpoint/preview-confirmation intervals, so it must not be equated to a manually
measured confirmation-to-heard-onset clock. Retain timing evidence requirements;
defer optimization to the planned resource-management milestone. No additional
benchmark or implementation is authorized merely to improve these numbers now.

The [structured owner record](physical_english_test_1_owner_results.json) contains
only test outcomes and diagnostic numbers, with provenance; no raw speech/audio
or credentials. English success does not close Hindi/Hinglish, microphone endpoint
shutdown/cancellation, Music approvals/outcomes, native application or other
mandatory acceptance. Next is the [single Hindi case](MANUAL_ACCEPTANCE.md#next-single-physical-test-hindi),
with current Stable/Kokoro/low/tools-off/preview-on settings and no restart.
PR #10 remains draft; Phase 11 NO-GO. This update runs no application tests or
inference and changes no implementation.
