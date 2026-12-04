# Phase 10.9.3 — OCR compatibility recovery: proposal and isolated trial

2026-12-04; base `ea381735cb717bdb96d79a2bbd8da4a71b2fd802` on
`audit/pre-phase-11-system-security`, draft PR #10. **Historical Stage 1
proposal** below records research before
owner authorization. Stage 2 was subsequently authorized from `67c49b1` and
passed the isolated candidate tests. Current results and the superseding
configuration proposal are at the end of this report. Stage 3 integration
still requires separate approval. Phase 11 remains **NO-GO**.

## Recommended candidate

Retain Ollama **0.24.0**. Import the older official native **`glmocr` BF16**
artifact under **`mosaic-glm-ocr:native-bf16-10-9-3`**, initially leaving every
existing tag intact. At Stage 1 this was a credible candidate, not verified
Apple Silicon inference; the limited Stage 2 evidence is recorded below.
It avoids the incompatible split `glm4` loader without changing
MOSAIC's implementation or requiring a runtime installation/restart.

Exact weight payload: **2,219,298,752 bytes** (2.219 GB / 2.067 GiB).
The integrated file includes vision weights; no separate projector is required.
At Stage 1 the blob was not cached. The approved Stage 2 download came from the
[official library registry](https://registry.ollama.ai/v2/library/glm-ocr/blobs/sha256:65493e1f85b9ea4ba3ed793515fde13cbdbea7d74ad2c662b566b146eab0081e),
whose HEAD returned HTTP 200 and that exact Content-Length. HEAD retrieved no
model body. SHA-256 subsequently verified before import and on the installed blob:

```text
65493e1f85b9ea4ba3ed793515fde13cbdbea7d74ad2c662b566b146eab0081e
```

The [official historical blob metadata](https://ollama.com/library/glm-ocr:bf16/blobs/65493e1f85b9)
identifies `glmocr` and native `attn_out` tensors. The retained
[maintainer tag](https://ollama.com/dhiltgen/glm-ocr:bf16-ggml) uses this exact blob.
Its config was retrieved and checksum-verified: family `glmocr`, renderer/parser
`glm-ocr`, minimum runtime **0.15.5**. The config's `amd64/linux` container fields
describe its packaging; the GGUF is model data, not a Linux executable. Stage 2
subsequently verified native inference on this arm64 Mac; no
separate Metal tracing was collected. No third-party patched model,
weight conversion or metadata rewrite is proposed.

## Official artifact comparison

The live [official tags](https://ollama.com/library/glm-ocr/tags) were checked
against registry manifests rather than relying on cached search snippets:

- **Current `latest` and `bf16`:** identical manifest
  `89d735dd9c07791953756edd275e5501464df61288b1cd5486c5c50c8c058b32`;
  `glm4`, llama.cpp runner. Model 1,786,007,360 bytes plus projector
  869,018,176 bytes; declared config/layers total **2,655,025,740 bytes**.
  Weight/projector digests match the installed failing pair. Re-pulling these
  tags supplies no demonstrated correction. Marketed BF16, tag summary F16;
  those labels alone do not determine tensor compatibility.
- **Current `q8_0`:** manifest
  `6e5935a916fc8d6878a67c60c2b99648f54e10b4a4af4cbbfb2c308953000e5f`;
  `glm4`, llama.cpp runner, model 950,669,120 bytes and the same projector;
  total **1,819,687,501 bytes**. Reduced precision does not change the
  incompatible architecture/loader contract. Its [official tensor metadata](https://ollama.com/library/glm-ocr:q8_0/blobs/573c8850da01)
  also lists `attn_output.weight` as `[2048, 1536]`, not the required square
  shape. This is metadata verification, not a new Q8 inference trial. Not selected
  for download.
- **Native BF16 candidate:** integrated `glmocr`, weight **2,219,298,752 bytes**;
  retained config/layers total 2,219,299,168 bytes. The proposed direct official
  weight import downloads only the weight payload; create metadata is generated
  locally. Transport overhead and already-fetched small research metadata are
  outside that weight count.
- **Retained native Q8_0 alternative:** integrated `glmocr`, weight
  **1,588,187,104 bytes**, config/layers total 1,588,187,521 bytes; also requires
  0.15.5. Available through retained maintainer metadata, not the current official
  `q8_0` tag. It is not approved or selected; BF16 removes quantization as an
  extra variable in this first compatibility trial.

The installed manifest digest differs from today's official manifest digest;
the inspected model/projector blobs are the same. Compare payload hashes, not
just mutable tag names or manifest serialization. Historical library manifest
lookups by full/short `6effedd0...` returned 404 even though the official weight
blob HEAD succeeds and the retained maintainer manifest remains available.
An early config fetch returned non-JSON; later bounded fetches succeeded with
matching config hashes. These metadata observations are not inference failures.

## Runtime support and upstream risks

[Ollama 0.15.5](https://github.com/ollama/ollama/releases/tag/v0.15.5) introduced
GLM-OCR. Version-pinned 0.24.0 source both
[registers `glmocr`](https://github.com/ollama/ollama/blob/v0.24.0/model/models/glmocr/model.go)
and [routes it to the native engine](https://github.com/ollama/ollama/blob/v0.24.0/fs/ggml/ggml.go).
This is separate from the square-tensor GLM4 loader that failed in 10.9.2.
The [image renderer fix](https://github.com/ollama/ollama/pull/14584) was merged
before 0.24.0; the inspected 0.24.0 renderer includes image-tag handling.

The current official latest release was
[0.40.21](https://github.com/ollama/ollama/releases/tag/v0.40.21) at research time.
Its existence is not a compatibility guarantee. Upstream
[generation-stopping reports](https://github.com/ollama/ollama/issues/16892) and
[legacy-token discussion](https://github.com/ollama/ollama/pull/17195) document
version/engine-sensitive repetition. Those reports do not prove the same bug
on this Mac, nor guarantee the native candidate works. Retain bounded output,
reject repeated/truncated recognition and do not patch EOS metadata preemptively.
No newer runtime is proposed for installation in this first trial.

## Memory, disk and shared resources

Observed host: arm64, **24 GiB** total RAM, approximately 10.63 GB available
during metadata research; no resident models. These snapshots are not load tests.
Weights alone occupy approximately 2.067 GiB. Assuming one sequence and F16
K/V caches, 16 layers × 8 KV heads × 128 values × 2 (K/V) × 2 bytes gives
**65,536 bytes/token**, or **256 MiB at 4096 tokens**. F32 doubles that cache;
vision activations, backend buffers, masks and allocator overhead are additional.

Plan for approximately **4–6 GiB** available runtime budget for the small
synthetic images, an engineering estimate rather than a measured requirement or
upper bound. Actual peak usage, cache type and residency must be recorded after
authorization. Defaulting to a 131072-token cache could add 8 GiB at F16; use a
candidate-only 4096 context setting and retain the existing 2048 output bound.
Do not change global context settings, resource admission or MOSAIC timeouts.
If admission or the existing 60 s deadline fails, record it and stop; do not
evict a legitimate model or increase deadlines to turn the trial into a PASS.

Downloading to a temporary file and uploading it to Ollama may temporarily use
two copies: **4,438,597,504 additional bytes**, plus small metadata/overhead.
About 133.9 GB disk space was available. No GPT-OSS or Nomic weights need
downloading or duplication. Coordinate the shared daemon's inference window
with the owner, recheck idle state and preserve existing model hashes.

## Proposed authorized execution and rollback

**First approval scope: isolated candidate only.**

1. Recheck the expected starting hashes, runtime, idle daemon and closed owner
   CLI. Preserve all existing model tags and fixture source/index snapshots.
2. Download only the pinned official native blob to a private temporary directory;
   enforce expected length and SHA-256 before import. Delete a failed partial
   download without altering the original model store.
3. Upload through Ollama's local blob API and create the new candidate tag using
   the version-supported [create fields](https://github.com/ollama/ollama/blob/v0.24.0/api/types.go):
   `files` mapping to the verified digest, renderer/parser `glm-ocr`,
   `requires=0.15.5`, temperature 0, candidate-only `num_ctx=4096`. Do not
   quantize, rewrite weights, hand-edit the shared store or install dependencies.
4. Perform bounded standalone synthetic recognition, exact text/numbers and
   genuine cold/warm timing with finite candidate retention. Record pre/post
   `/api/ps`, load/prompt/eval durations and counts, elapsed time and available
   memory. Repetition, output-limit termination or timeout is not success.
5. Smoke-test existing GPT-OSS and Nomic serially with small synthetic inputs,
   verifying their original identities. No broad acceptance rerun.

**Superseded Stage 1 integration proposal:** shared-alias promotion was an
initial option, never authorized or executed. The owner now prefers investigating
startup-only model selection with an unchanged default. The new configuration
proposal below replaces that recommendation; `glm-ocr:latest` stays intact.

Candidate-only rollback removes only the newly owned tag and temporary files
through supported APIs after its test requests finish. Never delete shared
blobs or prune the store globally. This rollback was not needed for OCR, which
passed. The candidate was unloaded and retained. Any future service restart
or application integration remains a separate approved action.

## Stage 3 acceptance plan — not executed

After the approved correction, create one disposable raster-only two-page PDF:
page 1 `Violet threshold 23 percent.`, page 2 `Amber budget 57 units.` Verify
OCR text/numbers and exact page attribution, then scoped keyword/semantic/hybrid
retrieval. Ask one RAG question and check the actual answer against its genuine
document/page citation; citation formatting alone does not establish accuracy.
Use only port 8001 for MOSAIC calls. Check failed-source isolation if a trial
fails; clean up only new synthetic collections/conversations. Compare original
indexes, source hashes, model identities and runtime before/after.

Cold: candidate absent from residency before request; retain for 60 s after it.
Warm: same image, same options, candidate confirmed resident immediately before
request. Record load, prompt evaluation, generation and total durations/counts,
done reason, effective context and residency. Note prompt-cache reuse separately.
Unload only the idle test candidate at cleanup. MOSAIC's existing `keep_alive=0`
remains unchanged; do not mislabel its successive cold requests as warm.

Research provenance and exact manifests/configs are in
[the metadata record](phase_10_9_3_compatibility_research.json). At Stage 1 no new OCR result,
performance benchmark, recovery PASS or release readiness was claimed. Original
UAT findings, physical voice/language/Music/cancellation gates and Phase 11
NO-GO remain. PR #10 stays draft; no merge or release tag.

## Stage 1 validation

The existing six deterministic OCR contract tests passed in 0.16 s. No real
model test or broad suite was run for this documentation-only research. Local
document links, JSON parsing and whitespace passed. Credential/artifact triage
checked 221 indexed names, including known local credentials, with no findings.
Pre-existing modified live_acceptance files and untracked cd remain excluded.

## Owner-authorized Stage 2 — isolated candidate PASS

Executed from `67c49b17fe162f20e5be007dd502ef202b2e2125` on 2026-12-04.
The owner explicitly authorized this one pinned model download/import and
standalone probes, while excluding application changes, acceptance fixture
mutations, shared-alias replacement and daemon restart.

Downloaded **2,219,298,752 bytes** in **644.981 s**, verifying SHA-256
`65493e1f85b9ea4ba3ed793515fde13cbdbea7d74ad2c662b566b146eab0081e`
before import. The installed blob was independently hashed again after the
trials and matched. Local blob upload returned 201 in 5.706 s; create returned
200 in 0.060 s. The temporary downloaded weight copy was removed after import.
No additional model or dependency was downloaded.

Retained tag: **`mosaic-glm-ocr:native-bf16-10-9-3`**.
Created manifest digest:
`2b80679a49efd20a37b6f72e0ce21658eb2a22e0f26d8355484b4e6691cdc4a7`.
Show confirms native `glmocr`, local vision capability and candidate-only
`num_ctx=4096`, temperature 0. Renderer/parser are `glm-ocr`. Existing
`glm-ocr:latest` and all other original tags remain unchanged.

### Exact recognition and timing

Used the visually inspected 480 × 198 RGB synthetic PNG (6,039 bytes):
`Violet threshold 23 percent.` The request used the same OCR instruction and
base64 shape as MOSAIC, with only the approved candidate name, explicit 4096
context and finite 60 s retention for a genuine warm comparison. Output was
compared exactly after whitespace normalization only. No correction, retries,
Markdown stripping or invented words were used.

- **Cold PASS:** no models/runner resident before request. HTTP 200; wall
  **6.820563 s**, Ollama total **6.797907833 s**, load **4.445658917 s**,
  prompt evaluation **0.363061708 s**, generation **0.220452082 s**.
- **Warm PASS:** same worker and candidate digest resident before/after at
  context 4096. HTTP 200; wall **0.484688 s**, Ollama total **0.430616041 s**,
  load/accounting field **0.132181875 s**, prompt evaluation **0.024286083 s**,
  generation **0.227213791 s**.

Both returned the exact expected sentence and number once, 131 prompt tokens,
9 generated tokens, done=true and done_reason=stop. Neither repeated,
truncated nor returned tool calls. Warm prompt-cache reuse is possible and
was not independently quantified. These are **one cold and one warm sample**
of one synthetic image, not a general OCR quality or latency guarantee.
Ollama stage fields do not fully partition total elapsed time; vision and
other overhead were not independently timed. No physical audio was involved.

### Actual memory observations

At OCR residency, Ollama reported size=size_vram=**3,752,590,784 bytes**
(3.495 GiB). Sampled cold peak daemon/runner-tree RSS was **2,987,638,784 bytes**
(2.782 GiB), including a maximum runner RSS of 2,940,108,800 bytes.
Minimum sampled system available RAM was **7,670,317,056 bytes** (7.144 GiB).
OCR swap use stayed **1,584,332,800 bytes** across both trials. The 1,024,000,000
available-byte stop floor was never crossed by a sampled OCR value. No global
context, admission or timeout setting was changed. The 60 s request deadline
was retained.

RSS was sampled every 0.1 s and can miss short spikes. Available RAM/swap are
system-wide; they cannot all be attributed to this request. On unified memory,
Ollama's reported GPU allocation and process RSS overlap; do not add them.
These actual observations replace the Stage 1 planning estimate for this small
image only, not all possible PDF pages.

### Subsequent smoke tests and harness correction

**GPT-OSS PASS:** existing `gpt-oss:20b` returned exactly `4` for the synthetic
arithmetic request, HTTP 200, stop completion. Wall 27.411657 s; Ollama load
20.738148625 s, prompt 2.699754042 s, generation 2.859223752 s. It began unloaded
and used context 8192, bounded 256-token output and request-only keep_alive=0.
Sampled available RAM reached 1,812,971,520 bytes; system swap rose from
1,584,332,800 to a sampled maximum 3,832,479,744 bytes during this separate GPT
request. This is pressure evidence, not proof of an OCR leak or OOM. No
coexistence/throughput test was attempted; calls were serialized.

The temporary harness wrongly asserted immediate residency disappearance after
this successful GPT response. It aborted before Nomic. A later metadata-only
check found no models resident without any unload intervention or restart.
This demonstrates asynchronous unloading; exact unload delay was not measured.
The passing OCR/GPT trials were preserved and not repeated. The candidate was
unloaded and retained, not deleted. The harness's aborted sequence remains in
the raw evidence as an observation rather than an application defect.

**Nomic-only continuation PASS:** existing `nomic-embed-text:latest` returned
one finite nonzero **768-dimensional** vector, HTTP 200. Wall 0.790334 s;
Ollama total 0.776537750 s and load 0.736864625 s, 11 prompt tokens. The API
returned no separate prompt/generation duration, so none is invented.
Final residency became empty through normal expiry. This checks execution and
vector shape, not semantic retrieval quality.

### Preservation and scope

All **four original tag identities** and **four original manifest file hashes**
matched afterward. All **22 pre-existing blob sizes, modification times and
inodes** matched; this is file-stat preservation, not a fresh content hash of
every old weight file. The newly installed candidate blob has a fresh verified
content hash. Ollama remained 0.24.0 with the same PID and start time.

No requests went to either MOSAIC backend port, no SQLite connection was opened
and no acceptance fixture content was written. Read-only fixture file sizes
and modification times matched before/after. No application implementation,
`.env`, global setting, original model tag or source index was changed.
No daemon/service restart, merge, release tag or Phase 11 work occurred.
Pre-existing modified live_acceptance reports and untracked cd remain excluded.

[Content-free trial evidence](phase_10_9_3_candidate_results.json) contains
per-request metrics, correctness checks, residency, the harness observation and
preservation methods. Generated image bytes and model weights are not committed.

## Preferred integration option — separate approval required

The owner preference supersedes the earlier shared-alias idea. Recommend a
small startup configuration change, **not implemented in this task**:

1. Add frozen `Settings.ocr_model`, read from owner-controlled
   `MOSAIC_OCR_MODEL`, defaulting to **`glm-ocr:latest`**. Document it only in
   `.env.example` and the startup guide; never overwrite the actual `.env`.
2. Validate a bounded local model identifier. Reject blank/control characters,
   URI/absolute path/traversal forms and cloud selectors. Match an exact installed
   tag and continue rejecting remote-host metadata or missing vision capability;
   never pull, fall back silently or derive selection from chat/RAG/tool content.
3. Wire the setting through `create_app` into a keyword-only OCR model argument
   on `LocalKnowledgeModels`; replace only the OCR discovery/show/chat constants.
   Keep embedding selection, localhost URL validation, authentication, approvals,
   model/job locks, 60 s timeout, output limit and keep_alive=0 unchanged. No API
   editing endpoint, frontend, proxy, shared-alias mutation or new service needed.
4. Regress default compatibility, environment override, invalid/local-only
   selectors, exact selected name across all three OCR HTTP calls, missing-model
   failure without downloads, remote/vision rejection and private error mapping.
   Run the full deterministic suite if implementation is separately approved.
5. Then obtain the supervised port 8001 startup/configuration step using its
   unchanged fixture environment plus the new process-only selector. Perform
   only the planned two-page raster-PDF, page attribution, scoped retrieval and
   genuine cited RAG checks, cleaning up only new synthetic records. No global
   alias or original collection/index replacement is needed.

Relevant source: [Settings.from_env](../../backend/app/core/config.py),
[create_app](../../backend/app/main.py),
[LocalKnowledgeModels.ocr](../../backend/app/knowledge/models.py) and
[OCR contract tests](../../backend/tests/test_ocr_contract.py).

Alternative: retain the proven standalone tag and defer MOSAIC integration.
That preserves the current application behavior and leaves its OCR endpoint
blocked on the old default artifact. Shared-alias replacement is not recommended
or authorized. Candidate compatibility does not establish MOSAIC ingestion,
page/retrieval/citation acceptance. **PR #10 remains draft; Phase 11 NO-GO.**

## Stage 2 repository validation

Existing OCR wire/privacy/capability regression tests passed: 6 passed in 1.05 s.
No application implementation changed, so the broad/full local suite was not
repeated. Local document references, JSON syntax and whitespace passed. Staged
credential/artifact triage checked 222 indexed names with known local credentials
and no findings. Previous full
CI evidence applies to its named revisions, not these standalone model timings.
