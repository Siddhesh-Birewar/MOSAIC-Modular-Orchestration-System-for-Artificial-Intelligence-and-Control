# Phase 10.9.3 — OCR compatibility recovery: proposal and isolated trial

2026-12-04; base `ea381735cb717bdb96d79a2bbd8da4a71b2fd802` on
`audit/pre-phase-11-system-security`, draft PR #10. Historical research and
isolated trials are preserved below. **Owner-authorized Stage 3 configured OCR
integration passed** on disposable PID 99535. The latest section records the
implementation, targeted two-page evidence and OCR stop point. Remaining
physical owner gates keep Phase 11 **NO-GO**; no merge or release is authorized.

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

## Historical acceptance plan — subsequently executed in Stage 3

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

## Historical Stage 2 integration proposal — implemented after Stage 3 approval

The owner preference superseded the shared-alias idea. The following small
startup configuration proposal was separately approved and implemented in Stage 3:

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

## Stage 3 — configurable integration and targeted acceptance PASS

Owner authorization continued from `72024d3`. Implemented
`Settings.ocr_model` / `MOSAIC_OCR_MODEL` with unchanged `glm-ocr:latest` default.
`Settings.__post_init__` and the independent knowledge-client constructor both
use `security.local_service.local_model_name`. The startup setting is passed
through `create_app` into `LocalKnowledgeModels`; discovery, show and chat use
that same configured identifier. No request/conversation/memory editing surface
was added. `.env.example` documents it; the actual `.env` was not modified.

The local grammar is bounded to 128 ASCII characters with at most one namespace
and one tag. Dotted registry namespaces, URIs, port/host paths, traversal,
control/whitespace and delimiter-separated cloud selectors are rejected with a
constant error that does not echo the supplied value. Operators should use the
exact installed tag: no automatic tag normalization or fallback is performed.
The existing show check still requires vision and rejects remote-host metadata;
it now also rejects a remote-model marker. No pull endpoint is called.
Authentication, local origin validation, resource admission, model/job locks,
60 s model timeout, 2048 output bound and request-only keep_alive=0 are preserved.
Embedding configuration is unchanged. No dependency or service was introduced.

### Automated checks and corrected test isolation

Focused knowledge/RAG/OCR run: **119 passed, 1 optional integration skipped**,
13.65 s. After adding selected-model privacy variants, final OCR module:
**37 passed**, 1.14 s. One complete deterministic suite after implementation:
**577 passed, 2 optional integrations deselected**, 52.48 s. Compilation,
dependency consistency and whitespace passed. Existing Starlette/httpx
warning remains; no dependency reinstall or benchmark rerun was attempted.

The initial new startup-wiring test mistakenly let Settings.from_env choose its
default DB path before entering TestClient. That created a new schema-only
standard-location DB; it did not open a pre-existing production DB. The partial
run was interrupted after 97 passing tests. Read-only checks confirmed empty
personal/domain tables and only the five native plugin definitions/FTS internal
rows. Creation times identified the new artifact; exclusive ownership/no active
owner were checked before deleting only that new DB and lock. The test now
explicitly uses :memory:, no MCP config, disabled scheduling and no neural warmup.
The accidental default DB remained absent after the corrected focused/full runs.
This harness mistake is preserved as evidence; no production data or schema was
altered. A wrapper command initially used a root-relative Python path from the
backend directory and failed before cleanup; the corrected root command removed
only the verified test artifact. Follow the directory context on commands.

### Exact supervised startup and provenance

In the **existing fixture terminal**, retain its DB, allowed roots, guest token,
MCP config and all other environment variables. Close the acceptance CLI and
stop only the old port 8001 Uvicorn normally. From the repository’s
`backend` directory:

```sh
MOSAIC_OCR_MODEL=mosaic-glm-ocr:native-bf16-10-9-3 .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8001
```

The owner reported old PID 78419 → new PID **99535**, loopback listener and
health ok. Independent inspection confirmed the effective process selector
before ingestion, repository backend working directory, existing acceptance DB
and ownership lock, no established CLI connection, and source files older than
startup. The relevant source hashes are in the evidence JSON; there is no
runtime commit-attestation endpoint. The inline variable is process-local and
is not overwritten by --env-file. No agent restart or Ollama restart occurred.
Port 8000 received no request or mutation.

### Targeted two-page acceptance

