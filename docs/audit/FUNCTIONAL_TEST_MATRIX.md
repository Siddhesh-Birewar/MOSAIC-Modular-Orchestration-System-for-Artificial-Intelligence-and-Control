# Functional test matrix

Status reflects the audited branch. Each named suite uses disposable storage and
synthetic content. Real hardware and hosted provider verification are separate.

- **Foundation and HTTP — passed, boundary gaps fixed and retested.**
  `test_backend.py` plus `test_system_audit.py` exercise 112 operations across
  83 path templates. Owner routes reject missing, malformed and wrong bearer.
  Local discovery and docs are intentionally public. Foreign peer, Host, browser
  origin, oversize bodies, duplicate authorization and malformed bearer are tested.
  Model listing and switch use a fixture client here. [Endpoint inventory](API_INVENTORY.md)
- **Conversation and model orchestration — passed.** `test_backend.py`,
  `test_ollama_client.py`, and `test_persistence.py` cover sync/SSE, reset, failed
  and interrupted turns, selected models, bounded history and tool-call fragments.
  Real read-only streaming timing was measured separately.
- **Identity and secret release — passed for finite cases.** `test_identity_policy.py`
  covers English/Hindi/Hinglish, model switching, protected records, history, encoded
  canaries and streamed speech. New tests cover recognized credentials in direct
  tool responses and untrusted validation keys. Full language coverage is untested.
- **Local tools and filesystem — passed, fixed and retested.** `test_tools.py` and
  the audit fixture cover narrow roots, traversal, symlinks, replacement, multiply
  linked files, expiry/replay and argument binding. Launch is mocked. Mount boundaries
  and the trusted OS account remain documented assumptions.
- **SQLite records — passed, fixed and retested.** `test_persistence.py`,
  `test_knowledge.py` and the audit suite cover foreign keys, ownership permissions,
  CRUD, orders, learning progress, persistence across startup, schema 1→5 migration,
  interrupted migration rollback, corrupt file and future schema rejection.
  Encryption is a residual limitation. Restore against the real owner DB was not run.
- **Voice — passed on fixture and cached integrations.** `test_voice.py` and
  `test_voice_reliability.py` cover audio validation, language/preview, provider
  arguments, early cancellation and cleanup. `test_playback_modes.py` covers
  Fast/Balanced/Stable, ordering, sequence gaps, duplicates and single lease.
  `test_neural_voice.py` exercises worker failure and real cached reuse. Physical
  capture, device underruns, static and echo are manual verification pending.
- **Knowledge — passed.** `test_knowledge.py` covers PDF, TXT, Markdown, DOCX,
  malformed/oversized input, archive and XML restrictions, OCR faults and cached
  integration, vectors, modes, memoization, replacement, original preservation,
  collection boundaries and server-sourced citations. Expanded recall and ranking
  measured on 18/18 queries. General and multilingual accuracy remain untested.
- **Projects — passed.** `test_projects.py` covers two disposable roots, AST/line
  provenance, hard and symlink policies, bounded discovery and Git, indexing
  updates, state, old-generation preservation, scoped records and cycle detection.
  The offline GitHub provider tests scope, restricted hosts, response/cache behavior
  and rate handling. Live provider and admin behavior remain manual.
- **Plugins — passed for supported transports.** `test_plugins.py` uses an actual
  disposable stdio child for discovery, approval, schema drift, resource reads,
  malformed/oversized IPC, timeout, cancellation, environment and cleanup. Apple
  Music is tested with fixed mocked commands. Streamable HTTP and newer MCP
  transports are accepted scope exclusions.
- **Automation — passed for deterministic work.** `test_automation.py` uses simulated
  clocks and separate ownership processes. It covers trigger kinds and DST, edge
  state, expiry, exact revision, scopes, queue caps, inbox retention, retry and unknown
  outcome. Concurrent full-backend indexing is outside the supported single-worker
  contract and remains a documented gap. Real sleep and owner device tests pending.
- **Dashboard and humanoid — deferred.** This audit did not develop or test Phase 5.
  There is no claimed test coverage for Phase 11.
