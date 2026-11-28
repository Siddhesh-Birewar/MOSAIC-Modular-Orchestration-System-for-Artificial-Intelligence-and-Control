# Phase 7 — RAG and knowledge intelligence

**Current implementation, 2026-11-29:** based on PR #5 (`e35fd4c`), not a completed release.
User deferred PR #5 manual verification until combined Phase 7 acceptance. Phase 5 stays
deferred; Phase 8 is not started. Latest released milestone remains v0.6.0 / 50%.

## 1. Problem

A foundation model does not know the owner's private documents reliably. Sending all
files every turn is slow, costly in context and unsafe. We need explicit local ingestion,
retrieval of relevant passages and traceable source references without granting documents
the power to execute actions or redefine MOSAIC.

## 2. Why this feature is necessary

Retrieval-augmented generation separates stored evidence from generated explanation.
The owner can inspect the original passage/page and keep collections isolated. It does
not retrain the foundation model or guarantee that every generated statement is correct.

## 3. Prerequisite concepts

Read Phase 3 tools, Phase 4 SQLite and PR #5 identity/release policy first. Review HTTP,
transactions, foreign keys, hashing, vectors, dot products, normalization, async cancellation,
subprocesses, CPU/memory bounds, Unicode and authenticated owner API access.

## 4. Technologies and libraries

Reuse FastAPI, httpx/Ollama, SQLite/FTS5, existing Nomic and GLM-OCR, GPT-OSS/Qwen and
voice. Add pypdf 6.21.4, NumPy 2.5.5 and pypdfium2 5.15.2 in the existing backend env.
DOCX uses stdlib ZIP/XML. No vector server, cloud API, new model or office-library dependency.

## 5. Why these technologies were selected

SQLite already owns private persistent data and can atomically publish chunks/vectors/
FTS rows. NumPy computes bounded matrix-vector batches. pypdf provides page-aware text;
PDFium renders scanned pages only when explicitly requested. Process isolation avoids
PDFium's thread-safety limitations and bounds parser accidents. Task prefixes come from
Nomic's published model instructions; actual dimensions/digest come from the installed runtime.

## 6. Alternatives and trade-offs

Pure-Python cosine avoids NumPy but is slower for dense scans; a SQLite vector extension
adds platform/install complexity; a separate vector server adds a service unnecessarily.
Exact bounded O(Nd) scans are simple now, not proof of production-scale performance.
Full office libraries would add dependencies for features not needed here. OCR for every
page is slower and can degrade good text; ordinary extraction stays first. No reranker added.

## 7. Architecture and data flow

Explicit authenticated upload or permission-checked path → child extraction → pages →
section/sentence-aware chunks → sanitized embedding strings → existing local model →
atomic SQLite index. Filtered semantic and FTS lists → rank fusion/dedup/neighbors →
bounded JSON evidence → read-only generation → shared output/citation validation → text/
SSE/voice. Full original binary/path is not retained; extracted pages support later reindex.

## 8. Algorithms and mathematics

Cosine similarity is dot(q,d)/(norm(q) × norm(d)). Normalize vectors once, then dot product
equals cosine. Reject zero, wrong-shape and nonfinite vectors. Float32 takes four bytes
per component; 768 dimensions uses 3072 bytes/vector. Raw similarity is not confidence.

Reciprocal-rank fusion sums 1/(60+rank) across semantic and keyword lists. It combines
orders rather than assuming BM25 and cosine share units. Content/model SHA-256 keys
avoid incompatible cache reuse. Estimated tokens = ceil(UTF-8 bytes/3), not exact tokens.
Overlap uses whole trailing sentences within a budget; bounded queues/heap/batches avoid
unlimited look-ahead or loading every vector together.

## 9. Chronological implementation

Inspected AGENTS/project/voice/identity/learning records, branches, worktree, remote PRs
and tags. Fast-forwarded the pre-existing Phase 7 branch to PR #5 without merging it.
Checked installed libraries, FTS5 and model inventory/show metadata; installed only the
three justified libraries. Added child extraction, chunking, model contracts, schema 2,
atomic indexing/cache, retrieval, API, a hidden explicit ingestion tool, RAG integration
and CLI commands. Added synthetic tests/corpus, then ran real embedding/OCR/retrieval/
answer probes. Fixed actual failures and documented limitations before preparing draft work.

