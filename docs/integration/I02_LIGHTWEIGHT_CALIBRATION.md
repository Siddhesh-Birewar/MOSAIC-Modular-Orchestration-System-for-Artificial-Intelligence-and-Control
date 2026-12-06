# I02 lightweight Qwen3 calibration — preparation and baseline

Updated: 2026-12-06 · Branch: `integration/mosaic-desktop-mvp` · Status: installed,
isolated profile/preflight complete; cold calibration is owner-reported complete, and
a later frontend I02 attempt unlocked and submitted but produced no visible answer. See the I02 chat follow-up.

## Verified Ollama artifact

Owner-approved tag: [`qwen3:1.7b`](https://ollama.com/library/qwen3/tags). Local Ollama
metadata verified:

- Full digest: `8f68893c685c3ddff2aa3fffce2aa60a30bb2da65ca488b61fff134a4d1730e7`
- Exact artifact size: **1,359,293,444 bytes** (1.4 GB rounded in Ollama's listing)
- Family/architecture: `qwen3`; quantization: `Q4_K_M`; parameter label: `2.0B`
- Published model context capacity: **40,960 tokens**
- `/api/ps` after pull and metadata inspection: empty; the candidate remained unloaded.

The Ollama model metadata exposes 28 layers, 8 KV heads and 128-element key/value
dimensions. The proposed 4,096-token profile assumes FP16 KV values:

```text
28 layers × 4,096 tokens × 8 KV heads × (128 key + 128 value) × 2 bytes
= 469,762,048 bytes = 448 MiB
```

The exact artifact is about 1,296 MiB. The approved 3,072 MiB model allowance therefore
leaves about 1,328 MiB for runtime workspace and estimation uncertainty. That remainder
is an explicit provisional allowance, not a measured allocation. At the full 40,960-token
metadata capacity the same FP16 cache estimate is 4.375 GiB, before weights or runtime;
the isolated chat profile therefore sets `num_ctx=4096` for every candidate request.

## Isolated runtime and admission profile

[`i02_owner.py`](../../scripts/acceptance/i02_owner.py) adds the model to the temporary
owner harness only. Its `Settings.model_profiles` entry sets `context_window=4096`,
`max_output_tokens=128` and a 512-token prompt safety margin. The production
`Settings.primary_model` default is unchanged. Existing resource-map entries are copied;
Qwen3 8B remains 7,168 MiB and GPT-OSS 20B remains 16,384 MiB. Resource admission is
explicitly enabled and non-exclusive for the isolated service, which does not unload
shared models.

[`OllamaClient.chat`](../../backend/app/models/ollama_client.py) and
[`OllamaClient.stream_chat`](../../backend/app/models/ollama_client.py) now forward the
profile as Ollama `options.num_ctx=4096` and `options.num_predict=128`. The I02 route
includes those effective values in completion metrics. Before sending, the route sums
the existing UTF-8-bytes/3 token estimates for system, saved conversation and current
message content. It rejects estimated prompts above `4096 - 128 - 512 = 3456` with
`model_prompt_context_budget`; accumulated turns are checked again on every model call.
The estimate is deliberately identified as a heuristic, not the Qwen tokenizer. The
actual Ollama `num_ctx` remains the hard runtime allocation ceiling.

Cold admission remains:

```text
4,096 MiB protected reserve
+ 512 MiB request allowance
+ 3,072 MiB provisional model allowance
= 7,680 MiB (7.5 GiB), plus other active reservations
```

If existing local settings use a stricter reserve, request allowance, CPU ceiling or
residency cap, the isolated harness preserves the stricter value. It does not weaken a
configured guard to make calibration pass.

## Fresh one-minute preflight

Command executed from the repository root:

```sh
PYTHONPATH=backend python scripts/acceptance/i02_owner.py --model qwen3:1.7b --preflight-only
```

Three resource samples were taken 30 seconds apart on 2026-12-05 from 17:36:34 to
17:37:34 UTC. This is a new baseline; the earlier 8.06 GiB sample was not reused.

| Sample | Available | Memory pressure | CPU | Compressed | Swap used |
| --- | ---: | --- | ---: | ---: | ---: |
| 1 | 8.197 GiB | normal | 20.0% | 4.245 GiB | 3.005 GiB |
| 2 | 8.224 GiB | normal | 20.8% | 4.243 GiB | 3.005 GiB |
| 3 | 8.191 GiB | normal | 21.3% | 4.243 GiB | 3.005 GiB |

Pageout and swapout counter deltas were zero across the one-minute interval. There were
no resident Ollama models, active owner model requests or resource reservations; the
residency API was available and the candidate fit under the 18 GiB resident cap. Minimum
available memory exceeded the base threshold by **0.691 GiB**. The readiness sample just
before the baseline showed 85.4% CPU during startup; the three timed baseline CPU samples
were all below the 80% admission limit, and calibration performs another fresh pre-dispatch
check. The isolated backend RSS rose from about 94.7 to 96.0 MiB; it is reported separately
and is not added to system availability or Ollama allocation.

**Preflight result: passed.** The command performed health, discovery, resource and model
metadata reads only. It did not call `/api/chat` or load the model. A first attempt to bind
port 18082 found an existing listener and stopped without disturbing it. The harness now
selects available loopback ports for its isolated service.

The focused implementation run passed **102 tests with 1 skipped** in 1.75 seconds. The
skip is the existing resource integration test at
`backend/tests/test_resource_integrations.py:199`, which requires framework-native telemetry
unavailable in the installed older framework version. Tests cover request serialization,
prompt limits, metadata checks and preflight decisions; they do not measure model allocation
or inference performance.

## Owner-triggered cold calibration — owner-reported result

When the owner chooses to start the test, run:

```sh
PYTHONPATH=backend python scripts/acceptance/i02_owner.py --model qwen3:1.7b --calibrate
```

The harness starts an in-memory isolated backend, verifies the installed full digest and
metadata, repeats a fresh one-minute preflight, then requests the exact confirmation
phrase `LOAD QWEN3:1.7B ONCE`. Any other input cancels without inference. It also takes an
immediate pre-dispatch sample and stops if admission conditions no longer pass.

After confirmation, the harness sends one fixed, non-private text-only prompt:
`Reply with exactly CALIBRATION OK.` It sets context 4,096 and output maximum 128. It
prints only numeric/status SSE metrics, never token text. Approximately every two seconds
it records available memory, XNU pressure, CPU, compressed memory, swap/pageout deltas,
Ollama residency, active requests/reservations and backend RSS. It separately records
effective context, time to first streamed token, model time-to-first-content, total request
time, model load/prompt/generation durations, input/output token counts, generation rate
and minimum available memory. RSS and `size_vram` are separate diagnostics; neither is
summed into available unified memory.

If pressure is no longer normal, telemetry fails, or available memory crosses the
reserve-plus-request floor, the sampler closes the in-flight stream, makes no retry and
checks that active requests and reservations return to zero. It does not unload the model.
**Owner-reported:** the cold calibration completed at **58.271 tokens/second** with
**128 generated tokens**. No content text was retained in the diagnostic record. This is
not evidence that the model emitted no text: the harness deliberately discards token-event
payloads and writes only aggregate counters/timings. The recorded result does not include a
visible-content event count, so whether text events were emitted remains a separate pending
investigation. No calibration was rerun during the authentication work. A measured peak
model allocation is not available in the owner report attached to this update.

## Separate frontend I02 acceptance — owner retest pending after empty answer

Only after successful calibration, start the isolated frontend:

```sh
PYTHONPATH=backend python scripts/acceptance/i02_owner.py --serve --model qwen3:1.7b
```

The script prints a loopback URL and asks for a fresh chat unlock. In a new chat, explicitly
select `qwen3:1.7b`, enter exactly `Reply with exactly I02 OK.` in the command bar and
submit once. Verify admission, visible progressive text, a `done` event, completed
assistant/user history, reopening the conversation, and command-bar submit behavior. Do
not add voice, tools, RAG or a retry. Record transport/stream completion separately from
instruction following: a completed stream with imperfect wording is a transport pass and
an instruction-following miss.

**Owner-reported:** the frontend acceptance attempt returned `unlock_rejected`. Source
tracing shows this is the response from `POST /api/chat/session`, before conversation
operations or model submission. The exact code path and sanitized fixture findings are
recorded in [I02 private-chat evidence](I02_CHAT.md). The owner credential was not retained,
so a wrong passphrase cannot be distinguished from the configured rate limit using that
run's report alone. Frontend real-model acceptance remains pending. No model was loaded or
inference requested during this auth investigation.

## Resource reliability follow-up

The earlier 1.76 GiB Ollama residency and approximately 1.32 GiB host-available reduction are separate measurements and must not be summed. The provisional 3 GiB budget remains unchanged. Fresh decision snapshots and the repeated owner-supervised short/medium/long protocol are documented in [I02 resource reliability](I02_RESOURCE_RELIABILITY.md).
