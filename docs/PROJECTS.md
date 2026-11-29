# Phase 8 project intelligence — draft, acceptance pending

Branch `feature/phase-8-project-intelligence` builds on Phase 7 `3658def`. PR #5 and #6
remain draft/unmerged. Implementation target is 70%; **released progress remains 50%,
v0.6.0** until accumulated acceptance succeeds. Phase 5 is deferred; no Phase 9 work.

## Architecture

Authenticated explicit registration → existing root/descriptor authorization through a
hidden registered tool → bounded source discovery → isolated AST parser child → source
chunks + syntactic relationships → existing Nomic embedding cache → atomic project index
generation in Phase 7's SQLite/vector/FTS tables. There is no parallel vector database.

Schema 3 adds projects, source-to-chunk mappings, symbols/edges, scoped memories, tasks,
milestones and online cache. A project stores its authorized root's device/inode, owner
metadata, optional `owner/repo`, managed collection, content manifest, revision and status.
Root changes require explicit new registration; metadata updates cannot grant access.
Removing/archiving registrations never deletes original files/repositories or remotes.

Project collection generations are hidden from ordinary knowledge search/CRUD. Publication
of new chunks/symbols/relationships and the collection switch is one transaction. Failed or
cancelled refresh retains the previous generation with an explicit failure/interrupted state.
Startup marks interrupted jobs; no background watcher or automatic retry. Current files
are hashed on explicit refresh/status/search. Unchanged manifests skip parsing/computation
after checking embedding compatibility; changed files reparse, reuse unchanged chunk
vectors and remove obsolete chunks. Rename is represented as removed/new path with shared
embeddings where content matches. Stable chunk IDs across refresh are not promised.

Selection is explicit per request (`project_context:true`, `project_id`) or CLI session,
never server-global. Project prompts contain only that project's filtered evidence and
relevant owner records/Git facts, excluding unrelated history/personal memory. Tagged
project turns remain in inspectable conversation history but are excluded from later
ordinary-chat context. Another project is never retrieved automatically, even for a
comparison question. Cross-project orchestration is not implemented; explicit separate
queries are available. Ordinary RAG controls are retained while project mode is off.

Project turns are hard read-only, including voice: no model tools/actions/approval requests.
Explicit project reads pass `ToolExecutor`; both project tools are hidden and rejected
from model-generated calls. Identity/refusal answers bypass unnecessary project retrieval.
Context uses Phase 7's 2400-token evidence budget and 6000 estimated input / 8192 runtime
window boundary. Source labels map to actual indexed path, line range, symbol and revision.
Unknown labels are removed and labels are stripped before speech. Source references do
not prove claim entailment; provided-context versus actual model-reference warnings remain.

## Discovery, analysis and boundaries

Only explicitly configured narrow roots may be registered. No home scan/default grant.
Each access checks canonical spelling, authorization, registered device/inode and no-follow
descriptors. Discovery excludes symlinks, `.git`, dotfiles except ignore metadata, `.env`,
known sensitive names/keys, dependency/env/model/build/cache directories, unsupported file
types and NUL/non-UTF-8 binary data. Default eligible types are Python, MD/TXT/RST and
text fallbacks for JS/TS/JSX/TSX/C/C++/Java/Go/Rust/TOML. YAML/JSON and other potentially
sensitive/generated formats are deliberately absent from the default allowlist.

Bounds: 300 eligible files, 256 KB/file, 5 MB total, 5000 visited entries, depth 12,
2000 chunks, 5000 symbols, 10000 relationships, 240 s indexing. Existing parser child
CPU/wall/RSS checks apply; known secret content aborts publication rather than entering
embeddings. `.gitignore` uses conservative positive fnmatch-style rules, including nested
files; negation/re-inclusion and full Git pattern semantics are not implemented. It can
exclude more than Git itself. `settings.include_documentation:false` omits MD/text chunks.

Python uses `ast.parse` only: classes, qualified functions/methods, signatures, docstrings,
imports, actual start/end lines and syntactic contains/import edges. It never imports or
runs discovered code. Large symbols split into bounded source-line chunks. Module chunks
also retain top-level/import context, so some text overlaps symbol chunks. Syntax errors
get a labeled `malformed_python_text` fallback. Other languages use `source_text`; no
Tree-sitter, complete non-Python understanding, semantic type inference, complete dependency
resolution or accurate call graph is claimed. No Graphify/graph database was installed.

Stale detection compares current eligible content and available HEAD with the recorded
index. Deleted files disappear after explicit refresh. Before refresh, old evidence may
be returned with `stale:true` and its indexed revision; it must not be described as current.
A source change after a freshness check remains an in-flight snapshot race, not a live
watcher guarantee. Code-only/default embedding retrieval is evaluated on a tiny fixture,
not presumed ideal for arbitrary source code or multilingual queries.

## Restricted local Git

The installed Git CLI is invoked with fixed argument lists only: status, branch, branches,
revision, log, commit metadata, changed-file comparison, diff and redacted remote metadata.
Revision arguments reject flags, traversal/range syntax, shell fragments and unsupported
expressions; HEAD, HEAD~N, simple branch names and hex commit IDs are supported.

