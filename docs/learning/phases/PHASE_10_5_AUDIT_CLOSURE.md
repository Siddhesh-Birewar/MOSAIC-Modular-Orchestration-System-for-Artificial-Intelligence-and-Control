# Phase 10.5 — security hardening and audit closure

## 1. Problem
The scheduler had one owner, while an independent backend could still open the same
database and alter recovery state. One bearer carried every private permission.

## 2. Why it matters
Startup itself writes records, so process exclusion must come before startup.
A person asking a learning question should receive an answer without inheriting
the authority to read the owner's notes, history or tool approvals.

## 3. Prerequisites
Review SQLite transactions, OS file descriptors and locks, symbolic and hard links,
API authentication, privilege separation and asyncio cancellation.

## 4. Technologies
Use POSIX flock through Python's standard library, SQLite's existing backup API
and FastAPI dependencies. The current backend runtime adds no packages.

## 5. Selection
A companion-file lease avoids interference with SQLite's own database inode locks.
A separate route and stateless model call put the guest boundary before inference.

## 6. Alternatives
Multiple writable workers would require a design for shared index, jobs and recovery.
Persisting guest history would require independent storage and session ownership.
This phase keeps one backend and one-turn guest prompts.

## 7. Architecture and data flow
Start by opening the database lease, then migrate and recover, then start services.
For a guest question, authorize the distinct capability and supply only the public
prompt and question to the local daemon. There is no route from guest text to a tool.

## 8. Algorithms
Advisory locking allows only one cooperating holder. A live descriptor names the
locked inode. Timing-independent token comparison and exact authorization checks
separate the two routes. Run revision and cancellation are checked at dispatch.

## 9. Implementation order
Rechecked the audit head and runtime provenance. Added the database lease and guest
route. Probed competing startup, crash recovery and backup. Reviewed approval
interleavings and then applied the independent review's corrections.

## 10. Important files
[Database](../../../backend/app/database.py) owns the
transaction and lease lifetime. [File locking](../../../backend/app/security/file_lock.py)
opens the companion file. [Authentication](../../../backend/app/security/auth.py)
and [guest chat](../../../backend/app/api/guest.py) enforce the API capability.
[Scheduler](../../../backend/app/automation/scheduler.py) revalidates approval decisions.
[Closure tests](../../../backend/tests/test_audit_closure.py) cover durable and API boundaries.

## 11. Component communication
HTTP bearer metadata is checked in FastAPI. SQLite ownership is decided separately
by the kernel. MCP live discovery is asynchronous, so the tool rechecks the
automation grant and run cancellation immediately before dispatch.

## 12. Commands
Run `backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q` with patched
pytest. Use the [owner checklist](../../audit/MANUAL_ACCEPTANCE.md) for disposable
startup, guest and owner calls, live approval and restore.

## 13. Errors and solutions
The independent reviewer identified a POSIX-only diagnostic gap, remote model
assumptions, a late-dispatch authorization gap and a lost launch receipt. The
code and documentation changes preserve the original modes and checks. An
attempted documentation edit was interrupted by a nested shell delimiter and
rerun using distinct delimiters.

## 14. Performance evidence
The guest route checks for busy inference and caps its inference budget at
30 seconds. This is a configured limit, not a measured response time. Phase
10.5 adds no new performance claim. Historical comparable samples are in the
[audit performance report](../../audit/PERFORMANCE_AUDIT.md).

## 15. Security
Guest prompts cannot access owner storage. Tokens and private settings stay out of
model context. The database lease expects a stable, owner-controlled local path.
Reviewed processes still have the owner's OS permissions.

## 16. Testing
Synthetic canaries exercise every owner operation with a guest bearer. A second
process tries to start during actual disposable indexing. An abruptly terminated
fixture validates recovery, and a WAL backup validates permissions and restored state.

## 17. Git and milestones
Phase 10.5 follows audit head `a90023b` on draft PR #10. Review the final Git
and CI evidence in the [closure report](../../audit/PHASE_10_5_CLOSURE.md).

## 18. Limitations
Persistent ownership is POSIX only. Guest chat is stateless and depends on a
trusted local-only model daemon. SQLite and scratch remain unencrypted at the
application layer. Owner acceptance remains pending.

## 19. Rebuilding exercises
Write a two-process fixture that proves migration does not run under a conflicting
lease. Create a guest model mock and assert its request has zero private prompt
sections. Add a test for an approval revoked during asynchronous discovery.

## 20. Educational content
Draw the owner-token and guest-token paths to their allowed APIs. Use the indexing
fixture to illustrate why a lock must come before recovery. Show the difference
between a launch receipt and a visibly opened app.
