# Security and functional findings

Severity describes impact in the documented deployment. The baseline review
combined source inspection and disposable regression tests. Some code paths are
confirmed by inspection and retested after the fix, without running them against
the owner’s files or services.

## AUD-01 — High, credential filtering missing on direct tool responses

- **Location** `app/api/tools.py:invoke_tool`, `app/tools/executor.py:ToolExecutor.invoke`.
- **Expected and observed** A registered read may access a permitted file, while
  known credentials must be withheld. Baseline HTTP serialization returned the
  executor result unchanged. An authorized file could contain a configured secret.
- **Impact and root cause** Known token disclosure through shared clients, with
  inconsistent checks between direct responses and chat context.
- **Fix and verification** Typed tool arguments and structured outputs are scanned
  before dispatch or release, using decoded strings and safe categories. The
  disposable-canary test in `test_system_audit.py` exercises the tool route and audit
  log. Fixed and retested. Arbitrary unknown secrets cannot always be recognized.

## AUD-02 — High, filesystem authorization missing hard-link checks

- **Location** `FileAccess.read_text/read_bytes/metadata` and `projects.files.read_at`.
- **Expected and observed** A configured root should only authorize unambiguous
  ordinary files. The baseline checked resolved paths and symlinks but permitted
  multiply linked regular inodes after open.
- **Impact and root cause** Filename authorization alone cannot determine every
  location that refers to an inode. A granted shared directory can be written by
  another trusted local workflow.
- **Fix and verification** Check link count on the opened descriptor. Project
  discovery excludes multiply linked files and revalidates on read. Harmless
  two-link fixture verifies both paths. Fixed and retested. Mounted directories,
  trusted OS processes and a copy made into an allowed root remain outside this check.

## AUD-03 — High, unintended network egress through ambient proxy or CLI destination

- **Location** `OllamaClient._request/stream_chat`, `MosaicCLI.__init__`.
- **Expected and observed** Prompts and the local bearer should stay on local
  transport. Baseline HTTP clients consumed ambient proxy settings. Text CLI also
  accepted a general backend URL for authenticated requests.
- **Impact and root cause** An environment override or misleading destination could
  send private requests off host. Real egress was not attempted.
- **Fix and verification** Share an HTTP loopback-origin validator, bypass environment
  proxies, and reject user info, query, fragment or base paths. Tests assert rejection
  of a reserved hostname and verify that a mock transport receives `trust_env=False`.
  Fixed and retested. Local daemon identity remains an OS trust assumption.

## AUD-04 — High, provider children inherited ambient credentials

- **Location** `knowledge.extraction._child`, `voice.providers.run_local`,
  `LaunchApplicationTool.execute`.
- **Expected and observed** Fixed children require only the environment needed by
  their provider. Baseline extraction, voice and app submission used default child
  inheritance. Some IPC output limits were checked only after materializing output.
- **Impact and root cause** Parser/provider code would receive configuration secrets
  and a faulty child could allocate excess output. No compromised executable was used.
- **Fix and verification** Pass a narrow environment and cap stdout as it is read.
  Use fixed asynchronous app submission, wait for its status and reap on cancellation.
  The new child contract test and existing provider lifecycle tests use synthetic
  values. Fixed and retested. A reviewed subprocess still has OS user privileges.

## AUD-05 — High, false action success exposed before execution

- **Location** `api.intelligence.stream_chat.events`.
- **Expected and observed** Tool-capable text and voice should make no success claim
  before a verified outcome. Baseline yielded model text before it knew whether
  the iteration would require a tool or owner approval. Voice waited but text did not.
- **Impact and root cause** A request could appear successful in text or retained
  conversation even when denied. Tool orchestration and token release were separate.
- **Fix and verification** Buffer tool-capable iterations, discard tool prefaces,
  and use deterministic denied/submitted notices. The test uses a synthetic model and
  a mocked launcher that is never called. Pending approval is revoked on abandoned
  stream cleanup and approval binds the native channel as well. Fixed and retested.
  Model prose on ordinary turns remains generated and can be wrong.

## AUD-06 — Medium, local HTTP authority and request-budget gaps

- **Location** `app/main.py:create_app`, `app/api/tools.py:local_token_is_valid`.
- **Expected and observed** Unknown Host/origin and nonlocal peers should fail closed.
  The baseline listener defaulted to loopback but did not enforce those checks at the
  app boundary. Non-ASCII strings can raise from string `compare_digest`, and most JSON
  routes lacked an app-level byte cap. Validation returned nested untrusted field keys.
- **Impact and root cause** Request cost and metadata leaked beyond the intended
  handling. The audit did not find unauthenticated private-route access.
- **Fix and verification** The ASGI boundary checks peer, Host and optional origin,
  caps declared and streamed body size and preserves media budgets. Malformed and
  duplicate auth return denial. Validation returns matching top-level location/type
  only. Fixed and retested with 112 route operations inventoried.

## AUD-07 — Medium, newer database accepted on older code

- **Location** `app/database.py:Database.migrate`.
- **Expected and observed** A future schema should open only with code that understands
  it. The baseline skipped migrations on a higher version and proceeded to maintenance.
