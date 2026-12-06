# I02 lightweight model profile and calibration preparation

**Status:** installed; one-minute preflight passed; owner reports cold calibration complete
at 58.271 tokens/second with 128 generated tokens. An earlier frontend I02 attempt stopped at unlock; a later attempt submitted but returned no visible answer. Visible content and peak model allocation remain unverified.
See [the integration record](../../integration/I02_LIGHTWEIGHT_CALIBRATION.md).

## 1. Problem

Qwen3 8B cold admission required 11.5 GiB, above the owner's reported available memory.
This work prepares a smaller Qwen3 1.7B candidate without weakening the 4 GiB host reserve.

## 2. Why it is needed

An additional small local model may fit beside everyday development applications. A tag
size alone does not prove the runtime footprint; cold model allocation must be measured.

## 3. Prerequisites

The approved artifact is installed locally. Owner calibration needs Ollama, the repository
backend dependencies, a loopback-only available port and a fresh resource baseline. The
owner triggers exactly one bounded request after the script's explicit confirmation.

## 4. Technologies

Python/FastAPI, the existing `OllamaClient`, Ollama's local HTTP API, psutil, macOS
`vm_stat`, SSE, and pytest. No new runtime dependency or hosted service was added.

## 5. Selection rationale

Ollama publishes Qwen3 1.7B as Q4_K_M, 1.4 GB rounded and 40,960 context. The existing
owner device is Apple Silicon with 24 GiB unified memory. This is a candidate choice, not
a claim of coding quality or measured suitability.

## 6. Alternatives and trade-offs

The 40K context would require about 4.375 GiB of FP16 KV cache before weights. A 4K
profile reduces cache to 448 MiB but limits prompt capacity. Qwen3 8B and GPT-OSS 20B stay
available in the production configuration. No automatic fallback or model switching is
added.

## 7. Architecture and data flow

An isolated owner runner starts an in-memory backend with admission enabled and non-exclusive
Ollama handling. It samples resource endpoints and Ollama residency, then—only after an
owner phrase—sends one text-only request. The normal API applies model request limits and
returns metrics in the final SSE event. Production settings have no default candidate
profile.

## 8. Algorithm and mathematics

At 4K, estimated FP16 KV bytes are `28 × 4096 × 8 × (128+128) × 2 = 448 MiB`.
The exact artifact is 1,359,293,444 bytes (about 1,296 MiB). The 3,072 MiB model allowance
leaves about 1,328 MiB provisional runtime/cushion. Admission is `4,096 reserve + 512
request + 3,072 model = 7,680 MiB`, plus active reservations. Prompt content estimates
use UTF-8 bytes divided by three, then reserve 512 tokens for wrapper uncertainty and 128
for output; estimated prompts above 3,456 are rejected. `num_ctx=4096` is sent to Ollama.

## 9. Chronology

Read-only artifact metadata was verified after the owner-authorized pull. A model profile,
prompt guard, measurements and focused tests were added. The owner later reported a cold
calibration result of 128 generated tokens at 58.271 tokens/second; the output text was not
recorded. The next frontend acceptance attempt returned `unlock_rejected` before chat
submission. Initial tests exposed Python 3.13
class-scope annotation failures in two existing modules; deferred annotations fixed test
collection. The first preflight command found port 18082 occupied and stopped without
touching its listener; the isolated harness now selects loopback ports dynamically. A
fresh 60-second baseline then passed. No inference was run.

## 10. Important code

- [`ModelRuntimeProfile`](../../../backend/app/core/config.py) describes per-model context,
  output and prompt safety limits; default settings remain empty.
- [`_model_request_options`](../../../backend/app/api/intelligence.py) enforces estimated
  prompt capacity and chooses the context limit.
- [`OllamaClient.chat` and `stream_chat`](../../../backend/app/models/ollama_client.py)
  serialize `num_ctx` and `num_predict` to Ollama.
- [`i02_owner.py`](../../../scripts/acceptance/i02_owner.py) adds isolated policy, metadata
  verification, telemetry, preflight and explicit one-request confirmation.

## 11. Communication

The backend sends an explicit `model_prompt_context_budget` error instead of silently
accepting accumulated history. Successful stream metrics report effective context/output
limits, model timings, token counts and generation rate. Calibration output never prints
token text or prompts.

## 12. Commands

From repository root: `ollama pull qwen3:1.7b` (already completed), then
`PYTHONPATH=backend python scripts/acceptance/i02_owner.py --model qwen3:1.7b --preflight-only`.
For future owner calibration use the same command with `--calibrate`; it asks for
`LOAD QWEN3:1.7B ONCE`. Frontend acceptance uses `--serve --model qwen3:1.7b` after a
successful calibration. The last two commands have not been run.

## 13. Errors and solutions

The default port was occupied; choosing a free localhost port keeps the existing service
untouched. Python 3.13 evaluated annotations against class-scope methods named `list`;
`from __future__ import annotations` in `automation/store.py` and `conversations.py`
resolved collection without runtime behavior changes. Full details are in
[`ERRORS_AND_SOLUTIONS.md`](../ERRORS_AND_SOLUTIONS.md).

