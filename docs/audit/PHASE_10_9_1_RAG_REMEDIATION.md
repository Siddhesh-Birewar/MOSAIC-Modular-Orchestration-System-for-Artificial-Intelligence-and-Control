# Phase 10.9.1 RAG compatibility remediation

Starting revision `756d290`, audit branch, 2026-12-04. Unreleased; Phase 11 NO-GO.

## Root causes and implementation

`_rag_window` queried `/api/tags` for `details.context_length`. The installed
Ollama tags omit that value. `OllamaClient.context_capacity` now queries
`/api/show`, validates `model_info.general.architecture` and selects exactly
`<architecture>.context_length`. Missing, noninteger, boolean, ambiguous,
remote or insufficient metadata fails closed. RoPE's original context is not
supported capacity. No per-model name hardcoding or metadata cache was added.
Every request therefore rechecks metadata, including after a model switch or
replacement. A current metadata-only probe returned GPT-OSS capacity 131072
and bounded application window 8192. It performed no inference.

Effective RAG chat and streaming requests configure `num_ctx=8192` and
`num_predict=2048`. Evidence.messages already excludes old conversation and
automatic memories, bounds retrieved evidence and checks the assembled prompt
at 6000 estimated tokens. The stream rechecks after voice instructions. This
leaves a 144-token arithmetic margin. Token estimates are not a tokenizer
guarantee; no maximum advertised capacity is allocated.

`ProjectReadTool` converted KnowledgeError to ToolExecutionError while dropping
its HTTP status. The project route then defaulted `reindex_required` to 422.
It now carries the sanitized category and intended status through the executor,
with an allowlist of HTTP statuses; native executor timeouts map to 504.

Project status retains existing `stale` source/Git freshness and adds
`embedding_compatibility` (compatible/incompatible/unknown), `keyword_available`,
`semantic_available` and `hybrid_available`. Ordinary knowledge status exposes
the same independent compatibility view. Metadata checks have a five-second
bound, call describe only and never compute embeddings or mutate indexes.
Unknown metadata never implies semantic compatibility. Keyword retrieval
does not acquire the model lock or perform this metadata check indirectly.
Availability flags describe ready indexed evidence, not a guarantee against a
concurrent permission revocation or source refresh.

CLI project/knowledge errors now show allowlisted categories and actionable
instructions. `reindex_required` recommends `/project refresh` or ordinary
`/reindex ID`. Unknown details, traces and response text are never printed.
The acceptance runner uses the same sanitized category extraction. It does
not promote REVIEW to PASS or change the strict gate.

## Preserved owner evidence and migration

Owner-supervised refresh generated eight compatible vectors for Project 1,
reused eight for Project 2, preserved project IDs/Git revisions and restored
scoped semantic/hybrid retrieval. Four ordinary documents reindexed with the
same IDs/content hashes and revisions 1 to 2; a previous replacement error
cleared and malformed PDF remained untouched. These are owner-reported facts,
not a new agent rerun. Existing indexing/reindex logic was not rewritten.

New regression covers incompatible status despite fresh source, HTTP 409,
project refresh recovery, unknown metadata, unchanged document ID/hash,
revision increment, cleared replacement failure and successful retrieval.
Existing cross-project and managed-collection restrictions remain covered.

## Historical reports and current live gate

The two pre-existing modified `live_acceptance` files were inspected and left
untouched/unstaged. They report `756d290`: 51 PASS, 0 FAIL, 9 REVIEW, 1 SKIP,
0 BLOCKED, including failed semantic/hybrid project checks. They must not be
overwritten or attributed to this remediation. No production backend, model,
dependency or fixture index was changed by this task.

The running disposable process predates this code. Owner-supervised restart
is pending; a new-code end-to-end PASS is not claimed. Use the exact procedure
below, then run the strict runner with a distinct output file to preserve
historical evidence. Application metadata and synthetic automated results are
distinct from an accepted live citation answer.

## Supervised live verification

Close the acceptance CLI. In the existing fixture terminal, stop only the
port 8001 Uvicorn process normally, keeping the fixture environment intact.
From `/Users/siddheshbirewar/Projects/MOSAIC/backend` run:

```sh
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8001
```

Keep port 8000 unchanged. Verify one listener, the fixture database/ownership
lock and new process startup after this code. From repository root use the
existing disposable fixture path:

```sh
backend/.venv/bin/python scripts/acceptance/run_all.py --fixture "$mosaic_fixture" --real-model --strict-gate --output docs/audit/phase_10_9_1_live.json
```

The known fixture is `/private/var/folders/7n/nn2383x951s0lfzp4yr_zr840000gn/T/tmp.g5wMf8eQo2`.
Do not rerun indexing unless an explicit request needs it. Check both project
statuses and semantic/hybrid queries, exact project scope and no source/Git
mutation. For ordinary RAG ask: “At what soil moisture percentage should violet
irrigation begin?” Verify answer says below 23 percent and the cited source is
`research.pdf`, page 1, with that actual evidence. Supplied citation IDs alone
do not prove factual entailment. Keep manual audio, Music, macOS consent and
microphone endpoint cancellation gates open. No merge/tag/Phase 11.

