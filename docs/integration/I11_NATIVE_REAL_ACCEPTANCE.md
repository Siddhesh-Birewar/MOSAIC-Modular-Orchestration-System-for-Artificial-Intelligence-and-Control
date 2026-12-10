# I11 real native acceptance — owner-controlled debug mode

## Spoken-note owner check — pending rebuilt native launch

The owner reported that the orb's Listen button works, while Arm Hey MOSAIC does not; Arm is hidden in the next build and wake work is postponed. The previous approved app has been closed and the branch rebuilt. Request fresh approval under `AGENTS.md` before launching `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data`. With synthetic text only, tap Listen and ask MOSAIC to “Make short notes about a three-step test plan.” Verify an actual saved status in the orb, open Notes using View Notes, and confirm a new Voice note is listed. If the orb says not saved, verify the answer remains in Chat and use the existing reviewed Save to Notes action. Do not infer success from an assistant sentence alone. No wake, microphone, inference or playback request is initiated by the coding agent. A separate restart requires separate approval.

## Superseded combined Notes and wake procedure — historical record

The wake steps below describe the earlier owner check and must not be used for the current build. The owner deferred wake work and Arm is hidden. Use the spoken-note owner check above for current verification.

From the permanent native worktree, after a verified Next and Rust build, launch only after a fresh owner approval: `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data`. This explicit personal profile uses a new owner-held database and does not import disposable records. Use only a short synthetic phrase, never an existing private note, for the first check. In the orb, Arm Hey MOSAIC once and say “Hey MOSAIC, available memory”; wait after speech and record the furthest visible audio stage or exact safe error. Disarm cancels. For the Notes path, use a synthetic Chat answer, select Save to Notes, review and save, then open Notes and verify the exact title/content. In Notes, Dictate a Note for a bounded short sample first, Stop and review, then save; only after that works, repeat for a 4–5 minute owner-controlled sample. Close and relaunch the same explicit personal profile (requires separate fresh launch approval) to verify persistence. Stop on permission failure, memory pressure/resource deferral, missing audio samples, or cancellation. Do not run real inference or audible playback independently; the owner must trigger physical actions. Existing deleted disposable records cannot be imported from an absent temporary directory.

## Superseded Hey MOSAIC physical owner check — deferred by owner

The procedure below is historical evidence only. Do not ask the owner to arm Hey MOSAIC during the current Notes acceptance.

The first owner-approved check showed the armed UI and macOS microphone indicator, but no result; the panel stayed “Microphone armed” and never reached “Checking.” After the source follow-up, a fresh launch should distinguish “Microphone samples arriving,” “Speech detected,” “Checking,” or a `wake_audio_inactive` error. This first observation did not establish successful recognition or audio playback.

The second owner-approved check also produced no command result: the owner spoke after arming, then manually disarmed; an error appeared, but the floating orb displayed only a generic category. The orb now exposes the same safe wake stages and error category as Voice settings. In the next check, leave it armed after speaking and pause; **Disarm Hey MOSAIC cancels** the pending capture and will not submit it. Record the furthest stage and exact safe error wording. Do not mark wake accepted until a real command result appears.

The implementation is off by default. A fresh native application launch needs owner approval under `AGENTS.md`; the coding agent did not activate a microphone or run inference. After the owner launches the existing disposable `--desktop --voice` mode and unlocks private Chat, open Voice settings or the floating orb and select **Arm Hey MOSAIC** once. Confirm the visible armed state and macOS microphone permission, then say “Hey MOSAIC, available memory.” Check that the local transcription leads to an actual deterministic system result without requiring Qwen admission. Next say “Hey MOSAIC,” pause, and give a short command; verify that the same wake stream hears the follow-up. Confirm that ordinary speech without the phrase triggers no Chat/tool call, Stop Hey MOSAIC releases the microphone, hiding/minimizing the WebView stops wake capture, and a completed or deferred response returns coherently to standby. A spoken Bella answer needs a separate audible check; output may defer under resource protection. Stop on permission denial, abnormal memory pressure, resource admission denial or cancellation. Do not use private note content in this check.

