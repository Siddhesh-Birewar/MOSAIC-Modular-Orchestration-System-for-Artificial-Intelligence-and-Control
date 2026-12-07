# Phase 6 closeout — v0.6.0

**Later native integration note:** Phase 6's approved Kokoro/Bella/Alpha choice remains the voice requirement. The I03 native debug profile temporarily forced macOS speech; code checkpoint `8f71664` restores Kokoro/Bella without changing the historical v0.6.0 tag. Physical native Bella acceptance is still open in [I03](integration/I03_VOICE_PREPARATION.md).

Date: 2026-11-28. The owner confirmed that English, Hindi and Hinglish voice conversations,
voice-based system tools and the current configuration work for practical use. This is
manual user-reported acceptance, not a claim that every possible hardware scenario passed.
Phase 5 stays deferred. Phase 7's branch may be prepared after release, but no RAG work
is included. Remaining optimization is explicitly assigned to Phase 12.

## Recommended configuration

- STT: existing local **Whisper Small multilingual**, `~/AI-Models/Whisper/ggml-small.bin`.
- LLM: **GPT-OSS 20B**, explicit voice reasoning **low**.
- TTS: persistent offline Kokoro, **af_bella** for English, **hf_alpha** for Hindi/Hinglish.
  Leave `MOSAIC_TTS_VOICE` empty for language routing; native macOS voice names do not
  select a Kokoro voice. Explicit `/tts kokoro` resets an old per-session voice selection.
- **Voice tools enabled** is the stable playback recommendation. It waits for completed
  orchestration; it does not waive tool permissions or fresh typed launch approvals.
- Transcript preview remains optional and off by default. Half-duplex capture, VAD
  0.010 / 2.0 s, memory limits, offline assets and private temporary cleanup remain.

The active ignored local configuration was verified to reference Small. Only
`MOSAIC_VOICE_TOOLS` was changed from 0 to 1 during closeout; credentials, model path,
low reasoning and other preferences were preserved. The effective automatic voice
override was already present. Restart the CLI to pick up its environment settings.

## Controlled recognition comparison — owner-provided evidence

Both models processed the **same 9.495-second Hindi recording** with Hindi explicitly
selected. Raw recording, recognized text and personal question are not stored here.

- **Whisper Base:** 141 MiB storage; total execution **0.905 s**, internal processing
  **0.638 s**. Incorrect English output and loss of part of the intended question.
- **Whisper Small:** 465 MiB storage; total execution **3.268 s**, internal processing
  **3.124 s**. Preserved Hindi and the intended question despite phonetic spelling
  errors; successfully integrated with MOSAIC.

Small trades storage and latency for better fidelity on this sample. One clip is not a
word-error-rate study or a guarantee about every accent/technical term. Earlier Base
synthetic failures and component timings remain in
[benchmark history](learning/BENCHMARK_HISTORY.md); they were not overwritten by this result.

## Acceptance evidence and its boundaries

- **Owner-reported:** practical English/Hindi/Hinglish use, integrated Small, voice system
  tools, and acceptable current configuration. Overlap artifacts were absent in a later
  tools-enabled test; that observation does not prove their cause or permanent resolution.
- **Automated regression:** authentication/401, default-deny paths, traversal/symlinks,
  argument-bound expiring single-use approvals, rejection, fixed launch arguments,
  cancellation/reaping/recovery, no tool replay during language repair and persistence.
  Closeout regression: 160 passed, one optional integration skipped; isolated real-model
  integration: 1 passed, 160 deselected, after resolving the live-worker ownership conflict.
- **Current local smoke:** Small loaded the existing file and returned nonempty English
  transcription for disposable synthetic audio (0.616 s wall-time). This differs from
  the owner's controlled Hindi clip and is not an accuracy comparison. Existing backend
  Kokoro generated English/Hindi 24 kHz WAVs in the same ready, warmed worker.
- **Not newly individually verified by the owner:** separate voice-path approval acceptance
  and rejection scenarios, every fallback/missing-asset case, calibrated audible latency,
  or sustained resource behavior. Approval/rejection claims above are automated evidence;
  older Phase 3 manual acceptance remains historical, not a new Phase 6 run.

The owner explicitly accepted practical operation with the following noncritical
optimizations deferred; no permission/security gate is deferred or removed.

## Phase 12 optimization backlog — unresolved

- Intermittent static, repeated speech and echo-like playback during overlapping LLM
  generation and playback. Not observed in the subsequent tools-enabled test; **cause
  unconfirmed**, not permanently resolved. Tools-on is the current recommendation.
- Imperfect automatic language detection and technical-vocabulary recognition.
- Hindi/Hinglish transcription and pronunciation still need optimization.
- Answers may be excessively long.
- Incorrect transcription can lead to incorrect or unsupported LLM answers. Script checks
  cannot establish meaning; optional preview helps the user reject wrong words.
- End-to-end latency and sustained memory pressure need further testing. Existing memory
  admission, bounded queues and model lifecycle protections remain enabled.
- Cancellation should be distinguished more clearly from unexpected errors in user-facing
  reporting. Existing cancellation cleanup/diagnostic tests do not prove perfect UX.
- The earlier intermittent worker stop remains unconfirmed; retained diagnostics support
  future investigation. No acoustic barge-in, echo cancellation or phoneme/viseme alignment
  is claimed.

## Storage and cleanup

The owner reported removal of approximately **1.14 GB** of Anaconda downloaded package
archives/index cache, with the `mosaic-voice` environment still functional. No additional
cleanup or package installation was performed by this closeout. The owner's audio
conversion used installed macOS **afconvert**, avoiding an unnecessary FFmpeg installation.
Cache removal is different from deleting an environment or its installed packages.

Repository inspection found no runtime dependency on Base: the application uses its
configured path, benchmark defaults now use Small/configuration, and mocked fixtures use
a generic model filename. Base references in historical records are intentional; an
explicit benchmark argument can still reproduce an old comparison if its file is retained.

Base remains on disk (147,951,465 bytes, about 141 MiB). It is optional for normal use.
**Do not execute removal without the owner's explicit approval.** The exact optional
command, for the owner to choose later, is:

```sh
rm -- "$HOME/AI-Models/Whisper/ggml-base.bin"
```

No model, environment or personal file was deleted. Small remains installed at
487,601,967 bytes (about 465 MiB).

## Run and verify

From backend/:

```sh
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

From repository root in a second terminal:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

In the CLI use `/tts kokoro`, `/reasoning low`, `/voice-tools on`, `/voice-status`,
then `/voice`. Choose `/language en`, `/language hi`, `/language hinglish` or auto as
appropriate. `/transcript-preview on` explicitly enables local preview/confirmation;
Ctrl+C interrupts. The backend root has no dashboard; `/docs` is the API browser page.
Phase 5 remains deferred.
