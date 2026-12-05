# Bounded MVP resource and English verification

2026-12-05, branch `codex/mvp-resource-foundation`, baseline `b8437c8`.
[Content-free measurement record](benchmarks/MVP_RESOURCE_ENGLISH_CAPTURE.json).
Independent disposable port **8002** (initial PID 62850, updated probe PID 73096),
private SQLite data and generated speech only. Normal owner development applications
remained open. Ports 8000/8001, acceptance fixture, shared daemon/settings and model
tags were unchanged. No downloads, installs, exclusive unloading or memory stress.
PR #10/#11 stay draft; Phase 11 NO-GO. This does not close physical release gates.

## Resource results

Owner GET /resources succeeded; missing/guest credentials returned 401. Enabled
policy/exclusive=false was verified. Ten one-second idle samples: mean process
CPU **0.32%**, maximum **2.3%**, RSS **90,374,144 bytes (86.19 MiB)**. This is a
short process sample, not battery/long-run/whole-system utilization evidence.
Native pressure was normal; initial available memory **10,933,600,256 bytes**.
Ollama 0.24.0 reported no resident models before the chat probes. Both installed
chat models were rejected with `resource_memory_budget` before inference. No
answer/load/prompt/generation/cold-warm comparison or correctness score exists.
These comparisons are **blocked by available resources**, not failed model quality.
They were not retried after the owner confirmed normal applications should stay open.

Background check used a separate disposable in-process backend, native host metrics
and actual installed Nomic. A **logical fixture reservation**, allocating no memory,
returned 503/resource_background_deferred with document rows **0 → 0**. Clearing
it allowed the same synthetic text upload to finish **201/ready in 0.772815 s**,
with zero remaining reservations. This proves controlled policy recovery, not
recovery from actual macOS pressure. No retrieval/OCR acceptance was repeated.

## Budget arithmetic and limits

Cold memory gate is `available >= reserve + other in-flight reservations + model
estimate + request headroom`. All values below are GiB (1024³ bytes).

- Qwen: **7 + 0.5 + 4 = 11.5**; GPT-OSS: **16 + 0.5 + 4 = 20.5**.
- Model estimates are **total cold footprint assumptions**: weights + context/KV
  + runtime workspace. They are not weight-only figures followed by another KV charge.
- Installed tag artifact sizes: Qwen **4.866522 GiB**, GPT-OSS **12.846144 GiB**.
  Disk artifacts approximate weight storage; they are not measured Metal residency.
- Conditional F16 KV arithmetic at **4096 tokens**, using installed /api/show
  dimensions: `layers × KV heads × (key dim + value dim) × 2 bytes × tokens`.
  Qwen: 36 × 8 × (128+128) × 2 × 4096 = **0.5625 GiB**. GPT-OSS:
  24 × 8 × (64+64) × 2 × 4096 = **0.1875 GiB** as an all-full-attention bound;
  sliding-window layout can lower actual use. Cache type/context/allocation strategy
  were **not measured**; ordinary voice currently leaves context to the runtime.
- After artifact size + that conditional cache, model estimates leave **1.570978
  GiB Qwen / 2.966356 GiB GPT-OSS** uncalibrated runtime margin. The additional
  **0.5 GiB request margin** may overlap that workspace conservatively; no measured
  component accounting justifies subtracting it yet.
- The **4 GiB system reserve** protects normal workloads; it is not another model
  allocation. Kokoro/local transcription have a separate **1.5 GiB cold-worker
  estimate**. No extra 1.5 is included in the quoted 11.5/20.5. Resident voice RAM
  is already reflected in available memory; warm Kokoro requests reserve only 0.5.
- Other reservations are added once by identity. During an in-flight cold load,
  available RAM can fall while its **full estimate remains reserved until the first
  response**. This intentionally double-buffers partially allocated memory and can
  defer concurrent work unnecessarily. After `ModelLease.loaded`, only 0.5 remains.
  A regression demonstrates the transition. It is not an accounting correction
  that can safely be replaced by subtracting uncertain process/RSS/Metal values.

