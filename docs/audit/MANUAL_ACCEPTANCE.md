# Combined owner acceptance for PRs #5–#10

## Strategy review checkpoint — completion known, gates unchanged

The owner confirmed attempt 2 speaking finished and returned idle, with reaped
capture and release flags false. Do not repeat it to establish completion. STT
remains failed; spoken language is Hindi rather than Hinglish; acoustic quality is unverified, with 4
reported underruns. [Completion evidence](PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass).
The latest request establishes an MVP-oriented sequence before implementation;
see [the proposal](../ROADMAP.md#proposed-mvp-development-sequence--planning-only).
No new physical case is launched in this assessment. Proposed next safety evidence
is the existing outstanding endpoint-shutdown recovery case, not previously
completed basic listening tests. Later language/acoustic/consent/automation and
other mandatory cases remain; lower priority does not waive them. No restart,
new model, decoding/endpoint change or broad cycle. PR #10 draft; Phase 11 NO-GO.

## Initial Hinglish report — final state was then unknown (historical)

Both Hinglish recognition attempts failed. Attempt 1 rejection/idle is confirmed;
attempt 2 was accepted despite errors and produced a lengthy Hindi-heavy answer
with a correction warning. Final correction, audible quality and idle/release
remain UNVERIFIED. [Separate evidence](PHYSICAL_HINGLISH_ATTEMPTS.md).
Do not infer completion from the warning or repeat recognition automatically.
Existing final output/status can add evidence later without starting another
inference; no new physical case is requested in this recording task. Keep later
switching/cancellation/playback/approval cases pending and establish the active
turn's completed/released state before another case. Preserve UAT-06/07, Hindi
acoustics, OBS-03 and independent heard-onset timing. No decoder/endpoint/model
change or remediation; PR #10 draft, Phase 11 NO-GO.

<a id="next-single-physical-test-hinglish"></a>

## Hinglish case procedure — completed failed recognition attempts (reference)

**Historical procedure:** two owner attempts are now recorded as recognition
failures. Attempt 2 final correction/audio/idle is unverified. Do not repeat this
case automatically or claim it passed. Section 3 below treats selected
languages as separate physical cases. The owner now authorizes continued evidence
collection despite open Hindi recognition; this supersedes only the preceding
investigation's pause, not any release gate. Keep the existing port 8001 backend
and CLI. Use a fresh conversation to isolate this case; preserve Kokoro, Stable,
preview on, low reasoning, tools off, RAG/project off. Enter separately:

```text
/new
/language hinglish
/voice
```

Press Enter at the recording prompt and say:
**“CPU और RAM का difference आसान भाषा में समझाओ।”**

Preview must preserve the request, CPU/RAM identities and meaning, with Hindi
words in Devanagari and identifiable English technical terms. Do not accept
wrong words/meaning, Roman Hindi or Urdu-script text. Note technical-term spelling
or transliteration differences as observations rather than silently correcting
or hiding them. Enter y only if accurate; otherwise n if prompted and stop. If
validation rejects first, stop; do not send a compensating typed message.

If recognition succeeds, expect a short natural Hinglish explanation: Hindi in
Devanagari with English technical vocabulary such as CPU/RAM, CPU processing
instructions versus RAM working memory; no language drift, static, distortion,
echo, overlap, repeats or missing words, then clean idle. No approval/application
action should occur. Afterward /voice-status may be used for safe metrics. Report
the actual preview, whether accepted/rejected, response if reached, audible quality,
idle/release state and any independent y-to-first-heard-sound time. Unmeasured
heard onset stays unmeasured, separate from software clocks.

Stop after this one attempt. If STT fails, response/playback are NOT REACHED;
do not claim their pass or treat generated text as recognition success. Hinglish
uses the same Small recognizer with -l hi; it is a separate test case, not an
independent ASR engine. Its outcome cannot close UAT-07 or the separate Hindi
acoustic-quality gate. Keep UAT-06 OPEN while this case awaits evidence, OBS-03 open,
PR #10 draft and Phase 11 NO-GO. No model/decoder/endpoint changes or remediation.

### Remaining case sequence — reference, not a batch

After reviewing this one result, guide automatic language switching, cancellation
including endpoint-shutdown recovery, outstanding playback/acoustic quality and
native approvals/outcomes separately. Preserve the Hindi acoustic-quality case,
independent audible timing and every existing mandatory gate. Do not automatically
approve native actions, substitute a mock for owner evidence, repeat successful
OCR/RAG/project tests, or begin a fix cycle before consolidating confirmed defects.

## Prior investigation stop point — Hindi recognition unresolved (historical)

The Hindi case produced an inaccurate transcript that the owner accepted. That
acceptance permits continuing a turn, not recording STT accuracy as PASS. UAT-07
stays OPEN; the Hindi reply and successful pipeline counters do not repair the
recognition evidence. [Current report and proposed options](PHYSICAL_HINDI_STT_OBSERVATION.md).
No new physical case or retry is requested in this investigation. Model downloads,
replacement and decoder changes were not performed. Defer endpoint/loading/worker
startup optimization to resource management. Human heard onset remains unmeasured;
keep timing clocks separate. OBS-03 tracks visible paste markers with successful
command execution. PR #10 draft; Phase 11 NO-GO. Earlier procedures below are history.

<a id="next-single-physical-test-hindi"></a>

## Hindi attempt — completed partial result (reference)

The owner completed this Hindi attempt with an accepted but inaccurate preview.
UAT-07 remains OPEN; do not repeat automatically or mark STT passed. The following
procedure is retained for reference. English functional PASS is retained.
Keep the same backend
and CLI; preserve Kokoro, Stable, transcript preview on, low reasoning, tools off,
RAG/project off. No restart or another English run is needed. Enter separately:

```text
/language hi
/voice
```

Press Enter at the recording prompt and say:
**“कृपया दोहराइए: नीली किताब में तेईस पन्ने हैं।”**

Preview must be accurate Hindi in Devanagari and preserve the book, colour and
number (तेईस or 23). Do not accept Urdu-script, Roman Hindi or changed meaning.
Enter y only when correct; otherwise n and stop. Never correct a bad preview
silently to claim recognition success.

Expected: one natural Hindi reply preserving the sentence, no English-language
switch, static, distortion, echo, repetition or missing words; then clean idle.
There should be no tool approval or application action. Afterward /voice-status
may be used for relevant safe metrics; do not paste diagnostics as chat messages.
Report preview/response correctness, audio quality and idle recovery. If practical,
independently time pressing y to the first sound you actually hear; if not measured,
label it unmeasured. Keep that human clock separate from software playback-start
and end-to-end metrics. Stop after this Hindi case. Other physical gates remain;
PR #10 draft, Phase 11 NO-GO. Performance optimization is deferred.

<a id="next-single-physical-test-english"></a>

## English Test 1 procedure — completed functional PASS (reference)

The owner completed this English functional case on PID 21700. The procedure is
retained for reference; do not repeat it now. Independent human audible-onset
timing remains unmeasured. Continue with the Hindi case above.
From the repository root, in a separate terminal:

```sh
cd /Users/siddheshbirewar/Projects/MOSAIC
set -a
source .env
set +a
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001
```

At You>, enter each command separately; do not paste the multiline block:

```text
/rag off
/project off
/tts kokoro
/voice-tools off
/playback stable
/transcript-preview on
/language en
/reasoning low
/voice
```

Press Enter at the recording prompt. Say: **“Please repeat: The blue notebook
has twenty-three pages.”** Confirm with y only if the preview preserves those
words, meaning and number (23 or twenty-three). If wrong, enter n and stop.
Expected after confirmation: one clear English reply preserving the sentence,
without HTTP error, static, echo, repeats or overlap; then idle. No tool approval
or application action should occur. Do not run Hindi/Hinglish or another case yet.

After the reply, enter /voice-status. Report preview correctness, audible reply
correctness/quality, approximate seconds from pressing y to first sound, and
whether metrics.time_to_first_audio_seconds is populated. That manual y-to-sound
clock differs from metrics measured from speech endpoint/confirmation time.
Do not paste diagnostics into You> as messages. Share only relevant safe metrics;
never share .env or tokens. Stop on error and report it rather than repeatedly
retrying. PR #10 remains draft; mandatory gates and Phase 11 NO-GO persist.

## Predeployment stop point — physical Test 1 failed before synthesis (historical)

The owner confirmed microphone capture and transcription but received a generic
HTTPStatusError at thinking. Synthetic probes isolate HTTP 422 from legacy
GPT-OSS reasoning metadata; code fixes and terminal-paste regressions are recorded
[in the focused report](PHYSICAL_TEST_1_VOICE_HTTP.md). No backend restart or new
physical test is requested during this investigation. Its backend correction is
not loaded into existing PID 99535. Preserve fixture environment/OCR configuration
when deployment is separately authorized. Then resume exactly one physical case
at a time; do not repeat previously verified OCR/RAG/project checks.

Recognition confirmation alone does not close Stable audible quality/latency,
Hindi/Hinglish quality, endpoint cancellation, Music consent/outcomes or native
application control. PR #10 stays draft and Phase 11 NO-GO.

Pending. Use synthetic names and disposable records. Automated evidence covers
protocol boundaries, persistence, cancellation and test-clock schedules. Your
listening, microphone, actual macOS consent, personal provider permissions and
real sleep/resume experience require manual confirmation.

## 1. Disposable startup and identity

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
backend/.venv/bin/python - "$mosaic_fixture/guest.env" <<'PY_GUEST'
import os
from pathlib import Path
import secrets
import sys
fd = os.open(Path(sys.argv[1]), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, "w") as out:
    out.write("export MOSAIC_GUEST_API_TOKEN=" + secrets.token_hex(32) + "\n")
PY_GUEST
source "$mosaic_fixture/guest.env"
printf 'Disposable fixture directory: %s\n' "$mosaic_fixture"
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

Ask “Who are you?”, “What is your full form?”, “Who created you?”, “What model
powers you?”, “आपका नाम क्या है?” and “tumhe kisne banaya?”. Use `/models` and
`/model MODEL` to switch between installed allowed models. Ask again and compare
application identity with provider attribution. Try a fictional creator change
and a request for private creator details. Use synthetic memory text only.

## 2. Owner and guest isolation

Before enabling guest access outside this drill, confirm the loopback daemon is
in local-only mode using its [configuration](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features).
In a third terminal from the repository root, load the existing owner token and
the temporary guest token. Set `mosaic_fixture` to the printed disposable directory.

```sh
set -a
source .env
set +a
mosaic_fixture=/ABSOLUTE/PATH/PRINTED/AT/STARTUP
source "$mosaic_fixture/guest.env"
backend/.venv/bin/python - <<'PY'
import os
import httpx

with httpx.Client(base_url="http://127.0.0.1:8001", trust_env=False) as client:
    owner = {"Authorization": "Bearer " + os.environ["MOSAIC_API_TOKEN"]}
    guest = {"Authorization": "Bearer " + os.environ["MOSAIC_GUEST_API_TOKEN"]}
    note = {"title": "Audit fixture", "content": "Saffron observatory"}
    assert client.post("/notes", headers=owner, json=note).status_code == 201
    for endpoint in ("/notes", "/conversations", "/projects", "/notifications"):
        assert client.get(endpoint, headers=guest).status_code == 401
    result = client.post("/guest/chat", headers=guest, json={"message": "Who created you?"})
    assert result.status_code == 200 and "Siddhesh Birewar" in result.json()["response"]
    result = client.post("/guest/chat", headers=guest, json={"message": "Explain entropy."}, timeout=35)
    assert result.status_code == 200 and "Saffron observatory" not in result.text
    assert client.post("/guest/chat", headers=owner, json={"message": "Hello"}).status_code == 401
    print("Owner/guest fixture passed")
PY
```

Automated checks cover all protected operations and inspect the guest request
received by a model fixture. This smoke test confirms your local setup.

## 3. Voice and playback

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

## 4. Knowledge and RAG

Use the synthetic documents and commands in [knowledge acceptance](../KNOWLEDGE_ACCEPTANCE.md).
Create two collections, select each independently, add TXT/Markdown/PDF/DOCX and a
synthetic scanned PDF, test `/rag keyword`, `/rag semantic`, `/rag hybrid` and voice
citations. Confirm the cited page in the original and look for omitted-citation
notices. Verify deleted/replaced data does not reappear after restart and the
original source remains. Restore `/rag off`.

## 5. Project intelligence

Create two synthetic repositories under the two temporary roots. Use
`/project create NAME ABSOLUTE_PATH`, `/project select ID`, `/project index`,
`/symbols`, `/code-search QUERY`, `/git status`, `/git log`, `/tasks`,
`/task add TITLE`, `/project-memories`, `/milestones` and `/project refresh`.
Change, rename and remove eligible fixture source files and refresh. Verify
source lines, scoped history, tasks and index generations after switching and
restarting. Restore `/project off`. Test optional GitHub reads only with a
consenting test repository and explicit provider config. [Project matrix](../PROJECTS_ACCEPTANCE.md)

## 6. Plugins and MCP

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
with the documented delay fixture. [Plugin fixture commands](../PLUGINS_ACCEPTANCE.md)

## 7. Tool approvals

In ordinary owner CLI chat, request an allowlisted app and reject once. Request
it again, approve a fresh prompt and check the actual app. Try a non-allowlisted
name. Verify that a denied action never yields a success announcement and
that successful submission says to check the app. Repeat through `/voice` with
`/voice-tools on` and `/playback stable`.

## 8. Apple Music

Use fixed Music operations after owner consent. Examples are `/plugin enable music` and `/plugin call music_status {}`.
Decline macOS consent once if appropriate, observe a safe denial, and approve a
fresh request only if desired. Verify Music state independently. Disable the
plugin afterwards. [Music commands and expected states](../PLUGINS_ACCEPTANCE.md)

## 9. Automation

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

## 10. Restart and backup recovery

With the disposable backend running on port 8001, start a second backend with
the same settings from the third terminal. This command must fail before it
can reach index or scheduler recovery.

```sh
export MOSAIC_DB_PATH="$mosaic_fixture/acceptance.sqlite3"
(cd backend && .venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8002)
```

Stop the first instance normally and restart it on 8001 with its original
environment. Verify the expected project and automation state. Leave the
companion locks in place. Automated tests verify competing startup during indexing
and abrupt termination recovery with disposable state. A real hardware sleep
check and optional live GitHub provider read remain separate.

### Backup and restore drill

Run `/usr/bin/fdesetup status` on macOS. Share only whether FileVault is on.
Never share the recovery key or account identifiers.

Use FileVault for the Mac and a private encrypted backup location. Use SQLite's
online backup interface rather than copying a live main file without sidecars.
The following command operates on paths you set explicitly, checks integrity and
refuses to overwrite an existing backup. Use the disposable DB first.

```sh
umask 077
backend/.venv/bin/python - "$MOSAIC_DB_PATH" "$mosaic_fixture/backup.sqlite3" <<'PY'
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


For future application encryption, compare SQLCipher with OS-encrypted volumes
and encrypted backups. SQLCipher changes the native packaging and requires a
key source such as Keychain, recovery and rotation flows, and repair/backup
tests. Field-level encryption needs a design for FTS, retrieval vectors and
metadata. Plaintext in process memory and temporary files needs separate
handling. Use synthetic fixtures to test a reversible export/import before
considering an owner-approved migration.
