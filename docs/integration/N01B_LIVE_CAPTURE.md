# N01B — shared microphone ownership and live durable Capture

Base a862b90, branch feature/personal-alpha-native-shell. Implementation is opt-in debug acceptance, not completed N01 or production release. No N02, merge or tag. No physical devices, owner recordings, models or native applications were activated during development.

## Enforcement and alternatives

[MicrophoneOwnership](../../backend/app/voice/ownership.py) uses one private fixed owner-account device-control directory, a stable kernel flock and an atomically published durable lease. The default resolves through the OS account database, not the supervisor's disposable HOME. The same directory is used by the native backend and updated CLI capture supervisors. Trusted process configuration may override it for isolated tests; all cooperating real clients must use the same root. This is not exclusion against unrelated macOS applications, old MOSAIC binaries or arbitrary owner code that ignores this protocol.

Acquisition is atomic and session-scoped; each lease has a fresh identity and random capability, stored hashed on disk. Status excludes that capability. Duplicate acquisition, wrong session/identity/secret and unverified release fail closed. There is no expiration takeover. Kernel-lock release after process death alone does not clear the durable ownership record. Restrictive owner/mode checks, no-follow regular files and bounded record reads protect the internal store; paths never come from frontend requests. These are application protections under the same OS account, not a system sandbox.

A frontend-only mutex would not protect Python capture; a backend-only mutex would reset on interruption; a timer could enable two devices. Native OS-wide exclusivity is neither implemented nor claimed. The selected protocol combines persisted backend arbitration, trusted client device cleanup and owned Python worker supervision.

### Browser clients

[ownedMicrophone/stopOwnedMicrophone](../../frontend/particle-preview/lib/voice/microphone.ts) wraps every current getUserMedia call in conversational audio, temporary dictation and the hidden wake implementation. An authenticated backend lease must arrive before device activation. Cancellation observed before opening prevents getUserMedia; late resolution is stopped and released. Every owned track must report ended after stop before a release request is sent. A failed stop, unknown track state or failed acknowledgment displays an explicit cleanup warning and leaves the backend lease blocked. Pagehide attempts the same closure with a bounded keepalive request; it is not guaranteed delivery. Existing voice lifecycle continues to own the assistant phases and playback-driven Speaking.

The release assertion is supplied by the trusted device adapter; Python cannot independently inspect WKWebView tracks. It is not a hardware attestation or protection from a malicious authenticated owner/client. A reload with no verified release retains ownership and rejects new acquisitions. Browser leases are **never automatically reclaimed from Python PID death**, since this does not prove WebKit input shutdown. A lost browser cleanup acknowledgment may require an explicitly supervised recovery after all relevant native/WebKit processes have been proven closed. No unsafe reset/takeover endpoint was added; this remaining availability limitation must be exercised during acceptance, not hidden.

### Python clients

[CaptureSupervisor](../../backend/app/voice/capture.py) and [ContinuousSupervisor](../../backend/app/voice/continuous.py) acquire the shared lease before spawning a worker, or validate the live manager's existing lease. Child PID and birth time are durably attached **before sending the configuration that permits device activation**. CLI-owned leases release after confirmed reaping. Live leases stay with Capture through pause and transcription drain; worker cleanup alone is not an optimistic finalized session.

The live manager reuses the existing approved voice Python runtime (Settings.neural_python) for the existing audio worker. Read-only discovery found no sounddevice module in the backend venv, while the approved voice runtime has it. The existing worker imports also passed in that runtime without opening a driver/device. No installation or speech engine change occurred. The existing worker closes input on pause, acknowledges a new epoch on resume, watches parent EOF and uses bounded terminate/kill/reap cleanup. Python holder plus recorded worker PID/birth-time death is required for automatic interrupted reconciliation. Missing identity or an uncertain/live worker blocks recovery and acquisition. PID reuse is distinguished by birth time; process inspection failure is not death proof.

## Live bridge and journal handoff

[LiveCapture](../../backend/app/personal/live_capture.py) connects existing CaptureSession, ContinuousSupervisor, current WhisperCpp Small and ResourceManager. State lives in the modular monolith; no separate recording service or database. Calls are scheduled onto the backend event loop so current voice serialization/admission/cancellation remain effective. Cancellation waits for the transcription coroutine's cleanup signal; unverified cleanup holds ownership. Backend lifespan cancels owned Capture before other service cleanup.