- **Impact and root cause** Silent use of a future layout risks integrity and loss of
  diagnostic clarity. The version check only had minimum thresholds.
- **Fix and verification** Reject newer schemas before updates, close on failure,
  roll back on interruption and reject multiply linked DBs. Disposable future,
  corrupt and interrupted migration fixtures retain their original state. Fixed and retested.

## AUD-08 — Medium, project scan bounds and filename privacy

- **Location** `projects.files.discover`, `Projects.index`.
- **Expected and observed** Entry bounds should apply before sorting. Known tokens
  should never be indexed as source paths. The baseline sorted entire directories
  before counting and checked file body only.
- **Impact and root cause** Memory grows before cutoff and a known value in a filename
  could enter source metadata.
- **Fix and verification** Bound iteration before sorting and check path and body before
  embedding or committing a project generation. Project tests and expanded retrieval
  evidence passed. Fixed and retested for discovery and existing project behavior.

## AUD-09 — Medium, dependency advisories in the owner development environment

- **Location** active editable Python environment and `backend/pyproject.toml`.
- **Expected and observed** Development tools should meet patched minimums. The OSV
  result matched two distinct pip advisories and one pytest advisory with mirrored
  identifiers.
- **Fix and verification** Raised the dev pytest minimum, pinned CI actions, used patched
  pip/pytest in a disposable overlay and reran OSV. Existing local installation remains
  unchanged. Fixed for the proposed specification and test overlay. Owner update is pending.
  See [dependency evidence](DEPENDENCY_AUDIT.md).

## AUD-10 — Medium, scheduler standby does not coordinate other writers

- **Location** `Database.migrate`, `main.create_app`, `Scheduler.acquire`.
- **Expected and observed** Only one scheduler takes the lock. The baseline and audited
  code satisfy that property. A second full backend on the same DB still starts the
  other process-local services and performs index startup recovery before scheduler
  ownership is known.
- **Impact and root cause** A second backend can misclassify an index job or race index
  writes. This lies outside the supported single-backend deployment. No user DB was
  opened by a second audit backend.
- **Phase 10.5 status** Fixed and retested. `Database` holds an exclusive
  companion lock before SQLite or startup recovery. A second backend process
  was rejected during an actual disposable index, which stayed in progress
  and completed. A killed process released the lease and the next start
  recovered the interrupted index record. Keep one writable backend per DB.

## AUD-11 — Informational and remaining evidence

- SQLite and scratch storage are unencrypted at the application layer. FileVault and
  encrypted backups help at rest. Secure erase and secret-pattern completeness are not
  established. [Backup and restore](MANUAL_ACCEPTANCE.md#backup-and-restore-drill)
- There is no OS sandbox for reviewed children, exactly-once
  external effect, or comprehensive prompt-injection guarantee. Historical declared
  application and tested model releases do not imply universal language support.
- Static inspection found trusted-local limits on API fairness and on response
  parsing from Ollama. Long concurrent saturation, malformed native model files, real
  external account behavior and broad adversarial language coverage remain untested.
- Reported Ollama client and server versions differ. Version provenance and current
  platform runtime advisories need confirmation before trusting a redistribution.
- No unresolved Critical runtime defect was established by this audit. Lack of evidence
  for mandatory owner checks is still a readiness blocker.


## AUD-12 — Medium, a pending approval could acknowledge a stale decision

- **Location** `Scheduler.decide` in `app/automation/scheduler.py`.
- **Expected and observed** An approval decision should fail once cancellation
  starts or the revision is revoked. The earlier decision handler accepted any
  still-listed request. Dispatch did revalidate before acting, so this was a
  misleading acknowledgment and not confirmed unauthorized execution.
- **Fix and verification** The decision handler checks the live task, run state,
  revision, capability grant and existing approval expiry. Deterministic tests
  cover both interleavings and verify that no follow-up notification runs.

## Phase 10.5 focused checks

Independent test fixtures cover guest credentials across all owner operations,
no guest data persistence or owner context injection, direct decoded canary
filtering, link and loopback enforcement, sanitized child environment, tool
approval-before-outcome ordering, and cancellation/revision guards. The separate
review status is recorded in the closure log. [Phase 10.5 evidence](PHASE_10_5_CLOSURE.md)

## AUD-13 — Medium, late provider dispatch after automation revocation

The independent source review found that `ToolExecutor.invoke` checked an
automation before MCP's asynchronous live discovery, while the provider rechecked
only its plugin binding before dispatch. The revised executor stays in the caller
task under `asyncio.timeout`. MCP and Music call the automation guard directly
before provider dispatch. A disposable MCP test revokes the run after live discovery
and checks that its tool operation is never sent. This verifies the guard. The timing
of an unpatched Python 3.11 cancellation race was not reproduced.

## AUD-14 — Medium, completed launcher submission lost on model failure

The independent review found that `stream_chat` recorded a submitted launch
internally and emitted acknowledgment only after successful model continuation.
A synthetic fixture verified that the deterministic `tool_outcome` event now
arrives after owner approval and before a simulated continuation error. The CLI
reports an otherwise omitted receipt during stream cleanup, including on a
transport disconnect. The result reports
submission status and requires the owner to check the actual app.
