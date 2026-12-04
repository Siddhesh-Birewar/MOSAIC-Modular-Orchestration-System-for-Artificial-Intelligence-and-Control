# Combined manual acceptance through Phase 9

All owner checks are pending. Keep the existing
[Phase 8 checklist](PROJECTS_ACCEPTANCE.md),
[Phase 7 checklist](KNOWLEDGE_ACCEPTANCE.md) and
[voice and identity checklist](VOICE_PLAYBACK.md). The plugin fixture uses disposable
data and touches no external service.

From the repository root, create the ignored fixture config. The command refuses
to overwrite an existing file. Choose a new ignored path if one already exists.

```sh
backend/.venv/bin/python scripts/create_mcp_fixture_config.py --output .mosaic-mcp.local.json
cd backend
MOSAIC_MCP_CONFIG=../.mosaic-mcp.local.json .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

Stop the previous project backend normally before starting this branch. Use the
same persistent database for restart verification. The command supplies the fixture
config for this process. From repository root in a second terminal:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8000
```

```text
/plugins
/mcp servers
/mcp register fixture
/plugin enable fixture
/mcp refresh fixture
/mcp tools fixture
/mcp status fixture
/plugin permissions fixture
/mcp grant fixture tools echo DISCOVERED_DIGEST model
/plugin call DISCOVERED_ECHO_TOOL_ID {"text":"disposable sample"}
/mcp grant fixture resources fixture://note DISCOVERED_RESOURCE_DIGEST
/plugin call DISCOVERED_RESOURCE_TOOL_ID {}
/plugin call system_memory {}
```

Use the actual digest and namespaced tool ID shown for each capability. Granting
model visibility is optional. Confirm one typed approval with `y`, reject another
with `n`, then retry with changed arguments and verify that a prior approval cannot
be reused. Revoke with
`/mcp grant fixture tools echo DISCOVERED_DIGEST revoke`. Confirm calls fail when
disabled or unreviewed. Re-enable and inspect permissions explicitly.

- [ ] Check discovery does not grant permission. Review schemas, risk and credentials
  availability before granting. Try invalid JSON arguments and unknown tools.
- [ ] Verify the three native compatibility groups and existing project/GitHub settings.
  A scoped file read and application approval should behave as before.
- [ ] Grant the disposable `delay` capability for a cancellation trial. Invoke it
  and approve in one CLI. From another CLI run `/mcp cancel fixture` or
  `/plugin disable fixture`. Recovery and health should report no active operation.
  Check the timeout path independently. No process persists between completed calls.
- [ ] Restart the backend and check registration, grants and enablement. A changed,
  reviewed local config requires restarting and registering again. No operation resumes.
- [ ] With a model-visible echo grant ask for a disposable echo in text and then voice.
  Type approvals at the CLI. Verify rejection, cancellation and completed orchestration
  before tool-result speech. Check normal RAG/project turns never expose plugin tools.
- [ ] Optional Music. If you choose to test it, run `/plugin enable music` and
  `/plugin call music_status {}`. Inspect actual macOS Automation consent and player
  state. Test `music_play_pause`, `music_next` and `music_previous` only with a
  disposable playback session. Approve each request separately. The account and library
  remain outside this adapter. Run `/plugin disable music` when finished.
  Phase 10.9 adds explicit `music_play`/`music_pause`; test voice resume/pause
  with fresh approvals and physical confirmation. The toggle remains direct-only.
  Confirm rejection leaves playback unchanged. See the current
  [owner checklist](audit/OWNER_FINAL_CHECKLIST.md).
- [ ] Finish the accumulated manual checks for all four drafts before merging or tagging.

Additional inspection commands include `/plugin info ID`, `/plugin health ID`,
`/plugin disable ID` and `/mcp refresh ID`. All capabilities and exact request
shapes are in [the plugin specification](PLUGIN_SPEC.md).

```sh
backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q
backend/.venv/bin/python scripts/benchmark_plugins.py
MOSAIC_TEST_NEURAL=1 MOSAIC_TEST_RAG=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml -m integration -q
```

The integration tests use existing assets. The synthetic plugin benchmark measures
a disposable server and built-in RAM only. It opens no personal application.
