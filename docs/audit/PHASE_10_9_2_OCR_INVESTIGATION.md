# Phase 10.9.2 — GLM-OCR runtime compatibility investigation

2026-12-04, starting revision `eeb6a60`, branch
`audit/pre-phase-11-system-security`, draft PR #10. **OCR BLOCKED; Phase 11
NO-GO.** Application implementation and version metadata are unchanged.
This is a targeted diagnosis, not another broad acceptance cycle.

## Confirmed current root cause

The installed `glm-ocr:latest` artifact cannot load in the running Ollama
0.24.0 GLM4 runner. A standalone synthetic-image request returned HTTP 500:

```text
check_tensor_dims: tensor 'blk.0.attn_output.weight' has wrong shape;
expected 1536, 1536, got 2048, 1536, 1, 1
```

The runner then reported that it could not load the model. Its local path was
redacted before evidence was saved. No recognized text, image payload, private
prompt, credentials or raw log dump is recorded.

Installed metadata says architecture `glm4`, embedding width 1536, 16 attention
heads and value width 128. The actual attention-output tensor is BF16,
shape `[2048, 1536]`; 16 × 128 = 2048. Ollama's
[version-pinned GLM4 loader](https://github.com/ollama/ollama/blob/v0.24.0/llama/llama.cpp/src/llama-model.cpp#L4465-L4496)
requires a square embedding-width tensor at line 4489. This explains the exact
observed rejection. Its separate
[GLM-OCR architecture implementation](https://github.com/ollama/ollama/blob/v0.24.0/model/models/glmocr/model.go)
does not establish support for this installed `glm4` artifact. A discoverable
vision capability is not proof that a runner can load its weights.

Model digest: `5d3a868749a403d148ef4fe502f066622cdebaa1054c663ba52865a8d1885724`.
Combined advertised size: 2,655,026,798 bytes; tag summary F16, 891.14M.
The model and projector blobs' independently computed SHA-256 values match
their local manifest digests. There is no evidence of local byte corruption.
This does not certify the upstream conversion or provenance of the artifact.

**Evidence limit:** the earlier HTTP 504 and 28.178 s unavailable result did not
capture upstream bodies. Their precise causes cannot be retroactively assigned
to this tensor mismatch. The mismatch is confirmed for the current trial.

## Request path and safety review

1. `app.api.knowledge.upload` accepts an authenticated, bounded octet-stream PDF.
   `await_job` cancels and awaits work on client disconnect.
2. `KnowledgeService.ingest` serializes indexing with `jobs`, checks the existing
   1,024,000,000-byte memory floor and applies the 240 s job deadline.
3. `knowledge.extraction.extract` runs bounded extraction in a subprocess. Empty
   PDF pages require explicit OCR and are limited to five OCR pages per job.
4. `render_page` invokes the bounded PDF renderer, producing an RGB PNG and
   plain base64, without a data-URL prefix. The tested image is 480 × 198,
   6,039 PNG bytes, with a valid base64 round trip.
5. Under the shared `model_lock`, `LocalKnowledgeModels.ocr` verifies local model
   discovery and vision capability, then posts `/api/chat` with `Text Recognition:`,
   one image, `stream=false`, `temperature=0`, `num_predict=2048`, `keep_alive=0`.
   This agrees with Ollama's [image payload API](https://docs.ollama.com/capabilities/vision).
6. `request` uses `trust_env=False`, a 60 s HTTP timeout and an 8 MB successful
   response cap. It checks HTTP status before parsing. HTTP/transport/invalid-JSON
   failures become safe HTTP 503 `knowledge_model_unavailable`; HTTP timeout
   becomes 504 `knowledge_model_timeout`. Upstream bodies stay out of API output.
7. A successful response must have nonempty bounded text and no tool calls.
   Only then can pages, chunks and embeddings be published atomically. Here the
   HTTP failure occurs before parsing recognized text, embedding or publication.

Study [models.py](../../backend/app/knowledge/models.py),
[service.py](../../backend/app/knowledge/service.py),
[API lifecycle](../../backend/app/api/knowledge.py),
[extraction.py](../../backend/app/knowledge/extraction.py) and
[extract_worker.py](../../backend/app/knowledge/extract_worker.py).

## Executed targeted comparisons

The existing port 8001 backend, PID 78419, held the documented disposable DB
and ownership lock. No established CLI connection was present. Health was 200
before and after; indexing was inactive after cleanup. Port 8000 was untouched.

- Standalone Ollama, cropped synthetic text image: HTTP 500 in **1.283 s**,
  tensor load failure, no output text and no inference-stage timing fields.
- MOSAIC, raster-only one-page synthetic PDF: HTTP 503 in **2.630 s**,
  `knowledge_model_unavailable`. Independently rendering the uploaded PDF
  produced the **exact same PNG/base64** as the standalone trial. The document
  remained `failed`, revision 0, and keyword retrieval returned no partial result.
- Both attempts started with `/api/ps` empty and left it empty. Before the
  mediated attempt, available memory was 10,793,975,808 bytes; after it,
  10,738,843,648 bytes. Swap use before was 1,768,882,176 bytes. These snapshots
  are not peak-memory measurements or OOM evidence. No competing model is needed
  to reproduce the failure. No explicit daemon overrides for engine, context,
  parallelism, load timeout or flash attention were found in its environment;
  unset values do not prove effective runtime defaults.
- Synthetic collection deletion returned 204. Read-only hashes of the pre-existing
  knowledge/project tables matched after cleanup. No existing source was reindexed.

These are **failed cold load attempts**, not cold/warm OCR benchmarks. The
runner never reached successful inference; warm OCR, extraction accuracy,
page accuracy, subsequent retrieval and citation accuracy remain **BLOCKED**.
No throughput, OCR quality or successful warm latency is claimed. An existing
server-log candidate was stale and supplied no causal evidence; no raw logs
were copied into the repository.

Content-free [raw diagnostic evidence](phase_10_9_2_ocr_diagnostic.json) preserves
identity, tensor shape, checksums, timings and cleanup results. Earlier evidence
remains in the [10.9.1 report](PHASE_10_9_1_RAG_REMEDIATION.md).

## Correction decision and validation

No application defect was confirmed. Changing the image, increasing a deadline,
changing context allocation or unloading unrelated models cannot repair a static
weight-shape rejection. No production code, model, dependency, daemon setting or
timeout was changed. No backend restart was performed. Existing serialization,
resource admission, authentication, tool approvals and RAG behavior are preserved.

New [OCR contract regressions](../../backend/tests/test_ocr_contract.py) verify
the actual HTTP wire payload, local capability checks, safe 500/timeout/invalid-JSON
mapping, no automatic retry and no upstream-content logging. They use synthetic
HTTP fixtures and do not prove real OCR accuracy.

From the repository root:

```sh
cd backend
.venv/bin/python -m pytest -q tests/test_ocr_contract.py tests/test_knowledge.py tests/test_rag_compatibility.py
```

Result: **91 passed, 1 optional integration skipped, 17.11 s**, with the existing
Starlette/httpx deprecation warning. No dependency reinstall was attempted.
The full suite was not repeated because application code is unchanged. The
last full local suite remains 540 passed / 2 optional skips at the preceding
implementation; hosted Linux passed at `eeb6a60`. Those counts are historical,
not a full-suite result for this documentation/test-only change.

Compilation, dependency consistency and whitespace checks passed. All local
Markdown targets in the changed documentation and the reproduction snippet's
Python syntax were verified. Credential/artifact triage checked 219 indexed
names and 948 historical blobs with no findings, including private comparison
against known local credentials. A separate staged-content check found neither
the known owner nor disposable guest token. These scans cover their configured
patterns/known values and are not proof that arbitrary unknown secrets cannot exist.
The two pre-existing modified `live_acceptance` files and untracked `cd` remain
untouched and excluded from this commit.

## Minimal independent reproduction

Run from the repository root with the owner CLI closed and no other inference
active. This uses only the installed model and synthetic pixels; it does not
download or restart anything. It may attempt to load the existing OCR model.

```sh
PYTHONPATH=. backend/.venv/bin/python - <<'PY'
import asyncio, io, json, time
import httpx
from pypdf import PdfReader, PdfWriter
from backend.tests.test_knowledge import pdf_bytes
from app.knowledge.extraction import render_page
from app.knowledge.types import Limits

async def main():
    page = PdfReader(io.BytesIO(pdf_bytes(['Violet threshold 23 percent.']))).pages[0]
    page.mediabox.lower_left = (0, 660)
    page.mediabox.upper_right = (320, 792)
    writer = PdfWriter(); writer.add_page(page)
    output = io.BytesIO(); writer.write(output)
    image = await render_page(output.getvalue(), 1, Limits())
    async with httpx.AsyncClient(base_url='http://127.0.0.1:11434', trust_env=False, timeout=60) as client:
        assert not (await client.get('/api/ps')).json()['models'], 'Finish legitimate inference first'
        start = time.monotonic()
        response = await client.post('/api/chat', json={
            'model': 'glm-ocr:latest', 'stream': False, 'keep_alive': 0,
            'messages': [{'role': 'user', 'content': 'Text Recognition:', 'images': [image]}],
            'options': {'temperature': 0, 'num_predict': 2048}})
        data = response.json()
        # Print fixed categories only; never print arbitrary upstream content.
        print(json.dumps({'http': response.status_code,
            'seconds': round(time.monotonic()-start, 3),
            'tensor_shape_failure': 'check_tensor_dims' in str(data.get('error', '')),
            'has_recognized_text': bool(data.get('message', {}).get('content')),
            'load_duration_ns': data.get('load_duration'),
            'eval_duration_ns': data.get('eval_duration')}))

asyncio.run(main())
PY
```

## Remaining owner actions and exit gate

Review a compatible Ollama-runtime/GLM-OCR-artifact pair with upstream guidance.
Installing/updating the runtime or replacing/downloading model artifacts requires
owner authorization and coordination with any normal backend using the daemon.
No particular replacement version or conversion is claimed verified here.
Do not silently change this model's architecture metadata or patch its weights.

After that separate supervised change, repeat the single standalone synthetic
probe, then one raster-PDF ingestion on the **existing disposable port 8001**.
Verify expected words/numbers on page 1, document method `glm_ocr`, scoped keyword
and semantic/hybrid retrieval, and a cited answer whose page-1 text actually
supports it. Clean up only newly created synthetic records. For cold and warm
measurements, record pre-request residency and Ollama load/prompt/eval durations;
`keep_alive=0` intentionally provides no resident warm sequence. A separately
reviewed direct warm probe may use finite retention followed by cleanup; it
must not evict a legitimate request or change MOSAIC's default policy.

Keep all original UAT-01–UAT-12 findings, later findings, OBS-01 lifecycle follow-up
and physical audio/language/Music/microphone cancellation gates intact. Prior
successful Phase 10.9.1 RAG checks were not repeated. **No merge, release tag,
Phase 11 work or promotion of blocked OCR checks to PASS.**
