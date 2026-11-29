# Combined acceptance: PR #5, Phase 7 and Phase 8 — pending

This extends [KNOWLEDGE_ACCEPTANCE.md](KNOWLEDGE_ACCEPTANCE.md) and
[VOICE_PLAYBACK.md](VOICE_PLAYBACK.md); preserve every outstanding item there. No owner
confirmation has been inferred from tests. Use synthetic files, not private repositories.

From repository root create a disposable repository (the script refuses existing output):

```sh
P8_PARENT=$(mktemp -d /private/tmp/mosaic-project-demo.XXXXXX)
P8_ROOT="$P8_PARENT/repo"
backend/.venv/bin/python scripts/benchmark_projects.py --create-demo "$P8_ROOT"
```

The fixture contains Python classes/functions/imports, Markdown and two synthetic commits.
Fixture creation deliberately uses Git writes with disabled hooks; the application's Git
adapter is read-only and cannot perform those operations.

Stop only the existing project backend normally. In that terminal, start this branch:

```sh
cd backend
MOSAIC_ALLOWED_ROOTS="$P8_ROOT" .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

Use the same database and ignored env file for restart testing. This session-only narrow
root override does not edit .env or grant the home/repository directory. To run the Phase 7
fixture too, explicitly configure both narrow canonical roots separated by `:`. Never use
the home directory as a shortcut. Canonical `/private/tmp` spelling matters on macOS.

In another terminal, from repository root:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

Use actual printed canonical paths/returned IDs; CLI does not expand shell variables:

```text
/projects
/project create "Synthetic greenhouse" "/printed/canonical/repo"
/projects
/project select PROJECT_ID
/project status
/project index
/symbols Plant.irrigate
/rag keyword
/code-search soil moisture
/rag semantic
/code-search How are repeated audio identifiers detected?
/rag hybrid
/git branch
/git status
/git log
/git commit HEAD
/git diff
/git changed
/task add Document irrigation API
/tasks
/task update TASK_ID {"status":"in_progress","priority":1}
/project-memory add {"text":"Keep storage separate from source analysis","category":"architecture","provenance":"owner_confirmed"}
/project-memories
/milestone add First source review
/milestones
Explain how Plant.irrigate decides when to water soil.
Summarize the Git history and current tasks.
/project refresh
/project off
Who created you?
```

Other explicit operations: `/project update JSON`, `/project archive`, `/project remove`,
`/task delete ID`, `/project-memory update ID JSON`, `/project-memory delete ID`,
`/milestone update ID JSON`, `/milestone delete ID`. Records use JSON for rich API fields;
the CLI merges updates with the existing typed record before PUT. Selection is session-local.

## Project checks

- [ ] Registration/list/update/archive/removal persist; originals and `.git` remain after
  registration removal. Re-register only with explicit authorization; never weaken roots.
- [ ] Index fixture and inspect exact symbols, signatures/import relationships and actual
  file/line citations against source. No complete call-graph/non-Python parser claim.
- [ ] Create/select a second synthetic project: no first-project retrieval, memory or tasks
  appear. `/project off` excludes project turns from ordinary prompt history. Existing
  `/collection`/`/rag` selections work again when project mode is off.
- [ ] Refresh unchanged files: zero new embeddings. Edit a disposable function using your
  editor, confirm stale status, refresh, inspect new ranges. Rename/delete a disposable
  source, refresh and verify old path/chunks disappear. Failed refresh preserves old index
  and reports its stale/interrupted state; it must not invent a successful update.
- [ ] Source containing side-effect code is only parsed, never executed. Symlinks, .env,
  model/database/env/dependency/cache/build artifacts and ignored paths stay excluded.
- [ ] Git branch/log/commit/status/diff facts match the **eligible text snapshot scope**.
  Compare with local Git manually, accounting for excluded files. Rev injection/write
  operations are denied; no hooks, builds, network fetch or scripts execute.
- [ ] Tasks support explicit states/deadlines/relations; dependency cycles and other-project
  dependency IDs are rejected. No automatic completion from a commit or model answer.
- [ ] Project memories preserve source/provenance and cannot modify MOSAIC identity.
  Milestones remain owner records, without invented completion percentages.
- [ ] Stop/restart with the same env/database: projects, symbols, tasks/memories/milestones
  persist. Revoked/replaced roots deny cached code retrieval; removing registration still
  leaves original files intact. Personal notes and Phase 7 document knowledge remain.

## Optional GitHub check

Local features need no GitHub credentials. If desired, configure a least-privilege read-only
token only in ignored .env and enable `MOSAIC_GITHUB_ENABLED=1`, restart, then explicitly
set a repository via `/project update {"github_repo":"OWNER/REPO"}`. Never paste tokens
into chat. `/github status`, `/github branches`, `/github commits`, `/github pulls`,
`/github issues`, `/github labels`, `/github milestones` request read-only information.
Numeric API pages 1–3 are available; cache may be fresh or explicitly stale. Validate
offline/auth/rate-limit reporting as applicable. This live-network check is optional and
was not claimed by mocked tests. No GitHub writes/MCP integration is present.

## Preserve accumulated voice/security checks

- [ ] Repeat Phase 7 document/PDF citation/restart checks and all PR #5 identity/public-
  profile/model-switch/mutation/private-info checks from the earlier checklist.
- [ ] Project-aware text and voice in English/Hindi/Hinglish/auto return correct scoped
  evidence and do not read long citation identifiers aloud.
- [ ] With `/voice-tools off`, compare Stable/Fast/Balanced using `/playback`, natural
  pauses, short/long replies, Ctrl+C/recovery and `/voice-status` metrics. Listen for
  static, echo, repeated/missing/out-of-order speech. Physical onset remains separate.
- [ ] Restore `/project off`, `/rag off`, `/voice-tools on`, `/playback stable`; separately
  test battery/RAM, a freshly approved launch, rejection and non-allowlisted denial. Project
  and RAG turns must not execute actions even when the voice-tools setting is on.
- [ ] Report actual results for all three PRs. Keep them draft/unmerged, Stable default,
  and v0.6.0/50% unchanged until required owner acceptance. Do not create milestone tags yet.

Automated reproduction (from root; no model download or personal repository):

```sh
backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q
backend/.venv/bin/python -m compileall -q backend/app scripts
git diff --check
backend/.venv/bin/python scripts/benchmark_projects.py
backend/.venv/bin/python scripts/benchmark_projects.py --real --answer
MOSAIC_TEST_NEURAL=1 MOSAIC_TEST_RAG=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml -m integration -q
```

The default benchmark simulates models; `--real` uses installed Nomic/GPT-OSS. Neither
opens a microphone/speaker or real GitHub. The explicit integration tests also use only
existing assets; run model probes sequentially with the project backend idle/free to avoid
worker-lease/resource contention. Keep only aggregate results, never credentials/source audio.


### Phase 8 verification snapshot

Complete ordinary suite: **360 passed, two opt-in integrations skipped**, one pre-existing
Starlette/httpx deprecation warning. Both explicit existing-model integrations passed
in one selected run (2 passed, 357 deselected at that run). Compilation, neural-worker
compile, dependency consistency and git diff --check passed. Scan of 127 tracked/
prospective files found no known configured credential/token-pattern or sensitive-artifact
matches; actual .env is ignored. Local doc links, named source symbols, 20 guide subjects
and synthetic demo/no-overwrite behavior verified. No live GitHub/physical/manual owner
acceptance is inferred. Git snapshots/provider filters are bounded defense in depth.

Continue with [Phase 9 plugin and MCP acceptance](PLUGINS_ACCEPTANCE.md) after completing these checks.
