# I02 controlled resource calibration — preparation, 2026-12-06

## Staged normal-pressure campaign — not yet run

Use the existing [read-only sampler](../../scripts/native/resource_sample.py), [frame probe](../../src-tauri/scripts/frame-probe.js) and [owner harness](../../scripts/acceptance/i02_owner.py). The 2026-12-09 approved entry readings of 4.99 GiB minimum and then 5.53 GiB, both at warning pressure, stopped before model/device work. They cannot calibrate a lower budget. A future approved session starts with a normal-pressure host baseline, no active reservations or conflicting requests, recorded compressed memory, CPU, pageout/swapout deltas and `ollama ps` residency. Stop at warning/critical pressure, protected-floor crossing, rising swapouts, denied device access or owner cancellation.

1. In a separately approved fixture native launch, sample the shell/services idle, then the visible dashboard, compact orb, hidden dashboard and Balanced/Efficiency halo at the same viewport and display scale. The frame probe is fixture-only; it must not be presented as a real-backend WebView measurement. Record component RSS as overlapping diagnostics, not additive unified-memory usage. Never unload another process to create the baseline.
2. After the native comparison has ended and a fresh normal-pressure preflight passes, use `--calibrate --model qwen3:1.7b --context-window 2048` and `4096` with fixed short/medium synthetic prompts and the harness's per-request terminal confirmation. Compare naturally cold and explicitly `--warm` requests separately; record minimum available memory, pressure, compression, pageout/swapout deltas, actual Ollama residency, first-token and total latency. A denied preflight ends the model stage; context or KV estimates alone cannot justify changing the 3072/512/4096 MiB policy.
3. Only after a safe admitted model stage, measure one owner-triggered short Whisper capture, one Bella speaker preview and one sequential voice turn with the existing stage diagnostics. Observe worker residency between stages and identify only app-owned allocations eligible for release. Keep generated-audio, device-stream and audible timing separate. No repeated automatic retry, model switch or shared-session unload.
4. Repeat the admitted comparisons under representative ordinary app load before proposing any budget revision. Report cold/warm peaks and variance separately from the protected 4096 MiB host reserve. No new measurements have been collected for these stages.

