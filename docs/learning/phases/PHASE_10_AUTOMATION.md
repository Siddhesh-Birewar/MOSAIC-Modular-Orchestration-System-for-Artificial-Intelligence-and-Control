# Phase 10 — automation and proactive intelligence

This guide describes verified implementation and experiments on
`feature/phase-10-automation`, based on Phase 9 commit `adca014`. Exercises and
suggested social content are future learning activities. Manual acceptance is pending.

## 1. Problem

A chat turn ends when the reply is delivered. Reminders and periodic checks need
to remember what to do later, including after a backend restart.

## 2. Why it matters

A local scheduler can remind you to revise a topic or warn about disk space without
keeping language or voice models active. Unattended work also needs narrower authority
than an interactive chat. A reminder should never become permission to act elsewhere.

## 3. Prerequisites

Study Phase 3 authorization, Phase 4 transactions, and Phase 9 capability fingerprints
and approvals. Learn the difference between a clock instant, a human calendar time,
a coroutine, and a backend process. A task queue holds jobs whose execution slots are
busy. A state machine records which transitions are allowed.

## 4. Technologies

Python uses asyncio tasks and events, `datetime`, `zoneinfo`, SHA-256, and a POSIX
kernel lock. Persistent state is in the existing SQLite database. FastAPI and
Pydantic handle the existing authenticated API style and typed JSON. Existing psutil
and registered tools supply system data. No dependency or model was added.

## 5. Why these choices

SQLite can reserve a slot and advance its schedule in one commit. Asyncio lets the
same backend wait for a due time or owner approval without starting worker services.
A fixed workflow vocabulary can describe which data and actions are allowed before
any work happens.

## 6. Alternatives and trade-offs

An event source can provide immediate updates, while polling samples the current
state and can miss short-lived changes. Local metrics and opt-in GitHub reads already
have bounded polling interfaces. Cron has a compact field grammar and additional
calendar corner cases. This phase uses typed daily, weekly and interval schedules.
A separate scheduler service or dependency would add infrastructure and still need
the same permission and external-outcome controls.

## 7. Architecture and data flow

The owner creates a disabled definition. Enablement validates its exact revision,
scopes and capabilities. The scheduler atomically reserves due work and runs steps
in order. Registered tools pass through ToolExecutor. A fresh approval gate can
suspend a run. Reports write bounded typed information to the local inbox.
Run history holds states and timings, while the inbox holds the user-visible text.

## 8. Algorithms and mathematics

UTC timestamps represent instants. A daily rule first chooses a local date and
time, then converts it to a UTC instant. A round trip detects impossible DST times.
A repeated hour selects fold zero. For interval \(p\), the next slot after time
\(t\) advances from the previous slot \(s\) by
\((1+\lfloor\max(0,t-s)/p\rfloor)p\).
A numeric condition compares the current reading to a threshold, then checks
whether the prior recorded Boolean was false. A change detector hashes a bounded
projection of stable metadata. A 60-second retry delay is fixed backoff.

## 9. Implementation order

Verified the Phase 9 draft stack, created the branch, wrote schedule contracts and
schema, and connected action adapters, the run state machine and lock. Added the
API, CLI and chat proposal paths. Fixed an ownership conflict on macOS, exercised
disposable restarts and plugin calls, then measured real-time and simulated dispatch.
Added deadline-aware waits after the initial dispatch measurement.

## 10. Important code

- [contracts.py](../../../backend/app/automation/contracts.py) defines `Definition` and the discriminated triggers/actions.
- [schedule.py](../../../backend/app/automation/schedule.py) defines `next_due` and `advance`.
- [store.py](../../../backend/app/automation/store.py) holds `Store.queue`, `Store.recover` and `Store.inbox`.
- [scheduler.py](../../../backend/app/automation/scheduler.py) owns `Ownership`, `Scheduler.tick` and `Scheduler.execute`.
- [actions.py](../../../backend/app/automation/actions.py) holds `Actions.authorization` and fixed observations and queries.
- [templates.py](../../../backend/app/automation/templates.py) builds owner-reviewable definitions and English reminder proposals.
- [automation.py](../../../backend/app/api/automation.py) contains authenticated routes and request bounds.
- [chat.py](../../../scripts/chat.py) contains the CLI review and confirmation path.

