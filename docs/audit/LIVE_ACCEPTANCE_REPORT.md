# Live acceptance report

Date: 2026-12-01, Asia/Kolkata. Branch: `audit/pre-phase-11-system-security`.
Base commit: `f6b7309d71c4f0d40093a649c09b3d7bd3d1a128`.

The documented disposable `acceptance.sqlite3` fixture was verified as an
owner-held MOSAIC database. The loopback process on port 8001 held its companion
database lock. The normal backend on port 8000 was left alone. The existing
fixture had two knowledge collections and four documents before project tests.
Two synthetic Git repositories were registered and left available with tasks,
memories and milestones for subsequent restart checks.

The [JSON results](live_acceptance.json) and [per-check report](live_acceptance.md)
contain the current live counts and measured HTTP timings. The opt-in run recorded
**45 PASS, 0 FAIL, 10 REVIEW, 1 SKIP and 8 BLOCKED** in the latest strict-gate
run. The gate exited unsuccessfully as required. Authentication,
guest denial of owner endpoints, deterministic public identity, project record
scope, cross-project task dependency rejection and read-only Git checks were
verified. The local-model run uses sequential requests and may report resource
or timeout issues as REVIEW. Individual document ingestion, plugin invocation,
automation scheduling and physical playback were not exercised by the runner.

Guest model inference returned HTTP 429 immediately on repeat. Process inspection
found an owner CLI with an established connection to this backend and an open
backend-to-Ollama connection. `app.api.intelligence.stream_chat` holds the shared
inference lock during streaming. The exact CLI operation and why it remains
open are unconfirmed. The original grouped project run timed out after 127.72
seconds and did not identify the request. Separated checks now show Project 1
keyword search timed out after 20 seconds, while Project 2 has zero symbols.
Indexing was deferred because the inference lock remained occupied. Both
synthetic projects and records remain available for a supervised idle retry.

New live checks passed for owner-bound backend process and database lock,
disposable online backup and restoration, SQLite integrity and foreign keys,
synthetic private note API isolation, malformed PDF rejection, real MCP fixture
registration and discovery, automation preview, and four source-line AST symbol
checks. Guest inference of the private canary is still pending. The runner now
enumerates other mandatory checks as REVIEW, with a strict release-gate mode.

Additional RAG checks rejected an empty upload and an authorized-root hard
link. A failed malformed replacement kept the original ready document and ID.
The harness initially used duplicate malformed content, causing a
`duplicate_document` response. Giving the synthetic replacement unique bytes
corrected this test-harness error without changing application code.

The full repository suite passed **447**, skipped **2** opt-in tests and emitted
one existing Starlette/httpx deprecation warning. Python compilation,
`pip check` and `git diff --check` passed. The two existing opt-in cached-model
integration tests passed in a separate run with 447 tests deselected. Restart
and restore remain pending owner-supervised acceptance.

After the runner changes, the focused project, knowledge, plugin, automation
and audit-closure test set passed **185**, skipped **1** opt-in test and emitted
the same warning. No application implementation was changed.

The owner-reported [12 UAT findings](UAT_DEFECT_REGISTER.md) remain open.
The live access checks alone do not reproduce or close them. Manual speaker,
microphone, consent, Apple Music and real approval results are pending in the
[combined checklist](MANUAL_ACCEPTANCE.md). Phase 11 remains **NO-GO**.

The owner CLI was still connected when this follow-up began. Guest inference
continued to return HTTP 429. See [content-free lock diagnostics](LOCK_DIAGNOSTICS.md).
Independent live checks additionally confirmed task dependency-cycle denial,
project removal preserving synthetic source and Git HEAD, and a local
notification automation run with a matching inbox record. The automation was
disabled after the run. Its new test-owned inbox record was removed. Existing
deterministic tests cover recurrence and approval state. Live MCP protocol
discovery passed, while tool invocation still requires an approval-bound
conversation and remains pending with the owner inference path occupied.
