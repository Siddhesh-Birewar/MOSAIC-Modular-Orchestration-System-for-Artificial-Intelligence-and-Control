# Remediation log

1. Independently audited `d5315aeeb9994a79079810c172455ffd9a8e6c0d` and committed
   [baseline evidence](BASELINE.md) as `f85aece`. No production persistence or
   configuration was used for mutation tests.
2. Added peer/Host/origin/bearer checks and local service URL policy. Added structured
   result checks, least-environment provider children, bounded child output and
   descriptor link checks. Refused newer or multiply linked DBs. Scoped project
   discovery limits and known-token checks cover source filenames.
3. Held all model prose on tool-capable iterations until orchestration settles.
   Added deterministic rejected and app-submitted outcomes. Preserved Fast/Balanced
   streaming for tool-free modes and Stable for the default. Updated the provider
   test doubles to cover asynchronous reaping and added independent boundary tests.
4. The first intermediate regression runs exposed outdated subprocess mocks and
   expectations for a trusted final model refusal. They were updated to assert child
   termination/reaping and the deterministic refusal. Initial corpus generator and
   soak invocation failed before running fixtures. Fixed quoting/module search path
   and ran both. An initial dependency script name collision was fixed before the
   patched OSV scan. See [results](AUDIT_SUMMARY.md).
5. Installed patched pip and pytest only in a disposable overlay. Prepared a pinned
   least-privilege verification workflow. GitHub branch protection was inaccessible
   via the non-admin endpoint. Kept live owner credentials, database, models,
   branch protection, earlier drafts and tags intact.
6. Deferred application-wide standby writer coordination, a native sandbox,
   owner/guest authority separation and encrypted database migration. Some require
   additional design or owner approval. [Readiness](PHASE_11_READINESS.md)


## Phase 10.5

- Closed AUD-10 by taking ownership before database migration or recovery.
  Reused the private lock primitive for automation. Kept the scheduler's
  existing restart and queue semantics after database acquisition.
- Added a separate stateless guest API and default-off credential. The owner
  authorization contracts and CLI remain compatible. Retested every owner
  operation with the guest bearer.
- Closed the approval acknowledgment race in AUD-12. Tested concurrent
  cancellation and revision revocation while an approval was pending.
- Resolved the Ollama discrepancy to two installed binaries with separate
  provenance evidence. Recorded the limitations of advisory matching and
  read-only GitHub settings access. Verified backup/restore with disposable
  WAL files. No owner package install or database migration was performed.
- The independent local reviewer completed a source review. It found a Windows
  startup diagnostic gap, a guest remote-model assumption, a final MCP dispatch
  race after live discovery and a streamed launch receipt lost on model failure.
  Persistent startup now explicitly requires POSIX locking. Guest checks reject
  reported remote models and leave daemon locality as an owner prerequisite.
  Provider dispatch rechecks cancellation and revision after asynchronous discovery.
  A separate event reports launch submission before more inference. Fixtures verify
  the latter three behaviors. The shared-ancestor path assumption is documented.
  The reviewer confirmed the four changes in 9ed8184. Their last CLI-only
  disconnect observation is covered by a regression that receives a launch
  receipt before a synthetic read error. The CLI now reports the receipt during
  stream cleanup.

## Phase 10.9.2 — 2026-12-04

Traced ingestion/rendering/model selection/request/error/publication boundaries.
Confirmed upstream tensor incompatibility with one standalone and one mediated
synthetic cold request. Verified blob integrity, exact image equivalence,
failed-source isolation, cleanup and healthy backend. No production change;
added six deterministic OCR contract cases. Focused combined result: 91 passed,
1 optional skip. No merge/tag/Phase 11. See
[diagnosis](PHASE_10_9_2_OCR_INVESTIGATION.md).

## Phase 10.9.3 Stage 1 — 2026-12-04

Compared official current and retained native artifact metadata; verified
0.24.0 native registration and 0.15.5 config requirement. Checked only the
candidate blob HEAD; no weight GET or inference. Prepared a separate-tag
candidate, resource estimate and rollback. The owner approval gate remains
pending. [Evidence and proposal](PHASE_10_9_3_OCR_RECOVERY.md).

## Phase 10.9.3 Stage 2 — owner-authorized isolated execution

Pinned native BF16 downloaded, hash-verified and imported under the separate
authorized tag. Exact cold/warm OCR and existing-model smoke checks passed.
Temporary harness's immediate-unload assertion aborted after GPT; automatic
expiry was observed, then only Nomic was run. Candidate retained/unloaded;
all original manifest hashes/blob stats and fixture stats matched. No app
implementation or alias changed. [Results and separate configuration proposal](PHASE_10_9_3_OCR_RECOVERY.md).

## Phase 10.9.3 Stage 3

Added startup-only local OCR selection with unchanged default, exact installed
lookup and preserved safety boundaries. Corrected a new startup test to explicit
in-memory storage after it created a fresh schema-only default DB; removed only
that new artifact and lock. Final OCR module 37 passed; full deterministic 577
passed / 2 deselected. Owner restarted port 8001 with process-local selector.
Targeted raster/PDF text/page/retrieval/cited RAG passed; cleanup verified source,
logical-index and model preservation. [Full record](PHASE_10_9_3_OCR_RECOVERY.md).
Stop OCR development and hand off remaining physical checks; Phase 11 NO-GO.