Live directories are private `capture-sessions/.active/<server-generated-id>` beside the selected profile database. The CaptureSession's canonical ID is returned by the server. The active journal is never included in immutable recovery discovery. Live status reads completed records under the journal lock and carries actual sequenced events, raw checkpoint segments/epochs/warnings and frame counts. Configured provider/model-file metadata is retained as a separate journal record and displayed in recovery; a filename is not an artifact hash or acoustic verification. No timestamp or speech reconstruction is attempted. Polls reconcile state after navigation/reload and reject older state sequences/requests; repeated snapshots do not append duplicate transcript text.

Pause acknowledges worker input closure but retains logical ownership. Resume validates the same lease. Stop drains permitted pending STT; Cancel retains completed journal entries under existing audio retention rules. Only the finished signal, closed journal and confirmed worker cleanup permit atomic rename into `capture-sessions/<canonical-session-id>` and lease release. A terminal state name alone is insufficient. Failed handoff or unknown cleanup remains blocked. On a later backend instance, complete interrupted checkpoints are promoted only after the ownership reconciliation proves no relevant Python device remains; raw bytes stay unchanged. An active journal is not copied as an immutable snapshot by this live adapter.

The current 8-second / 0.5-second overlap Capture behavior and 30-minute wall-session limit are unchanged. Protected headroom, model budgets and per-stage reservations are unchanged. Fresh normal-pressure and storage checks precede capture; per-packet checks and existing transcription reservations remain. No LLM is required. Formatting, task extraction, commands and automatic speech are not triggered by transcript content.

## Actual interfaces

Additive contract family 1.0.3, regenerated OpenAPI/interface snapshots: 109 paths, 144 operations at this checkpoint. No incompatible chat contract bump.

- GET `/voice/microphone`: owner-only sanitized owner/session/block status.
- POST `/voice/microphone`: closed `{session:UUID,owner:conversation|dictation|wake}`; fresh lease capability response.
- POST `/voice/microphone/release`: closed `{session,id,secret,cleanup_verified}`; exact lease validation. Capabilities are never returned by status or logged.
- GET `/capture/live?cursor=N`: owner-only actual status, bounded sequenced event history, complete durable checkpoint records and `history_truncated` where applicable. Elapsed time is wall-session time, not a linguistic completeness measure.
- POST `/capture/live`: closed empty body, explicit start, no client paths or commands; returns pending/confirmed status rather than optimistic recording success.
- POST `/capture/live/control`: closed `{id:UUID,action:pause|resume|stop|cancel,revision:integer}`; stale IDs and stale control revisions rejected; unrelated progress events do not change the control revision.

[Voice transport](../../frontend/particle-preview/lib/voice/transport.ts) adds only microphoneAcquire/microphoneRelease under existing same-origin, private chat and native voice checks. [Productivity operations](../../frontend/particle-preview/lib/productivity/operations.ts) adds captureLiveStatus/Start/Control under the separate productivity grant. No generic forwarding, arbitrary shell, path or executable argument. Live capture is disabled in generic Settings by default and enabled only by the existing explicit native `--desktop --voice` profile (or synthetic fixtures). Voice-only permissions are not silently granted by opening Notes.

[Notes panel](../../frontend/particle-preview/components/capture-recovery.tsx) presents readiness, owner, timer, Record, acknowledged Pause/Resume, Stop/Cancel, live checkpoints and finalized review. The existing Raw/Cleaned/Structured views and explicit approved CaptureImport are reused; canonical note ID/revision/source readback precedes the Notes refresh. Existing edit/history/search/Markdown export and N01 staged recovery remain. The temporary dictation UI stays clearly labeled and now obeys the same device ownership. The avatar, orb geometry, halo, Bella and playback defaults were not redesigned.

## Verification and failure evidence

Baseline before edits: 69 selected backend tests and 137 frontend tests passed on clean a862b90, remote matched. Draft PRs #5–#11 remain draft. New tests use fake devices/process fixtures only and a disposable ownership root; no owner device-control files are touched. Final focused selection: 197 backend/native-service tests, 142 frontend tests and seven Rust tests passed; TypeScript, production Next build, offline native build and contract reproducibility passed. Subsequent provider-metadata/privacy edits passed the affected live/recovery/ownership/contract selection and production build. One pre-existing Starlette/httpx deprecation warning remains.

