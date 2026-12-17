# Benchmark history

**2026-12-10 spoken-note follow-up, no device benchmark:** the owner reported working tap-to-Listen and a Chat answer absent from Notes. [Synthetic fixtures](../../frontend/particle-preview/tests/voice-note-save.test.mjs) verify explicit intent, private write receipt, failure/uncertain copy and a Note visible in the fixture list. No native note-write latency, Whisper timing, model output, memory peak, microphone, Bella playback or restart persistence was measured in this follow-up. No resource budget changed.

**2026-12-09 Notes/wake/long-dictation fixtures, not a device benchmark:** synthetic audio covered up to five minutes in bounded 20-second WAV chunks, cancellation and resource deferral; a wake fixture covered speech after more than ten seconds idle. No actual microphone sample, Whisper timing, memory pressure, compressed memory, swap, TTS output, device playback or restart persistence was measured. Preserve earlier host measurements separately; no resource budget changed.

**2026-12-09 second owner wake check, non-timed observation:** mic opened and speech was attempted, but no command result appeared; the owner manually stopped it and saw an unreadable error category in the orb. No PCM level, transcription duration, memory change or audible response was measured. The new visible orb stages have not yet been physically checked.

**2026-12-09 first owner wake check, non-timed observation:** the mic indicator and armed UI appeared, but the bounded command yielded no result and “Checking” never appeared. No onset latency, sample count, Whisper time, memory cost, model residency or audible response was measured. The follow-up context/sampling check has only synthetic fixture evidence.

**2026-12-09 wake source/fixture verification, not a physical benchmark:** the [wake test](../../frontend/particle-preview/tests/wake-voice.test.mjs) proves exact phrase matching, same-stream follow-up, cancellation and deferral with synthetic bytes. No microphone stream, local Whisper latency, CPU, memory, wake false-positive rate, Qwen inference, generated Bella audio, device stream or physically audible timing was measured. Earlier warning-pressure entry samples remain the only host evidence; no resource budget changed.

