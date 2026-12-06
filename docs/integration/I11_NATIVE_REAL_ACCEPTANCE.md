# I11 real native acceptance — owner-controlled debug mode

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