This is short-command wake activation, not continuous 4–5 minute dictation or voice-to-note capture. The latter remains open under F29.

## Resource and rendering comparison — future owner session

The prior owner-approved session ended at its stopping condition: warning pressure and a 4.99 GiB minimum against the unchanged 7.50 GiB cold Qwen gate. A new native application launch requires fresh owner approval under `AGENTS.md`; this section prepares the exact comparison without activating the app or devices.

1. With the disposable native app visible, compare **Balanced** and **Efficiency** graphics at the same window size and display scale. Use `backend/.venv/bin/python scripts/native/resource_sample.py --seconds 4` for each idle condition. Record FPS/frame timing only if reviewed native instrumentation is available; the existing sampler does not measure frames. Inspect the silver halo, pink face, mask and animation after switching back. Do not sum RSS, Ollama residency and unified-memory changes. The code fixture establishes only the halo canvas pixel count, not a host saving.
2. If pressure is normal and admission telemetry passes, use `backend/.venv/bin/python scripts/acceptance/i02_owner.py --calibrate --model qwen3:1.7b --context-window 2048 --prompt-profile short` and then `medium`. Repeat at `--context-window 4096`; append `--warm` only when Qwen is already resident. Run no more than two cold and two warm requests per context. Each request still requires the harness's terminal confirmation. A cold trial requires natural absence from `ollama ps`; never unload a shared model to produce it. Stop at the first denial, abnormal pressure, protected-floor crossing or swapout rise.
3. Only after model tests pass safely, the owner may run one short microphone/Whisper capture, one Bella speaker preview and one sequential voice turn through the existing app controls. Collect stage-specific memory/latency and worker residency without transcript, prompt, audio or credentials. Stop on permission, resource or playback failure. No repeated side-effecting tool action.

Keep the 3,072 MiB provisional model estimate, 512 MiB request allowance and 4,096 MiB reserve until repeated cold/warm peaks justify a reviewed policy. A 2,048-token context or smaller artifact does not prove a safe lower budget. Manual Notes/Tasks/Memory and exact system tools remain available without model inference.

