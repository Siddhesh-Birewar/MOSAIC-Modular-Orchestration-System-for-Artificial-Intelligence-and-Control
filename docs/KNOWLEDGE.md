# Phase 7 knowledge foundation — implementation, acceptance pending

Phase 7 is stacked on the unmerged voice/identity follow-up PR #5 (`e35fd4c`). Neither
PR is approved for merge. Released milestone remains v0.6.0 / 50%; Phase 5 is deferred.
No Phase 8, frontend, cloud service, new model or external database server.

## Architecture and defaults

Explicit upload or registered `knowledge_ingest_document` → authorization → bounded
parser child → original-text pages → paragraph/sentence chunks → local Ollama embeddings
→ atomic SQLite publication → filtered retrieval → read-only evidence prompt → shared
identity/disclosure output gate → validated citation metadata and existing SSE/voice.

PDF uses pypdf first, preserving one-based page numbers. Markdown/DOCX headings become
section metadata; PDF heading inference is not claimed. TXT/Markdown require UTF-8.
DOCX uses bounded ZIP and UTF-8 XML through the standard library, including table paragraphs but not images,
headers/footnotes/comments or pagination. Text whitespace can be normalized at chunk
joins; numbers/words are not rewritten by speech normalization. Original extracted pages
are retained for reindexing, alongside chunks; original file bytes/paths are not stored.

Defaults: 500 estimated tokens/chunk, up to 75 tokens of complete trailing-sentence
overlap, embedding batches of 8, top-k 5, at most 2 extra neighboring chunks, evidence
budget 2400 estimated tokens. Long paragraphs split at sentences then bounded word/code-
point boundaries. Overlap can be smaller when a whole trailing sentence does not fit.
Counts use UTF-8 bytes / 3 rounded upward, **not an exact tokenizer**. Final serialized
evidence is checked again against the budget. RAG prompt input is capped at 6000 estimated
tokens with an explicit 8192-token Ollama context; smaller/unverified model contexts fail
closed. Actual tokenization differs; embedding `truncate:false` prevents silent truncation.

SQLite schema 2 adds collections, document statuses/revisions, original extracted pages,
chunks, an embedding cache and FTS5 with transactional insert/delete triggers. Existing
personal records remain intact. Vectors are normalized little-endian float32 blobs.
NumPy scans at most 128 filtered vectors per batch with a bounded candidate heap. The
knowledge base is capped at 50,000 chunks and 1000 documents; no all-vector matrix is
loaded. This is exact O(Nd) cosine search, appropriate as a simple personal-KB starting
point; current tiny-corpus measurements do not establish performance at the cap.

An embedding key covers model name, installed digest, verified dimension and query/
document prefixes. The installed Nomic model reports and returns 768 dimensions; the
dimension is verified, not hardcoded. Known Nomic task prefixes are `search_document:`
and `search_query:`. Model/digest/dimension changes require reindexing; vectors never
silently mix. Identical filtered chunk hashes reuse persistent embeddings, including
across collections, without granting cross-collection access. Cache entries with no
remaining chunk references are removed on replacement/deletion.

Semantic cosine and FTS5 keyword search work independently. Hybrid uses reciprocal-rank
fusion, sum of 1/(60 + rank), avoiding direct mixing of incomparable cosine/BM25 units.
Exact duplicate filtered texts are reduced. Collection/document filters apply in SQL
before scoring, FTS, source loading and neighbor expansion. Scores are ranks/similarities,
never calibrated confidence percentages. Nomic's published model card is English-focused;
Hindi/Hinglish retrieval quality is not established by multilingual voice support.

## Ingestion limits, status and OCR

- One file per request, maximum 10 MB; 100 PDF pages, one million extracted characters,
  2000 chunks/document. Parser CPU 15 s, parent wall timeout 20 s, retrieval total 90 s, indexing total 240 s, RSS checked against
  512 MB every 30 ms; Linux also uses an address-space limit. Polling is not an absolute
  OS memory sandbox and a parser spike may exceed a sample boundary.