Created a new private synthetic raster-only PDF: page 1 `Violet threshold 23
percent.`, page 2 `Amber budget 57 units.` Both source PNGs were visually inspected.
PDF text extraction was independently empty on both pages before ingestion;
this verifies that text did not bypass OCR. A new disposable collection was
used rather than replacing or reindexing any existing document.

Unauthenticated upload returned **401**. Authenticated upload returned **201**
in **11.129837 s**, ready revision 1, two pages and two chunks; stored content
hash matched the uploaded raster PDF. Stored OCR page text matched both original
sentences/numbers exactly after whitespace normalization, with method glm_ocr.
Application OCR stage took 9.713175 s and embedding stage 0.755805 s with two new
vectors. These are ingestion stage samples, not repeated cold/warm benchmarks.

All **six retrieval requests passed**, scoped to the new collection/document,
with neighbors disabled and correct text/page/method as the top result:

- Keyword pages 1/2: **0.003794 / 0.001778 s**.
- Semantic pages 1/2: **0.135446 / 0.164952 s**.
- Hybrid pages 1/2: **0.151264 / 0.143872 s**.

One actual end-to-end RAG request returned **200** in **88.791964 s**. Its answer
stated Violet 23 percent on page 1 [K1] and Amber 57 units on page 2 [K2]. Both
returned labels were actual model_reference citations to this document's correct
OCR page. The answer and label/page mapping were independently reviewed against
the two original rendered pages; this checks factual support, not merely citation
syntax. No raw answer/prompt/private conversation was committed. The long single
RAG elapsed time remains a performance observation, not a controlled warm/cold
benchmark, physical voice timing or a new optimization cycle.

Temporary conversation/collection cleanup both returned **204**. Read-only
before/after hashes matched across **17 logical tables**, including existing
knowledge/vector/page/FTS/project and conversation/note/memory records checked.
All **45 existing project file hashes** matched. Foreign-key check returned
**zero errors**. Original malformed/failed records were preserved. No existing
source, index, model tag or weight was replaced; model identities, Ollama 0.24.0
and daemon PID were unchanged. Health remained 200. No standalone OCR benchmark,
model download, migration, project refresh or broad live acceptance cycle ran.

[Content-free Stage 3 evidence](phase_10_9_3_integration_results.json) records
provenance, new synthetic IDs, exact-text hashes, retrieval checks, verified
claim/citation mapping, cleanup, test results and preservation scope. This is
**TARGETED_PASS** for the configured native candidate. The retained default
artifact remains incompatible on 0.24.0; selecting the verified candidate is
an explicit owner startup choice, not silent fallback.

## OCR stop point and physical owner handoff

OCR integration passed; stop OCR development here. No new OCR/runtime/model
change or broad acceptance rerun is needed for this task. Keep PR #10 draft,
all original UAT findings and Phase 11 NO-GO until mandatory remaining gates pass.
The following require owner hardware/consent evidence, not more synthetic OCR:

1. Stable English/Hindi/Hinglish/auto voice turns: verify transcript meaning,
   numbers and technical names, selected-language consistency and clean physical
   Hindi speech without static, echo, overlap, repetition or missing segments.
2. Ctrl+C during listening, near endpoint shutdown and during speech; verify a
   reaped worker, releasing=false, no stale audio, and a successful fresh turn.
3. Fresh approval/rejection and macOS consent for the new voice Music play/pause
   path; physically verify truthful audible outcomes. Never auto-approve actions.
4. Quiet versus owner-controlled background audio, and measured physical heard
   onset with an explicit clock origin. Energy VAD is not a music classifier.
   Separate confirmation/endpoint/model/device/physical delays. Keep Stable the
   default; Fast/Balanced need their existing owner listening acceptance.

Use the exact commands and result criteria in the
[owner checklist](OWNER_FINAL_CHECKLIST.md) and
[manual acceptance](MANUAL_ACCEPTANCE.md). Record content-free outcomes and
safe failure categories; do not save private transcripts/audio or treat automated
checks as physical acceptance. No merge, release tag or Phase 11 implementation.

### Publication validation

Local targets in changed documentation were checked (366 links), JSON parsed,
and staged implementation hashes matched the tested working sources. Indexed
credential/artifact triage checked 223 names with known local values and no
findings. Model weights, actual environment files, private audio/transcripts
and local databases are outside the commit. The owner's two modified generated
live_acceptance files and untracked cd remain untouched and unstaged.