## 14. Performance experiments

Measured baseline: three samples 30 seconds apart, 8.197/8.224/8.191 GiB available,
normal pressure, 20.0/20.8/21.3% CPU, 4.245→4.243 GiB compressed memory, 3.005 GiB
swap used, zero pageout/swapout delta, no resident models or reservations. The 8.19 GiB
minimum exceeded the 7.5 GiB threshold by 0.691 GiB. The owner reports a calibration rate
of 58.271 tokens/second and 128 generated tokens; this is reported separately from the
baseline because no peak allocation details or visible-text record were supplied. The
calibration harness intentionally omits token payloads. Frontend stream visibility and
instruction following remain **pending / not measured**.

## 15. Security and privacy

The isolated app binds to loopback, uses a fresh in-memory token and database, disables
automation/voice and tools for text-only calibration, and keeps allowed filesystem roots
empty. Output records contain numeric telemetry and model identifiers only. Existing
models are never unloaded.

## 16. Testing

Calibration-profile checks covered exact Ollama request options, prompt overflow and
accumulated history, metadata identity, preflight stop conditions and VM counter parsing;
that selected backend run passed **102 tests with 1 skipped**. The auth follow-up passed 20
frontend integration tests, TypeScript checking, production build and a real HTTP
disposable fixture using a fake runtime. The skip is the existing framework integration
at `backend/tests/test_resource_integrations.py:199`, because that older framework version
has no native telemetry. Fixture tests do not prove model allocation or frontend real-model
generation.

## 17. Git milestones

The work is on `integration/mosaic-desktop-mvp`, based on `f79d7cb`. Main and draft PRs
#10/#11 are preserved. The calibration profile was published as WIP; this auth fix also
remains WIP while frontend real-model acceptance and the visible-content investigation are
open. The parallel particle branch changes only the halo and is outside this change. Do not
merge or create a completion tag while those owner checks remain open.

## 18. Limitations

The token estimate is a conservative byte heuristic, not Qwen's tokenizer. A 512-token
wrapper margin and runtime allowance are provisional. macOS availability and pressure are
point-in-time system signals; RSS and reported GPU allocation overlap unified memory and
must not be summed with available memory. The one-minute snapshot does not establish peak
model memory. Owner-reported token rate is not frontend visible-stream acceptance.

## 19. Rebuilding exercises

1. Derive the 448 MiB cache with a different context and predict the admission threshold.
2. Change a synthetic conversation until the 3,456-token estimate guard rejects it.
3. Simulate abnormal pressure in `_preflight` and verify no calibration request is sent.
4. Explain why an empty `/api/ps` means cold-load readiness, not model correctness.

## 20. Educational content idea

Show how a 1.4 GB model artifact can need several GiB once context cache and runtime space
are included. Use the synthetic formula and baseline only; do not publish model latency or
quality until the owner calibration has actually run.

## 2026-12-06 direct-answer calibration follow-up

Owner-reported 128/128 token calibration with null visible-content and token timestamps. Source verification found no explicit thinking mode in the isolated request, while installed Ollama 0.24.0 metadata advertises Qwen3 thinking. This supports, but does not prove, reasoning exhaustion. The isolated profile now sends `think: false` and keeps 4096 context, 128 output tokens, 3072 MiB provisional model budget, 512 MiB request allowance and 4096 MiB host headroom. Fake stream regressions cover empty, reasoning-only and output-limit completion without touching the model. Owner real-model frontend retest is pending.

## 2026-12-06 admission calibration addendum

The existing 1.76 GiB residency and approximately 1.32 GiB available-memory reduction are owner-reported and overlap on Apple Silicon; they do not justify changing the 3072 MiB provisional estimate. The [owner harness](../../../scripts/acceptance/i02_owner.py) now offers fixed bounded short/medium/long prompt profiles, one explicit owner-confirmed request per run. Capture sampled minima, pressure, swap/pageout deltas, warm/cold status and the versioned admission decision under realistic frontend usage. A two-second monitor can miss a brief peak; repeat across workloads before considering policy changes. No automatic model switch, retry, unloading or rendering-quality change was made.

A separate low-overhead 0.5-second sampler records the minimum available memory and
pressure during an owner-triggered run. It improves coverage but still does not prove an
instantaneous peak. The warm mode has a backend resident-only guard, so a race after
preflight cannot silently turn the warm request into a cold load.

## Controlled calibration continuation — 2026-12-06

A one-minute read-only preflight blocked at 7.242 GiB minimum against 7.50 GiB cold admission, with normal pressure and no new swapouts/pageouts. The isolated harness now offers explicit 2048/4096 context profiles and refuses an oversized synthetic prompt before starting services. No inference was initiated. [Campaign and measurement limits](../../integration/I02_CALIBRATION_CAMPAIGN.md) preserve the provisional model and host budgets until repeated owner trials.
