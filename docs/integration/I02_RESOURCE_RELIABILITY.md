# I02 resource admission reliability — 2026-12-06

**2026-12-09 additive voice-stage diagnostic:** the existing authenticated `GET /resources` `admission_diagnostics.version = 1` now permits optional `last_voice_decision`. It is a separate, whitelisted record from model `last_decision`: `component` (`whisper`/`kokoro`), internal stage, timestamp, available bytes, incremental worker allowance, independent worker floor, protected reserve, other reservations, total required, shortfall, pressure, CPU, warm/cold worker state, cached Ollama residency timestamp/names, admitted flag and sanitized reason. The frontend ignores unrecognized fields and shows the decision only in Advanced Resources. This does not change model admission or contract 1.0.3's required fields. A voice decision's model residency may be older than its memory sample; compare its timestamp before using it. The owner must reproduce a denial once for its actual stage; the read-only 2026-12-09 point sample cannot attribute a historical failure. [Resource source](../../backend/app/resources.py), [bounded decoder](../../frontend/particle-preview/lib/integration/server.ts).

Status: diagnostic code and synthetic fixtures verified on `integration/mosaic-desktop-mvp`.
No real inference or model load was initiated for this investigation. Owner model and
frontend calibration remain open. The provisional 3 GiB model allowance and 4 GiB host
reserve are unchanged.

## Exact admission calculation

For the isolated `qwen3:1.7b` profile, [ResourceManager.model](../../backend/app/resources.py)
reads Ollama residency, then takes a **fresh** [HostMonitor.read](../../backend/app/resources.py)
sample under its admission guard. Cold admission requires:

`available >= 4096 MiB reserve + 3072 MiB model estimate + 512 MiB request allowance + other active reservations`.

With zero other reservations, this is **7680 MiB = 7.50 GiB**. An 8.22 GiB sample is
0.72 GiB above that threshold; a later 7.22 GiB sample is 0.28 GiB below it. They differ
by 1.00 GiB. A warm request omits the cold model estimate because its resident allocation
is already reflected in host availability: its base gate is 4608 MiB = 4.50 GiB plus
other reservations. The separate resident-model cap is checked afterward; it is not
summed into available memory. `size_vram`, process RSS, compressed memory and reservations
are diagnostic signals, not additional host-memory deductions.

## Measurement consistency and limits

**Owner-reported:** terminal `psutil` available was 8.22 GiB; a subsequent frontend
resource display was 7.22 GiB. The historical samples have no paired timestamps or
admission-decision payload, so their 1.00 GiB difference cannot be attributed to the
frontend or any single process. The frontend previously refreshed `/resources` every
30 seconds and displayed that response's `host.sampled_at`. Admission independently read
fresh memory after residency inspection. These are distinct points in time. The former
UI reported only the latest host value and lacked denial-time required bytes.

**Fresh read-only observation during this investigation:** a local `psutil` sample found
8,165,720,064 bytes available (7.60 GiB), 3,075,538,944 bytes of swap already used,
and `/api/ps` reported no resident model. A separate two-second pair found 8,177,287,168
then 8,178,139,136 available bytes, normal macOS pressure, unchanged swap used and zero
pageout/swapout counter delta. These are later system snapshots, not the owner's
admission-time measurements. Browser and Codex renderers were present; their RSS cannot
be summed into unified-memory consumption or assigned as the cause of the earlier gap.

## Versioned diagnostic contract

`GET /resources` now contains `admission_diagnostics.version = 1` under owner bearer
authentication and the frontend contract is **1.0.3**. `last_decision` records the exact
sample used for the latest model admission; `assessments` are fresh, read-only advisory
calculations for managed models at the current telemetry refresh. Each bounded record
contains model, sample timestamp, available bytes, configured model estimate, cold
increment, request allowance, protected reserve, other reservations, cold/warm residency,
configured context window, total required bytes, shortfall, pressure, CPU, admitted flag
and rejection reason. Unknown values remain null. It contains no prompt, reasoning text,
credential, process list or personal data. [Frontend decoding](../../frontend/particle-preview/lib/integration/server.ts)
whitelists and bounds fields. [Contract snapshot](../contracts/interface.v1.json) and
[source exporter](../../scripts/export_frontend_contract.py) are versioned together.