## 11. Component communication

The CLI sends authenticated JSON to FastAPI. The API updates SQLite and sets an
asyncio wake event. A job reads its immutable revision and uses a run-scoped
ToolContext. Tool results become small typed projections. MCP sessions keep their
existing review and live schema checks. The context and output policy filters text
before it is released to the inbox. An SSE event can carry a proposal to the voice
CLI, with no creation or enablement side effect.

## 12. Commands

From the repo root use `backend/.venv/bin/python scripts/automation_fixture.py once`
to print a disposable CLI definition, and
`PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_automation.py`
for model-free timings. Use `backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q`
for regressions. See [the acceptance checklist](../../AUTOMATION_ACCEPTANCE.md) for startup,
all command syntax, and how to exercise restart behavior safely.

## 13. Errors and fixes

The initial lock acquired `flock` on the database inode itself. On this macOS
machine that blocked SQLite's startup recovery transaction with `database is locked`.
Moving scheduler ownership to a separate private companion inode restored normal
SQLite locking. A separate process now tests exclusion and lock release on exit.
Two initial fixture failures came from opening nested immediate transactions and
trying to seed a nonexistent knowledge collection column. The tests now read the
inputs before the transaction and use the actual migration schema.
The first real-time dispatch measured about four seconds with a fixed five-second
wait. The revised loop can wake sooner for a recorded deadline.

## 14. Benchmarks

The disposable timing script uses an injected wall clock for a 24-definition batch.
Its reported durations use elapsed clocks. It separately waits for a real one-time
schedule, samples process CPU and RSS, and reopens a SQLite file with a simulated
interrupted external call. See the [measured samples](../BENCHMARK_HISTORY.md).

## 15. Security

Authorization is the combination of enablement, exact revision and resource scope.
An approval ID belongs to one run/step and is revocable and single-use. A revocation,
root change or plugin schema drift can stop the next action. Actions cannot pass
arbitrary executable instructions or raw document/plugin output to later steps.
Unencrypted SQLite, single-owner credentials, and OS-user subprocess privileges
remain part of the local trust model.

## 16. Testing

Use simulated wall time to drive scheduled intervals, daylight saving cases,
cooldowns and retries. Use a second process to test the kernel lock and disposable
SQLite rows to examine crash windows. A real local MCP fixture tests approval,
live capability changes, cleanup and unknown outcome. Project tests verify scoped
read-only behavior. Existing opt-in neural and OCR tests exercise the cached models
separately from the scheduler.

## 17. Git, pull requests and milestones

The branch starts at Phase 9 `adca014` on draft PR #8. Phase 10 extends PRs #5–#8
as its own stacked draft. See the [development journal](../DEVELOPMENT_JOURNAL.md)
for the published Git evidence. Phase 10 targets 88% implementation, with the
released roadmap at v0.6.0 / 50% and Phase 5 deferred.

## 18. Limitations

Powered-off devices cannot execute jobs. Sleep and wall clock changes affect timing.
Interrupted runs are terminal. Rapid changes between polls can be missed. There is
no exactly-once external execution. Notifications use a local inbox. macOS banners,
cron, calendar integration, arbitrary workflows and multilingual proposal parsing
are outside this implementation. GitHub item monitoring remains opt-in and live owner
verification is pending.

## 19. Rebuilding exercises

Write a pure function for the next daily alarm in two time zones. Add a DST gap test.
In a disposable database, reserve the same UTC slot twice and count executions.
Simulate a crash before and after an external dispatch marker. Rebuild an approval
gate and test changing its arguments after approval. Then benchmark one and 24 runs.

## 20. Educational content

Make a carousel showing due time, database reservation, execution and inbox.
Record a diagram of a false-to-true threshold crossing and a suppressed repeat.
Show what the user sees when a plugin stops after dispatch. Compare the initial
five-second polling delay with the measured deadline-aware iteration.