- Reject unsupported types, mismatched signatures, encrypted PDFs, malformed/empty text,
  sensitive filenames, oversized streams and recognized secret values. ZIP limits:
  1000 entries, 32 MB expanded total, bounded compression ratio; reject duplicate names,
  traversal, absolute/drive paths, symlinks, encryption and XML DTD/entities. Never unpack
  archive entries to disk. No arbitrary shell, parser-network request or automatic scan.
- Statuses: `indexing`, `ready`, `needs_ocr`, `failed`, `cancelled`. Safe category errors
  and timings contain no document contents. A failed replacement retains the prior ready
  revision; a killed server marks interrupted first indexes failed on restart and restores
  prior ready revisions. Publication of pages/chunks/cache/FTS is transactional.
- Blank PDF pages are not silently discarded. Without explicit `ocr=true`, indexing
  returns `needs_ocr`. With it, up to five blank pages are rendered in a child and sent
  to the already-installed local `glm-ocr:latest`, after actual vision-capability checks.
  OCR model output is untrusted, bounded and secret-checked. OCR failures are visible;
  this is not a semantic OCR-quality guarantee. Text-bearing but garbled PDF pages may
  require human review; automatic quality detection is deliberately conservative.
- OCR is slower and may affect LLM residency. Its model is released after use. Indexing
  and model operations share the existing inference lock. Existing Kokoro memory limits
  remain; at least 1024 MB available system memory is required to admit indexing work.
  Disconnect/timeout/cancellation releases the parser/client/job lock without publishing
  partial chunks. Ollama may finish computation after a client disconnect.

## Chat, citations and voice

Send `rag:true` to `/chat` or `/chat/stream`, optionally `collection_ids`, `document_ids`,
`rag_mode` (`semantic|keyword|hybrid`) and `rag_top_k` (1–20). Empty filters mean all
owner collections; explicit empty/nonexistent collection content does not fall back to
another collection. Ordinary chat remains unchanged and RAG is off by default.

Recognized identity/public-profile/privacy responses bypass both RAG and inference.
Other RAG turns use fresh filtered document evidence and the current query, excluding
old conversation replies and automatic personal-memory context to prevent old collection
evidence leaking into a new scope. The completed turn still persists once in history.

RAG is **read-only**: no tool schemas, tool execution or approval requests. A malicious
structured tool request is rejected before `ToolExecutor`. This is a deterministic boundary,
in addition to untrusted-data prompts and PR #5's context/output guards. To perform an
owner-requested action, use a separate ordinary turn with RAG off and existing approvals.
The path-ingestion tool is also hidden/blocked from all model-driven turns; only explicit
authenticated API/CLI requests may invoke it through `ToolExecutor`.

Sources get backend labels `[K1]`, `[K2]`, etc. Metadata contains actual document/chunk/
collection IDs, title, PDF page, section and extraction method. Unknown `[K#]` labels
are removed before text/SSE/voice release. Validated label references prove that the
source was supplied, **not that its contents entail every generated claim**. Free-form
titles/pages/quotations outside the citation protocol can still be hallucinated.

The real GPT-OSS probes answered the fixture threshold but omitted inline labels, even
after a stronger instruction; a later warm sample did cite one valid label. If omission happens, `citation_warning` says so, and sources
are attached as `reference_kind:provided_context`, explicitly distinct from `model_reference`.
The CLI labels them “Retrieved context” and asks the user to verify the answer. Never
claim those were model-cited sources. A list of retrieved sources is not calibrated proof
of grounded correctness. If no evidence fits, return a deterministic insufficient-evidence
notice without inference. Weak/irrelevant positive cosine results still require judgment.

Citation labels are stripped from speech; metadata prints separately. Existing playback,
language, transcript-preview, authentication, cancellation and tool safety remain. Fast/
Balanced can overlap tool-free eligible RAG speech; Stable remains default. No physical
audio was verified in the RAG probes; follow the combined checklist below.

## API reference