For each read, a private disposable snapshot copies only bounded .git HEAD/index/refs/
objects/packed-refs/shallow metadata. Original Git config, hooks, includes, credentials,
attributes and filters are not executed. Alternate object locations/symlinks are rejected.
A generated configuration and minimal environment disable system/global config, pagers,
prompts, optional locks, replacement objects, lazy fetch and network protocols. Diff uses
`--no-ext-diff --no-textconv`; source text is a bounded authorized snapshot too. This
avoids trusting repo command settings or a live worktree path during Git execution.

Limits: 64 MB Git metadata, 20000 entries, 12 levels, 128 KB output and 10 s subprocess.
Git facts are labeled actual snapshot facts, never inferred task completion. Working status/
diff covers eligible current text paths, not every binary/ignored/deleted historical path.
It does not claim a complete `git status` equivalent. Linked worktree `.git` files, bare/
SHA-256/oversized/external-object repositories may fail closed; no destructive recovery.
Snapshots consume temporary disk for a defined security purpose and are removed afterwards.
No runtime commit/push/pull/checkout/reset/merge/rebase/source-write operation exists.

## Optional GitHub provider

No network request occurs for local-only usage. Set `MOSAIC_GITHUB_ENABLED=1` explicitly,
optionally `MOSAIC_GITHUB_TOKEN` in the existing **ignored local .env**, then request an
online endpoint. Use a fine-grained read-only credential limited to chosen repositories;
never put it in chat or project records. The token participates in the shared known-secret
filter and is never stored in SQLite/cache, prompts or diagnostics.

`GitHubProvider` implements the read-only provider protocol for fixed REST repository,
branches, commits, pulls, issues, labels and milestones collections. Only GET to
`https://api.github.com/repos/{validated-owner}/{repo}/...` is permitted. No repository-
supplied URL, redirect, proxy or Link URL is followed. Pagination chooses numeric pages
1–3 locally, ten records/page, bounded fields/strings and 1 MB response. Timeout is 10 s.
Cache freshness is five minutes; failures can return explicitly stale last data. 401,
403/429, network and redirect failures have safe categories; rate-limit backoff honors
Retry-After/reset headers with bounded waits and no automatic retry loop. Changing the
registered GitHub reference invalidates the cache. PR/issue bodies remain untrusted data.

No GitHub write actions, comments/review/check processing, automatic online context or MCP
connection. Chat adds GitHub issues only when `project_online:true` is explicitly requested
and the provider is configured; CLI `/github` is itself an explicit online request.
Live private/public GitHub network acceptance is optional and unverified here; mocks use
no real credentials. GitHub is hosting/API functionality; local Git works without it.

## Records and API

All routes below require existing bearer auth. Project IDs and stored source evidence are
isolated. Owner record writes are explicit; model output is never automatically saved or
marked verified/completed. Memory provenance is `owner_confirmed`, `repository_derived`
or `model_suggestion`; category/source/timestamps persist. Tasks use pending/in_progress/
blocked/completed/cancelled, priority 1–4, optional ISO deadline, dependency IDs, related
files/symbols and issue number. Dependencies must stay in project and be acyclic. Referenced
tasks cannot be deleted without removing dependencies. Milestones are owner records;
no invented completion percentages, autonomous execution or scheduled reminders.

- `GET/POST /projects`; create JSON `name`, canonical `root`, optional description/kind/
  github_repo/stack/goals/settings. GET lists registry metadata, including unavailable roots.
- `GET/PATCH/DELETE /projects/{id}`; PATCH metadata/status (`active|archived`), not root.
- `POST /projects/{id}/index` explicitly indexes/refreshes; `GET .../status`, `.../summary`.
- `POST .../search` JSON `query`, `mode`, optional exact `path` and qualified `symbol`.
- `GET .../symbols?name=Plant.irrigate&path=plants.py`; exact qualified matching.
- `GET .../relationships`; bounded syntactic dependency/containment summary.
- `GET .../git/{operation}?rev=HEAD&base=...`; operations listed above, no arbitrary CLI.
- `GET .../github/{resource}?page=1`; fixed read-only resources listed above.
- `GET/POST .../memories`, `.../tasks`, `.../milestones`; optional `status` listing filter.
- `PUT/DELETE .../{resource}/{record_id}`; PUT is a full typed record replacement.
- `/chat` and `/chat/stream`: `project_context:true`, `project_id`, optional `rag_mode`
  and explicitly `project_online:true`. Do not mix knowledge collection/document filters
  with project context; turn project context off to use ordinary Phase 7 controls.

Source modules: `app.projects` contracts/files/source/git/github/service/schema/tool,
`app.api.projects`, Phase 7 knowledge/model services and existing chat/CLI. SQLite schema
3 preserves prior personal/knowledge records. No new dependencies/models/environments.
Vectors remain float32 (3072 bytes at actual 768 dimensions) with text/cache/FTS overhead;
original working files/repos are never copied into permanent storage. Extracted source
chunks, signatures, docstrings and snapshots of owner/online records are private SQLite data.
SQLite remains unencrypted and deletion is not secure erasure. Single-owner bearer access
is not multi-user roles or identity-admin authority. Parser/Git snapshots are defense in
depth, not a complete OS sandbox or universal injection/secret-detection guarantee.

See [manual acceptance](PROJECTS_ACCEPTANCE.md), [Phase 8 learning guide](learning/phases/PHASE_08_PROJECT_INTELLIGENCE.md)
and [measured benchmark history](learning/BENCHMARK_HISTORY.md). Relevant primary references:
[Git execution flags](https://git-scm.com/docs/git),
[GitHub rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api),
[GitHub pagination](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api).