**Resource sprint update, 2026-12-09:** the approved one-minute 2,048-token Qwen preflight stopped before inference because all samples had warning pressure and available memory fell to 4.99 GiB against the unchanged 7.50 GiB cold requirement. The remaining model, physical voice and native rendering checks in this document were not run during that session. No automatic retry or model switch is authorized by this record. See the [calibration campaign](I02_CALIBRATION_CAMPAIGN.md#2026-12-09-authorized-session--stopped-at-preflight).

## Core usability owner session — six checks

This supersedes the narrower three-check procedure below. **Owner action required:** the application launch, microphone, speaker, actual model inference and native window movement have not been performed by the coding agent. Close the older MOSAIC window. From the permanent worktree, build and launch the disposable native acceptance mode:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && npm run build)
cargo build --manifest-path src-tauri/Cargo.toml
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice
```

Run each check once and report only the visible state, stage/category, and content-free resource diagnostics. Do not include prompts beyond the fixed command, replies, passphrases, raw audio or private records.

1. Enter Focus from a non-Chat workspace, submit a short text message, confirm the response or actionable error appears in Focus, then exit and confirm the former workspace returns. Do not submit if the displayed resource assessment denies the selected model; an exact `Available memory` command is suitable to isolate navigation without model admission.
2. In Focus, use the microphone once if its STT gate admits. Confirm Focus remains visible through Listening, transcription, response, Bella playback or a stage-specific deferral. Stop/cancellation and any action approval must stay in Focus. This is the only microphone check in this session.
3. Show the standalone orb, drag **MOSAIC · DRAG** more than a small click distance, and confirm its actual window position changes without listening. Confirm the launcher reports `native_orb_drag_complete observed=true` or `native_orb_position_changed` with no coordinates. Test Open MOSAIC, Pin/Unpin and Hide. If it does not move, report `native_orb_drag_complete observed=false` or the fixed `native_control_failed drag` category.
4. In Chat, ask `Available memory` and verify a measured tool receipt without a Qwen admission attempt. The same command through orb voice depends on STT and optional TTS admission; a speech deferral does not invalidate a successful tool result.
5. In Notes and Tasks, create and edit disposable records, complete a task, and reopen them while model inference is unavailable. Use only the disposable native acceptance database; no existing owner notes are needed. Keyword search and Memory can be checked without inference separately.
6. Only when the selected model and voice stages admit under the normal daily workload, complete one short Bella conversation and confirm visible answer, audible Bella, no repeated side effect, and Ready/standby recovery. If any stage defers, stop there and capture the exact sanitized admission decision from **Settings → Advanced → Resources**; do not close unrelated applications or retry automatically.

**Evidence and policy:** Three later read-only four-second samples with an existing native process showed 6.01, 5.83 and 5.89 GiB available, warning pressure and zero new pageouts/swapouts; no Ollama model or labeled speech worker was resident. The 7.50 GiB cold Qwen threshold (3,072 MiB model + 512 MiB request + 4,096 MiB reserve) is unchanged. This explains why a cold request *would* fail at those instants, but it does not identify the owner's earlier rejection stage or establish a lower safe budget. Existing synthetic tests establish sequential reservation release, not actual worker peaks. The current graphics `efficiency`, `balanced` and `cinematic` controls affect rendering quality; no measured host saving justifies a separate Eco/Performance admission policy. Controlled cold/warm, 2048/4096 context and Whisper/Kokoro measurements require a separately owner-triggered session with the existing [calibration harness](../../scripts/acceptance/i02_owner.py) and [read-only sampler](../../scripts/native/resource_sample.py). Keep the 4 GiB host reserve and existing model/voice permissions.

## Orb and memory follow-up — three owner checks

**Implementation checked, physical results pending (2026-12-09).** Close the older native window before testing the rebuilt branch. From the permanent worktree:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && npm run build)
cargo build --manifest-path src-tauri/Cargo.toml
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice
```

The launcher asks for fresh unlocks and starts disposable app-owned services; it does not initiate inference or microphone capture. Keep the application visible and use only these three checks:

1. **Drag:** Grab **MOSAIC · DRAG** at the top of the floating orb and move it. Confirm its position changes, clicking the grip does not activate listening, and Open MOSAIC, Pin/Unpin and Hide still work. A native failure emits only `native_control_failed drag` in the launcher terminal; report that fixed code if seen.
2. **Exact system action:** In Chat, ask `Available memory`, then ask the same from the orb. Confirm both show a measured tool receipt and canonical history without a Qwen admission attempt. The orb microphone/Whisper and Bella speech can still be independently deferred by their own resource gates; if so, the typed Chat result remains a useful isolation check. Do not infer that a tool failed because speech was deferred.
3. **One spoken conversation:** Only if the displayed resource assessment admits the selected model, speak one short English question and let automatic endpoint detection finish. Confirm transcript, visible answer, Bella playback and return to Ready; if deferred, preserve the visible answer and note the failing stage from **Settings → Advanced → Resources → Last voice admission** plus the model decision if present. Do not close unrelated applications or repeat inference automatically.

For any failure, record only stage, required/available/shortfall, pressure, timestamp and resident model names. Do not copy private transcript, answer, unlock or audio into diagnostics. Physical audible onset and drag motion require the owner's observation; code checks cannot close them.