Coverage includes cross-process simultaneous acquisition, stale/wrong/duplicate release, no timeout takeover, browser contention/cancel-before-open/unknown-track cleanup, conversation/Capture exclusion, pause retaining ownership, resume stale IDs, Stop handoff, active-transcription cancellation/reservation cleanup, shutdown cancellation, source-matched save/readback, live journal exclusion, uncertain worker reaping, pressure deferral, and interrupted/truncated raw recovery with process-death proof. Existing Capture controller/overlap/backpressure/isolation tests and I02/Voice/productivity/security tests are reused. Synthetic supervisor pause acknowledgments are not physical input-closure evidence.

Initial frontend fixtures correctly failed because they lacked an ownership adapter; they now explicitly inject fake authorization rather than allowing a production bypass. A new cancellation test initially assumed terminal state meant finished cleanup. It now waits for the separate verified handoff; implementation retains the lease during that interval. No physical success, native screenshot, WER, memory savings or audible-latency claim follows from these tests.

## Prepared owner acceptance — no launch authorized/executed here

First obtain consolidated approval specifying one launch, synthetic recording/Note writes, microphone duration, whether Bella playback is included, retention and cancellation. A restart is a separate approval. Close an existing owned session only after the owner confirms it is finished. From the permanent worktree:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data
```

The native supervisor owns loopback frontend/backend services and per-launch credentials. Do not print their environment or copy tokens into commands. No model inference is required for Notes; asking Bella to generate/speak a response requires its separate existing admission. The approved runtime may prompt for its own macOS microphone permission; deny/cancel stops testing and does not trigger a fallback provider.

A. Repeat the staged recovery procedure in [N01](N01_CAPTURE_NOTES.md) using only a synthetic approved source. Confirm raw/derived views, explicit save and source-matched receipt.

B. Start Bella listening, then open Notes and request durable recording: it must show busy, without starting a Python input. Stop Bella and wait for release acknowledgment. Start Notes; request Bella listening: it must explain that another MOSAIC session owns input. Pause Notes, verify the macOS input indicator and acknowledged state, and confirm Bella remains blocked. Resume under the same session. Stop and wait for finalized/review-ready status, worker cleanup and released ownership; Bella may acquire afterward. Do not interpret the first terminal label as finished teardown.

C. Record approximately five minutes of synthetic English: opening marker “Capture opening alpha”; NumPy/PyTorch/API/gradient descent; “23 watts, 42 pages, 1.5 gigabytes”; a sentence repeated genuinely twice; quiet speech; acknowledged pause/resume; closing marker “Capture closing omega”. Review opening/closing words, actual epochs/available timing, repeated phrases, number units and uncertainty. No guessed corrections. Explicitly approve save, verify immediate Note ID/revision visibility, edit a synthetic correction, inspect revision history, keyword-search and export. Do not claim frame coverage proves every spoken word was recognized.

D. After separate approval, interrupt a synthetic session/restart owned services. Confirm ownership stays blocked while any device identity is uncertain. When Python holder and worker exit are proven, recover complete checkpoints and identify a truncated last record. Browser cleanup loss must remain blocked, with no timeout takeover. Do not delete the ownership marker to make a test pass. A supervised reset design may be needed if browser acknowledgment is lost. Reopen saved synthetic Notes after a separately approved restart.

E. Inspect only sanitized `/resources` and device status through authorized diagnostics: expected reservations clear after STT, no active owned input worker, no unexpected second recorder. Confirm app-owned processes exit on Quit. Native minimize and sustained CPU acceptance remain separate gates.

Stop on competing input, missing/uncertain cleanup, permission denial, admission/pressure deferral, protected-floor crossing, unexpected swapouts or owner cancellation. Preserve durable checkpoints and drafts; no retries, automatic model switch, unrelated process unload, cloud or new model. Journals remain private until the owner explicitly authorizes cleanup; no automatic deletion/merge of owner records.

## Remaining limitations and stop gate

Physical mutual exclusion, Python-runtime permission/routing, five-minute recognition, actual native shutdown/reload behavior and source-to-Note restart acceptance are pending. Browser ended-track assertion is trusted-client evidence; lost acknowledgments fail closed and have no unsafe automated reset. Abrupt failure before worker identity publication can also retain an uncertain lease. These are explicit recovery/availability limits. Tests do not establish sound-device or OS-wide guarantees. Keep N01 open and stop before N02 until owner physical checks pass.


## Independent follow-up — 2026-12-16

Ended-track release receipts now remain in the browser for an explicit acknowledgment retry. The backend acknowledges an already-absent lease as a no-op; a different active lease is never released. Unknown active tracks, lost receipts after reload and expired authority remain blocked. [Boundaries](INDEPENDENT_PRODUCT_CONTROLS.md). N01 physical acceptance remains open.