## 10. Important files, classes and functions

- [types.py](../../../backend/app/knowledge/types.py): `Limits`, `Page`, `Chunk`, `estimated_tokens`.
- [extraction.py](../../../backend/app/knowledge/extraction.py): `extract`, `render_page`; child cleanup.
- [extract_worker.py](../../../backend/app/knowledge/extract_worker.py): bounded PDF/DOCX/text parsing/rendering.
- [chunking.py](../../../backend/app/knowledge/chunking.py): `chunk_pages`.
- [models.py](../../../backend/app/knowledge/models.py): `LocalKnowledgeModels`, `EmbeddingSpec`, `vector`.
- [schema.py](../../../backend/app/knowledge/schema.py), [database.py](../../../backend/app/database.py): schema 2/migration.
- [service.py](../../../backend/app/knowledge/service.py): `KnowledgeService.ingest`, `search`, `delete_document`.
- [rag.py](../../../backend/app/knowledge/rag.py): `Evidence`, citation/voice/budget boundaries.
- [tool.py](../../../backend/app/knowledge/tool.py): `IngestDocumentTool` through `ToolExecutor`.
- [knowledge.py](../../../backend/app/api/knowledge.py): authenticated routes and disconnect cleanup.
- [chat.py](../../../scripts/chat.py): CLI selection/search/RAG/citations; existing voice calls reused.

## 11. Component communication

Parser receives bounded JSON/base64 over stdin/stdout, with no retained temp file or
shell interpolation. Model calls use fixed local HTTP endpoints, disabled environment
proxies, timeout/batching/cancellation. SQLite relations and triggers keep rows consistent.
RAG context is fresh to the selected filters; old conversation/memory evidence is excluded
from that turn. Completed turns still persist once. Sources communicate through structured
metadata, not invented model UUIDs. Voice strips short labels before existing synthesis.

## 12. Terminal commands and their purposes

See [KNOWLEDGE_ACCEPTANCE.md](../../KNOWLEDGE_ACCEPTANCE.md) for exact setup/CLI syntax.
`/collection select ID` scopes subsequent searches, `/add-document PATH [--ocr]` requests
one authorized read, `/rag on|off` explicitly switches retrieval, `/knowledge-status`
inspects stored counts. `scripts/benchmark_knowledge.py --real --ocr --answer` uses only
synthetic data and installed models. It can change residency; it does not play sound.

## 13. Errors encountered, root causes and solutions

Actual initial failures: an old migration test expected schema 1; updated it to schema 2.
A chunk fixture expected trailing whitespace unchanged and exposed absent overlap when
a paragraph exceeded overlap budget; preserve words/traceability and take complete trailing
sentences. The benchmark's route-list introspection failed under the current framework;
use the direct ASGI handler for explicitly labeled first-safe-answer timing.

Real GPT-OSS omitted inline citations despite correct fixture content and stronger
instructions. Attach actual supplied sources with `provided_context`, warn about missing
inline references and distinguish them from `model_reference`; do not invent a successful
model citation. The initial 50 ms job poll imposed a minimum latency; use a timed wait
that wakes immediately on completion. Record earlier slower samples, not a false speedup.

## 14. Performance experiments and actual results

See [benchmark history](../BENCHMARK_HISTORY.md). Six synthetic documents/six expected
passages ranked first in all three retrieval modes in the named real-model samples.
This is a sanity fixture, not general recall, multilingual coverage or production scale.
One revised run indexed in 2.091 s, semantic requests 0.054–0.158 s, keyword 0.0010–0.0018 s,
hybrid 0.050–0.074 s. OCR found the expected synthetic words in 6.244 s plus 0.192 s render.
First safe generated answer was 18.511 s including retrieval/model residency effects;
no physical audio or inline-citation success is inferred. All failed/confounded trials
remain labeled. Default 500/75 is a practical starting point, not a proven optimum.

