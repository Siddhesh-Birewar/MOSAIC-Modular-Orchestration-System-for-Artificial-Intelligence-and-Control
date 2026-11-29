# Combined manual acceptance for Phase 10

Owner verification is pending. This checklist extends PRs #5–#8, starting with
[plugin acceptance](PLUGINS_ACCEPTANCE.md) and its linked voice, knowledge and project
checklists. Keep Stable playback as the default pending physical audio confirmation.
Use synthetic data only. The optional GitHub check should use a separate consenting
test repository. Keep the backend single-worker and use a disposable database.

From the repo root in terminal one, create a disposable directory and save its path
for a restart. Leaving the database under this directory preserves the fixture while
keeping it separate from your regular MOSAIC records.

```sh
mosaic_fixture_dir=$(mktemp -d)
mosaic_fixture_dir=$(cd "$mosaic_fixture_dir" && pwd -P)
mkdir "$mosaic_fixture_dir/project-a" "$mosaic_fixture_dir/project-b"
printf 'Fixture directory is %s\n' "$mosaic_fixture_dir"
export MOSAIC_DB_PATH="$mosaic_fixture_dir/acceptance.sqlite3"
export MOSAIC_ALLOWED_ROOTS="$mosaic_fixture_dir/project-a:$mosaic_fixture_dir/project-b"
export MOSAIC_AUTOMATION_ENABLED=1 MOSAIC_AUTOMATION_TIMEZONE=Asia/Kolkata MOSAIC_GITHUB_ENABLED=0
cd backend
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8001
```

In terminal two at the repo root, start the interactive CLI using your existing token.
The example uses port 8001 so a backend already running on 8000 need not be stopped.

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001
```

From a third terminal at the repo root, print fixture lines shortly before using them.

```sh
backend/.venv/bin/python scripts/automation_fixture.py once
backend/.venv/bin/python scripts/automation_fixture.py daily
backend/.venv/bin/python scripts/automation_fixture.py missed
backend/.venv/bin/python scripts/automation_fixture.py gate
backend/.venv/bin/python scripts/automation_fixture.py interval
PYTHONPATH=backend backend/.venv/bin/python scripts/benchmark_automation.py
```

Paste the generated `/automation create` line into the CLI, then use the returned ID
and revision where these commands show placeholders. Schedule fixtures with a time
use UTC and are due about 90 seconds after generation. Wait for the inbox and execution
record instead of relying on chat prose.

```text
/automation status
/automation templates
/automations
/automation info ID
/automation enable ID REV
/automation history ID
/notifications unread
/notification read NOTIFICATION_ID
/notification delete NOTIFICATION_ID
/automation disable ID REV
/automation enable ID NEW_REV
/automation run ID NEW_REV
/automation cancel RUN_ID
/automation approvals
/automation decide APPROVAL_ID no
/automation decide NEXT_APPROVAL_ID yes
/automation delete ID REV
```

Other CLI operations are `/automation preview JSON` and
`/automation update ID REV JSON`. To test authoring without accepting a guessed action,
use `/automation propose Remind me to revise every day at 8 PM` or send the sentence
as text or English voice. Inspect the returned definition, use `/automation confirm`,
and type `y` to create it disabled. Enabling remains separate. Test an unsupported
phrase and confirm the registry does not change. Repeat an identity question.

1. Create and enable the once and daily fixtures. Confirm the due time, local/UTC
   view, pick-up at the due time in an idle backend, one event per slot, and daily rollover.
   Check inbox read state survives a restart and remains separate from run history.
2. Enable `missed`, stop only the disposable backend with Ctrl+C, wait until after
   its UTC due time plus ten seconds, then restart with the same terminal command.
   Confirm one skipped run and one missed notification. Restart again to check
   deduplication. For the interval fixture try `"missed":"once"` and leave it stopped
   for several periods. Expect one coalesced catch-up. Try `skip` and expect no notice.
3. Use `/automation template battery 100` or `/automation template storage 1000000000000000`,
   then `/automation confirm` and enable. If the sensor reports a value under the
   threshold, verify an initial alert and no duplicate while it remains true. Use
   60-second polls via a definition edit if desired. The deterministic tests cover
   falling and rising battery values without requiring physical device changes.
4. Use the gate fixture. Run, reject and confirm the later inbox step did not run.
   Retry after five seconds, approve and check the notification. Run again, cancel
   while pending and verify the old approval fails. Disable while pending and check
   both grant revocation and stale revision rejection. Test expiry by letting the
   configured workflow or approval deadline pass.
5. For MCP, use the reviewed echo fixture from [plugin acceptance](PLUGINS_ACCEPTANCE.md).
   Register, enable, discover and grant the exact tool fingerprint. Enter
   `/automation create {"name":"Fixture MCP","trigger":{"kind":"manual"},"workflow":[{"kind":"plugin","id":"echo","tool":"TOOL_ID","arguments":{"text":"sample"}}],"permissions":["plugin:TOOL_ID"],"timeout_seconds":120}`
   after replacing both `TOOL_ID` values. Enable and run. Verify pending arguments
   and no child operation before approval. Reject once, then approve a fresh run.
   Revoke the plugin capability and confirm that the stored automation cannot run it.
6. Register each disposable root through `/project create DemoA ABSOLUTE_ROOT_A`
   and `/project create DemoB ABSOLUTE_ROOT_B`. Add different counts of synthetic
   tasks with `/project select ID` and `/task add TITLE`. Run
   `/automation template briefing PROJECT_A_ID`, confirm, enable and run it, then
   confirm the result contains only Project A's task count. Optionally initialize
   synthetic Git in each root and use `/automation template project PROJECT_A_ID`
   to verify the fixed authorized HEAD read. Stop the fixture backend when finished.
7. Start a second backend on another loopback port using the same disposable DB
   configuration. The second must fail before reaching the scheduler. Read history
   on the first and verify nothing runs twice. Stop the first and start the second
   again to check that the database lease was released.
   Observe idle CPU/RSS with Activity Monitor and use the disposable benchmark for
   measured timing. A killed or sleeping Mac cannot continuously execute workflows.

Also retain separate live voice, Apple Music and optional GitHub acceptance from
the earlier stack. Record aggregate outcomes only and keep all PRs draft until the
owner confirms the combined checks.
