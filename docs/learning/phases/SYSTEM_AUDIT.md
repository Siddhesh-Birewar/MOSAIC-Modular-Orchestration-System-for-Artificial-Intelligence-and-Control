# Study guide — system and security audit before Phase 11

## 1. Problem
A passing test suite can still omit trust boundaries. Build independent evidence
before adding more authority to the assistant.

## 2. Why it matters
Document text is data. A tool call is a request. Owner approval is authority.
Confusing those categories can turn a misleading response into an executable action.

## 3. Prerequisites
Review HTTP and bearer headers, SQLite transactions, async cancellation, filesystem
descriptors and process ownership. Read the learning guides for Phases 3 and 7–10.

## 4. Technologies
The audit uses pytest, separately pinned local models, SQLite, Git object inspection,
Python HTTP/ASGI and OSV's public package catalog. GitHub CI uses pinned actions.

## 5. Selection
Deterministic fixtures are cheap and repeatable. Real local integrations expose
provider compatibility. Physical and owner checks use independent evidence.

## 6. Alternatives
External source scanners could duplicate private material. Local source review and
isolated canaries avoid that transfer. An OS sandbox would supply a stronger boundary
but needs its own design and packaging review.

## 7. Architecture and flow
Trace CLI→API→policy→model→ToolExecutor→approval→provider→release. Trace
automation separately from conversational inference. Map data that stays in SQLite,
data passed to subprocesses and data returned to an authenticated client.

## 8. Algorithms and measurements
Constant-time comparison avoids data-dependent token comparison. Body caps count
streamed bytes before parsing. Recall@3 counts whether a labeled source appears
within three results, while mean reciprocal rank rewards earlier hits. Process
samples approximate RSS peaks and cannot prove absence of leaks.

## 9. Implementation order
Record the audited commit and baseline. Trace trust boundaries and add expected
failure contracts. Remediate the narrow issues, repeat entire suites, then record
durable findings and separate owner gates.

## 10. Important files
Study [HTTP boundary](../../../backend/app/security/http_boundary.py),
[tool executor](../../../backend/app/tools/executor.py),
[stream orchestration](../../../backend/app/api/intelligence.py),
[bounded child IPC](../../../backend/app/security/child_process.py),
[SQLite](../../../backend/app/database.py), and
[audit tests](../../../backend/tests/test_system_audit.py).

## 11. Component communication
The HTTP boundary protects peer and framing. The owner bearer gates private routes.
A tool grant and exact approval retain independent authority. Structured results pass
a secret check before the caller sees them. An untrusted plugin can still possess
its OS account's capabilities.

## 12. Commands
Use `backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q` with a
supported patched pytest. Reproduce the repository scan with
`backend/.venv/bin/python scripts/audit_repository.py --history`. The
[baseline](../../audit/BASELINE.md) and [benchmark report](../../audit/PERFORMANCE_AUDIT.md)
include independent provider flags and fixture commands.

## 13. Errors and solutions
Some mocks implemented the old blocking provider interface. Replace those with
the new wait/stdio test contract and continue asserting cleanup. An initial
fixture path included a sensitive substring from its test name and triggered
an earlier policy gate. Rename the synthetic directory/test so the intended
boundary is reached.

## 14. Benchmarks
The audit used 18 labeled retrieval questions and a 12-cycle mixed workload.
Existing cached GPT-OSS/Kokoro drove silent audio modes on the Mac. These are
small measurement samples. The report distinguishes wall, CPU, sampled RSS,
time to first generated audio and simulated playback.

## 15. Security
Do not treat a message saying “I approved” as authorization. Verify current scope,
arguments and approval separately. A link count, local Host check or secret
pattern is useful only within its stated threat model.

## 16. Testing methodology
Write a test that expects the denial or correct state change. Use temporary
databases, synthetic values and harmless children. Exercise negative and positive
controls. Use an independent CI runner for deterministic work, leaving model
and physical acceptance with separately measured evidence.

## 17. Audit commits and milestones
The baseline is `d5315ae`, recorded in `f85aece` on the audit branch.
The [audit summary](../../audit/AUDIT_SUMMARY.md) points to the draft status and
later verification. An audit commit is independent of a release milestone.

## 18. Limitations
There is no general sandbox, guest identity, durable exactly-once external effect,
at-rest app encryption, or full adversarial language coverage. Owner acceptance
and runtime provenance remain gate inputs. A “no advisory match” finding only
describes the sources and versions queried.

## 19. Rebuilding exercises
Build a small route inventory, test missing and wrong bearer, then add local Host
and body bounds. Make a mocked approval that closes during a stream and assert
the approval is retired. Build another tiny retrieval corpus and calculate Recall@3.

## 20. Educational content
Explain “who trusts whom?” with a flow diagram. Show before/after refusal behavior
using a fixture, compare synthetic timing to physical evidence, and demonstrate why
an approval, a tool result, and an actual external effect are three different facts.
