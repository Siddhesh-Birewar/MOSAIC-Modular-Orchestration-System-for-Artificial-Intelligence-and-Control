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
**31 PASS, 0 FAIL, 2 REVIEW, 1 SKIP and 0 BLOCKED**. Authentication,
guest denial of owner endpoints, deterministic public identity, project record
scope, cross-project task dependency rejection and read-only Git checks were
verified. The local-model run uses sequential requests and may report resource
or timeout issues as REVIEW. Individual document ingestion, plugin invocation,
automation scheduling and physical playback were not exercised by the runner.

Guest model inference returned HTTP 429 immediately while the local inference
lock was occupied. The source of contention is unconfirmed. The second project
index request timed out at the client after 127.72 seconds. A follow-up status
check found four symbols in the first project and zero in the second. This is a
review finding for live resource contention or indexing, with no confirmed
application root cause. Both synthetic projects and records remain in the
disposable fixture for retry and restart testing.

The full repository suite passed **447**, skipped **2** opt-in tests and emitted
one existing Starlette/httpx deprecation warning. Python compilation,
`pip check` and `git diff --check` passed. The two existing opt-in cached-model
integration tests passed in a separate run with 447 tests deselected. Restart
and restore remain pending owner-supervised acceptance.

The owner-reported [12 UAT findings](UAT_DEFECT_REGISTER.md) remain open.
The live access checks alone do not reproduce or close them. Manual speaker,
microphone, consent, Apple Music and real approval results are pending in the
[combined checklist](MANUAL_ACCEPTANCE.md). Phase 11 remains **NO-GO**.
