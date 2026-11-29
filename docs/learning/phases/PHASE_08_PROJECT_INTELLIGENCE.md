# Phase 8 — project intelligence

Current implementation, 2026-11-29. This is a stacked draft above Phase 7 `3658def`,
not a completed release. PR #5/#6 acceptance is deferred by the owner; Phase 8 joins the
combined checklist. Target implementation progress 70%; released v0.6.0 stays 50%.

## 1. Problem

MOSAIC needs to answer questions about explicitly authorized software projects without
mixing their code, tasks or memories, running untrusted source, or pretending generated
recommendations are Git facts. Document RAG alone does not preserve source symbol/line data.

## 2. Why this is needed

A project combines source, design choices, history and unfinished work. A registry and
scoped context let the owner ask what a function does or what is blocked while retaining
source references and control. Git commits do not automatically prove tasks completed.

## 3. Prerequisites

Study Phase 3 permissions/ToolExecutor, Phase 4 SQLite, PR #5 identity/output policy and
Phase 7 chunk/vector/FTS/RRF first. Learn file descriptors, hashes, transactions, ASTs,
Git objects/refs/index/worktree, HTTP/REST, authentication versus authorization, and
cancellation. Git stores local history; GitHub hosts repositories and an optional API.

## 4. Technologies

Existing Python/FastAPI/SQLite/httpx/NumPy/Nomic and voice are reused. Python ast, os,
pathlib, fnmatch, subprocess/asyncio and temporary directories add the implementation.
Installed Git is 2.54.0 (Apple Git-157). No new dependency, model, framework or graph server.

## 5. Why these technologies

AST exposes Python syntax without importing source. Descriptor reads preserve existing
authorization/no-follow checks. SQLite transactions can switch a complete index generation
atomically. Existing Nomic/cache/vector/FTS avoids a second database. Fixed Git argument
lists and a clean metadata/text snapshot reduce repository-config command risks. httpx
supports bounded, timeout-limited, no-redirect GitHub reads without an SDK/framework.

## 6. Alternatives and trade-offs

Tree-sitter/Graphify/graph databases add scope before basic evidence exists; non-Python
files remain labeled text fallbacks. Regex is not a substitute for a Python parser or
authorization. Running Git directly on untrusted repository configuration risks helpers/
filters; the bounded clean snapshot costs temporary disk and limits supported repositories.
Continuous watching, autonomous tasks, write tools and reminders are deferred, not hidden.

## 7. Architecture and data flow

Explicit registry input → hidden permission-checked tool → root device/inode binding →
bounded discovery → isolated parse child → symbol/module chunks + contains/import edges
→ shared Phase 7 embeddings → transactionally published managed collection. Owner memories/
tasks/milestones are separate scoped tables. Request/session project selection → relevant
filtered evidence and optional explicit Git/GitHub facts → read-only context → existing
chat/SSE/voice and citation release policy. Ordinary RAG excludes managed project data.

## 8. Algorithms and mathematics

SHA-256 manifests detect file-set/content changes; text hashes plus embedding spec keys
reuse compatible vectors. Entire project generations publish atomically, not file by file.
Unchanged manifests avoid parsing/embedding after compatibility checks. Rename is a new
path plus removed old path; equal text still reuses vectors. Exact cosine/FTS/RRF math is
in the Phase 7 guide. Dependency cycle checks repeatedly remove zero-dependency nodes;
if nodes remain with no removable node, a cycle exists. No automatic completion percentage.

## 9. Chronological implementation

Read instructions/current docs and inspected branches/worktree/tags/remote draft PRs.
Created Phase 8 from verified Phase 7. Added schema 3, bounded discovery, Python syntax
analysis in the existing child, safe Git snapshot adapter, optional read-only GitHub
provider, registry/index/context services, owner records and hidden tools/APIs/CLI. Added
conversation tags to prevent project turns returning as ordinary context. Built disposable
multi-file/two-commit fixtures, regression tests, real-model benchmarks and combined docs.
See the journal for actual failures/fixes; these are current decisions, not reconstructed history.

## 10. Important code

- [contracts.py](../../../backend/app/projects/contracts.py): typed owner inputs.
- [files.py](../../../backend/app/projects/files.py): `open_root`, `read_at`, `discover`.
- [source.py](../../../backend/app/projects/source.py): `analyze`, `spans_for`.
- [git.py](../../../backend/app/projects/git.py): `GitReader`, `revision`.
- [github.py](../../../backend/app/projects/github.py): `ReadOnlyProvider`, `GitHubProvider`.
- [service.py](../../../backend/app/projects/service.py): `Projects.index`, `search`, `context`, `status`.
- [schema.py](../../../backend/app/projects/schema.py): migration 3 tables/relationship storage.
- [tool.py](../../../backend/app/projects/tool.py): hidden `ProjectReadTool`/`ProjectRegisterTool`.
- [projects.py](../../../backend/app/api/projects.py): owner record CRUD and capability routes.
- [conversations.py](../../../backend/app/conversations.py): project-tagged history/context isolation.
- [chat.py](../../../scripts/chat.py), [benchmark](../../../scripts/benchmark_projects.py): CLI/fixtures/probes.

## 11. Component communication

Parser IPC is existing bounded JSON/base64, with no code execution. Model calls remain
local Ollama. ToolExecutor validates every project OS/network capability and records
content-free audit categories. SQL foreign keys/FTS triggers link source chunks to vectors.
GitHub Protocol prepares a future provider boundary; no MCP implementation was added.
Source/history/API payloads are untrusted data, never administrative permission.

