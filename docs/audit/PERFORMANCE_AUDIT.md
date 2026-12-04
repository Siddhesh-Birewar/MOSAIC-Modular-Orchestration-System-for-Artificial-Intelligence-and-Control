# Performance and reliability samples

## Physical Test 1 diagnostic samples — 2026-12-04

Owner-reported Whisper 0.827947 s preceded a rejected chat request and is not
an audible latency. Synthetic low-mode 422 took 0.030528 s; successful ordinary
text took 4.455965 s, explicit default-reasoning voice chat 15.254302 s. No audio
was synthesized or played in these diagnostic comparisons. These single software
samples have no controlled cold/warm classification. The earlier 88.791964 s RAG
sample stays a future resource-management observation, not a reopened OCR issue.
[Full evidence](PHYSICAL_TEST_1_VOICE_HTTP.md).

All runs used synthetic fixtures on the development M4/24 GiB Mac. Existing cached
models were used only where stated. Sampled process RSS excludes the GPU and other
processes. None of the silent voice measurements verifies acoustics or audible timing.

## Real model and index samples

- The expanded fixture has 18 labeled documents and 18 questions. Real Nomic indexed
  it in 3.225 s. Semantic and hybrid ranked the correct file first in 18/18. Keyword
  ranked it first in 16/18. Recall@3 was 1.00 in all modes, MRR@3 was 1.00 for semantic
  and hybrid and 0.944 for keyword. Requests took 64–84 ms semantic, 65–103 ms hybrid
  and 0.98–5.10 ms keyword. These are small synthetic labels and do not measure
  general multilingual retrieval. SQLite grew by 122,880 bytes and stored 55,296
  vector bytes. The sampled backend peak was 114,933,760 bytes.
- One real GPT-OSS read-only RAG stream reached first safe output in 11.317 s and
  completed in 11.323 s, including 6.702 s reported model loading and 27.026 tokens/s.
  The response included one validated citation. It used a direct source-level ASGI
  timing boundary and excluded audio. Ollama generation throughput is the measured
  signal. Dedicated GPU utilization was not measured.
- One disposable real project indexed in 1.060 s, unchanged refresh in 0.060 s with
  zero embeddings, and one-file refresh in 0.397 s with two computed and seven reused.
  All three retrieval modes ranked the expected path first in three queries. Exact
  symbol lookup 1.35 ms, fixed Git log 12.65 ms. Tests with two separate synthetic roots
  cover project isolation, independently of the single-project timing.
- Real Kokoro and GPT-OSS silent voice run, Stable/Fast/Balanced first generated audio
  at 13.080/2.633/4.252 s and simulated playback starts at 13.080/2.633/5.116 s. Real-time
  factors 0.073/0.095/0.099 and software starvations 0/0/0. Stable trial included a
  5.779 s model load while the other samples were warm. Responses differed. Physical
  latency and device underruns remain unmeasured. Stable remains default.

## Mixed workload and service overhead

Twelve disposable cycles performed a chat through a deterministic fixture model, a
keyword lookup, an independently approved local MCP echo, and a persisted manual
automation with notification. They completed in 2.648 s with no errors. Mean methods
were 3.49 ms chat, 1.25 ms retrieval, 32.51 ms approved MCP and 5.44 ms from manual
request to observed completion. This is not real-model chat timing. Sampled RSS
start/peak/end was 98,238,464/104,071,168/103,940,096 bytes. That short run does not
distinguish live objects from allocator caching. FDs 3→3, threads 1→1, one child
observed and zero remaining. SQLite grew by 8,192 bytes. Scratch files totaled
312,029 bytes before the disposable directory was removed. No lock errors or stuck
jobs occurred in this workload. Sustained leaks, swap behavior and queue fairness
under saturation are untested.

Independent fixture MCP initialization 16.8 ms, discovery 29.1 ms, approved round
trip 25.6 ms, cancel and cleanup 253 ms. Automation used 6.35 ms CPU over 10.50 s
wall time while idle. A concurrent real-model benchmark was running, so RSS fell
throughout that sample and is unsuitable as an isolated idle footprint. Separately,
24 due runs dispatched in 9.35 ms and finished in 50.53 ms, simulated schedule time
with elapsed processing time. No external effect was run. Real reminder pickup
3.89 ms and inbox insertion 0.31 ms mean.

From repository root:

```sh
backend/.venv/bin/python scripts/benchmark_knowledge.py --real --answer --corpus backend/tests/fixtures/audit_corpus.json
backend/.venv/bin/python scripts/benchmark_projects.py --real
backend/.venv/bin/python scripts/benchmark_voice_playback.py --real
PYTHONPATH=backend:. backend/.venv/bin/python scripts/audit_soak.py
PYTHONPATH=backend:. backend/.venv/bin/python scripts/benchmark_plugins.py
PYTHONPATH=backend:. backend/.venv/bin/python scripts/benchmark_automation.py
```

Run the real probes when live owner voice and inference are idle. Providers stay on
the laptop. The synthetic corpus is versioned and contains no personal data.