Assessment: these are conservative, **uncalibrated** estimates, potentially
restrictive near Qwen's threshold, not proven minimum requirements or calibrated
Apple Silicon peaks. Known Qwen artifact + conditional KV + safety alone is
**9.929022 GiB before runtime overhead**; GPT-OSS is **17.533644 GiB**. With roughly
9–10 GiB currently available, a reduction is not justified by the evidence. macOS
reclaim/compression and overlapping unified-memory views mean available bytes are
not an exact maximum allocatable capacity either. Keep safeguards and budgets;
calibrate future exact-context peaks when resources permit. Do not sum RSS,
size_vram and MLX peak as independent allocations or force a load for calibration.
Owner's earlier English timings remain separate: load 11.727462 s, prompt
2.969371 s, generation 1.051563 s; they do not provide a controlled model comparison.

## English controls and worker retention

Fresh Kokoro worker: pipeline **5.126210 s**, initialization **4.892504 s**, actual
synthesis **0.205309 s**. Warm pipeline **0.256314 s**, actual synthesis **0.222559 s**.
Both generated **2.9 s** audio, fallback=false, zero clipped samples; worker RSS
843,513,856 → 845,824,000 bytes; MLX allocator peak 1,203,136,906 bytes. These
are overlapping/different memory views, not additive. No playback was performed.
Existing 180-second idle retention is retained: warm reuse helps, while existing
idle/pressure cleanup and admission stay intact. No shared-model TTL changes.

English voice instructions now prefer one/two short sentences, preserving explicit
detail/examples/code and uncertainty/safety. No hard truncation or answer token cap
was added. `/reasoning off` is an **explicit** Qwen3 option, validated against local
capabilities/architecture (legacy metadata supported). Boolean false reaches the
stream/repair unchanged. GPT-OSS off is rejected; low/default/high remain as before.
No automatic model selection, hidden fallback or claimed LLM speedup: live answer
quality/conciseness and cold/warm timing comparisons remain blocked.

## Capture development and evidence

[File-based English Capture](CAPTURE.md) now proceeds independently, without new
microphone behavior, chat/tool execution or a decoder/model change. Existing 30 s /
2 MB upload limits remain; input is streamed into 24 s chunks with 0.5 s overlap.
A new resource lease protects each existing local transcription process, separate
from Kokoro's reservation identity. Authentication/cancellation remain unchanged.

Generated repeated-sentence source: **34.8 s**, 2.868339 s wall transcription,
Whisper peak RSS 905,003,008 bytes. Each chunk returned just one sentence despite
multiple repetitions: **word completeness failed**. Audio-frame coverage alone
cannot close it. Capture retains raw text and adds a conservative sparse-transcript
review warning; it never invents words or silently deduplicates them. Sparse text
can also mean silence, so this warning is not proof of an STT defect on all inputs.

Generated **nonrepeating** source: **32.625 s**, **1.897636 s wall**, two chunks
(1.227153 / 0.662185 s backend transcription), Whisper peak RSS **905,101,312 bytes**.
Both covered all 522,000 source frames with intended 8,000-frame overlap, zero
reservations afterward; minimum available **10,300,686,336 bytes**, pressure normal.
Source alignment found no deleted words: `nine` → `9`, plus one repeated `Friday`
from the explicit overlap. All ten selected keywords appeared. Raw files are not
identical and are not rewritten. This supports the synthetic path, not general
STT accuracy, extended microphone capture or human audible quality.

Harness-only failures: an incorrect upload URL returned 404; reusing its collection
name conflicted; correcting the harness used a new disposable database. One synthetic
TTS fixture exceeded the existing 500-character neural limit (422); it was split
into two valid requests. A mistyped test filename collected no tests; the corrected
focused selection passed. None was treated as an application regression or a reason
to change limits. Final affected checks: **197 passed** (6.46 s); newest CI result
is on PR #11. No extra comprehensive acceptance cycle was started.