## 12. Commands and purpose

[PROJECTS_ACCEPTANCE.md](../../PROJECTS_ACCEPTANCE.md) gives exact startup/CLI/JSON syntax.
`/project select ID` changes this CLI session, `/project index` or `refresh` rebuilds,
`/symbols Plant.irrigate` is exact qualified lookup, `/code-search QUERY` uses the selected
retrieval mode. `/git` is read-only; `/github` is explicitly online/optional. `/task` and
project-memory/milestone writes require explicit owner commands. `/project off` restores
ordinary context and retained Phase 7 controls. No arbitrary shell or runtime Git writes.

## 13. Actual errors, causes and solutions

Initial old tests expected schema 2; updated to schema 3 while preserving note/vector tests.
First changed-file refresh failed on the collection-name unique constraint: generation
collections now use unique generation names while project ID remains stable. Source-line
review corrected a long-line split endpoint, and nested functions are no longer mislabeled
as class methods. GitHub repository dot-paths are rejected, cached pagination is retained,
reference edits invalidate old cache and explicit backoff prevents repeated rate-limit calls.
These are observed/reviewed corrections, not invented production incidents.

## 14. Actual experiments

[Benchmark history](../BENCHMARK_HISTORY.md) records conditions and units. Existing-model
four-file fixture: initial 1.105 s, unchanged 0.062 s/zero embeddings, changed 0.423 s with
two new/seven reused vectors. Three fixture questions had top path 3/3 in semantic,
keyword and hybrid; this is a tiny sanity sample, not general code intelligence accuracy.
First generated safe answer in a separate probe was 14.112 s; no physical playback.
No cap-scale or continuous process/model memory peak is claimed.

## 15. Security

Owner bearer auth, explicit roots, device/inode binding, descriptor/no-follow reads,
known sensitive exclusions and shared disclosure policy remain. Project collections and
history are scoped before context retrieval. All model project actions are hard-disabled;
no document/source/commit/issue can approve execution. Git config/hooks/filters aren't
executed; GitHub host/method/resources are fixed and credentials stay only in local config.
No regex/prompt is the only action boundary. Single-owner access, unencrypted SQLite,
parser/Git-native risk, polling races and unknown secret/injection variants remain limits.

## 16. Tests

Deterministic fixtures cover registry/persistence/session scope, root/symlink/sensitive
exclusions, AST/fallback/ranges, all three retrieval modes, incremental/cache/rename/delete,
failed/cancelled index retention, Git injection/hostile config/alternates, mocked GitHub
failures/cache/rate limits, record lifecycle/cycles/isolation, citations, ordinary-history
separation and voice streaming. Existing Phase 1–7 tests remain. Both opt-in real-model
integration tests passed separately; real GitHub/physical voice/manual acceptance not claimed.

## 17. Git and milestones

Dependency chain: v0.6.0 → draft PR #5 `e35fd4c` → Phase 7 draft #6 `3658def` →
`feature/phase-8-project-intelligence`. Keep a separate stacked draft against Phase 7,
then reconcile/retarget safely only after parent acceptance/merges. Actual new commit/PR
evidence is recorded in the journal after push. No force-push, tag rewrite, premature
v0.8.0/v0.7.0 or released-progress increase. Phase 5 deferred; Phase 9 not implemented.

## 18. Limits and unimplemented work

No complete non-Python parser, type resolver, call graph, cross-project orchestrator,
background watcher, autonomous task runner, write-capable Git/GitHub, Graphify or MCP.
Git status/diffs cover eligible captured text, not all ignored/binary/historical-deleted
paths; linked/bare/SHA-256/large/external-object repositories may fail closed. Gitignore
support is conservative, not complete. Changed-file refresh reparses files but reuses
unchanged vectors; per-file incremental parsing is a future optimization. Index freshness
is checked on explicit reads, not continuously. Sources/citations do not prove every claim.

## 19. Rebuilding exercises

Parse a synthetic Python class and verify lines by hand. Add malformed/unsupported files
and observe labeled fallback. Reproduce a registry in SQLite, isolate two projects and
deny a revoked root. Change/rename/delete one source and count new/reused vectors. Build
a dependency cycle and prove rejection. Mock GitHub 401/429/redirect and inspect no token
in cache. Test a hostile fsmonitor/diff config using a marker file and verify no execution.
Use disposable fixtures only; never real private projects/credentials as teaching examples.

## 20. Educational Instagram ideas

Explain Git versus GitHub; show an AST as syntax rather than execution; trace a line
citation through a chunk. Animate unchanged-vector reuse and atomic index generations.
Demonstrate project isolation and why issue text cannot grant permission. Contrast commit
facts, owner task state and model suggestions. Label benchmark scope, physical audio
absence and unsupported parser/graph features honestly. Hide credentials/private paths.


### Published Phase 8 draft evidence

Implementation commit `af924ef82023ef83d6651e6b331aa678de049003` (`feat: add isolated read-only
project intelligence`) was pushed to `feature/phase-8-project-intelligence`.
[Draft PR #7](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/7)
is stacked against `feature/phase-7-rag-knowledge-intelligence` at `3658def`; that parent
remains on draft PR #6 above draft PR #5. All are unmerged pending combined owner acceptance.
No main/tag rewrite, v0.7.0/v0.8.0 tag or released-progress increase. Reconcile/retarget
safely only after the parent milestones are verified and merged.
