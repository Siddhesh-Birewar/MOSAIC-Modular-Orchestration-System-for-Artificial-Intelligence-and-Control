# Independent MVP — personal knowledge and productivity

Current implementation/verification on 2026-12-05; parent `80b1400`, dependent draft
PR #11. This guide describes current choices, not reconstructed historical decisions.
No owner transcript or real note content is included. [User guide](../../PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

## 1. Problem

Capture derivatives existed privately but could not be organized in the existing
library or linked to personal tasks. Project tasks already existed but have a
project-specific lifecycle; they are not a second personal task system to copy.

## 2. Necessity

A usable study workflow needs reviewed notes, findable sources, durable edits and
reminders without loading a large model for ordinary operations.

## 3. Prerequisites

Study SQLite transactions/foreign keys, HTTP bearer auth, Pydantic, revision-based
concurrency, FTS inverted indexes and the existing one-shot scheduler first.

## 4. Technologies

Existing Python sqlite3, hashlib, datetime, asyncio, JSON, FastAPI/Pydantic and HTTPX.
Optional retrieval reuses existing KnowledgeService/embeddings. No dependency added.

## 5. Why selected

The canonical notes/subjects database already provides private persistence. Existing
scheduler approvals/restart recovery avoid introducing a second background loop.

## 6. Alternatives and trade-offs

A new notes DB would duplicate source-of-truth and migration work. Automatic
embedding on save would block basic use on available RAM. Native OS notifications
would need separately verified permissions/delivery. Selected: companion tables,
explicit indexing and notification-only existing inbox. These alternatives were
reasoned about, not experimentally benchmarked in this increment.

## 7. Architecture and data flow

Owner-reviewed NotesBundle → local import CLI → authenticated Library → canonical
notes + revision/provenance metadata. Keyword search → FTS. Optional explicit index
→ existing resource admission/knowledge service → current-revision mapping. Task
→ explicit approval → existing disabled definition → bound task → enabled once
notification → persistent inbox. No transcript text becomes executable code.

## 8. Algorithms and mathematics

SHA-256 fingerprints identify a source/revision/payload for idempotent imports;
they do not prove recognition correctness. FTS token intersections implement AND
search, with literal compound-term checks. Revision compare-and-set rejects stale
writes (409). UTC instant comparison avoids ambiguous naive dates. At-most-once
scheduler publication avoids notification replay; it is not guaranteed human delivery.

## 9. Chronological implementation

Inspected existing notes/memory/learning, scheduler, automation and knowledge paths;
added additive schema-6 metadata/history/FTS/tasks; implemented library/import/search
and stale-index exclusion; added tasks with explicit scheduler approval and protected
managed automations; added dashboard-facing APIs and explicit local import CLI;
ran focused regressions, expanded migration/concurrency/restart coverage and wrote
these records. No physical/LLM experiment or service restart was performed.

## 10. Important code

- [schema.STATEMENTS](../../../backend/app/personal/schema.py): migration/triggers.
- [Library](../../../backend/app/personal/library.py): import_capture, update,
  candidates, index, semantic, history, export.
- [Tasks](../../../backend/app/personal/tasks.py): approve, disarm, transition.
- [contracts](../../../backend/app/personal/contracts.py): strict approval/time inputs.
- [personal_library router](../../../backend/app/api/personal_library.py): owner APIs.
- [import CLI](../../../scripts/import_capture_notes.py): payload and main.
- [KnowledgeService._filters](../../../backend/app/knowledge/service.py): stale scope.
- [automation.unmanaged](../../../backend/app/api/automation.py): bypass prevention.

## 11. Component communication

Same-process typed services share Database and ApplicationPolicy. Only optional
embedding uses model communication. Scheduler only receives a validated Notify
Definition; it never receives extracted commands. The UI can later use these HTTP
contracts without importing backend implementation into a frontend framework.

## 12. Commands

From MVP worktree root, existing environment; no installation:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml -m 'not integration' backend/tests/test_personal_productivity.py
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/import_capture_notes.py --help
```

The first uses synthetic disposable DBs/fake models; the second shows options and
sends nothing. [Full owner command and environment requirements](../../PERSONAL_KNOWLEDGE_PRODUCTIVITY.md#owner-command-for-the-isolated-acceptance-backend).
Do not substitute the owner's real fixture for a test database.

## 13. Errors, root causes and solutions

Early focused tests failed because existing migration expectations still specified
schema 5 and a synthetic schema-1 fixture omitted the real legacy subjects table.
Updated expectations/fixture, then added a schema-5 backfill/foreign-key test.
Two scheduler tests initially used a different token than their reused inbox helper;
aligned the test fixture token. Authentication was not weakened. A negative-path probe also caught rejected AI
tasks being completable before approval; completion now checks missing approval
for AI origin regardless of rejected/proposed state. Existing Starlette
TestClient deprecation remains visible; no dependency installation was attempted.

## 14. Experiments and measurements

Current synthetic verification: 25 new tests are included in the final affected
selection 268 passed, 1 integration deselected (18.04 s). Test durations are runner
measurements, not productivity latency or model-quality benchmarks. Real semantic
inference, physical reminder delivery and owner import were not measured. No new
voice/STT/OCR benchmark is claimed. CI results are attached to draft PR #11.

## 15. Security

Owner auth only; no-store responses; strict booleans/revisions; resource-admitted
optional embeddings; secret checks; no raw-path fetch or new filesystem grant.
Escaped Markdown prevents imported HTML/links from becoming active export markup.
Generic automation mutation cannot re-enable a completed task reminder. SQLite is
unencrypted and revisions/semantic copies remain private local data. Existing
identity/prompt policy and tool approvals remain unchanged.

## 16. Testing methodology

[25 focused tests](../../../backend/tests/test_personal_productivity.py) use temporary
SQLite/TestClient/fake embeddings and a controlled scheduler clock. Observable
assertions cover restart/migration, old-API compatibility, denied guest/forged fields,
revision conflicts, scope/invalidation, edit-during-index, keyword search with held
inference lock, once-only notifications, disable/edit/complete/reject and approval
bypass denial. Affected persistence/automation/knowledge/project/system/Capture/
resource checks pass. No production DB or service was used.

## 17. Git and milestones

Parent `80b1400` contains Capture processing. This increment is committed/pushed on
`codex/mvp-resource-foundation` in dependent draft PR #11, based on the audit branch.
Use `git log --oneline -- backend/app/personal` for exact implementation commit.
PR #10 remains draft; no merge/tag and no Phase 11 completion.

## 18. Limitations

Source links are owner-attested, not server-verified raw files. Library saves are
not raw backups; preserve the private bundle. Semantic scope needs narrowing beyond
20 indexed notes/1,000 candidates. Archive invalidates search, not secure erasure.
No native notification/UI, automatic extraction, external calendar or LLM rewrite.
Unlinked disabled automation drafts after abrupt crashes can require cleanup.
All existing recognition/cancellation/physical release gates remain open.

## 19. Rebuilding exercises

Create synthetic notes through old/new APIs and compare histories. Simulate a stale
revision edit. Hold the inference lock and prove keywords still work. Approve one
future reminder, restart a disposable backend and check no duplicate inbox record.
Edit a note while fake embedding awaits; verify the old document cannot be searched.
Never exercise these with production data or real sensitive actions.

## 20. Educational content

Show why a source hash is not transcription accuracy; demonstrate an inverted index
without an LLM; explain revision conflicts with two editors; contrast an AI task
proposal with owner approval; illustrate once-only inbox publication versus a real
human notification. Use fictional notes/timestamps and hide all credentials.

## Targeted acceptance and contract follow-up — current evidence, 2026-12-05

Scope extends this same 20-topic MVP guide, not a new phase. Actual parent schema-5
code → private new port 8003 → schema 6 → auth/FK verification → synthetic import/
search/edit/revisions/Markdown → explicit approved one-shot inbox/cancel → owner
approval in chat → personal import/provenance/history/search/export. Personal
originals stayed unchanged; 17 links verified. Only content-free facts are recorded.
Owner confirmed exported note content/references match; prior mandatory gates remain open.
[Acceptance](../../PERSONAL_PRODUCTIVITY_ACCEPTANCE.md).

For architecture/code/communication, study
[export_frontend_contract.build/main](../../../scripts/export_frontend_contract.py)
and [3 tests](../../../backend/tests/test_frontend_contract.py). Existing AST,
inspect, JSON, hashing and TypeAdapter export real OpenAPI/routes/events without
lifespan, DB, workers or requests. Alternative handwritten replacement schemas
would drift; we preserve declared schema gaps and separately document real wire
formats. New FastAPI deferred routers made an initial APIRoute-only inventory
empty; traversing original_router fixed the tool, not application behavior.
The old inbox URL was a documentation error; `/notifications` is correct.

[Contract commands/limitations/security](../../FRONTEND_BACKEND_CONTRACT.md) cover
all 99 paths/132 operations, auth, SSE, callback lifecycles, cancellation and deferral.
Exported metadata is definition-only, not private response samples. No new model,
dependency, frontend, CORS change or production mutation. No performance inference:
3 focused checks took 1.29 s, one local notification was delivered and one cancelled;
these do not prove OS banners, sleeping-Mac scheduling or physical recovery.
Prior 771-test application CI remains valid; new scoped commit/CI live in draft
PR #11 (use git log -- scripts/export_frontend_contract.py). No merge/tag.

Exercise: regenerate --check, compare a typed request with an untyped response,
parse SSE across split bytes and distinguish an in-process Capture callback from
an HTTP event stream. Educational demo: show synthetic stale-edit and cancellation
without secrets. Desktop auth provisioning/transport remains future work; do not
weaken same-origin policy to make a hosted preview connect.
