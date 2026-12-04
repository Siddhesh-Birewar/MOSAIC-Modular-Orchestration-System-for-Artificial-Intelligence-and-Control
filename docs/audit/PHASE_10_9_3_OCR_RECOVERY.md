# Phase 10.9.3 — OCR compatibility recovery proposal

2026-12-04; base `ea381735cb717bdb96d79a2bbd8da4a71b2fd802` on
`audit/pre-phase-11-system-security`, draft PR #10. **Stage 1 only.** No weights
downloaded, model installed/replaced, inference performed or daemon restarted.
Stages 2–3 await explicit owner authorization. Phase 11 remains **NO-GO**.

## Recommended candidate

Retain Ollama **0.24.0**. Import the older official native **`glmocr` BF16**
artifact under **`mosaic-glm-ocr:native-bf16-10-9-3`**, initially leaving every
existing tag intact. This is a credible candidate, not verified Apple Silicon
inference. It avoids the incompatible split `glm4` loader without changing
MOSAIC's implementation or requiring a runtime installation/restart.

Exact weight payload: **2,219,298,752 bytes** (2.219 GB / 2.067 GiB).
The integrated file includes vision weights; no separate projector is required.
The blob is not currently cached. Download would come directly from the
[official library registry](https://registry.ollama.ai/v2/library/glm-ocr/blobs/sha256:65493e1f85b9ea4ba3ed793515fde13cbdbea7d74ad2c662b566b146eab0081e),
whose HEAD returned HTTP 200 and that exact Content-Length. HEAD retrieved no
model body. Expected SHA-256, to verify after an authorized download:

```text
65493e1f85b9ea4ba3ed793515fde13cbdbea7d74ad2c662b566b146eab0081e
```

The [official historical blob metadata](https://ollama.com/library/glm-ocr:bf16/blobs/65493e1f85b9)
identifies `glmocr` and native `attn_out` tensors. The retained
[maintainer tag](https://ollama.com/dhiltgen/glm-ocr:bf16-ggml) uses this exact blob.
Its config was retrieved and checksum-verified: family `glmocr`, renderer/parser
`glm-ocr`, minimum runtime **0.15.5**. The config's `amd64/linux` container fields
describe its packaging; the GGUF is model data, not a Linux executable. Actual
Metal execution still needs the proposed Mac test. No third-party patched model,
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

**Second explicit approval scope: MOSAIC integration.** The application currently
hardcodes `glm-ocr:latest` in `LocalKnowledgeModels.ocr`. A separate tag alone
does not redirect production OCR. After candidate success, propose copying the
old tag to a new rollback tag, verify its digest, then deliberately promote the
candidate to `glm-ocr:latest` only with shared-daemon owner approval. This changes
that shared OCR alias and may affect other clients; it cannot be represented as
leaving every existing tag unchanged. Port 8000 and its DB receive no requests
or mutations. If the owner disallows this shared-alias change, stop and present
an isolated-daemon verification alternative; do not introduce an unreviewed proxy
or rewrite the working application to conceal the limitation.

Rollback before promotion: stop/unload only this task's idle candidate, remove
only its new tag and temporary files using supported APIs. Do not delete shared
blobs or run global pruning. Rollback after an approved promotion: restore
`glm-ocr:latest` from the verified original backup using `ollama cp`, check its
original digest, then remove only newly created aliases once safe. GPT-OSS and
Nomic stay intact. No daemon restart is expected; any newly required restart
needs separate owner coordination. Keep original backups until acceptance.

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
[the metadata record](phase_10_9_3_compatibility_research.json). No new OCR result,
performance benchmark, recovery PASS or release readiness is claimed. Original
UAT findings, physical voice/language/Music/cancellation gates and Phase 11
NO-GO remain. PR #10 stays draft; no merge or release tag.

## Stage 1 validation

The existing six deterministic OCR contract tests passed in 0.16 s. No real
model test or broad suite was run for this documentation-only research. Local
document links, JSON parsing and whitespace passed. Credential/artifact triage
checked 221 indexed names, including known local credentials, with no findings.
Pre-existing modified live_acceptance files and untracked cd remain excluded.
