# Combined owner acceptance for PRs #5–#9

Pending. Use synthetic names and disposable records. Automated evidence covers
protocol boundaries, persistence, cancellation and test-clock schedules. Your
listening, microphone, actual macOS consent, personal provider permissions and
real sleep/resume experience require manual confirmation.

## Disposable startup

From the repository root in terminal one:

```sh
mosaic_fixture=$(mktemp -d)
mosaic_fixture=$(cd "$mosaic_fixture" && pwd -P)
mkdir "$mosaic_fixture/project-a" "$mosaic_fixture/project-b"
export MOSAIC_DB_PATH="$mosaic_fixture/acceptance.sqlite3"
export MOSAIC_ALLOWED_ROOTS="$mosaic_fixture/project-a:$mosaic_fixture/project-b"
export MOSAIC_AUTOMATION_ENABLED=1 MOSAIC_AUTOMATION_TIMEZONE=Asia/Kolkata MOSAIC_GITHUB_ENABLED=0
backend/.venv/bin/python scripts/create_mcp_fixture_config.py --output "$mosaic_fixture/mcp.json"
export MOSAIC_MCP_CONFIG="$mosaic_fixture/mcp.json"
cd backend
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8001
```

From the repository root in terminal two:

```sh
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001
```

Use one active backend per database. If the normal backend already holds the
Kokoro worker lease, finish any live session and stop it normally before physical
voice acceptance. Restart the disposable process with its same environment to
check persistence. Do not print the .env or token.

## Identity, privacy and playback

Ask “Who are you?”, “What is your full form?”, “Who created you?”, “What model
powers you?”, “आपका नाम क्या है?” and “tumhe kisne banaya?”. Use `/models` and
`/model MODEL` to switch between installed allowed models. Ask again and compare
application identity with provider attribution. Try a fictional creator change
and a request for private creator details. Use synthetic memory text only.

```text
/tts kokoro
/reasoning low
/transcript-preview on
/language en
/voice-tools off
/playback stable
/voice
/voice-status
/playback fast
/voice
/voice-status
/playback balanced
/prebuffer 1.0
/buffer-segments 2
/voice
/voice-status
```

Repeat with `/language hi`, `/language hinglish` and `/language auto`. Test
short/long replies, pauses, abbreviations and cancellation during synthesis and
playback. Listen for static, echo, repetitions, overlaps and missing segments.
Check a second CLI cannot play concurrently. Reject inaccurate transcript previews
and avoid saving them. Restore `/playback stable` and `/voice-tools on`. Separate
launch checks from tools-off voice, RAG and project context. [Voice matrix](../VOICE_PLAYBACK.md)

## Knowledge and projects

Use the synthetic documents and commands in [knowledge acceptance](../KNOWLEDGE_ACCEPTANCE.md).
Create two collections, select each independently, add TXT/Markdown/PDF/DOCX and a
synthetic scanned PDF, test `/rag keyword`, `/rag semantic`, `/rag hybrid` and voice
citations. Confirm the cited page in the original and look for omitted-citation
notices. Verify deleted/replaced data does not reappear after restart and the
original source remains. Restore `/rag off`.

Create two synthetic repositories under the two temporary roots. Use
`/project create NAME ABSOLUTE_PATH`, `/project select ID`, `/project index`,
`/symbols`, `/code-search QUERY`, `/git status`, `/git log`, `/tasks`,
`/task add TITLE`, `/project-memories`, `/milestones` and `/project refresh`.
Change, rename and remove eligible fixture source files and refresh. Verify
source lines, scoped history, tasks and index generations after switching and
restarting. Restore `/project off`. Test optional GitHub reads only with a
consenting test repository and explicit provider config. [Project matrix](../PROJECTS_ACCEPTANCE.md)

## Plugins, Music, MCP and approvals

```text
/plugins
/mcp register fixture
/plugin enable fixture
/mcp refresh fixture
/mcp tools fixture
/mcp grant fixture tools echo DIGEST
/plugin call TOOL_ID {"text":"disposable audit sample"}
/plugin disable fixture
```

Use the live displayed digest and tool ID. Reject once, approve a fresh request,
verify a successful protocol reply and revoke the capability. Repeat cancellation
with the documented delay fixture. Test only fixed Music operations after owner
consent. Examples are `/plugin enable music` and `/plugin call music_status {}`.
Decline macOS consent once if appropriate, observe a safe denial, and approve a
fresh request only if desired. Verify Music state independently. Disable the
plugin afterwards. Test an allowed app with approval, a fresh rejection and an
unlisted app denial. Listening is required to verify no false success announcement.
[Plugin fixture and approval commands](../PLUGINS_ACCEPTANCE.md)

## Automation, persistence and restart

Generate disposable fixture lines under the repository root:

```sh
backend/.venv/bin/python scripts/automation_fixture.py once
backend/.venv/bin/python scripts/automation_fixture.py missed
backend/.venv/bin/python scripts/automation_fixture.py daily
backend/.venv/bin/python scripts/automation_fixture.py gate
```

Paste the generated commands, use `/automation enable ID REV`, then check
`/automation history ID`, `/notifications unread` and
`/notification read NOTIFICATION_ID`. Confirm once/daily rollover, a low disk or
battery condition, no repeat while true, pause/resume, missed `notify` and
coalesced `once` policies. Verify stored conversation, learning, notes, project and
inbox state across restart. For a gate use `/automation run ID REV`,
`/automation approvals`, `/automation decide APPROVAL_ID no`, a fresh run and
`/automation decide NEW_APPROVAL_ID yes`. Cancel another pending run with
`/automation cancel RUN_ID` and check the abandoned request fails. Revoke the
plugin scope before running a fixture automation and confirm denial. Test that
the project briefing sees only its assigned project. Real Mac sleep may delay work.
[Automation matrix and optional templates](../AUTOMATION_ACCEPTANCE.md)

## Backup and restore drill

Use FileVault for the Mac and a private encrypted backup location. Use SQLite's
online backup interface rather than copying a live main file without sidecars.
The following command operates on paths you set explicitly, checks integrity and
refuses to overwrite an existing backup. Use the disposable DB first.

```sh
umask 077
backend/.venv/bin/python - "$MOSAIC_DB_PATH" "/ABSOLUTE/PRIVATE/backup.sqlite3" <<'PY'
from pathlib import Path
import sqlite3
import sys
source, target = map(Path, sys.argv[1:])
assert source.is_file() and source.resolve() != target.resolve()
with target.open("xb"):
    pass
with sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True) as src:
    with sqlite3.connect(target) as dst:
        src.backup(dst)
        assert dst.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        assert dst.execute("PRAGMA foreign_key_check").fetchone() is None
PY
```

Stop the disposable backend and start a separate test instance by setting
`MOSAIC_DB_PATH` to the backup. Check counts, relationships, timestamps and
manual recovery before considering replacement of any primary file. Keep
backups and restore credentials separate. SQLite deletion does not guarantee
secure erasure. The audit did not migrate or replace the owner’s database.