**Calibration gate:** The read-only four-second sample on 2026-12-09 had 6.27 GiB available, normal pressure, zero new pageouts/swapouts and no Ollama resident model. Cold Qwen admission remained 7.50 GiB, so it would be short by 1.23 GiB at that instant. This is a point sample, not a measured voice failure. The existing [Qwen owner harness](../../scripts/acceptance/i02_owner.py) supports fixed short/medium/long prompts, warm-only runs and explicit 2048/4096 contexts, collecting minimum available memory, pressure, compressed memory, swapout deltas, residency and timing about every two seconds. A future **separately authorized** controlled session should run repeated cold and warm observations in both contexts alongside ordinary frontend/orb use, then sample Whisper and Kokoro worker residency and generated-audio timing during owner voice use. Use [resource_sample.py](../../scripts/native/resource_sample.py) before and during visible/idle orb modes to compare host and labeled-process signals; it cannot attribute WKWebView GPU or prove memory savings. Preserve 3,072 MiB model, 512 MiB request and 4,096 MiB reserve until repeated peak evidence supports a reviewed change. Do not sum process RSS, Ollama unified residency and host available-memory change.

## Bounded desktop-action owner check — pending

Build the current worktree and launch with `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --allow-app Calculator`. The option permits only Calculator to be considered by the existing application tool; each actual launch still needs the on-screen Allow once decision. Launching MOSAIC does not run the tool, model, microphone or music. In Chat, ask `Available memory` and check a measured reply plus reopened history without model generation. Then ask `Open Calculator` and decline once, confirming Calculator does not open; a separate request can be approved to verify a real launch. From the floating assistant, owner-activate Listen and ask `Battery status`; inspect the shared Chat history and Bella response. Apple Music remains disabled by default: `Open Apple Music and play <unique local library title>` must first ask to enable the local Music controls and then separately ask to execute that exact command. Check macOS Automation consent, the actual track and audio before claiming Music works. Unknown titles should report local-library absence; catalog search is not connected. Record each physical observation and keep I03/desktop acceptance open until confirmed.

## Floating assistant follow-up — owner check pending

After building the latest branch, the existing `--desktop --voice` launch starts the same trusted disposable services and can present the compact floating orb. No inference, microphone or playback starts merely because the app opens. With the app visible, confirm that the rose orb and single silver halo fit the small transparent window; drag it; use the menu to open the dashboard and return to the assistant; test Hide/Show; optionally pin above other windows and unpin; and test ⌘⇧Space once. Then click Listen and speak one short English utterance, pausing naturally until the microphone stops without Release and send. Confirm transcription, one visible response, Bella playback and return to Ready. Repeat once with no speech and once with Stop to check that no request is sent and the microphone stops. Check that dashboard history is still present. This is an owner-controlled physical test; the isolated fixture verified only bounds and rendering cadence. Do not mark shortcut, audible response or visual quality passed until the owner reports them.

**Status:** the owner completed the real native I02 text-chat check. This mode
uses the actual FastAPI backend and the already-installed Ollama runtime with
a fresh disposable SQLite database; it never reads the normal MOSAIC database.
The existing synthetic fixture remains available through
`MOSAIC_NATIVE_MANAGED_FIXTURE=1`. Both modes are labeled in the native window.
Release execution is disabled.

## Owner real-chat result — 2026-12-07

The owner reports that the real native app authenticated private chat, sent
`Reply with exactly I02 OK.` to local `qwen3:1.7b`, displayed `I02 OK`,
returned to Ready and was subsequently confirmed working. The subsequent
warm-model advisory showed 8.11 GiB available and 4.50 GiB required. This is
owner evidence of an actual visible model response, not independently captured
SSE timing or a new inference by the agent. The disposable database and
process-local grants were removed on app exit, so this checkpoint cannot
independently inspect that turn's canonical history. Existing deterministic
tests verify progressive SSE parsing, complete-turn persistence and history
retrieval with fixtures. In a follow-up the owner explicitly confirmed that
text appeared progressively and the completed conversation reopened from
history. Together with the owner-confirmed response/Ready state and existing
command-bar/transport fixtures, this closes the bounded I02 native real-chat
acceptance gate. No agent inference, independent event timing or saved
production transcript is claimed. The procedure below remains available for
future deliberate checks; no automatic repeat is warranted.

The resource notice now separates the informational 3 GiB cold-load budget
from the warm calculation: zero new model load, 0.50 GiB request allowance and
4 GiB protected headroom. It does not claim a measured resident allocation.

