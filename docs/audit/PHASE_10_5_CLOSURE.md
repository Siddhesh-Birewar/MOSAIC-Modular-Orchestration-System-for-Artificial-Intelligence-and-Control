# Phase 10.5 audit closure

Phase 10.5 is a focused follow-up on audit draft PR #10, based on
`a90023b6222aa1c85c28fc682f9404f8fd34dc23`. The implementation target remains 88%.
Phase 11 is **NO-GO** pending the [readiness gate](PHASE_11_READINESS.md).

## Persistent ownership

`Database` acquires a private POSIX companion lock before opening SQLite, migrating
or recovering indexes. The lock stays held through scheduler, plugin and voice
shutdown and SQLite close. A competing backend fails startup. Process exit releases
the held descriptor, while the empty lock file remains for reuse. The in-memory
database path needs no file lock. The existing automation scheduler still tracks
its own ownership and restarts its queue only after the database lease is held.

Database paths use a canonical parent. Existing final symlinks, multiply linked
databases, nonregular or multiply linked lock files, and unsafe SQLite sidecars are
rejected. Use the exact database filename inside an owner-held local directory with
no shared write access and stable owner-controlled ancestors. The database and locks use mode 0600. Do not remove a lock,
rename a running database, start an older unpatched backend with the same database,
or open the database for writes in an external program while MOSAIC is running.
The lock coordinates cooperating backends. The OS account and filesystem remain
trusted, and network-mounted storage falls outside the supported deployment.

Disposable evidence covers actual concurrent project indexing, rejection before
startup recovery, normal release, startup failure, termination and recovery.
An online SQLite backup from a disposable WAL database restored a note with
its exact ID, body and timestamps. Database, WAL, shared memory and backend
lock files measured 0600. FileVault reported On on the audit Mac. See
[manual checks and backup](MANUAL_ACCEPTANCE.md#backup-and-restore-drill).

## Guest authorization

The existing owner CLI and bearer routes retain their authority. Guest mode is
disabled unless `MOSAIC_GUEST_API_TOKEN` is configured with a distinct, strong
credential. `POST /guest/chat` accepts only a message and returns only response
text. The guest credential cannot open any owner endpoint. The owner credential
also does not authenticate to the guest endpoint.

Guest chat is stateless. It has no conversation ID, history, tools, private
memory, notes, learning, RAG, project data, plugins, automation or custom owner
prompt. It uses the public system prompt, deterministic public identity policy,
and the current question. The server selects an approved primary model and rejects
known cloud-style names and remote metadata reported by the model inventory. The local Ollama daemon is itself trusted. Before
sharing guest access keep Ollama on loopback and confirm its documented cloud
configuration. Even a local address alone cannot attest how a model is served.
Guest inference uses the shared local inference lock with a 30-second ceiling
and rejects requests while it is busy. It can still compete with the owner for
compute. Guest access is intended for supervised use on the same trusted device.
[Ollama local-only configuration](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features)

Synthetic canaries verified that owner storage and configured owner prompts do
not enter guest requests, and neither bearer is released by guest output.
No guest storage or tool action was observed. Public localhost health, model
inventory, tool schemas and OpenAPI remain available, as documented in the
[API inventory](API_INVENTORY.md). The guest design cannot isolate a person
who controls the owner OS account or bearer.

## Runtime and repository evidence

The shell resolves `/opt/homebrew/bin/ollama` to
`/opt/homebrew/Cellar/ollama/0.24.0/bin/ollama`. Homebrew receipt metadata
identifies the installed 0.24.0 binary as a homebrew/core bottle. Code signature
verification passes with an ad hoc signature and no developer team. The
`/usr/local/bin/ollama` alternative points to the app-bundled executable.

The listening daemon comes from `/Applications/Ollama.app/Contents/Resources/ollama`.
The bundle and API report 0.40.16. `lsof` showed only `127.0.0.1:11434`.
The app and daemon signatures verified, with Developer ID **Infra Technologies,
Inc**, team **3MU9H2V9Y9**. Gatekeeper accepted the app as a notarized Developer ID
bundle. The original installer archive and download source were not available for
hash comparison, so provenance is corroborated by signatures and the publisher's
release record. [Upstream v0.40.16 release](https://github.com/ollama/ollama/releases/tag/v0.40.16)

The GitHub Advisory Database version-filtered query returned no exact matches
for either binary across reviewed and unreviewed entries. Independent CVE
records show why that result cannot stand alone. The publisher's CVE-2026-103663
record lists Ollama 0.14.3 to before 0.35.0, while NVD lists the narrower range
0.34.2 to before 0.35.0. The observed 0.40.16 listener is outside both ranges.
The 0.24.0 Homebrew client falls within the broader publisher range if it is
run as a server. It did not own the observed listener. CVE-2026-7482 lists
versions before 0.17.1. CVE-2026-65315 uses a Git commit range and the audit
did not establish affected-build equivalence from that record. MOSAIC's bearer
does not protect Ollama's separate loopback listener. No runtime install or
upgrade was done.
[Publisher CVE-2026-103663](https://www.cve.org/CVERecord?id=CVE-2026-103663) ·
[NVD CVE-2026-103663](https://nvd.nist.gov/vuln/detail/CVE-2026-103663) ·
[Publisher CVE-2026-7482](https://www.cve.org/CVERecord?id=CVE-2026-7482) ·
[Publisher CVE-2026-65315](https://www.cve.org/CVERecord?id=CVE-2026-65315)

GitHub reports a public repository with default branch `main`. Public ruleset
and effective branch-rule endpoints returned empty lists. The legacy protection
endpoint returned HTTP 401. Required checks on main remain unverified. The
previous audit head `a90023b` has a successful exact-head Linux result in
[Actions run 46271415806](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/actions/runs/46271415806).
See [dependency and GitHub owner steps](DEPENDENCY_AUDIT.md#phase-105-owner-update-plan).

## Automated verification

The final Mac suite passed 447 tests with two default opt-in skips and the
existing Starlette/httpx warning. Cached neural and raster-PDF/OCR each passed
separately. Compilation, dependency consistency, documentation and staged
secret/history checks passed. The independent reviewer completed a read-only
source review. Follow-up tests covered its MCP dispatch, launch receipt and remote
model findings. See [remediation log](REMEDIATION_LOG.md) for the distinction
between source inspection and runtime evidence. Hosted verification is tracked
against the final commit in draft PR #10.
