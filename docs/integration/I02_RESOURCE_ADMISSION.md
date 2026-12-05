# I02 resource admission — owner acceptance result and focused investigation

Date: 2026-12-05 · Branch: `integration/mosaic-desktop-mvp` · Frontend/documentation
implementation commit: `9535ff7`. Local-only, read-only inspection; no model load
or inference was performed during this investigation.

## Owner-reported acceptance result

**Owner-reported:** On the actual MacBook Air M4, the local backend connected, private
chat authenticated, `qwen3:8b` was selected and a message was submitted. Admission
returned `resource_memory_budget`; the frontend showed Resource deferred and retained
the message. No model inference or streaming completion occurred. This is a
**successful resource-protection result and blocked real-model acceptance**, not a
model-quality failure or a completed I02 acceptance.

## Exact cold admission arithmetic

Source inspection of [`ResourceBudgets`](../../backend/app/resources.py) and
[`ResourceManager.model`](../../backend/app/resources.py) confirms the I02 helper
uses resource admission enabled and `exclusive_ollama=False`; its inherited resource
environment contained no overrides at inspection. `qwen3:8b` therefore uses the
repository default of **7,168 MiB (7 GiB)**. The code's `*_MB` configuration fields
are multiplied by `MiB = 1,048,576` bytes.

For a cold request, the memory gate is:

```text
available bytes >= reserve + other in-flight reservations + needed
needed = cold model estimate + request allowance
       = 7,516,192,768 + 536,870,912 bytes
       = 8,053,063,680 bytes (7,680 MiB)
minimum with no other reservations = 4,294,967,296 + 7,516,192,768 + 536,870,912 bytes
                                   = 12,348,030,976 bytes
                                   = 11,776 MiB
                                   = 11.50 GiB
```

The 4 GiB reserve protects space for other workloads; it is not another model
allocation. The separate 18 GiB resident-model cap is checked after memory
admission; it is not added to the 11.5 GiB. The 1.5 GiB voice/transcription allowance is a separate cold
voice path and is not charged to text-only I02. A warm Qwen request would need the
4 GiB reserve plus the 512 MiB request allowance and other reservations (4.5 GiB
before other reservations), because the already resident model is reflected in host
availability and is not estimated again. Current status showed zero active model
requests and zero reserved bytes; the Ollama process list showed no resident models.

## Installed model and context accounting

Read-only Ollama `/api/tags` and `/api/show` reported an installed **8.2B Q4_K_M
GGUF** artifact of **5,225,388,164 bytes (4.866522 GiB)**, family `qwen3`, 36
transformer blocks, 32 attention heads, 8 KV heads, 4,096 embedding width and
metadata context ceiling 40,960 tokens. No model was loaded; `/api/ps` was empty.

