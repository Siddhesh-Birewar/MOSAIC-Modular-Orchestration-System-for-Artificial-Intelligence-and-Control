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
