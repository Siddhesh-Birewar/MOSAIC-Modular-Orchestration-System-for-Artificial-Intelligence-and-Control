# Acceptance performance baseline

## Outstanding RAG performance observation — deferred resource-management work

The verified Stage 3 RAG request took **88.791964 s (88.792 s rounded)**.
It returned correct, source-supported page citations. The owner classified this
as an outstanding performance observation for the future resource-management
milestone after backend reliability closure, **not another OCR investigation**.
Root cause and controlled attribution remain unconfirmed. Do not repeat the
successful RAG/OCR/project tests without a specific regression reason.
[Original measured evidence](phase_10_9_3_integration_results.json).
No optimization, model change or new feature is authorized during physical
acceptance; existing mandatory release gates remain unchanged.

## Phase 10.9.2 failed OCR load observations — 2026-12-04

Standalone HTTP 500: 1.283 s. Disposable MOSAIC ingestion HTTP 503: 2.630 s.
Both started without resident models; neither reached successful inference.
Ollama returned no load/prompt/eval timing fields. These are failed cold attempts,
not a latency comparison, warm benchmark or successful OCR throughput result.
The synthetic PNG was byte-identical across paths. Available memory before/after
the mediated request was 10,793,975,808 / 10,738,843,648 bytes, not peak usage.
[Raw evidence and limits](PHASE_10_9_2_OCR_INVESTIGATION.md).

## Phase 10.9 controlled software stages

See [the report](PHASE_10_9_RELIABILITY_REPORT.md#d-latency-and-clocks) and
[raw samples](phase_10_9_benchmark.json). Three identical resident GPT-OSS
trials measured raw-content median/range 0.856 / 0.769–2.384 s, first sentence
2.489 / 1.924–3.636 s, total 3.434 / 3.073–4.093 s. Three fresh Kokoro workers
measured initialization median/range 0.542 / 0.512–0.700 s, cold pipeline
2.868 / 2.403–3.565 s, immediate warm 0.155 / 0.151–0.158 s. No hardware
playback, STT or controlled cold LLM trial was measured. Memory safety floors
and retention defaults were preserved. Owner Fast/Balanced logs are individual,
noncomparable trials with different loading and confirmation conditions.

## Phase 10.8 warm measurements on restarted `64275f5`

Three identical short arithmetic voice-stream requests (fresh conversation,
English, low reasoning, tools off, Stable) had first answer times
0.972/0.729/1.019 s, median 0.972 s, and HTTP totals 0.974/0.731/1.021 s,
median 0.974 s. No playback occurred. Project keyword retrieval measured
0.081/0.049/0.042 s, median 0.049 s; semantic 0.143/0.140/0.159 s, median
0.143 s. Unchanged incremental indexing took 0.075 s with zero new embeddings.
Under confirmed owner inference contention, scoped project keyword returned
in 0.122 s and ordinary knowledge keyword in 0.003 s. Completed guest
inference after disconnect took 6.041 s including generation and one busy retry.
This does not measure exact lock-release time. Raw software metrics are in
[focused results](phase_10_8_results.json). No historical improvement,
percentile, changed-file indexing or physical audible latency claim is made.

Per-request software elapsed times appear in [live_acceptance.md](live_acceptance.md).
They include local HTTP round trips on a warm, already running backend. The
synthetic fixture is small and these values cannot predict general workload or
physical audible onset. Existing project measurements from the owner's acceptance
brief are initial indexing 1.017 seconds, unchanged refresh 97.28 milliseconds,
exact symbol lookup 3.59 milliseconds, and project-aware answer 17.09 seconds.
Those measurements were reported before this run and were not remeasured here.

No microphone, speaker, cold model load, battery or sleep/resume benchmark was
collected in this session. The current live runner records each checked API
operation's duration and only labels local-model requests when explicitly enabled.
The current repeat returned guest HTTP 429 in 0.001 seconds and Project 1 keyword
retrieval timed out at 20.002 seconds. Ollama reported `gpt-oss:20b` resident.
These measurements characterize lock contention, not model generation speed.

The 2026-12-02 idle follow-up measured Project 1 keyword retrieval at 0.122
seconds and Project 2 indexing at 0.443 seconds, with eight cached embeddings
reused and none computed. Project 2 retrieval took 0.059 seconds keyword,
0.715 seconds semantic and 0.177 seconds hybrid. Its incremental add, edit,
rename and delete refreshes took 0.568, 0.503, 0.411 and 0.347 seconds.
The owner reported guest arithmetic at 9.272558 seconds after CLI termination.
Our separate private-note challenge took 10.787 seconds, while the final
strict runner repeated it in 3.589 seconds. These are warm local software
timings on a small synthetic fixture, without physical audio measurement.

## Phase 10.7 interpretation

The Package B short cached-Kokoro samples measured synthesis at 0.133 s
English and 0.176 s Hindi, producing 1.950 s and 2.925 s of 24 kHz audio.
These are single generated-waveform samples after worker warmup. No physical
audible onset was captured. Package E made a prompt-only brevity change; no
before-and-after LLM latency or output-length series was collected. Run the
same prompts, model, language and playback mode on a supervised disposable
backend using this revision before claiming a performance improvement.

## Phase 10.9.3 Stage 1 — estimates, no new benchmark

Native candidate weight payload: 2,219,298,752 bytes. Planning budget: 4–6 GiB
for small synthetic images, not measured peak memory. Conditional F16 KV-cache
arithmetic gives 256 MiB for one 4096-token sequence. Actual cache dtype,
activation overhead, load/inference time and cold/warm residency remain pending
an approved trial. [Provenance and assumptions](PHASE_10_9_3_OCR_RECOVERY.md).

## Phase 10.9.3 authorized native BF16 samples

One cold OCR wall/load/prompt/generation: 6.820563/4.445659/0.363062/0.220452 s.
One warm OCR wall/load/prompt/generation: 0.484688/0.132182/0.024286/0.227214 s.
Same retained worker/context 4096; exact expected output and stop completion.
Ollama reported 3,752,590,784 bytes residency; sampled cold process-tree peak
RSS 2,987,638,784 bytes; minimum available RAM 7,670,317,056 bytes. OCR swap
unchanged. Samples are not statistical performance or general quality claims.
GPT-OSS wall 27.411657 s; Nomic wall 0.790334 s. GPT sampling observed increased
system swap, distinct from the OCR trials. [Stage fields and measurement limits](PHASE_10_9_3_OCR_RECOVERY.md).

## Phase 10.9.3 Stage 3 — targeted ingestion/RAG samples

Two-page raster ingestion 11.129837 s, including OCR 9.713175 s and embedding
0.755805 s (two new vectors). Keyword page-1/page-2 retrieval 0.003794/0.001778 s;
semantic 0.135446/0.164952 s; hybrid 0.151264/0.143872 s. One successful cited
RAG request took 88.791964 s. These individual software samples are not a
controlled performance comparison or physical voice benchmark. No repeated
standalone cold/warm trial. [Provenance and measurement limits](PHASE_10_9_3_OCR_RECOVERY.md).
OCR development stops; latency/physical acceptance remains under existing gates.