**Next-session gate, 2026-12-09:** the previous one-minute preflight failed at warning pressure and 4.99 GiB minimum available; no automatic rerun is planned. The new halo backing-store change has a calculated 48.2% pixel reduction in Efficiency mode at 1440×900/DPR 2, but no measured host-memory saving. A newly approved session should compare Balanced and Efficiency at identical native viewport/display scale, visible and idle, with the existing read-only sampler; only a normal-pressure preflight may proceed to the installed Qwen 2048/4096 cold/warm harness. Each cold run requires natural model nonresidency; never unload unrelated Ollama sessions to create a cold trial. Stop at pressure, floor, swapout or device failure. See [native procedure](I11_NATIVE_REAL_ACCEPTANCE.md#resource-and-rendering-comparison--future-owner-session).

**Second approval, same-day entry stop:** the owner approved one new bounded native/model/voice session. The four-second read-only entry sample returned 5,940,445,184 bytes available (5.53 GiB), warning pressure, 10,132,488,192 compressed bytes, one pageout and zero swapouts during the interval. The session stopped immediately; no app launch, model, microphone or playback stage occurred. This is another denied entry observation, not a cold/warm calibration or a before/after rendering measurement. Future physical work needs a separate launch approval.

## 2026-12-09 authorized session — stopped at preflight

From the permanent `~/Projects/MOSAIC-worktrees/personal-alpha-native` worktree, the owner-approved `backend/.venv/bin/python scripts/acceptance/i02_owner.py --preflight-only --model qwen3:1.7b --context-window 2048` collected a 60-second baseline. Available memory reached 5,355,307,008 bytes (4.99 GiB), pressure was warning in all three samples, and the 8,053,063,680-byte (7.50 GiB) cold threshold was not met. `ollama ps` reported no resident model, reservations/active requests were zero, and swapout/pageout deltas were zero. The harness returned `memory_pressure_not_normal` and `available_memory_below_admission_threshold` without inference. The 4,096-token run and Whisper/Kokoro/native comparisons were stopped under the approved safety rule; do not treat them as measured. No model, context, KV-cache, request or host-reserve budget changed. The older temporary paths below are historical; use this permanent worktree for a future newly authorized session. A possible 2,048-context saving cannot be inferred from a denied preflight because no KV cache was allocated. Existing macOS pressure and process RSS samples do not attribute WKWebView/GPU or measure host savings.

**Optional tier review, no installation:** `ollama list` showed no smaller installed conversational model. The [official Ollama Qwen3 tag](https://ollama.com/library/qwen3%3A0.6b) lists `qwen3:0.6b` as Q4_K_M, 523 MB artifact, with a 40K maximum context. Artifact size is not peak unified-memory allocation or a safe MOSAIC budget. Its response quality, 2,048-token peak and compatibility with the owner's daily workload are unmeasured. The measured 4.99 GiB minimum and warning pressure would still require a protected admission review even for a smaller model. No download, model switch or fallback was performed.

Historical preparation status (2026-12-06): owner-triggered inference campaign pending. That branch changed only the isolated
calibration context selector, deterministic tests and evidence instructions. Production
model budgets, 4096 MiB protected headroom, resource admission and primary model stay
unchanged. No model was downloaded, loaded or queried during this work.

## Admission evidence and read-only preflight

**Owner-reported admission decision (contract 1.0.3):** 7.13 GiB available, 7.50 GiB
required, 0.37 GiB shortfall. The later advisory was 7.08 GiB. The 7.50 GiB cold gate is
4096 MiB host reserve + 3072 MiB provisional model estimate + 512 MiB request allowance,
plus any other active reservations. These are separate policy allowances, not process RSS.

**Current read-only verification:** the existing [owner harness](../../scripts/acceptance/i02_owner.py)
ran `--preflight-only --model qwen3:1.7b` for one minute. Three samples were 7.317, 7.242
and 7.280 GiB available. Minimum was 7,776,387,072 bytes (7.242 GiB), below the
8,053,063,680-byte gate. All three reported normal macOS pressure, 20.5–27.3% CPU,
no resident Ollama model, zero active reservations and zero new pageouts/swapouts.
Compressed-memory readings ranged from 6.00 to 6.03 GiB. Preflight blocked before any
inference. These samples are not cold-load measurements, and their changing available
memory cannot be assigned to the frontend.

## Existing instrumentation and one-request campaign

Use the same [owner harness](../../scripts/acceptance/i02_owner.py). It already records
one-minute baseline, approximately two-second full telemetry, a 0.5-second sampled
available-memory minimum, compressed memory, pressure, pageout/swapout deltas, Ollama
residency, admission decision, context, visible first-token timing and generation metrics.
It asks for a terminal confirmation for **one** synthetic inference request per command.
Keep raw JSONL outside Git and avoid including private application content.

From `/private/tmp/mosaic-resource-calibration`, using the existing local virtual
environment, first run the read-only gate:

```sh
PYTHONPATH=backend:. /private/tmp/mosaic-i01-venv/bin/python scripts/acceptance/i02_owner.py --preflight-only --model qwen3:1.7b
```

Only after an owner decision, use a separate command for each successful preflight and
confirmed trial. The isolated profile supports explicit `--context-window 4096` and
`--context-window 2048`; both keep `--max-output-tokens 128` internally, 512 prompt
safety tokens, `think: false`, the same 3 GiB model estimate and the 4 GiB reserve.
The long fixed prompt is rejected at 2048 before a service starts. The backend's
[profile](../../backend/app/core/config.py) and
[streaming client](../../backend/app/models/ollama_client.py) send the selected `num_ctx`
to Ollama, and [focused tests](../../backend/tests/test_i02_text_only.py) cover both
values. Suggested owner command for **one** eligible cold short trial:

```sh
PYTHONPATH=backend:. /private/tmp/mosaic-i01-venv/bin/python scripts/acceptance/i02_owner.py --calibrate --model qwen3:1.7b --context-window 4096 --prompt-profile short
```

Record distinct cold short, medium and long trials at 4096, then short and medium at
2048. A cold run requires no resident Ollama model; never unload one to manufacture a
cold case. A later warm run uses `--warm` with the same context/prompt options only when
the candidate alone remains resident. One-minute and dispatch-time residency checks,
plus the backend resident-only guard, prevent a warm test from silently cold loading.
Collect at least three **independent** successful trials per relevant cell if owner time
and host conditions permit; blocked preflights are evidence, never a signal to retry
automatically. Repeat a representative pair while the real frontend is open under
ordinary owner workload. Use the same fixed viewport and record a paired timestamp.

For each run, retain: exact admission sample/decision, context and token limits actually
sent, cold/warm residency and Ollama-reported size, baseline and minimum sampled host
availability, pressure, compressed-memory delta, swapout/pageout deltas, CPU window,
time to first **visible** token, generated tokens, total time and tokens/second. A
0.5-second minimum can still miss a shorter peak. The Ollama `size_vram`, process RSS,
host available-memory drop and compressed bytes overlap on Apple unified memory; do not
sum them. Compare the 3 GiB estimate and 512 MiB request allowance with repeated
observed peaks and pressure, while retaining a separate 4 GiB protected floor. Propose
any policy change only after the owner reviews the complete evidence and quality impact.

## Lower-memory options under evaluation

The 2048-token Qwen3 1.7B profile is an **isolated test option**, not a production
memory-budget reduction. A smaller context can reduce KV-cache allocation in principle,
but its actual host-memory saving and shorter-history quality must be measured in the
matrix above. It will still face the same 7.50 GiB cold gate until a calibrated policy
change is separately justified.

The official [Ollama Qwen3 tags](https://ollama.com/library/qwen3/tags) list
`qwen3:0.6b-q4_K_M` at 523 MB artifact size and a model context capacity of 40K tokens.
This is a possible **manual, opt-in** low-memory candidate, not an installed or approved
MOSAIC profile. Artifact size is only a lower bound on runtime demand: KV cache, runtime
buffers and the separate request allowance remain. No provisional budget is assigned
without measuring those terms. The [Qwen3 technical report](https://aclanthology.org/2026.acl-long.1041.pdf)
compares 0.6B and 1.7B across tasks; local quality for MOSAIC remains unmeasured.
Before any download or model trial, review a synthetic quality set covering concise
instructions, multi-turn recall within the bounded context, simple reasoning, code
explanation, Hindi/Hinglish if needed, refusal behavior and visible-response completion.
Score blind against 1.7B with the same prompt/output caps and collect latency and
memory separately. Do not auto-switch models.

## Frontend rendering evidence and next measurement gate

The separate `frontend/particle-performance-checkpoint` branch already has adaptive
particle tiers and prior measurements in its own
`docs/learning/FRONTEND_PARTICLE_CHECKPOINT.md` at `6e2db1e`; it is not merged here.
A synthetic, backend-disconnected Chrome session
against the integration build at 1280×633, DPR 1 measured four-second animation-frame
windows: expanded face 59.94 FPS (repeat 59.91), orb 59.85, halo temporarily hidden
59.96, blur temporarily disabled 59.98, and existing Lightweight mode 59.91. All medians
were 16.7 ms. This was a short uncongested sample, not a sustained performance result.

The three canvas backing stores at this viewport were 442,880 bytes for the face mask,
1,768,960 for the avatar and 3,276,800 for the halo (5,488,640 total). Temporarily
hiding the halo through the isolated browser caused its canvas to resize to 1×1, leaving
2,211,844 total backing bytes; this is an observed canvas allocation difference, **not**
a measured 3.28 MB reduction in host available memory. Orb and existing Lightweight
mode kept the same backing dimensions. Chrome's reported JavaScript heap ranged from
43.1 MB on a repeated expanded-face sample to 109.2 MB on the earlier expanded sample,
so a single 81.7 MB orb value cannot establish an orb memory saving. A Chrome process
group's summed RSS changed from about 1.31 GB to 0.75 GB while the same page remained
open; RSS double-counts shared pages and is not unified-memory allocation. macOS denied
per-process unique-memory access. Five elements had `backdrop-filter` enabled; disabling
it temporarily produced no discernible FPS difference in this short run. Browser and
local test service were closed after measurement. No source visuals were changed.

For a rendering change on `feature/mosaic-ui-production-polish`, require repeated paired
same-viewport, same-DPR, same-workload trials with a warmed browser, separate expanded,
orb, halo, glass and combined cases; collect frame percentiles, long tasks, heap after
settling, canvas dimensions, process-private memory if permitted, host available memory,
pressure and swap deltas. Record browser/compositor attribution limits. Test the existing
Lightweight mode first. Adopt a new decorative reduction only if it yields a reproducible
benefit without degrading the approved identity. No RAM recovery amount is assumed.