The 7 GiB entry is a **total cold-footprint estimate** (weights, context/KV cache and
runtime workspace), not a weight-only number to which the KV cache should be added
again. Conditional F16 KV arithmetic using the model dimensions is
`36 × 8 × (128 + 128) × 2 bytes × tokens`: 0.5625 GiB at 4,096 tokens and 5.625 GiB
at the 40,960-token metadata ceiling. Those are calculated bounds, not measured
allocations. The text-only chat call supplies no explicit `num_ctx`; the daemon's
effective context setting was not established. The 40,960 metadata field is not an
indication that the runtime allocated that context. Ollama's
[context-length guidance](https://github.com/ollama/ollama/blob/main/docs/context-length.mdx)
also distinguishes configured runtime context from model metadata.

At the 4,096-token conditional point, artifact plus KV is **5.429022 GiB**, leaving
**1.570978 GiB** inside the 7 GiB estimate for runtime/workspace. The additional
0.5 GiB request allowance may overlap with that unknown workspace. No measured
component breakdown establishes how much overlap exists or justifies reducing it.
At the full 40,960-token metadata ceiling, artifact plus conditional KV alone would
be **10.491522 GiB**, before runtime workspace. That is not evidence the request
uses that context, but it shows why the daemon's actual context must be known before
calling the 7 GiB estimate conservative or sufficient.

## Host memory and process observations

**Read-only host observation:** the connection snapshot returned 24 GiB physical
memory, 8,031,518,720 bytes available (**7.48 GiB**), normal macOS pressure, no
resident models, no active requests and zero outstanding reservations. Against the
11.5 GiB cold threshold, that snapshot was **4,316,512,256 bytes (4.02 GiB) short**.
A later independent `psutil` read during this investigation reported 7.30 GiB
available, 0.22 GiB `free`, 4.97 GiB swap in use out of 6 GiB, 16 KiB `vm_stat`
pages and 408,359 compressed pages. These readings are live host snapshots, not the
memory value captured when the owner's request was denied; the backend does not
persist the denial-time sample, required-byte calculation or concurrent-reservation
sum. Thus **11.5 GiB is the base cold threshold with zero other reservations**; any
reservation active at denial would raise it.

The running I02 frontend process was about 48.1 MiB RSS, the local I02 backend
process about 23.2 MiB RSS in a later process snapshot, and Ollama about 32.0 MiB
RSS with no resident model. The backend's earlier resource snapshot reported
82.4 MiB backend RSS. RSS varies with sampling and is not peak model memory; these
values are not a calibrated additive budget. Host availability already reflects
current process use, and RSS/shared pages must not be added again.

The installed psutil 7.2.2 macOS implementation calculates `available` as
`inactive + free` before subtracting speculative pages from the separately reported
`free` field. Its documentation defines `available` as an estimate of memory that
can be supplied without swapping. This is a useful OS-derived admission signal, but
not a guarantee of safely allocatable Metal/unified memory or a model peak. macOS
pressure is a separate XNU pressure-level signal. Apple describes Activity Monitor
pressure as incorporating free memory, swap rate, wired memory and file-cached
memory. Swap-used bytes are occupancy, not a measured swap rate. See the
[psutil memory API](https://psutil.readthedocs.io/stable/#psutil.virtual_memory),
[installed macOS sampler](../../backend/app/resources.py) and
[Apple Activity Monitor memory guide](https://support.apple.com/guide/activity-monitor/view-memory-usage-actmntr1004/mac).

## Calibration, duplication and disposition

There is **no cold-load peak or context allocation measurement** for Qwen on this
Apple Silicon host. [Prior resource work](../MVP_RESOURCE_ENGLISH_CAPTURE.md)
explicitly labels the estimate uncalibrated;
the owner-reported request was rejected before loading and adds no peak evidence.
The admission code does not double-add KV to the 7 GiB cold estimate or add the
18 GiB residency cap to memory need. It does conservatively retain a full cold
reservation until the first response while actual allocations can begin reducing
`available`; this may double-count transiently. Additional in-flight reservations
are summed once by identity. The separate 0.5 GiB request allowance could overlap
the unmeasured runtime margin, but its removal is not supported by evidence.

**Safe disposition:** keep all budgets, floors, exclusivity and model behavior
unchanged. Do not retry until the owner has independently restored adequate host
headroom; for a cold Qwen request, the current admission calculation requires at
least **11.5 GiB plus any other active reservations**, normal pressure, a valid CPU
sample below the 80% load threshold and room under the separate residency cap. The
frontend now explains the deferral, shows the latest available-memory reading and
protected headroom, and marks required bytes as **not reported by the backend**. It
does not pretend a refreshed sample is the denial-time value and provides a
read-only refresh control, not a retry.

For future calibration, first collect read-only baselines and confirm sufficient
headroom. Only a separately owner-supervised, explicitly approved cold load at a
known context can produce peak evidence. Measure system available/pressure and
compressed-memory change together with process/Metal observations; do not sum
overlapping RSS, `size_vram` or unified-memory views. Never force-load or unload a
shared model to obtain a measurement. Reconsider policy only after repeated,
context-matched Apple Silicon measurements with a safety margin.

## Provenance and remaining gate

- **Owner-reported:** request flow, `resource_memory_budget`, visible Resource deferred,
  retained input and absent completion.
- **Read-only observations:** installed model tag/metadata, no resident Ollama model,
  host available/pressure/swap, local service RSS and sanitized connection status.
- **Source-derived calculation:** 11.5 GiB cold threshold, conditional KV sizes and
  threshold gap; not a load measurement.
- **Not established:** exact denial-time available/required bytes, daemon's active
  `num_ctx`, cold peak allocation, actual model stream or response quality.

I02 real-model acceptance remains **blocked by resource availability**. I03 should
not start on the basis of a successful code-level or synthetic check alone.