**2026-12-09 dated manual Task tests, not a performance benchmark:** a synthetic critical-pressure [backend fixture](../../backend/tests/test_personal_productivity.py) created and completed a due-dated manual Task with `reminder_state=inactive` and no Ollama calls. No real Qwen, Whisper, Kokoro, native shell or host-memory before/after measurement was taken. The staged [resource campaign](../integration/I02_CALIBRATION_CAMPAIGN.md#staged-normal-pressure-campaign--not-yet-run) remains pending a normal-pressure owner session.

**2026-12-09 productivity tests, not a resource benchmark:** under a synthetic critical-pressure [backend fixture](../../backend/tests/test_personal_productivity.py), manual note archive/restore, task completion and Memory create/search succeeded with zero Ollama calls. No cold/warm Qwen, Whisper, Kokoro, native shell or daily-app-load sample was obtained in this continuation. The latest real entry sample remained 5.53 GiB available at warning pressure; [future stages](../integration/I02_CALIBRATION_CAMPAIGN.md#staged-normal-pressure-campaign--not-yet-run) require a new normal-pressure owner session.

**2026-12-09 deterministic halo allocation comparison, not a host-memory benchmark:** [haloCanvasSize](../../frontend/particle-preview/lib/halo-canvas-size.ts) at 1440×900 CSS pixels and DPR 2 calculates 2160×1350 = 2,916,000 backing pixels at high scale and 1555×972 = 1,511,460 at lightweight scale, 48.2% fewer pixels. The prior implementation did not resize on adaptive tier changes; the current [component](../../frontend/particle-preview/components/silver-particle-halo.tsx) does. No comparable WebView/GPU RSS, memory pressure, FPS or real cold/warm inference before/after measurement exists. Do not convert pixel count into claimed unified-memory savings.

**2026-12-09 second approved session, stopped at entry:** [resource_sample.py](../../scripts/native/resource_sample.py) observed 5,940,445,184 bytes available (5.53 GiB), warning macOS pressure, 10,132,488,192 compressed bytes, one pageout and zero swapouts across four seconds. The existing native-shell process was observed but not launched or benchmarked. The agreed condition stopped native/model/voice work before execution. No incremental Qwen, Whisper, Kokoro or renderer memory result follows from this point sample.

**2026-12-09 owner-authorized preflight, no model allocation:** the [existing one-minute harness](../../scripts/acceptance/i02_owner.py) collected 5,983,764,480 / 5,355,307,008 / 5,780,766,720 available bytes with warning macOS pressure at all three points, CPU 25.0% / 16.0% / 25.3%, compressed memory 10,569,826,304 / 10,829,283,328 / 10,618,470,400 bytes, zero new pageouts and swapouts, zero active reservations and no resident Ollama model. The 2,048-token cold Qwen requirement remained 8,053,063,680 bytes, so minimum shortfall was 2,697,756,672 bytes (2.51 GiB). No cold/warm inference, 4,096 comparison, KV allocation, Whisper, Kokoro, generated audio, device stream, physical audible timing or before/after host saving was measured. A later four-second read-only sampler reported 6,290,128,896 available bytes, warning pressure and zero new swapouts/pageouts with an existing native process; shell/FastAPI/Next RSS 113,754,112/49,610,752/70,615,040 bytes is overlapping diagnostic data, not WebView/GPU attribution.

**2026-12-09, three later read-only four-second samples:** with an existing native process of unknown visibility/build state, [resource_sample.py](../../scripts/native/resource_sample.py) reported available bytes 6,458,408,960 / 6,255,542,272 / 6,322,159,616 (6.01 / 5.83 / 5.89 GiB), warning pressure, 10.1% / 8.7% / 11.6% host CPU, about 10.2 GiB compressed, and zero pageout/swapout deltas. `ollama ps` listed no resident model; no labeled Whisper or Kokoro worker was present. One labeled native shell RSS was 113,393,664 bytes, FastAPI 27,295,744 and Next 69,992,448; process RSS cannot be summed into unified-memory allocation or attributed to WKWebView/GPU. These are point observations, not actual rejected requests or repeated comparable cold/warm 2048/4096 workloads. No memory saving, peak, model generation, generated audio, device stream or physical audible timing was measured.

**2026-12-09 read-only point sample, not inference calibration:** [resource_sample.py](../../scripts/native/resource_sample.py) sampled four seconds with the native app present: 6,729,482,240 bytes available (6.27 GiB), normal pressure, 14.4% CPU, 8,684,240,896 compressed bytes, zero pageout/swapout delta. `ollama ps` showed no resident model. The labeled native-shell process had 111,886,336 RSS bytes, FastAPI 72,187,904 and Next 80,330,752; RSS overlaps unified memory and does not attribute WKWebView/GPU. There was no Whisper/Kokoro worker in the labeled sample. At that instant the provisional cold Qwen threshold of 8,053,063,680 bytes exceeded available by 1,323,581,440 bytes. No cold/warm inference, 2048/4096 comparison, audio generation, physical playback or actual denial was measured.

**Bounded desktop actions, 2026-12-08:** no measured Music latency, application launch time, voice response timing, RSS or owner-device performance was captured. Backend/Next fixture counts and a production build measure correctness gates, not performance. A deterministic memory-tool reply is a host reading at request time, not evidence of memory saved by routing around inference. [Action tests](../../backend/tests/test_desktop_actions.py).

**2026-12-07 four-second read-only sample, no saving claimed:** at `1796659964.75` UNIX, `HostMonitor`/existing VM parser measured available memory 7,035,551,744 bytes (6.55 GiB), compressed 6,584,205,312 (6.13 GiB), normal pressure, host CPU 10.1%, swap used zero, new swapouts/pageouts zero. Existing native shell/Next/FastAPI RSS was 106.7/29.3/35.0 MiB with unverified app-mode/visibility conditions. WebView/GPU, cold/warm LLM, active STT/TTS and before/after rendering effects remain unmeasured. Never sum RSS, GPU/residency and available-memory changes. [Provenance](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#focused-evidence-and-resource-limits).

**Bella restoration, 2026-12-07:** no real synthesis, memory or physical playback benchmark was run. The [I03 diagnostics](../integration/I03_VOICE_PREPARATION.md) now expose backend synthesis seconds, first complete playable WAV arrival, three-point sampled available memory and MLX peak for an owner-triggered test. These are pending values; sampled available memory and MLX allocation overlap on Apple unified memory. Actual heard onset needs separate owner observation.

**Native feature audit, 2026-12-07:** no runtime or memory benchmark was run. The 49-feature count in the [inventory](../integration/FEATURE_INVENTORY.md) is a source-trace count, not a percentage, timing or physical measurement. Preserve earlier measured and owner-reported figures with their original provenance.

**I02 owner advisory, not a benchmark:** after the successful native response, the owner reported 8.11 GiB available and 4.50 GiB warm admission requirement. This is a time-specific UI observation without a saved backend sample or inference timing. [Record](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 recovery verification, not a performance benchmark:** the restored environment completed a Next production build, Rust debug build, 10 native Python unit checks, 85 focused backend tests, 57 frontend integration tests and 2 Rust tests. A synthetic real-mode launch reached `/native` with its real label; no model generation or memory benchmark was run. [Procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 read-only resource advisory (not inference allocation):** a later local snapshot at epoch `1796570690.449019` reported 5,688,754,176 bytes available, 8,053,063,680 required, 2,364,309,504 shortfall, warning pressure, 4,096-token context and zero other reservations. This is a time-specific advisory, not a submitted request or cold-load benchmark. [Provenance](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 follow-up (not an accepted minimize benchmark):** after UI minimize interaction, 10 `ps` WebContent samples over about 20 seconds had median 11.8% CPU, but the automation could have raised the window. During a separate 20-second programmatic minimize interval, the native flag stayed zero and draws continued; 10 samples crossing active/minimize states had median 47.9% CPU. Neither series proves minimized CPU. [Conditions and limits](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

Each entry states provenance and conditions. These records were consolidated 2026-11-26.
No new benchmark was run for the documentation-only update. Missing audio/hardware timing
is deliberately left unmeasured. Test runtimes are not application benchmarks.

## Definitions

- Token generation rate = output tokens / evaluation seconds; Ollama durations arrive
  in nanoseconds and are divided by 1,000,000,000. See
  [InferenceMetrics.from_ollama](../../backend/app/models/metrics.py).
- Real-time factor (RTF) = generation seconds / generated audio seconds. RTF below 1
  means faster than playback; it says nothing by itself about startup latency.
- Cold/warm must name what is cold: model process, language pipeline, model residency
  or OS cache. A repeated executable call is not necessarily a resident model.
- First token, complete sentence, generated WAV, device-stream start and physical audible
  onset are separate timestamps. Never substitute one for another.

## Phases 1–4

**Phase 1:** tagged state documents health/model checks and successful live inference;
no latency or throughput measurement is recorded.

**Phase 2 historical live sample:** v0.2.0 `docs/PROJECT_STATE.md` reports GPT-OSS 20B
load 7.62 s, total 10.55 s, input 257 tokens, output 57 tokens, 26.38 tokens/s. This is
one request, not an average, p95 or controlled model comparison. The opt-in
[model benchmark](../../scripts/benchmark_models.py) was explicitly **not run**.

**Phase 3:** deterministic boundaries and live system tool checks are recorded; no
controlled tool latency benchmark is recorded. **Phase 4:** restart correctness is
verified; no database/search performance benchmark is recorded. Do not invent either.

## Phase 6 owner-provided preliminary component samples

Source: the Phase 6 neural-upgrade request. These were manually measured outside the
integrated acceptance workflow; exact prompts/raw traces are not committed here.

- Whisper multilingual Base warm short English: about 0.46–0.52 s.
- Kokoro standalone: load 0.501 s; first cold synthesis 2.114 s; warm first audio
  0.167–0.210 s; mean warm synthesis about 0.189 s; mean RTF about 0.058;
  MLX peak 1385.14 MiB.
- Concurrent component sample: cold first audio 6.694 s; warm first audio
  0.378–0.408 s; mean warm first audio 0.387 s; mean warm synthesis 0.401 s;
  mean RTF 0.136; MLX peak 1160.07 MiB.
- Bella naturalness 9/10 was a subjective owner rating, not an objective audio metric.

The repository label says BF16; later header inspection found F32 tensors. Preserve
that distinction when discussing these measurements. Different inputs/cache conditions
prevent treating the preliminary and integrated numbers as a controlled speedup.

## Phase 6 implementation measurements recorded in a77185c

Target: owner-specified M4 MacBook Air, 24 GB unified memory. Existing neural Python
3.12.16 / MLX Audio 0.6.8 / MLX 0.32.5 / Misaki 0.9.4; cached Kokoro assets, af_bella and
hf_alpha. Local Ollama 0.40.16 with GPT-OSS 20B. Synthetic content, silent generation,
no microphone or physical speaker. Source: [VOICE.md](../VOICE.md).

**Persistent-worker component run:** warm-up enabled, both languages initialized.
Worker init 2.677 s, load-function wall time 0.024 s (lazy/cached work excluded from
that function's interval). Warm English/Hindi/English synthesis 0.130/0.171/0.139 s;
RTF 0.059–0.067. Same worker PID reused. Synthetic Whisper first/repeat 0.331/0.229 s;
each call still starts whisper-cli.

**Concurrent short experiment:** six 4.7-second audio segments took
0.875/0.643/0.619/0.625/0.596/0.627 s to generate; RTF 0.127–0.186. GPT-OSS alone
22.45 tokens/s versus 14.54 concurrently. Cold first token 13.522 s included
12.325 s model load; concurrent warm first token 1.098 s. Order/cache bias means this
does not prove a concurrent latency benefit or a sustained throughput ratio.

System available memory: 13,685,293,056 → 3,487,318,016 bytes. Swap used:
5,131,927,552 → 6,574,505,984 bytes. Concurrent MLX peak: 1,701,601,240 bytes.
Other processes influence system counters. RSS, MLX allocation and system pressure
are distinct; do not add them or interpret one as total unified memory use.

**Separate warm tool-free real HTTP probe:** first answer token 1.998 s, first complete
segment 2.941 s, first generated audio 4.074 s, chat complete 4.323 s, all audio generated
4.945 s. Two audio segments; synthesis overlapped generation. Actual audible latency
was unmeasured; 4.074 s generated audio does not establish the ideal <3 s audible target.

**Warm-up disabled:** init 0.587 s; load-function 0.140 s; first English 2.976 s;
first Hindi pipeline 0.468 s; repeated English 0.143 s. Lower initialization moves work
into the first request. It does not remove that work.

**Cancellation/recovery:** injected KeyboardInterrupt at fake playback entry in a real
HTTP pipeline. After fixes, threads joined in 0.050 s, none remained, later chat succeeded.
This tests transport recovery, not acoustic interruption or sound-device response.

## Targets and next evidence

Warm short STT <1 s and standalone TTS <0.5 s were met in the named samples.
Concurrent TTS <0.5 s was not met; concurrent RTF <0.2 was met for these short samples.
Actual first-audible timing, sustained swap/thermal behavior, continuous use and physical
interruption still require manual acceptance. No p95, quality score or long-run stability
result is claimed.

Reproduction commands and resource effects: [command reference](COMMAND_REFERENCE.md).
For future runs record revision, hardware/runtime/model/dtype, input length/language,
warm-up/cache state, load conditions, clock boundaries, units, sample count and failures.
Use synthetic content; retain aggregate results only. Do not overwrite older results.

## Phase 6 reliability investigation — 2026-11-26

**Owner-reported manual evidence:** automatic-language concurrent worker stopped after
11.175 s generated audio; sequential 42.35 s and English-concurrent 54.35 s succeeded;
recovery succeeded. Root cause unconfirmed. Reported STT 0.464 s, warm LLM 19.504 tokens/s,
concurrent RTF 0.108 and playback start 6.235 s; an earlier shorter turn started playback
at 2.614 s but later failed. Sample inputs/clock boundaries are not fully recorded, so
these are not controlled comparisons or stable acceptance guarantees.

**Current silent mixed-language experiment, first run:**
`scripts/benchmark_neural_voice.py --llm --language-check --stress-rounds 4`.
Four cycles of English/Hindi/Hinglish generated 12 segments / 68.3 s of audio with one
worker and no error. Entire generation series took seconds, not 68.3 s wall-time. Worker
init 3.001 s; short warm TTS 0.128/0.170/0.138 s; English synthetic STT 0.313/0.233 s.
Mixed requests 0.272–0.765 s, RTF 0.0565–0.1307. GPT-OSS 26.758 tokens/s alone versus
14.998 during the mixed batch. First-token 7.353 s included 6.393 s load in the first run;
concurrent first-token 1.266 s was warm. Swap 4,852,678,656→5,926,551,552 bytes;
available memory 15,414,689,792→2,109,652,992 bytes. Peak MLX 2,074,070,674 bytes.
These figures do not prove the earlier worker failure is fixed.

**Repeat after adding warm-up cache release:** init 3.482 s; warm TTS
0.130/0.175/0.141 s; English synthetic STT 0.330/0.229 s. Again 12 mixed segments / 68.3 s,
same retained worker, no failure. All-request range 0.277–0.728 s, RTF 0.0563–0.1364.
The first six requests, fully overlapping the short LLM run, took 0.568–0.728 s,
RTF 0.1081–0.1364; later requests outlasted the LLM and must not all be called concurrent.
LLM alone 26.197 tokens/s versus 14.916 with TTS; first token 8.273 s included 7.359 s load,
versus 1.093 s warm during concurrency. Available memory 17,745,215,488→2,583,855,104 bytes;
swap 5,511,512,064→5,477,957,632 bytes. MLX peak 2,074,070,674 bytes; final reported active
MLX 328,955,344 bytes. Short-run cache/order/other-process effects remain confounders.
The different swap direction is not proof of a cache-release improvement.

**Existing Whisper Base investigation:** installed whisper-cli 1.9.6; model JSON reports
multilingual Base, 51865 vocabulary, ftype 1. Local 147,951,465-byte file SHA-256 matches
[the published artifact pointer](https://huggingface.co/ggerganov/whisper.cpp/raw/main/ggml-base.bin):
`60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe`.
No replacement was downloaded. Forced Hindi and auto both returned unsupported-script
text while reporting hi (first run 0.339/0.379 s; repeat 0.324/0.378 s).

Two known synthetic Hindi samples then tested decoder/backend variants:

- Short greeting: default GPU 0.450 s, CPU 0.982 s, no flash 0.670 s, greedy 0.284 s.
  All returned Roman text rather than Devanagari.
- Technical Hindi sentence: default 0.396 s, CPU 1.616 s, no flash 0.498 s, greedy 0.306 s.
  All returned unsupported-script text (37–38 unsupported letters, zero Devanagari).
- An earlier neutral Devanagari prompt trial produced 38 Latin, 4 Devanagari and 2 unsupported
  letters; it still failed validation. A wider beam 10/best-of 10 trial returned a provider
  error; its cause/exit code were not captured. Neither setting was adopted.

These results establish failure on the named synthetic samples, not a word-error-rate
study, a diagnosis of all Base models, or proof that a particular larger model will solve
the issue. Script counts do not measure meaning. No personal microphone sample or raw
recognized text is retained here. New gates reject the failures rather than invent a fix.

**Live response-layer probe:** real local GPT-OSS with an in-memory test database, fake
prior Urdu history and tools off. Explicit hi/en/hinglish each produced 2 eligible segments,
0 repairs, 0 tool calls and exactly one stored turn. Script counts respectively:
120 Devanagari/0 Latin; 154 Latin/0 Devanagari; 99 Devanagari/22 Latin; unsupported 0 for all.
HTTP request wall-times 5.238/2.348/4.321 s, including generation; no audio hardware was used.
This verifies response routing on these samples, not recognition or pronunciation quality.

**Current deterministic and integration evidence:** 160 tests pass with real-model test
skipped by default; the explicit cached-model test passes separately. VAD tests retain
a 1.2 s pause and low-amplitude speech, reject isolated spikes, cap initial wait 10 s and
capture 30 s. A successful playback-start event replaces the initial null metric. These
are simulated-device correctness checks, not physical audible benchmarks. No physical
playback-start value or sustained thermal result was measured in this update.

## 2026-11-28 — Controlled Base/Small clip and practical acceptance

**Owner-provided controlled benchmark, not rerun by the agent:** identical 9.495 s Hindi
recording, Hindi explicitly selected. Raw personal recording/question is not retained.

- Base: 141 MiB storage; 0.905 s total execution; 0.638 s internal processing. Incorrectly
  returned English and lost part of the intended question.
- Small: 465 MiB storage; 3.268 s total; 3.124 s internal. Preserved Hindi/intent despite
  phonetic spelling errors. Successfully integrated with MOSAIC.

Small took about 3.61 times the total time and 3.30 times the storage in this comparison.
One recording cannot establish WER, accent coverage or universal model superiority.
Wall time and internal processing have different boundaries; their difference alone
cannot identify how much was initialization, file I/O or other overhead.

**Owner-reported practical testing:** English, Hindi, Hinglish and voice system tools
worked with the current configuration. Overlap static/repeated/echo-like symptoms were
absent in a later tools-enabled run. Cause unconfirmed; no permanent-fix claim. No new
individual manual approval-accept/reject result is implied. Quality, excessive length,
transcript-driven wrong answers and sustained latency/memory remain Phase 12 work.

**Fresh local smoke:** the existing Small file loaded and produced nonempty English
transcription from disposable synthetic native speech in 0.616 s. Not the controlled Hindi
clip. Existing-backend English/Hindi synthesis returned 24 kHz WAVs with one reused PID.
The isolated cached-model integration passed after freeing the project's live-worker lock
by a graceful backend stop; it was then restarted with the same env file, health 200 and
API version 0.6.0. No microphone or physical speaker opened in these agent checks.

**Owner-reported storage maintenance:** approximately 1.14 GB Anaconda downloaded archives/
index cache removed, neural environment remained functional; macOS afconvert avoided an
unnecessary FFmpeg installation. No new cleanup or model/environment deletion occurred
here. Installed Small is 487,601,967 bytes; optional retained Base 147,951,465 bytes.


## 2026-11-28 — unreleased playback-policy experiments

**Current measurements:** existing M4/24 GB machine, local GPT-OSS 20B, existing cached
Kokoro/MLX environment, low reasoning, tools off, English synthetic request about CPU
cache in three short complete sentences. `scripts/benchmark_voice_playback.py` uses an
in-memory test database and `SilentDevice`, never a microphone/speaker. The clock starts
at synthetic text submission, not microphone end. Results differ because generated text
length differs; no randomized repeat, p95, semantic/acoustic quality or controlled speedup.

**Initial accelerated experiment, retained for honesty:** the first probe consumed each
packet for only 20 ms regardless of audio duration. Synthetic providers reported Stable/
Fast/Balanced first generated 0.446/0.197/0.181 s; simulated start 0.447/0.197/0.296 s.
Software starvation counts 2/2/1 and waits 0.060/0.175/0.076 s. This accelerated consumer
can outrun synthesis even when real audio would cover it. All three packets per mode
arrived without duplicate/order error. This is not physical continuity evidence.

**Initial real-provider trial:** same accelerated consumer, each mode's worker first
synthesis included cold pipeline work. Stable also loaded the LLM (9.677 s load,
16.238 s LLM total); first generated 24.460 s, simulated start 24.462 s, 31.35 s audio,
synthesis 8.199/0.685/0.615 s. Fast used warm LLM (4.965 s total), first generated 7.268 s,
start 7.269 s, 28.7 s audio, synthesis 5.291/0.568/0.618 s. Balanced warm LLM 4.506 s total,
first generated 6.097 s, start 6.663 s, 29.0 s audio, synthesis 4.431/0.565/0.618 s.
Software starvation 2/2/1, wait 1.255/1.137/0.568 s. Duplicate/order errors zero. These
cold/warm/length differences make comparison especially unfair; no speedup claim.

**Revised synthetic-provider probe:** normal-rate simulated consumption (duration × 1.0),
three 0.2-second audio packets, Balanced target two packets/0.4 s. First generated:
Stable 0.4315 s, Fast 0.1840 s, Balanced 0.1821 s. Simulated start: 0.4317/0.1840/0.2962 s;
LLM complete 0.3657/0.3651/0.3646 s. Per-packet synthesis respectively
0.0616/0.0567/0.0561, 0.0613/0.0522/0.0527, 0.0596/0.0523/0.0540 s.
Software starvation/duplicate/order errors zero; wait zero. No device opened.

**Revised real-provider probes:** Kokoro warm-up excluded before timing; warm LLM load
about 0.010–0.011 s; normal-rate simulated consumption. Balanced uses two packets/0.4 s
for this probe (production CLI default is two/1.0 s). Samples:

- Stable: LLM complete 4.1209 s; first safe segment about 4.170 s; first generated
  5.0059 s; simulated start 5.0062 s. Three packets, 29.375 s audio; synthesis
  0.8357/0.5850/0.6666 s. No software starvation, duplicate/order error or continuity wait.
- Fast: first safe segment 1.4835 s, LLM complete 3.9806 s; first generated 2.3614 s,
  simulated start 2.3615 s. Three packets, 22.2 s audio; synthesis 0.8779/0.8229/0.5259 s.
  No software starvation, duplicate/order error or continuity wait.
- Balanced: repeat captured after an earlier result was unavailable to the report;
  first safe segment 1.8683 s, LLM complete 5.9312 s; first generated 3.5814 s, simulated
  start 4.9425 s. Four packets, 33.6 s audio; first two buffered packets contain 20.25 s.
  Synthesis 1.7128/1.3270/0.6221/0.2072 s, overall RTF 0.1152. No software starvation,
  duplicate/order error or continuity wait. Four packets can result from a longer answer/
  provider-size splitting despite asking for three sentences.

The revised code explicitly reports physical audible latency and physical device
underruns as **null** in silent probes. Any generic zero `device_underruns` or simulated
`time_to_first_audio_seconds` is not evidence of physical success. Fast/Balanced generated
before LLM completion on these samples; Stable intentionally waited. No listening rerun
has confirmed that earlier static/echo/repetition is fixed. Keep Stable default and the
follow-up PR draft until the documented manual matrix passes. Further substantial
acoustic/sustained optimization remains Phase 12 work.


## 2026-11-29 — Phase 7 actual fixture experiments

**Conditions:** existing M4/24 GB Mac, backend Python 3.14, pypdf 6.21.4, NumPy 2.5.5,
PDFium 5.15.2; existing Ollama Nomic/GPT-OSS/GLM-OCR. Six synthetic files (1803 bytes)
and six fixed questions from `backend/tests/fixtures/knowledge_corpus.json`, temporary
SQLite, no personal documents/mic/speaker. `scripts/benchmark_knowledge.py --real
--ocr --answer` labels direct-handler first-safe answer timing separately from HTTP
retrieval requests. Model digest/dimension was verified at runtime; Nomic returned 768
finite normalized components. No download/pull, model deletion or environment reinstall.

**Failed initial probe:** indexing/retrieval/OCR phases ran, but direct route lookup raised
StopIteration before the report printed. Final metrics from that attempt were unavailable;
do not invent them. The benchmark now invokes the handler directly with an explicitly
labeled clock. This is not an application inference bug or an audio test.

**First captured run:** six docs indexed in 1.252 s. Per-doc extraction 0.0639–0.0662 s,
embedding phase 0.0979–0.1330 s (six one-chunk documents). All modes ranked all six expected
sources first: top1 6/6, recall@3=1, MRR@3=1. Semantic request 0.1077–0.1585 s; keyword
0.0534–0.0578 s; hybrid 0.1073–0.1648 s. These include a then-present 50 ms job poll floor.
OCR render 0.1320 s, recognition 4.8826 s; synthetic expected `Violet`/`23` found, 41 output
characters. First-safe answer 14.998 s, complete 15.009 s; zero inline citations. Model
load boundaries were not recorded in that revision. No audible timing inference.

The original chunk probe retained frequent headings: 400/500/600 all gave 41 chunks and
12061 estimated overlap-inclusive tokens, showing heading boundaries dominated. Repeated
text with headings removed is a better size probe; it is still not an accuracy study.

**Revised captured run:** timed waiting removed the artificial poll floor; source
metadata now distinguishes missing inline references. First Nomic embedding phase was
1.0909 s; subsequent phases 0.0809–0.1725 s. Cold/cache/residency cannot be inferred from
one timing alone. Six docs indexed in 2.0912 s; summed embedding phases 1.6734 s, about
3.59 chunks/s including metadata checks/startup, not raw encoder-only throughput.
Extraction 0.0647–0.0687 s, chunking roughly 0.000030–0.000042 s per small document.

- Semantic: top1 6/6, recall@3=1, MRR@3=1; request 0.0536–0.1580 s.
- Keyword: top1 6/6, recall@3=1, MRR@3=1; request 0.00103–0.00181 s.
- Hybrid: top1 6/6, recall@3=1, MRR@3=1; request 0.0496–0.0741 s.
- Duplicate addition: same document, no recomputation, 0.00116 s.
- OCR: render 0.1915 s, model 6.2440 s; same expected words found, 41 characters.
- Generated answer: first safe 18.5113 s, complete 18.5150 s; omitted inline labels
  despite stronger instruction. Five actual supplied sources attached as provided context,
  **not five model-used citations**. Claim entailment remains unproven.
- Heading-free chunk probe: 400 → 40 chunks/14076 estimated tokens/0.00117 s;
  500 → 28/13193/0.00109 s; 600 → 23/12950/0.000969 s. Keep 500/75 as a practical middle
  default, not a demonstrated retrieval-quality optimum. Six-doc ranking alone cannot choose it.
- DB allocation 188416 bytes (184 KiB), growth 24576 (24 KiB), six vectors 18432 (18 KiB).
  Sampled backend RSS maximum 93700096 bytes. This excludes Ollama/parser children and
  is not continuous peak memory or total unified-memory pressure. No cap-scale result.

**Additional warm answer sample:** a `--real --answer` run overlapped complete-suite and
cached-neural validation. Keep this confounder explicit: it is not a controlled speedup
or physical acceptance. LLM load 0.001645 s; first safe answer 1.73134 s, complete 1.73323 s,
one valid inline reference and no stream error. GPT-OSS 23.169 tokens/s, 1433 input/36 output
tokens. The preceding OCR runs may have affected residency; do not equate their 15–18 s
startup with this warm sample as an optimization ratio. Six-mode results remained top1
6/6 per mode, indexing 1.6043 s, sampled backend RSS 97337344 bytes. No OCR in this run.
This single citation success does not eliminate the observed omission limitation.

All accuracy figures are tiny-fixture sanity results, not general document correctness,
WER/OCR fidelity, multilingual retrieval quality, p95, physical first sound, or a proof
of injection prevention. Public references and score units are not confidence percentages.
Manual PDF/restart and English/Hindi/Hinglish Fast/Balanced/Stable/static/echo/identity/
approval/rejection acceptance is still pending for PR #5 and Phase 7.


**Separate end-to-end real scan integration:** `MOSAIC_TEST_RAG=1` selected
`test_cached_real_scanned_pdf_ingestion`: 1 passed, 64 deselected in 7.12 s at that run.
This includes test/fixture/parse/model/database overhead, not isolated OCR latency.
A synthetic rendered image became a raster-only PDF, actual optional OCR indexed it,
and keyword retrieval returned the expected Violet/23 text on page 1 with `glm_ocr`
provenance. It verifies pipeline integration on one disposable sample, not general OCR
accuracy or physical voice quality. No personal data or retained document binary.


## 2026-11-29 — Phase 8 synthetic repository samples

Existing M4/24 GB Mac, backend Python 3.14, Git 2.54.0, existing Nomic/GPT-OSS. No new
model/dependency, personal repository, real GitHub or physical mic/speaker. Four UTF-8
source/doc files, two explicit fixture commits and one owner task; fixture setup hooks
are disabled. Timings use wall clock. Pipeline uses actual local embeddings, not fake
vectors, in `scripts/benchmark_projects.py --real`.

First `--real --answer` sample: 684 initial source bytes, discovery 0.000505 s, parser
0.2612 s, embedding phase 0.8294 s, initial index 1.1214 s/eight vectors computed.
Unchanged refresh 0.05968 s/zero computed. One-file edit to 720 total bytes: 0.4063 s,
two computed/seven reused, three files unchanged; parsing still 0.2663 s. Retrieval
expected path present 3/3 in each mode, but this initial metric was too weak to claim
rank quality. Exact symbol lookup one hit/0.00144 s; Git log 0.01367 s.
Direct ASGI first-safe answer 14.1115 s, complete 17.2339 s, three supplied/cited source
references; model load state not recorded, no audible-latency claim. Backend sampled RSS
84312064 bytes, excluding model services/children and not continuous peak.

Revised metric sample (`--real`, no answer): top-1 expected file 3/3 and MRR over returned
chunks 1.0 for semantic, keyword and hybrid, only three known fixture questions. Semantic
HTTP requests 0.1043–0.1277 s, keyword 0.0317–0.0458 s, hybrid 0.1069–0.1272 s; these
include explicit freshness/Git checks, unlike bare vector-only latency. Initial index
1.1050 s (0.000621 discovery, 0.26244 parse, 0.8130 embedding), unchanged 0.06204 s/zero
computed, changed 0.42304 s/two computed/seven reused. Exact symbol 0.001515 s, Git log
0.01495 s. SQLite allocation 290816 bytes (284 KiB), vectors 27648 bytes (27 KiB, nine
768-dimension float32 vectors), sampled backend RSS 95059968 bytes. Schema/text/FTS/task
rows contribute additional storage; original source repositories are not permanent copies.

These are single small synthetic samples, not general source-code embedding quality,
non-Python understanding, full Git-status equivalence, 300-file cap performance, p95,
continuous memory/model-service pressure, physical voice acceptance or live GitHub proof.
No optimization speedup ratio is inferred between initial and changed work. Owner checks
remain pending for PR #5, Phase 7 and Phase 8; released milestone stays v0.6.0 / 50%.

## Phase 9 plugin architecture

On the local development Mac, a disposable subprocess and TestClient/temp SQLite measured eight capabilities in 26.87 ms including discovery request, 19.88 ms initialization after spawn, 0.18 ms paged tool listing and 0.066 ms raw same-session echo. The real approved path with fresh launch and re-discovery took 42.83 ms. Native RAM invocation took 0.44 ms and mean preflight over 50 calls was 0.154 ms. One exposed echo schema serialized to 284 bytes (about 95 estimated tokens using the byte heuristic). Normal cleanup took 1.93 ms. Forced cancellation and reap took 256.17 ms with zero active operations. Database allocation was 253,952 bytes with zero page growth over the already migrated empty service during this small run. Sampled backend RSS was 82,952,192 bytes, excluding the subprocess and model services. These are single synthetic samples without live Music, external provider, voice or peak-RSS measurements.

## Phase 10 automation — 2026-11-29

Verified disposable measurements on the development MacBook Air M4. Run from the
repo root with `PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_automation.py`.
The benchmark uses a temporary SQLite database and existing system disk read.
It performs no model inference, external plugin call or desktop delivery.

- Idle process CPU 0.001981 s over 10.5012 s of real time, about 0.019% of
  one CPU's time. Whole-process RSS stayed at 78,741,504 bytes across those two
  samples. This includes the imported backend and does not isolate scheduler memory.
- Mean of 30 disk observations through the executor was 0.861 ms. No disk content
  was read or reported.
- A simulated clock moved 24 interval definitions forward 60 s. Reservation and
  dispatch took 9.37 ms of elapsed time. All 24 workflows completed in 49.44 ms
  with two execution slots and a mean recorded workflow duration of 1.25 ms.
- Mean inbox transaction time across 50 inserts was 0.294 ms. The migrated
  database grew from 303,104 bytes to 344,064 bytes across the registry, run and
  inbox samples. RSS after the batch was 79,478,784 bytes.
- Canceling a waiting approval took 0.442 ms. Reopening and recovering one
  simulated outstanding external operation took 0.912 ms. Its terminal state was
  `unknown_outcome`. No actual provider action was in flight.
- Real one-time schedule pickup in one idle sample was 4.26 ms from due time
  to run start after deadline-aware waiting. Earlier fixed-tick pickup was
  4,004.8 ms for a job due one second after the first tick. Both measurements
  use one trial. This comparison does not predict tail latency under load,
  SQLite contention, system wake-up or sleep.

The values are single-host samples. The simulated batch measures real execution
overhead under injected scheduling time, while the one-time probe uses the real
system clock. No continuous monitoring while asleep or powered off was measured.

A repeat after the recovery ledger began marking interrupted steps as well as runs
measured 4.37 ms real due-to-start and 47.84 ms to finish the same 24-workflow
simulated-time batch. Reopening and classifying one simulated external operation
took 1.073 ms. The second trial allocated the same 40,960 additional database bytes.


## Pre-Phase-11 audit

Audit samples used an 18-document retrieval corpus, a 12-cycle mixed workload, and cached-model voice. Real first generated audio and simulated playback have separate clocks. The performance report records measured values and resource limits.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

This closure reran functional tests and provider integrations. The 30-second guest inference budget is a configured limit. No new latency benchmark was taken.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).
# 2026-12-01 live acceptance timings

The disposable loopback runner in `scripts/acceptance/run_all.py` recorded
per-request HTTP elapsed times in `docs/audit/live_acceptance.json`. These are
warm software timings, not physical audible latency. The local guest inference
returned HTTP 429 while inference was busy. The second project indexing request
timed out at the client after 127.72 seconds and needs diagnosis. Previous
project benchmark numbers remain user-reported in
`docs/audit/PERFORMANCE_BASELINE.md`, without a new measurement claim.

Phase 10.6 repeat measured a guest busy response at 0.001 seconds and a bounded Project 1 keyword request timing out at 20.002 seconds while the owner CLI connection stayed active. These are software request durations. No audible measurement was made.

The 2026-12-01 strict follow-up returned a guest busy response immediately while the acceptance CLI remained connected. No new generation throughput or audible latency was measured. The earlier isolated Project 1 keyword request timed out after 20.002 seconds under the same contention. See docs/audit/PERFORMANCE_BASELINE.md.

2026-12-02 verified warm software timings on the disposable fixture. Project 1 keyword retrieval 0.122 seconds; Project 2 indexing 0.443 seconds with eight reused embeddings; Project 2 keyword/semantic/hybrid retrieval 0.059/0.715/0.177 seconds; add/edit/rename/delete refresh 0.568/0.503/0.411/0.347 seconds. Owner-reported guest arithmetic took 9.272558 seconds after CLI termination. A separate private-note challenge took 10.787 seconds, with a later repeat at 3.589 seconds. No physical audible timing was measured. See docs/audit/PERFORMANCE_BASELINE.md.
## Phase 10.7 cached Kokoro samples — 2026-12-02

**Current verification, one warm sample per language:** local cached worker,
English `af_bella` and Hindi `hf_alpha`, speed 1. English generated 1.950 s
of 24 kHz mono audio in 0.133 s, RMS 0.0470 and 0 clipped samples. Hindi
generated 2.925 s in 0.176 s, RMS 0.1099 and 0 clipped samples. These are
generated-waveform measurements from synthetic short sentences. There was no
speaker playback, physical audible timing, or percentile estimate. One sample
per language cannot establish reliability across long turns.

## Phase 10.7 Whisper Small synthetic comparison — 2026-12-02

**Current verification:** two short cached-Kokoro Hindi and mixed-language
sentences were resampled with macOS `afconvert` to 16 kHz. Existing Whisper
Small recognized Hindi in Devanagari with `-l auto` and `-l hi`, but misspelled
the machine-learning phrase. For the mixed-language sample, both hints lost
the English technical terms. A generic prompt and beam size 8 did not restore
those terms. This is a qualitative single-sample comparison, with no latency
series, word-error rate, human microphone input or accuracy guarantee. No
model replacement or download occurred.

## Phase 10.8 live verification

**Current measurement:** three identical warm short arithmetic streams (English, low reasoning, tools off, Stable, fresh conversation) had first answer 0.972/0.729/1.019 s and HTTP total 0.974/0.731/1.021 s. Medians: 0.972 and 0.974 s. Keyword project retrieval median was 0.049 s, semantic 0.143 s (three samples each). Unchanged indexing took 0.075 s with no new embedding computation. Physical audible onset, cold behavior, prompt-processing latency and historical improvement were not measured. Raw samples are in [Phase 10.8 results](../audit/phase_10_8_results.json).

## UAT-10 native microphone recovery

Five minimal synthetic process/IPC launches: 0.021166/0.022699/0.033626/0.033336/0.020245 s, median 0.022699. A synthetic child ignoring SIGTERM was killed/reaped in 0.406012 s with shortened test deadlines. These exclude physical capture initialization and audible onset. Owner-reported pre-fix English 6–8 s and Hindi 4–5 s are one audible observation each, not comparable software clocks.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

The actual production worker entrypoint with a synthetic driver measured
0.045602/0.042769/0.043044/0.043322/0.042591 s, median 0.043044 s.
Module imports and simulated VAD/IPC are included; physical driver startup,
real-time frame acquisition and audible onset are excluded.

## Phase 10.9 Package D — timing

Phase 10.9: resident GPT-OSS first content median 0.856 s, first sentence 2.489 s, total 3.434 s (three identical low-reasoning prompts). Three Kokoro fresh-worker initializations median 0.542 s; cold pipeline 2.868 s; immediate warm 0.155 s. Software WAV generation only. No physical/STT measurement or controlled cold LLM trial. See [raw samples](../audit/phase_10_9_benchmark.json).

## Phase 10.9.1 RAG compatibility

Metadata-only GPT-OSS probe: capacity 131072, bounded RAG 8192. This is not an inference latency or citation accuracy benchmark. Existing owner migration evidence remains owner-reported; new-code live acceptance requires supervised restart.

See [the evidence report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md). No release or Phase 11 completion claimed.

## Phase 10.9.1 targeted live follow-up — 2026-12-04

**Current verification:** disposable PID 78419 serves `3a6852c`, with new
compatibility metadata. Twelve scoped checks passed, including both projects'
semantic/hybrid isolation and a below-23-percent RAG answer genuinely citing
research.pdf page 1 in ordinary and streamed chat. Original PDF evidence and
unchanged index/source snapshots were checked. Ordinary/stream times were
60.951/11.975 s; these are individual software observations, not a controlled
performance comparison or physical onset.

**Separate failure:** a single disposable cached OCR diagnostic passed tags/show
and failed at OCR chat after 28.178 s with knowledge_model_unavailable. The
previous HTTP 504 is not erased. Precise upstream cause is unconfirmed. No
new model, timeout increase, backend restart or broad acceptance repeat was
performed. Study [the report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md) and
content-free JSON evidence to distinguish model metadata, execution and
citation entailment. Physical release gates and Phase 11 NO-GO remain.

## Phase 10.9.2 — targeted OCR investigation, 2026-12-04

**Actual failed cold samples:** direct 1.283 s (HTTP 500), mediated 2.630 s
(HTTP 503). Both began with no resident models. The PNG bytes were identical;
no successful load/prompt/eval durations or warm inference exists for these
trials. Do not compare the two elapsed numbers as an optimization result.
Available RAM snapshots are not peak-memory measurements or OOM proof.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

**Not measured:** no new load/inference/cold/warm timing. Native weights are 2.067 GiB; an estimated 4–6 GiB small-image budget includes uncertain runtime overhead. Conditional F16 KV math gives 16 layers × 8 KV heads × 128 × K/V × 2 bytes = 64 KiB/token, 256 MiB at 4096 tokens. This is planning arithmetic, not observed peak memory.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

**Actual single-image samples:** cold wall/load/prompt/generation
6.820563/4.445659/0.363062/0.220452 s; warm
0.484688/0.132182/0.024286/0.227214 s. Same worker remained resident at 4096.
Reported residency 3,752,590,784 bytes; sampled cold process-tree peak RSS
2,987,638,784 bytes; minimum available RAM 7,670,317,056 bytes. OCR swap stayed
constant. GPT/Nomic smoke walls were 27.411657/0.790334 s. See raw stage fields;
no statistical, physical-audio or broad OCR-quality result is claimed.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

**Actual integration samples:** two-page raster ingestion 11.129837 s, OCR
stage 9.713175 s, embedding 0.755805 s. Page-1/page-2 retrieval: keyword
0.003794/0.001778 s, semantic 0.135446/0.164952 s, hybrid 0.151264/0.143872 s.
One accurate cited RAG answer took 88.791964 s. These are individual software
samples, not repeated cold/warm or physical voice measurements. Earlier
standalone results were not rerun; long RAG timing is retained without a new
optimization cycle.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Actual synthetic HTTP samples, unchanged port 8001:** low voice 422 in 0.030528 s;
ordinary text 200 in 4.455965 s; explicit default voice 200 in 15.254302 s with one
speech segment. No synthesized/device/audible timing and no controlled cold/warm
classification. Owner STT 0.827947 s is separately user-reported. These establish a
validation difference, not a throughput improvement. Fake-client PTY before fix:
3 unbracketed chat dispatches, 2 bracketed dispatches plus 2 rejected fragments;
readline-only experiment: 3 and 4 dispatches. New PTY regressions require zero
pasted dispatches. Earlier 88.791964 s RAG remains future resource-management work.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — targeted voice deployment verification

**Actual single post-restart sample:** first answer token 13.470385 s; first speech
segment 13.477796 s; first generated audio 19.221869 s; total 19.227860 s from
synthetic reply dispatch. Kokoro generated 2.9 s/24 kHz PCM, server synthesis
5.629344 s, client synthesis 5.743954 s, RTF 1.980674. Includes possible startup;
not a controlled cold/warm comparison. Worker completed 0→1; sampled ending RSS
405,749,760 bytes excludes other processes/GPU accounting. No speaker/microphone
was opened; time_to_first_audio_seconds is correctly null. Physical audible
latency and quality remain unmeasured.

[Evidence, source functions and limits](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification). PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — owner physical English functional PASS

**Owner-supplied software diagnostics for a physically confirmed functional case:**
Whisper 0.825921 s; audio 2.975 s; Kokoro synthesis 1.820499 s; software playback-start
25.306228 s; end-to-end 28.477013 s. Model load/prompt/generation:
11.727462/2.969371/1.051563 s. Available memory 1,919,467,520 bytes. Capture reaped,
transports released; zero clipping, duplicate/order errors, device underruns or
buffer starvations. Owner heard clear natural English. Independent human-measured
heard onset is **NOT MEASURED**; do not rename the callback metric as physical
latency. These single diagnostics do not establish memory pressure as a cause or
a controlled cold/warm benchmark. Optimization deferred to resource management.

[Owner evidence and provenance](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

**Owner-reported Hindi sample, not an agent rerun:** Whisper 1.092086 s; endpoint
wait 2.123498 s; capture-to-transcript 1.149063 s; LLM total/load 13.985421/7.608684 s;
worker init 4.809649 s; actual Kokoro synthesis 0.300180 s; complete synthesis
pipeline 5.159329 s; audio 3.0 s; software start/end-to-end 27.863693/31.076063 s.
No fallback/clipping/order/underrun faults; reaped capture and released transports.
Human heard onset unmeasured. These clocks are not independent audible timing or
a controlled cold/warm benchmark. Recognition accuracy failed this case. Perceived
transcription delay is retained; endpoint/loading/startup optimization is deferred.
A single fake-client marker probe produced one status dispatch/zero chats.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — completion evidence and MVP-first planning

**Owner-reported Hinglish attempt 2 completion:** transcription 0.915719 s;
endpoint 2.132874 s; software playback start 64.910059 s; response 153.061370 s;
reported end-to-end 159.064868 s. First answer/safe token 20.209640/55.597169 s;
one repair 20.032484 s; LLM total/load 49.547881/8.069940 s, 388 output tokens;
Kokoro initialization 7.789479 s, synthesis pipeline 21.287211 s; audio 93.375 s,
10 segments, **4 device underruns**. No fallback, clipped samples, duplicates or
sequence errors; capture reaped and both release flags false. Speaking/idle
completed; owner heard Hindi rather than Hinglish. Acoustic quality and independent
heard onset remain unverified. Counters neither prove a cause nor audible severity;
these overlapping clocks are not summed or called a controlled model comparison.
The duplicated report is one update, not another trial.

[Completion source](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass); [short dependency roadmap](../ROADMAP.md#proposed-mvp-development-sequence--planning-only). PR #10 draft, Phase 11 NO-GO.


## Independent resource foundation measurements

**Current verification, isolated worktree:** affected selection 360 passed / 2
integration cases deselected in 17.85 s; final deterministic suite 657 passed / 2
deselected in 36.46 s, one preexisting deprecation warning. Read-only HostMonitor
microcheck: 10 reads after priming, median 0.030 ms, max 0.060 ms; native pressure
normal, memory/CPU/storage/own-RSS available. No services or model inference.
**Not measured:** live idle RSS/energy, concurrent development workloads, peak
model memory, pressure recovery, enabled eviction or audible onset. Default model
budgets are planning assumptions. The prior 88.792 s RAG observation is retained
for later performance work, not a new OCR investigation.
[Conditions and source](phases/MVP_RESOURCE_FOUNDATION.md).


## Fresh-install failure and focused compatibility recovery

Resource commit `2c6cd5a`: remote deterministic job failed **280 / 377 passed / 2
deselected**, 39.16 s, before advisory stage. Traceback shows upstream native logger
signature incompatibility, not a resource/performance result. Synthetic reproduction
failed once before correction; post-correction focused selection **76 passed**,
1.41 s, with existing deprecation warning. Native FastAPI telemetry explicitly off;
no installed package changes. Latest CI result is linked from PR #11 checks.


## Bounded MVP live measurements — 2026-12-05

[Full conditions/content-free numbers](../MVP_RESOURCE_ENGLISH_CAPTURE.md) and
[JSON record](../benchmarks/MVP_RESOURCE_ENGLISH_CAPTURE.json). Ten-second process
idle: 0.32% mean CPU, 86.19 MiB RSS; native pressure normal. GPT-OSS/Qwen cold
comparisons blocked by headroom, load/prompt/generation/quality unmeasured, no retries.
Kokoro new-worker pipeline 5.126210 s vs warm 0.256314 s, both 2.9 s generated
speech; actual synthesis 0.205309/0.222559 s. Neither is audible-onset evidence.
Logical reservation deferral 503/0 rows → recovery 201/ready/0.772815 s/0 reservations.
Capture repeated 34.8 s source: word completeness failed despite full frame coverage.
Nonrepeating 32.625 s: 1.897636 s, 2 chunks, peak Whisper RSS 905,101,312 bytes,
no word deletions after number-format/overlap accounting, no physical accuracy claim.
197 affected checks (6.46 s), then 15 Capture safety checks (0.35 s) after transport
hardening. Latest deterministic CI is on draft PR #11. No model-performance comparison,
GPU-utilization measurement or sustained-workload guarantee is inferred.


## Capture Core focused synthetic evidence

[Measurement JSON](../benchmarks/CAPTURE_CORE_REPETITION.json), existing Small and
unchanged flags, installed macOS generated voice: single 3.315375 s source → one
occurrence, 0.926549 s; seven repeated copies/23.207625 s → one occurrence,
0.630798 s; same source in three ≤8 s requests → eight occurrences, 2.252064 s.
Zero reservations remained. These are request timings, not controlled cold/warm,
physical onset or accuracy PASS. Actual decoder cause remains unconfirmed.
Final affected selection: 170 passed (12.07 s); 34 Core-specific checks passed
after the final interface/transport changes (7.23 s). Newest deterministic/targeted results are on PR #11.
Accelerated 30-minute frame/silence tests are not a 30-minute physical recording.


## Capture physical review and processing verification — 2026-12-05

Owner physical lifecycle: 122.2 s/17 chunks, full frames and reaped worker. Private
journal: pause 63.645649 s, recording 95.076205 s, captured wall gap 31.553347 s.
No new STT/LLM/audio latency inference. Recognition/linguistic completeness OPEN.
Private deterministic output: 15 meaningful blocks + 2 annotations, coverage/lexical
checks pass, raw unchanged. One real formatting admission returns resource_memory_budget,
zero reservations, lock released; no model inference or quality benchmark. Focused
214 tests pass (8.77 s). Final deterministic CI evidence is on draft PR #11.
[Content-free record](../audit/CAPTURE_FIRST_PHYSICAL.md).

## Personal knowledge/productivity — 2026-12-05 synthetic checks

25 new tests are included in the final affected 268 passed, 1 integration deselected
in 18.04 s. Temporary SQLite, fake models and controlled scheduler clock only.
These are test-run durations, not user latency, semantic quality, wall-clock reminder
accuracy or physical notification benchmarks. No new inference/voice/OCR measurements.
[Scope](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md#14-experiments-and-measurements).

## Targeted library acceptance/contract — 2026-12-05

Actual new localhost deployment: schema 5→6/FK/auth PASS, one approved synthetic
inbox notification, zero cancelled deliveries after due time. Personal import was
explicitly owner-approved: 17 source links match, originals unchanged. No model
inference or latency/physical notification benchmark. Contract 1.0.0 exports 99
paths/132 operations; 3 focused checks passed (1.29 s). Test duration is not user
latency. Prior 771-test CI is reused for unchanged app code; new CI is on PR #11.

## Priority 1 verification — no latency claim

Synthetic affected 88 passed/10.13 s plus 11 stream/CLI/contract checks/1.55 s.
These are runner times, not hardware/voice performance. Read-only port-8003 status
healthy/STT ready, local pressure normal with Capture preflight headroom at sampling.
No recording, inference or benchmark was run; physical results remain pending.

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). The Qwen attempt was denied before load; it contributes no model peak, latency, generation or quality measurement, so the 7 GiB estimate remains uncalibrated.


## Qwen3 1.7B owner preflight — 2026-12-05 (before calibration)

A one-minute baseline ran after the approved artifact pull, with no resident Ollama model,
active request or reservation. Three samples at 30-second intervals measured available
memory 8.197/8.224/8.191 GiB, normal macOS pressure, CPU 20.0/20.8/21.3%, compressed
memory 4.245/4.243/4.243 GiB and swap used 3.005 GiB. Pageout/swapout deltas were zero.
Backend RSS was 94.69–96.02 MiB and is a separate overlapping view, not an extra charge
against available memory. Minimum available memory exceeded the 7.5 GiB base cold threshold
by 0.691 GiB; there were no active reservations.

This verifies only preflight host state and predates the cold calibration. See
[the full measurement and procedure](../integration/I02_LIGHTWEIGHT_CALIBRATION.md).

## Qwen3 1.7B cold calibration — owner-reported, 2026-12-06

The owner reports one bounded cold calibration completed at 58.271 generated tokens per
second and produced 128 tokens. The calibration runner suppresses token text, so no visible
text content/event count is recorded; this result does not establish frontend stream
rendering. Peak available-memory, compressed-memory, swap/pageout and residency details
from that run were not included in the report and remain unreported here. No calibration
was repeated during the auth investigation. The subsequent frontend acceptance failed at
the unlock POST before chat submission. Do not classify the auth failure as inference
failure or use the throughput measurement as a memory-peak result.

## I02 owner-reported Qwen3 1.7B calibration interpretation — 2026-12-06

The owner reported 128 generated tokens at 58.271 tokens/second in 4.436934 seconds, with null first-visible-content and first-streamed-token timestamps. The run did not record hidden-thinking character count or Ollama termination reason. Output-cap exhaustion is observed; thinking-only generation is a source-supported inference. The auth/empty-response fix used fake streams and made no additional real-model performance measurement.

## Resource admission snapshots — 2026-12-06

Owner-reported 8.22 GiB terminal and later 7.22 GiB frontend samples differ by 1.00 GiB; their exact timestamps and admission-time bytes were not retained. New read-only local observation: 8,165,720,064 available bytes (7.60 GiB), empty Ollama residency, and 3,075,538,944 swap bytes already used. A separate two-second pair showed normal pressure, unchanged swap used and zero new pageouts/swapouts. No real model was loaded in this investigation. The 1.76 GiB residency, approximately 1.32 GiB available-memory reduction and 58.271 tokens/second remain owner-reported earlier calibration metrics; no budget recalibration follows from these alone.

Current verification, 2026-12-06: Qwen3 1.7B read-only one-minute preflight sampled 7.317/7.242/7.280 GiB available, normal pressure, zero additional swapouts/pageouts and no resident model; blocked before inference. A separate 1280×633 synthetic browser sample held about 60 FPS across several visual modes but did not measure host RAM savings. See [provenance](../integration/I02_CALIBRATION_CAMPAIGN.md).

I03 preparation has no generated-audio, device-stream or physical audible timing measurements. Deterministic [voice fixtures](../../frontend/particle-preview/tests/voice-session.test.mjs) verify control flow only.

## I03 fixture timing status — 2026-12-06

No generated-audio, device-stream or physical audible timing was measured. The browser flow and deterministic tests are synthetic lifecycle checks; their durations are not voice latency benchmarks.

## I04 fixture performance status — 2026-12-06

No device-stream, transcription, physical audible or app-memory benchmark was run. Synthetic `CaptureFixture.advance` duration and frame counts are deterministic arithmetic, not measurements.

## I05 performance status — 2026-12-06

No owner-data, model, memory, native or physical performance measurement was run. Synthetic fixture and build durations are verification costs, not application latency benchmarks.

## Personal alpha measurement status — 2026-12-06

The isolated browser showed one halo and an 800×600 body scroll width of 800 pixels; screenshots are linked in the [candidate record](../integration/PERSONAL_ALPHA_CANDIDATE.md). These are visual/layout observations. No FPS, CPU, process/host memory, native WebView, real inference, device-stream or physical audible timing was measured in this consolidation.

## I11 native shell one-run measurements — 2026-12-06

At 1440×868 CSS/2× with the same production Next frontend and ambient particle
motion, isolated Chrome `requestAnimationFrame` samples were 54.1/55.2/55.1 FPS
and native WebKit 23.2/42.8/46.3 FPS, each over 10 seconds. Settled WebKit
p95 intervals were 57/54 ms versus 33.3 ms in Chrome. Host available memory
read 6.54 GiB during Chrome and 6.72 GiB during native, with 54%/55% free
pressure readings; these were not synchronized causal measurements. RSS and
unified-memory GPU values were not summed. Two short minimized native
WebContent CPU snapshots remained 56.5%/45.6%. Full conditions, process
snapshots and limitations are in the [spike record](../spikes/I11_PERSONAL_ALPHA_NATIVE.md).
No model, device-stream, generated-audio or audible timing was measured.

## I11 follow-up rendering samples — 2026-12-06

With the same production frontend at 1440×868 CSS and DPR 2, three 8-second
`requestAnimationFrame` windows gave Chrome face 60/60/60 FPS and orb
59.8/60/60. Native face before the mask cadence change gave
13.1/17.2/32.6; native orb 57.5/60/60. A separate post-change native face
run gave 38/47.6/46.9. Native face-only was 34.6/56.2/58.7 and halo-only
60/60/60. These are one sequence with varying host conditions and scheduler
timings, not GPU presentation or a production benchmark. Process CPU groups
are not comparable memory totals. One actual hide sample yielded zero rAF,
draws and sampled WebContent CPU, but true repeated minimize is pending.
The [full record](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md) includes
median/p95 intervals, CPU, host context, failed trials and visual limits.
No inference, generated audio, device stream or physical audible timing ran.

## I03 live native voice — pending physical measurements

No new-device timing or memory benchmark was run for the [opt-in voice path](../integration/I03_VOICE_PREPARATION.md). The earlier 58.271 tokens/sec Qwen3 calibration is owner-reported and does not measure speech. Record generated-audio duration, playback device-stream start and physically audible time separately in the owner trial. Do not infer an OOM from a worker exit signal.

## I03 playback follow-up — no new physical benchmark

The owner reported silence, not a timed generated-audio, device-stream or audible sample. [Audio diagnostics](../../frontend/particle-preview/lib/voice/audio-diagnostics.ts) can report WAV byte count, duration, rate, RMS and peak on the next supervised run. `playing` is not evidence of physical sound. No timing or memory savings are claimed.
## Unreleased fixture-only native orb probe after `6699bfe`: three 10-second frame samples reported approximately 60 FPS at 330×370 CSS pixels and DPR 2 after the size fix. The earlier failed probe reported 1440×900 CSS pixels despite a 330×370 host, so it is a defect observation, not a comparable performance baseline. No screenshot, WebContent/GPU attribution, idle CPU, memory pressure, microphone endpoint overhead or physical audible timing was captured. Do not infer production performance or a resource saving from these samples.


## Personal persistence correction — 2026-12-11

Read-only recovery inventory found a schema-6 personal DB (1 conversation/16 messages), temporary DBs with 1/20 and 1/8, and one empty temporary DB; all zero notes/tasks/memories. Private snapshots passed integrity checks. These are record counts, not performance measurements; no audio or inference timing ran. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** No real latency benchmark, generated audio, device-stream or audible measurement ran in this follow-up. New timing fields and fixture ordering assertions are instrumentation, not measured performance improvements. Cold/resident labels originate in actual admission, not estimated model load time. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.

Verification for the sentence/scheduling checkpoint: 133 frontend integration tests, 281 focused backend tests (one optional integration excluded), TypeScript and production build passed. These test durations are not application latency measurements; real before/after median/tail results remain unmeasured pending owner approval.


**Native owner-session preparation — 2026-12-11:** Authenticated old-session point telemetry: 6.957 GiB available, normal pressure, CPU 19.4%, zero active model requests and reservations. No inference, generated audio, playback or audible latency was measured; native consolidated acceptance remains pending old-session closure. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

No N00 benchmark executed. Existing 32.625 s file / 1.897636 s processing sample implies RTF ≈0.058, while a different repeated-speech fixture omitted words. Historical RSS is not total unified-memory allocation. Future paired corpus and safety stop conditions are in the audit.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

N01 has no physical timing, RAM savings or WER result. Baseline:81 backend/135 frontend; focused implementation selection:143 backend/137 frontend,7 Rust. Synthetic passes do not establish audible or device behavior.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

No new audio, WER, host-memory savings, physical latency or native minimized CPU measurements. Tests use synthetic journals/fake input. Baseline counts are not physical acceptance. Final deterministic/build counts are in PROJECT_STATE and the N01B acceptance record.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

No physical dictation, keyboard, screen assertion, microphone, inference latency or memory savings measured. Tests exercise critical-pressure text saves and fake power process lifecycle. See PROJECT_STATE for exact automated counts; no synthetic pass closes N01.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — One approved native startup reached authenticated readiness. The visible dashboard was 1440 × 900 logical points. No timing, memory delta, speech accuracy or audio latency measurement was made.


- PA-REPAIR-01 · No physical timing or speech accuracy measurement was made. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · No physical keyboard latency or speech accuracy metrics were measured. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Read-only sample showed 24.00 GiB total, 10.33 GiB available and no resident models. No inference measurement followed. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Synthetic acoustic check median 0.65 ms, p95 0.69 ms and 0.19 MiB RSS delta. Physical costs and recognition rates remain unmeasured. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · Armed capture used 0.77% of one core and 50.1 MiB RSS across 12 seconds. The separate disabled sample had no capture worker. Energy remains unmeasured. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

Master shutdown verification uses synthetic track and worker lifecycle evidence. Actual indicator-clear time, idle energy and physical restart behavior were not measured.


## macOS microphone coexistence

The Core Audio read-only probe reported that the default shared input was available. No physical detection rate, latency, resource usage or coexistence result was measured.


## PA-REPAIR-03

Fixtures cover new review and source boundaries. Physical screen capture, speech completeness, recording resource usage and native restart timing were not measured.


## PA-STABILIZATION-01

A four-second read-only sample of the running checkpoint showed 7.02 GiB available, normal pressure and zero additional swapouts. No WebView/GPU attribution or after sample was measured.

## PA-STABILIZATION-02

A four-second read-only point sample showed 9.55 GiB available, 5.19 GiB compressed, normal pressure and zero added swapouts or pageouts. Local Ollama reported no resident models. GPU allocation and worker-release savings were unmeasured. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

Native visual performance, foreground or minimized CPU comparisons, and any GPU or admission impact still need an authorized like-for-like run. See [recorded verification](../integration/PA_STABILIZATION_03.md). [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

No new native performance comparison. The source change removes the floating control backdrop filters and adds no renderer or background worker. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

Four-second host sample and a synthetic file-backed Capture run are documented in the current evidence index. No foreground, minimized or GPU comparison was performed. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