## Owner launch

From the permanent isolated worktree, build and launch from a terminal:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && pnpm install --frozen-lockfile && pnpm run build)
cargo build --locked --manifest-path src-tauri/Cargo.toml
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py
```

The Python environment lives at `backend/.venv` in this persistent worktree.
If missing, recreate it from `backend/pyproject.toml` with
`python3 -m venv backend/.venv` and
`backend/.venv/bin/python -m pip install -e './backend[dev]'` from the worktree
root. Python dependencies are constrained by the project manifest; this
branch has no Python lockfile. The frontend uses the tracked `pnpm-lock.yaml`.

The launcher asks for a **new** chat unlock and a **different** productivity
unlock, each 32–128 printable ASCII characters. `getpass` does not echo them;
they are passed only in child process environment, never in command arguments,
files or logs. Remember both until the window closes. The command blocks until
the native window exits. It does not send an inference request. If the runtime
or installed Qwen3 1.7B tag is missing, startup fails rather than substituting
the fixture. Close the app before repeating any launch. Do not launch both
native modes together.

## Owner chat check — one text request only

1. Confirm the native title and page label say **Real AI Acceptance · Disposable Data**.
2. Open **Models** or the connection details; verify local backend, actual
   Ollama runtime, authenticated resources and contract 1.0.3. Stay in **Local
   backend** connection mode, not explicit Demo.
3. Open **Chat**, enter the new chat unlock, and select `qwen3:1.7b`.
4. Review the pre-submit resource assessment. It distinguishes the 3,072 MiB
   cold-load model budget from additional load now (zero if resident), the 512
   MiB request allowance, 4,096 MiB protected headroom, total requirement and
   shortfall. Refresh once if stale.
5. If the assessment is deferred, keep the draft and record the decision;
   do not repeatedly submit. If admitted, submit **once**: `Reply with exactly I02 OK.`
6. Observe progressive visible text, completion state and canonical conversation.
   A completed stream with an imperfect answer is a quality result, not a
   transport failure. An empty response or resource deferral is not success.
7. Refresh history and reopen the completed conversation. Close the native
   window, then verify no owned listener remains:

```sh
lsof -nP -iTCP:3162 -sTCP:LISTEN
lsof -nP -iTCP:18082 -sTCP:LISTEN
```

Both commands should return no listener. The temporary database and grants
are removed when the app-owned supervisor exits. Existing Ollama model
residency is untouched; no model unload or automatic retry occurs.

## Disposable productivity check — no model request

The separate, opt-in English [I03 owner voice procedure](I03_VOICE_PREPARATION.md)
is prepared on this branch. It does not change the normal text-chat launch below;
physical microphone and audible acceptance remain open.

Before closing the same native session, open **Notes**, choose **Private local
collection**, and enter the separate productivity unlock. Create a clearly
synthetic note, edit it, view both revisions, keyword-search its title and
export Markdown. Open **Tasks**, create a manual synthetic task and complete
it. To check deletion confirmation, create a synthetic **Memory** item and
press Delete: the UI must ask for **Confirm delete** before removal. Notes
support archive rather than direct deletion in this reviewed UI. Use only
disposable text and do not import owner records. Lock private productivity
when done. These manual operations need no model inference.

## Verified no-inference evidence

In an isolated local launch, `/native` returned the real-mode label and a
nonce CSP; `/api/connection` reported contract 1.0.3, live mode, healthy
backend/runtime and authenticated resources. The actual native macOS window
showed the real acceptance title and locked Chat workspace. Synthetic wrong
chat unlock returned 401; separate valid grants issued, were not
interchangeable, and were revoked on lock. Disposable note create/edit gave
revisions 1/2; revisions, keyword search and export succeeded; a manual task
completed; memory deletion without confirmation returned 400 and confirmed
deletion succeeded. No chat generation request was sent.

Two read-only resource snapshots differed with host load. The later snapshot
reported `sampled_at=1796570690.449019`, available `5,688,754,176` bytes,
required `8,053,063,680` bytes, shortfall `2,364,309,504` bytes, warning
memory pressure and `resource_memory_budget`. This is an **advisory**, not a
submission-time rejection. The model estimate remained 3,221,225,472 bytes,
request allowance 536,870,912 bytes, protected reserve 4,294,967,296 bytes,
other reservations zero and context 4,096 tokens. The owner should use the
fresh assessment shown at test time. No budgets were lowered.

## Boundary and open gates

The [real backend profile](../../scripts/acceptance/i11_native_real_backend.py)
fixes Qwen3 1.7B, a 4,096-token context, 128-token output cap and thinking off.
The [supervisor](../../scripts/acceptance/i11_native_services.py) owns
prebound loopback listeners, challenges the real backend and Next server with
separate per-launch readiness secrets, and checks Ollama/model metadata without
loading a model. The backend receives a temporary owner token and database
path; Next receives separate expiring unlock passphrases. The frontend uses
the existing enumerated chat and productivity routes. There is no fixture
fallback in real mode, and release execution remains blocked.

Owner streaming acceptance, sustained native minimize CPU and signed packaged
runtime identity remain open. Keep the app visible during the chat test. The
minimize reproduction conditions and prior failed probe are in the
[native lifecycle record](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md); this
cycle did not alter the decorative rendering suspension code.


## Trusted desktop follow-up — disposable data

Implementation: `025faaf` (native provisioning), `7a13d49` (presentation/shared conversation) `f0871b6` (fixed owner launcher and optional-voice startup), and `9fddae7` (Demo separation and presence copy). `86910e9` records owner-confirmed audible Bella at the preceding checkpoint, not verification of this changed flow.

### One owner-controlled session

Close the earlier MOSAIC app/window to release its owned listeners. From `~/Projects/MOSAIC-worktrees/personal-alpha-native`, the verified built tree can launch with:

```sh
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice
```

After pulling/rebuilding elsewhere, first run `(cd frontend/particle-preview && pnpm run build)` and `cargo build --locked --manifest-path src-tauri/Cargo.toml`. You can also double-click `scripts/native/MOSAIC.command` after building; it invokes the same fixed trusted launch. Missing optional Whisper or Ollama runtime is reported in the connected UI without blocking ordinary productivity. The original `--voice` command without `--desktop` remains the manual disposable developer acceptance option. No model is loaded by launch.

1. Allow the OS Keychain request for MOSAIC's device identity if offered. No long Chat/productivity password should be requested. The local backend should connect automatically. **All collection data are still temporary and are deleted on close**; use invented disposable records only.
2. Open Chat and confirm real local mode and the installed Qwen3 1.7B selection. Review the concise readiness/shortfall. If blocked, preserve the draft and use Refresh; do not retry inference automatically. One deliberate bounded text message can use `Reply with exactly I02 OK.`. Turn **Speak responses** off to check text alone, then on for one further deliberate voice-enabled turn if desired. Each submission is an owner action, never an automatic validation.
3. In Settings → Voice & conversations, **Prepare speaker preview** explicitly synthesizes the fixed sample. **Preview Bella** plays it without microphone or LLM. Readiness alone does neither. Confirm Bella at 1.0×. Speaking speed is explicitly selectable; Hindi/Hinglish stays unavailable in this English path.
4. In the main composer press the microphone, speak one short English phrase, then press it again to send once. Confirm transcription and the visible answer share normal conversation/history, and Speaking begins only with audible playback. Test Read aloud, Replay last response (no new inference), and Stop during a later playback. Check for no late Speaking after Stop; these physical behaviors remain unaccepted until reported.
5. Create/edit a disposable note, open revision history, keyword-search/export it; create/complete a manual task; create/search/delete a disposable memory with its confirmation. These actions do not require inference. Projects/Plugins/Automations currently list backend records only; registration, permission changes, scheduling and execution remain gated.
6. Refresh the page and confirm automatic scoped reauthorization and existing temporary conversation/notes history. Settings → Privacy → **Lock this session** revokes the whole native session; refreshing must not silently unlock it. Restarting creates new credentials and a fresh temporary collection.
7. Close the application; verify its owned listeners exit. If another MOSAIC window is open, close that window normally. A port collision never authorizes terminating an unrelated process.

### Security and persistence boundary

[`device_identity`](../../scripts/native/keychain.py) uses macOS generic-password APIs for a random device seed; a new HMAC-derived launch credential is generated for each run. The seed is never a backend token. Native code sets the per-launch credential only in its isolated, nonpersistent WebView cookie store (HttpOnly/SameSite=Strict, `/api`); it is never placed in HTML, JavaScript or a URL. Next validates exact origin/host/client, native authority expiry and distinct 15-minute Chat/productivity grants on existing private routes. A scope header alone cannot authorize desktop requests. Revocation invalidates both scopes; app exit destroys the cookie store, credentials, owned services and temporary data. Protected headroom and model/voice admission remain unchanged.

This is an unsigned debug path. Actual Keychain consent and native cookie delivery await the owner test. The Keychain identity is accessed through the reviewed local Python environment; signed application ACLs/entitlements, optional Touch ID/LocalAuthentication lock, persistent encrypted owner-data storage/migration and durable native preferences are **not** accepted or enabled. Browser localStorage preferences last only as long as the incognito native store. The normal presentation is not a claim of production readiness.

### Focused evidence and resource limits

- 84 frontend tests; 168 focused Python/backend tests with one explicit real Kokoro integration deselected; four Rust tests; TypeScript, Next production build and Rust debug build passed.
- `backend/.venv/bin/python scripts/native/desktop_check.py` starts **only synthetic runtime services**, verifies cookie scopes/refresh, rejected unauthenticated access, note revisions/export, task completion, memory confirmation/delete, enumerated lists and both-scope revocation. The existing `scripts/acceptance/i02_local_check.py` still passes actual HTTP auth/stream/deferral/cancellation fixtures. No fixture can substitute in the owner launcher.
- Isolated Chrome navigation covered Home, Chat, Notes, Tasks, Memory, Library, Projects, Automations, Plugins, Capture and Settings. Normal views showed no sample Northstar data or repeated unlock prompts. A further explicit Demo → Notes check showed Demo records and zero private productivity operation requests; one browser locator wait timed out before selecting the intended Notes element, then the scoped DOM assertion passed. The prior approved face/orb/halo renderer files were unchanged. This browser result is not native or physical acceptance.
- `backend/.venv/bin/python scripts/native/resource_sample.py --seconds 4` reuses `HostMonitor` and the existing VM-counter parser. At UNIX sample time `1796659964.75`, it observed 7,035,551,744 available bytes (6.55 GiB), 6,584,205,312 compressed bytes (6.13 GiB), normal pressure, host CPU 10.1%, zero swap used, and zero new swapouts/pageouts over four seconds. Existing native shell RSS was 111,886,336 bytes (106.7 MiB), FastAPI 36,683,776 (35.0 MiB), and Next 30,720,000 (29.3 MiB). These were existing processes with unverified rendering/mode conditions, not a controlled new-build comparison. WebContent/GPU attribution was not measured. Do not sum these overlapping diagnostics or infer any saving.
- Cold/warm Qwen3, active Whisper/Kokoro, expanded/orb/halo/glass comparisons require the existing owner-controlled calibration campaign. No real generation or physical device was initiated by the agent. Budgets stay 3072/512/4096 MiB; no shared model is unloaded. Only the demonstrable unnecessary speaker-sample synthesis was separated from readiness. No rendering quality default was changed without measurements.
- Source review confirmed default SIGTERM could skip supervisor `finally` cleanup. The native supervisor now exits through that cleanup; exact past port-collision cause was not captured. Ownership checks/prebound listeners remain; no PID guessing or automatic stale-process killing was introduced.