## 15. Security considerations

Existing single-owner bearer auth protects all knowledge routes. Narrow roots/inodes/
no-follow checks protect explicit path reads through `ToolExecutor`; no home scan/default
grant. Uploaded bytes are explicit owner input. No document can grant authorization:
RAG has no tools and rejects structured actions deterministically. Protected identity
configuration remains frozen; common creator/profile questions bypass retrieval entirely.
Shared regex/prompt/output checks are supplementary, never the only action boundary.

Child limits/ZIP checks/network denial reduce parser risk but are not an OS sandbox.
Secrets/known patterns are rejected; arbitrary private facts/unknown secrets/injections
cannot universally be recognized. SQLite is unencrypted; owner token has all owner data,
not per-record roles. Existing model/package notices must remain. See [security](../../SECURITY.md).

## 16. Testing methodology

Deterministic extraction fixtures use in-memory PDF/DOCX, malformed/encrypted/bomb inputs,
fake known-vector models and controlled LLM events. Test page/heading/chunk bounds,
auth, traversal/symlink/FIFO denial, cache/model compatibility, persistence, collection
isolation, FTS/hybrid/semantic mechanics, deletion/reindex, budgets/citations, injection,
cancellation and voice compatibility. Real existing-model probes separately verify API
contracts and fixture ranking/OCR. PR #5/earlier tests remain in the complete suite.
Manual restart/physical audio/quality acceptance remains pending for both PRs.

## 17. Git commits, pull requests and milestones

Base dependency is unmerged draft PR #5 at `e35fd4c6ea8a9ce3c8e50dc35834085dabd8c19e`.
Phase 7 branch is `feature/phase-7-rag-knowledge-intelligence`, stacked against
`feature/voice-buffering-identity-guardrails`; final Git/PR evidence belongs in the journal
after push. No force-push/tag rewrite. After PR #5 passes and merges, reconcile safely
with main and retarget the Phase 7 PR. No v0.7.0/60% completion before manual acceptance.

## 18. Remaining limitations

Exact scans are bounded but not ANN; 50k-scale performance unmeasured. Byte estimates
are approximate; language/embedding coverage and OCR semantics need user judgment.
Text-bearing broken PDFs are not automatically repaired; explicit OCR covers blank pages
only, maximum five. DOCX images and layout are not indexed. Citation IDs/pages are real,
but model claims/quotes are not semantically proven; inline labels may be missing.
Source deletion cannot retract an in-flight answer, and SQLite free pages are not secure
erase. Physical voice/static/echo/cancellation acceptance remains outstanding.

## 19. Practical rebuilding exercises

Normalize two vectors by hand and compute cosine. Build a page-aware chunker and inject
an oversized paragraph; compare 400/500/600-token estimates and overlap. Store float32
blobs in SQLite, change a model digest and verify a reindex barrier. Fuse two ranked lists
by hand. Try a malicious document instruction and prove no tool executor call occurs.
Remove one source and assert FTS/vector cleanup without deleting its original file.
Use only synthetic data, never real tokens as a test exercise.

## 20. Educational Instagram content

Explain RAG versus training, why similarity is not confidence, how pages survive chunking,
and why source references do not prove claim correctness. Show independent semantic/FTS
lists becoming RRF order. Demonstrate an injection requesting a tool action and the hard
read-only boundary. Tell the honest story of an omitted model citation and the server's
provided-context warning. Label synthetic benchmarks and pending physical verification.


### Published Phase 7 draft evidence

Implementation commit `683f5a51b694a4c21976e7d676658ec46bf5c518` (`feat: add local knowledge
ingestion and hybrid RAG`) was pushed to `feature/phase-7-rag-knowledge-intelligence`.
[Draft PR #6](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/6)
is stacked against `feature/voice-buffering-identity-guardrails` (PR #5), not main. Both
PRs remain unmerged pending the combined manual checklist. After PR #5 passes/merges,
reconcile without destructive rewriting and retarget Phase 7 to main. No new milestone tag.
