# Acceptance test matrix

The [live runner](../../scripts/acceptance/run_all.py) checks loopback access,
owner and guest boundaries, fixture state, synthetic project records and Git
read operations. It emits [machine-readable results](live_acceptance.json) and
[per-check timing](live_acceptance.md). Local model inference and project indexing
require `--real-model`. `--strict-gate` fails if any mandatory item is still
REVIEW, BLOCKED or skipped. The runner checks the port 8001 process holds the
known disposable database and companion lock before mutation. It never approves
a tool action.

The existing `backend/tests/` suite supplies deterministic coverage for
project source indexing, task graph validation, knowledge failures, plugin
revocation, automation schedules, cancellation and backup ownership. Live
physical audio, macOS consent, restart of the owner-controlled process and
actual external side effects remain on [manual acceptance](MANUAL_ACCEPTANCE.md).

The runner also checks synthetic note API isolation, malformed PDF rejection,
real MCP fixture discovery, automation preview, and disposable SQLite backup
integrity. It also checks empty and malformed RAG uploads, failed revision
replacement and hard-link denial. It lists unfinished mandatory work explicitly. Results are recorded in
[LIVE_ACCEPTANCE_REPORT.md](LIVE_ACCEPTANCE_REPORT.md). Passing isolated API
checks do not resolve the owner-reported UAT defects.
