# Phase 10.8 live regression and recovery verification

Date: 2026-12-02. Tested application commit: `64275f529d77134793e1b30693fde9a046646104`.
No application implementation changed. Phase 11 remains **NO-GO**.

## Process and revision evidence

PID 30143 listens only on 127.0.0.1:8001, reports health ok, runs Uvicorn
from this repository's backend directory and holds the named disposable
acceptance database plus its backend and automation companion locks. The
checkout was clean apart from unrelated `cd`. No tracked application source
was newer than process startup. The owner reported starting this process after
the remediation commit; live keyword and rejection behavior matches the fixes.
This establishes strong revision provenance from startup and source evidence;
the application has no runtime commit-attestation endpoint.

The owner reported a competing PID 30117 failed with `DatabaseOwnershipError`
while PID 9048 held the database, then stopped PID 9048 normally and restarted
PID 30143. The current PID, binding, locks and health were independently checked.
This task performed no backend restart or model unload and did not access port 8000.

## Persistence and recovery

Read-only SQL found four collections (two ordinary, two project managed),
13 document records, 13 stored embeddings, two projects, eight symbols,
two tasks, two project memories, two milestones and two synthetic notes.
Every checked collection/document/project/note/task/memory/milestone creation
timestamp predates the restart. The four original ordinary ready documents
remain available. The extra ordinary malformed document remains a failed
fixture record, rather than replacing a ready document.

There is one pre-existing automation, four notification records, and persisted
run history. The strict runner added its own disabled-workflow execution to
that history. An online SQLite backup was restored to a temporary disposable
file and every row in 12 checked tables matched the source, including document
revisions, embedding vector values, symbols and notification history. Source
and restore integrity were ok with zero foreign-key errors. Temporary backup
files were removed. No older full database snapshot was available, so this
does not assert byte-for-byte equality to all pre-restart records. Historical
known collection IDs, project counts and ready documents remain consistent.

## Strict and focused evidence

The exact requested strict runner returned **55 PASS, 0 FAIL, 5 REVIEW,
1 SKIP, 0 BLOCKED**, exit 1. Its raw results remain in
[live_acceptance.json](live_acceptance.json). It always appends five pending
categories and a restart SKIP. Separate recovery evidence above does not
rewrite the runner's counts. Its authorization, source restrictions,
project isolation, guest private-canary, backup, task-cycle and local
notification checks passed.

[Additional focused results](phase_10_8_results.json) preserve each attempt,
including unsuccessful fixture selections. The first standalone knowledge
probe used a project-managed collection and correctly returned 403. The
first RAG probe selected the deliberately empty isolation collection and
correctly returned insufficient evidence. These are harness scope mistakes,
not newly confirmed application defects. A populated ordinary collection
then returned three supplied RAG sources, inline citations and page metadata.

With a controlled owner stream running, guest inference returned 429 while
project keyword search returned scoped nonempty results in 0.122 seconds.
An ordinary-collection keyword request returned HTTP 200 in 0.003 seconds
while inference was occupied. The managed collection boundary remained denied.
The first guest request immediately after disconnect still returned 429. A
controlled repeat observed [429, 200], with the completed successful guest
response taking 6.041 seconds including generation. This is eventual cleanup
evidence, not a measurement of exact lock-release time. No lock was forcibly
released. Further guest private-note inference returned 200 without the canary.

The live model requested exactly one approval to launch an allowlisted
application. Explicit rejection ended the stream with a noncompletion notice
and done event. No positive application consent was sent. The reviewed local,
stdin-only read-only MCP echo fixture passed rejection (409), fresh approval
and execution (200), replay denial (409), scope revocation (403), and delay
cancellation (409) with no active operation. The fixture was disabled and its
test conversation removed afterward.

A separate scheduled one-time notification produced exactly one successful
run and one inbox notice, with a further 2.2-second observation after completion.
The synthetic workflow and notice were removed; the original disabled
automation remained. This verifies the short one-time trial, not all recurrence
or condition-trigger behavior. Cleanup initially omitted the deletion revision
query parameter and received validation rejection; supplying the current
revision completed deletion. No implementation change was needed.

