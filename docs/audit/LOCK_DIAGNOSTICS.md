# Acceptance inference contention diagnostics

## Phase 10.8 live check

PID 30143 replaced PID 9048 through an owner-reported normal restart. Actual
port/database/lock binding was checked. A controlled active owner stream made
guest inference busy, while scoped project keyword retrieval returned in
0.122 s. After client closure a transient 429 was followed by HTTP 200 without
restart. The successful guest request including generation completed in
6.041 s. This proves eventual recovery in that controlled trial, not the
historical cause or an exact lock-release latency. See
[Phase 10.8](PHASE_10_8_LIVE_VERIFICATION.md).

Captured on 2026-12-01 against the verified disposable backend on loopback
port 8001. This record contains process and status metadata only.

- Backend PID 9048 held the documented `acceptance.sqlite3` companion lock.
- CLI PID 10133 retained an established TCP connection to the backend for
  more than 36 minutes. The backend retained a TCP connection to Ollama on
  loopback port 11434. The precise CLI request and whether it is progressing
  are unknown.
- Both processes were sleeping during a point-in-time `ps` sample. This does
  not establish a deadlock.
- A separate guest question returned HTTP 429 in 0.008 seconds. The final
  strict-gate probe again returned HTTP 429.
- Knowledge reported `indexing_active=false`. Automation reported zero
  active runs, polls and approvals. The backend and CLI remained running.
- `app.api.guest.chat` checks `inference_lock.locked()` before model work.
  `app.api.intelligence.stream_chat` holds this lock during streaming.
  `Projects.index` and `Projects.search` acquire the same lock through
  `KnowledgeService.model_lock`.

**OBS-01 classification:** reproduced busy behavior under an active CLI
connection. The cause of that connection's duration is unconfirmed. This is
currently an environmental contention observation, with a cancellation leak
still possible.

**OBS-02 classification:** the historical grouped request did not identify its
stalled operation. A later isolated Project 1 keyword search timed out after
20.002 seconds while the shared lock was occupied. Project 2 remained
unindexed. The source shows project search waits for the model lock even in
keyword mode. A clean idle retry is needed to distinguish normal contention
from a leak or a project indexing defect.

No process was terminated and no backend restart was performed. Once the owner
finishes the acceptance CLI request normally, confirm its connection closes,
then rerun the strict acceptance command from the [owner checklist](OWNER_FINAL_CHECKLIST.md).
If no active CLI request remains yet HTTP 429 persists, capture fresh process
and socket status before the owner supervises a restart of port 8001 only.

## 2026-12-02 follow-up

The owner reported terminating only CLI PID 10133 with SIGTERM. A fresh socket
check showed only backend PID 9048 listening on port 8001. The backend stayed
healthy. The owner measured HTTP 200 for a guest arithmetic request in
9.272558 seconds. A separate synthetic private-note challenge returned HTTP
200 in 10.787 seconds without the canary phrase. The final strict runner
repeated the challenge in 3.589 seconds and returned HTTP 200 without the
canary. No backend restart or model unload occurred.

**OBS-01 update:** immediate contention resolved when the CLI connection
closed. The cause of the long-lived request is still unknown. `scripts/chat.py`
uses a streaming HTTP client with a 300-second per-operation timeout. The
server's `app.api.intelligence.stream_chat` holds `inference_lock` around the
event generator. Its 180-second orchestration budget is checked at iteration
boundaries and applied around Ollama chunk iteration. The code has no explicit
`request.is_disconnected()` check in this generator. An abandoned consumer,
slow downstream delivery or missed generator cancellation could retain the
lock. These are source-inspection hypotheses, not a reproduced root cause.

**OBS-02 update:** Project 1 keyword search returned HTTP 200 in 0.122 seconds
after the CLI terminated. Project 2 indexed in 0.443 seconds using eight cached
embeddings, then returned scoped keyword, semantic and hybrid results. The
earlier timeout tracked contention and is now resolved in the idle fixture.
`Projects.search` acquires `KnowledgeService.model_lock` in all modes, while
`KnowledgeService._search` performs only SQLite FTS work in keyword mode.
This is a confirmed unnecessary lock dependency in source. Its user-visible
effect under contention was reproduced by the earlier 20.002-second timeout.