## Executed verification and live provenance blocker

Full deterministic suite: **540 passed, 2 optional skips**. Final targeted
metadata/wire/CLI tests: **44 passed**. Compilation, pip consistency and
whitespace passed. Cached integration: **1 passed (Kokoro), 1 failed (OCR)**;
OCR returned HTTP 504 `knowledge_model_timeout` at the existing deadline. No
timeout was raised and no service/model was restarted to conceal the result.
This remains an unresolved environment/model execution gate, not a proven
regression in the changed RAG context path.

The owner confirmed a restart, but independent inspection still found PID
61360, started before the changed RAG sources. Its project status returned
only project/stale/checked_at/git and lacked embedding_compatibility. This
confirms the process still serves older imported code. A second supervised
restart was requested with new PID evidence. The strict runner and soil-moisture
inference were not repeated against this stale process. Live PASS remains
pending; historical generated reports stay untouched.

## Targeted live follow-up — 2026-12-04

The owner restored the original fixture environment and restarted port 8001.
PID 78419 is the new loopback listener, holds the expected acceptance DB and
backend ownership lock, runs from the repository backend directory, and started
after every current app source file. No app source was newer than startup.
Health returned ok; the new embedding_compatibility field is present. This
provides runtime/source provenance for tested application revision `3a6852c`.
Port 8000 was not accessed or modified. The owner confirms acceptance CLI closed.

**Targeted result: 12 PASS, 0 REVIEW.** Both projects report stale=false and
embedding_compatibility=compatible with keyword/semantic/hybrid availability.
Each semantic and hybrid request returned six results strictly in its selected
project. Project 1 semantic took 25.436 s and hybrid 0.267 s; Project 2 semantic
0.246 s and hybrid 0.248 s. The first model-loading conditions differ; these
are individual elapsed samples, not comparative performance evidence.

Ordinary knowledge reports compatible embeddings. Hybrid retrieval of the
indexed soil-moisture question found research.pdf page 1. The original synthetic
PDF page was independently extracted and supports irrigation below 23 percent.
Both POST /chat and POST /chat/stream returned the correct below-23-percent
answer with a genuine model-reference citation to that same document/page.
Ordinary request elapsed 60.951 s; stream completion 11.975 s. These exclude
physical audio and are not a controlled warm/cold benchmark. Ollama /api/ps
reported the resident GPT-OSS effective context_length=8192 during inference.
No raw model answer or private content was logged.

Before/after read-only hashes of document, embedding, page, chunk, project-source,
symbol and project tables matched exactly. No reindex or refresh was performed.
Only the two synthetic test conversation records were created and deleted.
The malformed PDF and original fixture records were preserved.

Raw content-free evidence: [targeted live results](phase_10_9_1_targeted_live.json).
The old 51 PASS/9 REVIEW live_acceptance artifacts remain untouched. Per the
owner's narrowed scope, the broad strict runner was not repeated. These 12
checks do not supersede physical audio, Music, endpoint cancellation or other
release gates. Phase 11 remains NO-GO.

## Separate OCR diagnostic — still failing

Ran the existing cached raster-only PDF integration once in a new temporary
database after targeted RAG completed. No fixture document was added or
reindexed. Instrumentation measured only endpoint/model/timing/category and
never images or recognized text. `/api/tags` returned in 0.103 s and
`/api/show` for glm-ocr returned in 0.019 s. The OCR `/api/chat` failed after
28.178 s with knowledge_model_unavailable (the service's HTTP 503 mapping).
The trial outcome was FAIL. This differs from the prior 60-second HTTP 504
knowledge_model_timeout; both failures are retained as real evidence.

The failure is localized to the OCR chat stage before embeddings, not model
discovery, raster extraction or the GPT-OSS RAG context verifier. The existing
request wrapper merges HTTP/transport/invalid-response failures into the same
category, so this instrumentation does not prove which upstream condition
occurred. It did not capture a raw upstream body, and no driver/OOM/root-cause
claim is made. Available memory/swap snapshots are in
[OCR diagnostic](phase_10_9_1_ocr_diagnostic.json); they are observations, not
proof of memory exhaustion. No larger timeout, new model, repeated broad test,
service restart or security change was attempted.

Follow-up: capture a content-free upstream HTTP status/transport category at
the knowledge client boundary before the next owner-controlled OCR trial.
Then distinguish service rejection, response format, model execution and
resource pressure before changing runtime policy. OCR acceptance remains OPEN.
No physical release gate is bypassed by the successful targeted RAG checks.

## CI fixture correction after targeted verification

GitHub run 47313273479 at `9f16a34` failed two Calculator receipt fixtures
(538 passed, two failed). Execution was mocked but application availability
still depended on the host: Linux correctly denied absent Calculator before
approval. The two success-path fixtures now explicitly mock availability for
Calculator only while retaining real permission evaluation and fresh approval.
No production policy or application code changed. Focused tool regression:
17 passed. The prior local full suite remains 540 passed/two optional skips;
new Linux CI must independently verify this fixture correction. OCR remains
open and physical release gates remain unchanged.
