# Acceptance inference contention diagnostics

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