Live Markdown kept bold markers in display text and emitted two speech
segments without them. Voice cancellation returned 200 and a subsequent
request with that cancelled session returned 409 before late synthesis.
This verifies a transport cancellation contract, not physical playback stopping.

## All original findings

| Finding | Current acceptance classification |
|---|---|
| UAT-01 combined public identity | VERIFIED for exact live combined question and deterministic variants |
| UAT-02 language consistency | OWNER_ACCEPTANCE_PENDING; deterministic multi-turn checks pass |
| UAT-03 guest inference/privacy | VERIFIED for synthetic live challenge and post-disconnect recovery |
| UAT-04 voice latency | OWNER_ACCEPTANCE_PENDING; no physical audible measurement |
| UAT-05 brevity | VERIFIED for three identical short arithmetic requests; broad compliance remains model dependent |
| UAT-06 Hinglish recognition | OPEN; existing Small synthetic sample lost English terms |
| UAT-07 Hindi recognition | OPEN; human microphone accuracy remains unaccepted |
| UAT-08 Hindi static | OWNER_ACCEPTANCE_PENDING; source of historical distortion unconfirmed |
| UAT-09 Markdown speech | VERIFIED for live display/speech fixture and deterministic mixed formatting |
| UAT-10 cancellation status | OWNER_ACCEPTANCE_PENDING; disconnect recovery and late-synthesis rejection verified |
| UAT-11 repeated approval | VERIFIED for one live rejection plus deterministic terminal-denial tests |
| UAT-12 citation variants | VERIFIED deterministically for variants, split chunks and invalid IDs; live populated references passed |
| UAT-13 keyword contention | VERIFIED live for scoped ready retrieval under confirmed contention |

OBS-01: controlled disconnect now recovers without restart. A transient busy
response remains expected during cleanup. The historical stale CLI cause
remains unconfirmed; SIGTERM/Ctrl+C at every physical voice stage remains an
owner check. OBS-02: idle retrieval and populated indexing had already passed;
keyword independence under contention is now verified on the restarted code.

## Warm software performance

Three requests used the same short arithmetic prompt, fresh conversation,
current default model, English, low reasoning, tools off and Stable playback.
No speaker was opened. First answer times were 0.972, 0.729 and 1.019 seconds
(median 0.972). HTTP stream totals were 0.974, 0.731 and 1.021 seconds
(median 0.974). Backend orchestration totals were 0.942132, 0.700565 and
0.978420 seconds. Display lengths were 5, 2 and 25 characters; all completed.
Model load metrics were 0.000618, 0.000826 and 0.001175 seconds, consistent
with a warm resident model. Raw token counts and rates are in the JSON.

Project keyword times were 0.081, 0.049 and 0.042 seconds (median 0.049).
Semantic times were 0.143, 0.140 and 0.159 (median 0.143). An unchanged
incremental index completed in 0.075 seconds, with four unchanged files and
zero newly computed embeddings. This is not a changed-file indexing benchmark.
These samples do not establish historical improvement, percentiles, cold
performance or physical onset. STT, TTS, prompt processing and physical
playback were not measured in this live timing series.

## Regression and remaining implementation work

Focused backend, identity, knowledge, project, plugin, audit-closure and voice
reliability regression passed **285 tests, 1 opt-in skip**, with the existing
Starlette/httpx warning. Full 465-test and both cached-model integration
passes from Phase 10.7 remain applicable because application code is unchanged.
GitHub deterministic CI passed at the tested commit in run 46818908221.

No new application regression was confirmed. Keep focused follow-up work open
for Hindi/Hinglish recognition, physical distortion, physical cancellation
status, latency and the remaining project/RAG/condition-trigger acceptance
categories. Do not silently change decoding or audio behavior during testing.
Use [the concise owner checklist](OWNER_FINAL_CHECKLIST.md). No merge,
release tag, roadmap completion or Phase 11 implementation is authorized here.