After a resource deferral, the frontend refreshes telemetry without retrying the request.
The notice uses the matching last admission decision to show exact required, available
and shortfall values; if no matching decision exists, it explicitly labels the current
host sample as an advisory fallback. Before submission, selecting a model with a memory
shortfall shows a timestamped advisory and a read-only refresh control. The draft remains
available. The assessment is never a reservation or guarantee of future admission.

## Calibration protocol and policy gate

The owner previously reported 4096 context, 1.76 GiB Ollama residency, roughly 1.32 GiB
less host available memory, normal pressure, zero new swapouts and 58.271 tokens/second.
The 3 GiB cold estimate is provisional. Ollama residency and available-memory reduction
overlap; neither should be added to process RSS, reported GPU allocation or the 512 MiB
request allowance. One sampled minimum can miss a short cold-load peak.

Use the existing [owner harness](../../scripts/acceptance/i02_owner.py) in separate
owner-triggered runs. It accepts `--prompt-profile short|medium|long`, each a fixed
synthetic prompt bounded below the 4096-token context profile, and performs one request
per command only after its one-minute preflight and explicit terminal confirmation.
For each run, record the one-minute baseline, every approximately two-second full sample,
the low-overhead 0.5-second available-memory/pressure sample minimum and count,
the new admission decision, resident status, minimum available memory, pressure,
compressed-memory change, pageout/swapout deltas, context, first visible token time,
output tokens and generation speed. Label cold only when `/api/ps` showed no model at
dispatch; label otherwise warm. Never unload a shared model just to create a cold run.

Repeat short/medium/long under ordinary owner workload, then repeat a bounded warm
request with `--warm` when only the candidate happens to remain resident. The warm
preflight requires the candidate throughout its one-minute baseline and at dispatch;
the backend's resident-only guard also refuses a cold load if residency disappears between
the last preflight sample and the request. The cold mode refuses any resident
model and never unloads one. Keep a browser open on the real frontend
for a separate comparison, with paired timestamps before and after load and task-manager
or process RSS samples for frontend/backend. Do not sum those RSS readings with unified
memory. Cancel if pressure becomes abnormal or the protected floor is crossed; do not
automatically retry. Only consider reducing the provisional estimate after several
successful cold and warm samples across prompt lengths, with normal pressure, no new
swapouts, observed available-memory minima comfortably above the 4 GiB reserve and no
missed telemetry. Until then, retain the existing model budget, request allowance and
protected headroom.

The 0.5-second minimum improves visibility into a brief cold load but is still a sampled
minimum, not a guaranteed physical peak. The fast sampler emits no prompts or process
memory totals; either sampler requests cancellation on abnormal pressure or a crossed
protected floor.

## Frontend rendering finding

Source inspection finds that the halo uses a bounded pixel ratio, and halo/orb render
loops suspend when hidden; the particle presence also stops on hidden documents.
The orb engine can use a higher internal pixel ratio than the halo. No controlled
before/after GPU, compositor or available-memory measurement was collected with the
actual frontend. No rendering quality or approved avatar/halo/orb geometry was changed.
Any later reduction should be coordinated with `feature/mosaic-ui-production-polish` and
measured in the same owner workload before adoption.

The remote `feature/mosaic-ui-production-polish` branch was inspected read-only. It edits
the chat view and styles. This integration change places one resource advisory in the
chat view and keeps assessment logic in its own component; no parallel branch file was
edited. A later merge should preserve both chat-view layouts and the contract 1.0.3
resource fields.

**Fixture correction:** the initial synthetic long prompt was estimated at 2577 tokens,
above the chosen 2500-token harness margin. The fixture caught this before any model
request; shortening the fixed synthetic sequence brought it inside the margin. This was
a prompt-fixture sizing failure, not a memory admission experiment.

**Code review correction:** the initial diagnostic patch passed context into the
nonstream Ollama path but missed the actual streaming call. Before publishing, the
streaming path was updated to pass the configured 4096-token context to the admission
snapshot. Synthetic tests verify this field and the resident-only dispatch guard.
