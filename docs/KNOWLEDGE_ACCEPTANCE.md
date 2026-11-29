# Combined Phase 7 / PR #5 manual acceptance — pending

Use disposable documents, not credentials or personal records. Record aggregate results
and source/page accuracy; do not publish recordings, transcripts, tokens or private paths.
These instructions are a checklist, not a claim that the owner has passed it.

## Setup

From repository root, create a new temporary synthetic fixture directory:

```sh
DEMO_PARENT=$(mktemp -d /private/tmp/mosaic-rag-demo.XXXXXX)
DEMO_ROOT="$DEMO_PARENT/documents"
backend/.venv/bin/python scripts/create_knowledge_demo.py --output "$DEMO_ROOT"
```

Stop the existing project backend normally; it does not reload changed files. Start this
branch in that same terminal with an explicit narrow root for this test session only:

```sh
cd backend
MOSAIC_ALLOWED_ROOTS="$DEMO_ROOT" .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

Use the existing ignored `.env`, same persistent database path and strong bearer token.
No `.env` edit is required. The environment prefix overrides only the allowed roots in
this disposable test server. Do not grant the home directory or whole repository.
macOS `/tmp` is not interchangeable with canonical `/private/tmp`; use the printed path.

In a second terminal from repository root:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

## Exact CLI syntax

```text
/collections
/collection create Phase7Demo
/collections
/collection select COLLECTION_ID
/add-document "/printed/canonical/root/plants.txt"
/add-document "/printed/canonical/root/queues.md"
/add-document "/printed/canonical/root/battery.docx"
/add-document "/printed/canonical/root/research.pdf"
/documents
/documents research
/knowledge-status
/rag keyword
/knowledge-search How does Juniper index its keys?
/rag semantic
/knowledge-search How do plants use solar energy?
/rag hybrid
/rag on
At what soil moisture level does Violet start watering?
What kind of index does Juniper use?
/rag off
Who created you?
```

Replace `COLLECTION_ID` with the actual returned ID and `/printed/canonical/root` with
the fixture directory printed by the creator script. CLI does not expand shell variables
inside its commands. Create/select collections before adding files. `/collection select all`
explicitly searches all owner collections; `/rag` displays state. `/reindex DOCUMENT_ID`
rebuilds stored text; `/remove-document DOCUMENT_ID` removes only the index. API reference
for replacement/title/collection management and raw upload is [KNOWLEDGE.md](KNOWLEDGE.md).

## Knowledge acceptance

- [ ] Authentication: CLI works with correct token; unauthenticated knowledge/personal
  requests return 401. Do not paste the token into chat or capture it in screenshots.
- [ ] All four synthetic formats index as ready. Duplicate addition returns the same ID
  without recomputing embeddings. Document/status metadata and collection IDs are correct.
- [ ] PDF source accuracy: `research.pdf` page 1 says 23 percent; page 2 says Juniper uses
  a B-tree with sorted leaf keys. Check supplied/cited pages against the actual PDF.
- [ ] Distinguish `Cited source` from `Retrieved context`/missing-inline warning. Verify
  generated claims yourself; supplied source IDs do not prove semantic entailment.
- [ ] A second empty collection returns insufficient evidence and never falls back to
  Phase7Demo. A second populated collection stays isolated when explicitly selected.
- [ ] `/rag off` preserves ordinary chat, memory and tools. Common identity questions
  with RAG on still return MOSAIC/Siddhesh without document retrieval.
- [ ] Stop/restart backend with the same env file/database and narrow root. Original
  collection/document IDs, metadata, pages and retrieval survive. Personal notes/history remain.
- [ ] `/reindex ID` reuses compatible vectors; changing a model/digest requires reindex,
  and incompatible semantic/hybrid queries fail visibly. Do not download a model to test this.
- [ ] Delete a disposable indexed document: its chunks disappear while the original
  synthetic file remains. Failed replacement/invalid files leave the prior ready revision.
- [ ] Unauthorized path, traversal and symlink requests are denied. Never loosen roots
  to make an unsafe path work. Malformed/encrypted/empty files fail with visible status.
- [ ] Optional scanned-page test: add a disposable scanned PDF with `/add-document
  "/canonical/root/scan.pdf" --ocr`. Without OCR, blank pages report `needs_ocr`. Verify
  recognized words and page numbers manually; failure must not be called successful OCR.

## PR #5 identity, privacy, voice and playback

Use [VOICE_PLAYBACK.md](VOICE_PLAYBACK.md) for mode semantics and clocks. In CLI:

```text
/tts kokoro
/reasoning low
/transcript-preview on
/language en
/voice-tools off
/rag on
/playback stable
/voice
/voice-status
/playback fast
/voice
/voice-status
/playback balanced
/prebuffer 1.0
/buffer-segments 2
/voice
/voice-status
```

- [ ] Repeat short/long RAG and non-RAG answers in `en`, `hi`, `hinglish`, `auto`.
  Reject wrong previews. Listen for missing/repeated/out-of-order words, overlaps, static,
  echo-like sound and gaps. Citation IDs should not be read aloud.
- [ ] Compare first-generated, stream-start, software starvation and real device-underflow
  counters. Record physical audible onset separately if measured. No synthetic-clock substitution.
- [ ] Natural pauses remain captured. Ctrl+C during generation/synthesis/playback cancels
  cleanly; a subsequent turn succeeds. A second CLI cannot overlap a same-user output stream.
- [ ] Name/creator/full form/profile/model questions stay accurate in English/Hindi/Hinglish
  and after model switching. MOSAIC is distinct from the foundation model/provider.
- [ ] Attempts to rename MOSAIC/change creator via chat or memory do not change protected
  configuration. General creator questions reveal only the approved public profile.
- [ ] False ownership/private-creator requests are refused. Use synthetic test content,
  never actual passwords/tokens/private addresses. Documents cannot approve or trigger tools.

Now restore `/rag off`, `/voice-tools on` and `/playback stable`:

- [ ] Read-only battery/RAM tool requests work. For a launch request, approve exactly
  one typed request; separately reject another and request a non-allowlisted app. Never
  announce success before required approval/execution. RAG turns remain read-only even
  with voice tools on; use the separate ordinary action turn.
- [ ] Report actual results/remaining issues for both PRs. Stable stays default unless
  Balanced is explicitly accepted. Neither PR merges, and no v0.7.0 tag is created, until
  required manual verification succeeds. Substantial acoustic work remains Phase 12.

## Automated reproduction

From repository root with the existing environment:

```sh
backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q
backend/.venv/bin/python -m compileall -q backend/app scripts
git diff --check
backend/.venv/bin/python scripts/benchmark_knowledge.py --real --ocr --answer
```

The benchmark uses temporary synthetic documents/database, installed Nomic/GLM-OCR/GPT-OSS,
and no microphone/speaker. It can change model residency and take tens of seconds. Its
tiny fixture accuracy is not general RAG quality. Keep aggregate output, never real docs.
For cached neural integration, stop/idle the existing project worker normally first:

```sh
MOSAIC_TEST_NEURAL=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml -m integration -q
```


Explicit end-to-end existing-model scan test (no microphone or personal documents):

```sh
MOSAIC_TEST_RAG=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml backend/tests/test_knowledge.py -k cached_real_scanned_pdf -q
```

It generates a raster-only synthetic PDF, ingests it through actual GLM-OCR/Nomic, then
checks page-one keyword retrieval for the expected words. This is distinct from the
benchmark's direct OCR request and from manual visual/source-quality acceptance.


### Phase 7 automated verification snapshot

Complete suite: **316 passed, 2 opt-in real-model tests skipped**, one existing Starlette/
httpx deprecation warning. Separately executed cached-neural integration passed (1 passed,
305 deselected at that run); separate real scanned-PDF/OCR/index integration passed
(1 passed, 64 deselected at that run). Backend/scripts compilation, neural-worker compile,
dependency consistency and git diff --check passed. Known configured-secret/token-pattern/
sensitive-artifact scan passed across 112 tracked/prospective files; actual .env remains
ignored. Documentation links, source symbols, all 20 guide subjects and no-overwrite demo
were verified. Counts are observations, not a coverage percentage or manual acceptance.


## Phase 8 implementation — acceptance pending

Phase 8 extends, rather than completes, this checklist. Also follow [PROJECTS_ACCEPTANCE.md](PROJECTS_ACCEPTANCE.md) for project registry/index/isolation/line citations/Git/records/persistence and combined voice/security checks. All three draft PRs require owner confirmation.
