# Physical Hindi recognition — outstanding accuracy and terminal display

2026-12-04, PID 21700, application implementation 923242c; owner report after
English functional PASS. **Hindi STT accuracy is FAIL for this case; UAT-07 stays
OPEN.** Accepting an imperfect preview authorizes continuing that turn; it does
not certify recognition. PR #10 remains draft; Phase 11 NO-GO.

## Owner evidence and acceptance scope

Fictional test reference, physically spoken by the owner: **कृपया दोहराइए: नीली किताब में तेईस पन्ने हैं।**
Actual recognition: **ग्रुबाया तोहराए नीली किताब में तेश पनने है**
LLM response: **नीली किताब में 23 पृष्ठ हैं।**

The owner accepted the imperfect preview. Prefix/words/number recognition are
not accurate enough to pass the reference. The Hindi response has appropriate
content and script relative to the reference, but a fluent/corrected response
cannot retroactively validate STT. Prior conversation context or model inference
may influence responses; neither is an independent recognition measurement.
Devanagari script validation checks representation, not linguistic correctness.
No general Hindi acoustic-quality PASS is claimed from counters alone; this
report did not explicitly confirm perceived Hindi clarity/pronunciation.

Owner-reported diagnostics (not rerun by the agent): Whisper **1.092086 s**,
endpoint wait **2.123498 s**, capture-to-transcript ready **1.149063 s**; LLM total
**13.985421 s**, including reported model load **7.608684 s**; worker initialization
**4.809649 s**, actual Kokoro synthesis **0.300180 s**, complete synthesis pipeline
**5.159329 s**; audio **3.0 s**. Software playback start **27.863693 s**, reported
end-to-end **31.076063 s**. No fallback, clipping, duplicate segments, sequence
errors or underruns. Capture reaped true; capture/transport releasing false.
Buffer starvation was not supplied in this Hindi report and is not assumed zero.
Human-measured audible onset remains **NOT MEASURED**.

The owner noticed transcription delay. Endpoint and transcription timers measure
different intervals; the observation does not establish Whisper compute as the
sole cause. Preserve these clocks without equating software playback-start to
sound reaching a listener. Endpoint latency, model loading and worker startup
optimization are deferred to the planned resource-management milestone.

## Currently configured Whisper — inspected without inference

Backend startup arguments point to --env-file ../.env. On this Mac the process
exec-time environment does not expose variables subsequently loaded by dotenv,
so that environment alone could not identify Whisper. The startup file predates
the process and has no later modification; its values plus inherited overrides
select **whisper-cli 1.9.6**, **ggml-small.bin**, **487,601,967 bytes**. No secret or
personal configuration values are copied here.

A 48-byte header read identifies GGML magic 0x67676d6c; audio layers 12,
state width 768, heads 12; vocabulary 51,865; 80 mels; ftype 1. This is consistent
with **Small multilingual, F16-format weights**, not Base or small.en. The
[upstream loader](https://github.com/ggml-org/whisper.cpp/blob/master/src/whisper.cpp)
classifies 12 audio layers as Small and vocabularies >=51,865 as multilingual.
This inspection establishes configuration/artifact architecture, not a fresh live
process-memory attestation or a full weight checksum audit.

[WhisperCpp.transcribe](../../backend/app/voice/providers.py) passes
`-m MODEL -f TEMP_WAV -l LANGUAGE -oj -of TEMP_RESULT -nt`. Explicit /language hi
maps through the CLI/API to **-l hi**, without -tr translation. It does not set a
prompt or decoder tuning. Existing deterministic propagation coverage remains
valid; this task did not rerun the test suite or start additional transcription.
Installed --help reports beam-size **5**, best-of **5**, temperature **0**, temperature
increment **0.20**, fallback enabled and no prompt. Setting beam size to 5 is
therefore not a new improvement. Which sampler uses each option must be considered
when designing a later experiment.

## Possible Hindi improvements — proposed only, not applied

1. Keep explicit Hindi/transcribe mode and the accurate-preview rejection gate.
   Evaluate microphone distance, quiet conditions and clipping using only approved
   synthetic speech. The original audio was not retained, so the acoustic cause
   cannot be established from this transcript/counters. TTS clipping statistics
   do not independently certify microphone input quality.
2. If separately authorized, compare the same installed Small model on held-out
   synthetic Hindi with controlled decoder settings (for example a modest wider
   beam versus the current 5). Measure word/character errors, number preservation,
   omissions/hallucinations and time/memory. Neither wider search nor fallback
   changes guarantee improvement. Do not change endpoint settings in this task.
3. A static generic Hindi context prompt could be evaluated separately, but never
   include the expected answer/test sentence, private history or secrets. Prompt
   copying can fake accuracy; keep reference text out of decoding and test for
   invented words. Do not silently use an LLM to repair transcripts and call STT
   successful. The [official CLI options](https://github.com/ggml-org/whisper.cpp/blob/master/examples/cli/README.md)
   document language, prompt, beam and fallback controls; none was changed here.
4. A larger multilingual artifact such as Medium is only a future comparison
   candidate after owner approval and resource budgeting. The
   [official Whisper model guidance](https://github.com/openai/whisper#available-models-and-languages)
   describes size/speed/memory trade-offs and language-dependent performance;
   those reference GPU estimates are not measurements for this Mac/whisper.cpp.
   No larger model is promised to solve this case or downloaded/replaced now.

## OBS-03 — visible bracketed-paste markers, confirmed OPEN

The owner saw markers while entering /voice-status, but the command worked. A
single fake-client PTY probe reproduced visible **^[[200~ / ^[[201~** literals,
one status dispatch, zero unexpected chat dispatches, no network or hardware.
[scripts/terminal_input.py](../../scripts/terminal_input.py) enables paste mode
but leaves canonical terminal echo enabled for the first read. Control-character
echo can display marker bytes before normalization strips them from the submitted
command. This explains the reproduced display defect; it is separate from the
previous multiline-dispatch defect and does not establish universal terminal
behavior. Keep UAT-16's verified whole-paste protections intact.

No input-handling change was made. A later scoped display correction should
preserve editing, Unicode, approvals, multiline rejection, cancellation, bounded
input and terminal restoration, with targeted PTY evidence. Do not simply disable
control-character safety or introduce a full editor during physical acceptance.

## Scope and retained gates

Only configuration/header/help/version inspection, official-source research and
one synthetic terminal display probe were performed. No model inference, download,
replacement, restart, production-port operation, endpoint/decoder change, OCR test,
broad audit or regression suite. Existing English PASS remains valid. Hindi STT,
Hinglish, other mandatory physical scenarios and independent heard-onset evidence
remain open. No new physical case or repeated Hindi attempt is requested here.
[Structured provenance and all supplied metrics](physical_hindi_test_owner_results.json).
