# Playback reliability follow-up

Status: implementation under manual verification, after the released v0.6.0 milestone.
Stable remains the default. No release tag is changed and Phase 7 is not implemented.

## Modes and safety

- **Stable:** wait for the full LLM response and completed tool orchestration before
  starting speech synthesis/playback. Synthesis can still fill the next audio packet
  while the current packet plays, using the existing persistent Kokoro worker.
- **Fast:** with voice tools off, start after the first complete safe sentence has
  generated audio. It cannot speak before the sentence or synthesis is ready.
- **Balanced:** with voice tools off, wait for both the configured number of packets
  and generated-audio duration. Defaults: two packets and one second. The initial
  buffer is capped at three packets; a shorter final reply flushes on completion.

Tools-on always waits for completed orchestration in all modes. Changing playback mode
does not disable tools or approvals. Do not infer execution success from model prose.
Failed/denied actions and submitted application launch requests retain their existing
deterministic spoken notices. Typed, fresh approvals remain required.

## Architecture and ordering

`POST /chat/stream` releases model text through `OutputBuffer` only after a complete
candidate sentence has passed the shared identity/secret policy. This changes token
events from arbitrary model-token chunks to safe sentence-sized chunks. The existing
`Segmenter` handles decimal points, abbreviations, code fences, URLs, Devanagari danda
and final fragments, then normalizes the spoken representation. Long sentences retain
word-bounded provider-size chunks; packets are not guaranteed to be whole sentences.

Each response has a UUID `turn_id`; speech events use consecutive sequences starting
at 1 and `segment_id=turn_id:sequence`. The CLI verifies turn ownership. `VoiceSession`
rejects duplicate IDs and missing/out-of-order sequences, cancels the turn and does
not retry/replay it. Legacy injected servers without IDs get session-local identifiers.
No claim of exactly-once delivery across process crashes or reconnects is made.

Pipeline: LLM/SSE producer → text queue (3) → single synthesis consumer → audio queue
(2) → main-thread initial buffer (at most 3) → one `AudioDevice.play_sequence` stream.
An in-flight consumer packet is additional to queued packets. Existing text, WAV, worker
memory, IPC and duration bounds remain enabled; this is bounded backpressure, not an
unlimited cache. Existing Kokoro IPC remains serialized and persistent.

`PlaybackLease` prevents another MOSAIC playback owner in the same process and, on
POSIX/macOS, another process under the same user. It uses a content-free private local
lock file. Other applications can still play audio. Windows currently has only the
process-local lease. Each turn opens one mono int16 stream; changing sample rate fails
closed rather than concatenating incompatible PCM. Cancellation aborts/closes the stream,
releases the lease, cancels the scoped worker request and joins producer threads.

## Static, echo and repetition investigation

**User-reported historical evidence:** overlap produced intermittent static/repeated/
echo-like speech, absent in a later tools-enabled turn. Root cause remains unconfirmed.
Inspection found the old device path reopened a stream per sentence. It now uses one
stream per turn with an explicit owner, ordered IDs and prebuffering. Installed Kokoro
generation yields per-segment audio, rather than an obviously cumulative waveform.
These observations do not establish the cause of the reported artifacts.

There is no acoustic echo canceller, full-duplex capture, automatic audio replay or
claim that static is fixed. Listening, output-device behavior and sustained resource
pressure need manual evidence. If experiments still fail, retain Stable and carry
further optimization into Phase 12 rather than expanding this change into a new engine.

## Measurements

`/voice-status` reports first-generated-audio, first playback-stream start, synthesis
latencies, duplicate/sequence errors, prebuffer count/duration, played packet count,
software buffer starvations and continuity wait. A starvation is a wait over 20 ms for
an actual next packet; it is not a hardware-underrun measurement. `device_underruns`
counts sounddevice's underflow flag returned by real output writes. The stream-start
clock is before physical audible onset; device latency is not measured automatically.

The silent benchmark explicitly returns physical timing/underruns as null. Its generic
stream-start metrics are simulated and labeled accordingly. Normal-rate simulation is
still not a physical device test. See [benchmark history](learning/BENCHMARK_HISTORY.md)
for samples, cold/warm conditions, failed trials and limits. No acoustic acceptance yet.

## Exact manual verification

Use the existing environments and models. Do not install/download anything. Stop the
existing project backend normally first: a non-reloading server still runs old imports.
From the repository root, start this branch's backend in one terminal:

```sh
cd backend
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

From the repository root in a second terminal, load the existing ignored configuration
without printing its contents, then run the CLI:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

Enter these commands, then speak a disposable three-sentence question when prompted:

```text
/tts kokoro
/reasoning low
/transcript-preview on
/language en
/voice-tools off
/playback stable
/voice
/voice-status
/playback fast
/voice
/voice-status
/playback balanced
/prebuffer 1.0
/buffer-segments 2
/voice
/voice-status
```

Repeat with `/language hi`, `/language hinglish` and `/language auto`. Reject inaccurate
transcript previews. Test short replies, long replies, abbreviations/numbers, natural
pauses and Ctrl+C during generation and playback; confirm a later turn succeeds.
Listen for static, repeated words, overlaps, missing/out-of-order content and silent
gaps. Record only aggregate metrics and subjective quality, never personal audio/text.
For a same-user second CLI, concurrent playback must be rejected, not overlap.

Restore `/voice-tools on` and verify a read-only battery/RAM request, explicit approval,
rejection and a non-allowlisted application. All modes must wait for the safe tool
outcome, and a rejected/failed launch must not be announced as successful. Return to
`/playback stable` afterwards. Balanced becomes the default only after explicit owner
confirmation of this matrix. No merge until required manual checks pass.

Silent repeatable probes, from repository root:

```sh
PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_voice_playback.py
PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_voice_playback.py --real
```

The real probe loads existing models and uses a disposable in-memory database, warm-up
and synthetic prompts. It can take several minutes and contend with the live backend's
per-model worker lease: run it with the project backend idle/stopped. No microphone or
speaker opens. Do not interpret accelerated `--playback-scale` runs as continuity proof.