All `/knowledge` routes require the existing bearer token. Request/response bodies are
documented in local OpenAPI. Upload uses `application/octet-stream`, not multipart.

- `GET/POST /knowledge/collections`; POST JSON `{"name":"Machine Learning"}`.
- `PUT/DELETE /knowledge/collections/{id}`; PUT renames, DELETE cascades index data only.
- `GET /knowledge/documents?collection_id=ID&q=TEXT&limit=50&offset=0`.
- `POST /knowledge/documents?collection_id=ID&filename=paper.pdf&ocr=false` with raw bytes.
- `POST /knowledge/documents/from-path` JSON `{"collection_id":"ID","path":"/canonical/narrow/root/paper.pdf","ocr":false}`.
  The path must pass existing configured-root, sensitive-name, inode and no-follow checks
  through `ToolExecutor`; there is no default filesystem grant.
- `GET/PATCH/PUT/DELETE /knowledge/documents/{id}`. PATCH JSON `{"title":"Reviewed title"}`;
  PUT replaces uploaded content with `filename`/optional `ocr` query arguments. DELETE
  removes stored pages/chunks/search/cache references and never touches the original file.
- `POST /knowledge/documents/{id}/reindex` rebuilds from retained extracted pages; no original
  rescan. A prior `needs_ocr` failure needs a fresh upload with OCR, because bytes are not kept.
- `POST /knowledge/search` JSON `{"query":"question","mode":"hybrid","collection_ids":["ID"],"document_ids":[],"top_k":5,"neighbors":true,"context_tokens":2400}`.
- `GET /knowledge/status` counts, active job, stored model metadata, vector/database bytes.
  No implicit model load or performance claim. Errors expose categories and, for uploads,
  a document ID where created; path-tool failures can be generic, so inspect document status.

## Dependencies and storage

Added to the existing backend environment only after checking availability: pypdf 6.21.4
(extraction, about 4.1 MB installed), NumPy 2.5.5 (bounded vector math/render bridge, 33.1 MB),
pypdfium2 5.15.2 (optional scanned-page rendering, 8.7 MB). DOCX uses stdlib rather than an
extra office library. Preserve their upstream license notices. No separate vector server,
SQLite extension, paid API, model download or environment reinstall.

Existing Ollama inventory: Nomic 274,302,450 bytes, GLM-OCR 2,655,025,740 bytes; both reused.
GPT-OSS 20B and Qwen 8B remain existing models. At 768 dimensions each vector is 3072 bytes;
50,000 distinct embeddings alone would use 153.6 MB plus SQLite/text/index overhead.
Pages and overlapping chunks deliberately duplicate extracted text for reindexability and
traceability; original binary files are not copied. Deletion frees searchable rows/cache;
SQLite can retain allocated free pages until offline maintenance, so it is not secure erase.
No existing model/environment/original file is deleted. Back up using SQLite's online
backup API or while stopped. SQLite and backups remain unencrypted, private local data.

## Reproduction and combined manual acceptance

See [KNOWLEDGE_ACCEPTANCE.md](KNOWLEDGE_ACCEPTANCE.md) for exact startup, CLI commands,
restart checks, PDF pages, identity/privacy/approval and voice/playback matrix. Owner
confirmation is still pending for PR #5 and Phase 7. Do not merge or create v0.7.0 yet.

Automated evidence, timings, failed experiments and limits are in
[learning/BENCHMARK_HISTORY.md](learning/BENCHMARK_HISTORY.md) and
[the Phase 7 learning guide](learning/phases/PHASE_07_KNOWLEDGE.md).
Sources for API/prefix/extraction decisions: [Ollama embed](https://docs.ollama.com/api/embed),
[Nomic model card](https://huggingface.co/nomic-ai/nomic-embed-text-v1.5),
[GLM-OCR usage](https://ollama.com/library/glm-ocr),
[pypdf extraction](https://pypdf.readthedocs.io/en/stable/user/extract-text.html),
[PDFium process/thread guidance](https://pypdfium2.readthedocs.io/en/stable/python_api.html).
