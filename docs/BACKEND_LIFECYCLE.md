# Priority 1 — bounded lifecycle follow-up

Continues accepted `80bcb09` on `codex/mvp-resource-foundation`. Scope is lifecycle
only; no frontend, performance tuning, new model, budget/CORS change or broad audit.
PR #10/#11 remain draft; Phase 11 NO-GO.

## Confirmed defects and targeted corrections

1. `/voice/transcribe`, `/voice/voices` and default macOS synthesis waited for the
   shared voice lock before entering `_connected`. Queued requests were therefore
   invisible to `/voice/cancel` and disconnect checks until the lock released.
   Register the entire operation first, including lock/admission waits. Cancelled
   queued work now returns 409 (disconnect 499) without provider entry. Active
   transcription cancellation still releases resource admission, lock and provider.
2. Utterance CLI transcription had no X-Voice-Session tag or explicit interrupt
   cancellation. Each transcription now has a fresh UUID; an interrupted HTTP call
   sends one matching best-effort cancel, never a transcription/chat retry. The
   cancellation-control timeout is 2 s; inference/provider timeouts are unchanged.
3. VoiceSession.run could announce idle with an old transport thread still alive,
   despite once() correctly refusing reuse. Keep error state until transport or
   capture cleanup completes; a later clean attempt can return idle normally.

[Changes](../backend/app/api/voice.py), [CLI](../scripts/voice.py),
[9 new deterministic tests](../backend/tests/test_lifecycle_cancellation.py).
Seven initial queue/idle tests and the interrupt probe failed before the corrections.
Afterward the 88-test affected selection passed (10.13 s); another 11 stream/CLI/
contract checks passed (1.55 s). These include existing synthetic worker reaping,
Capture cancellation, ordered playback, abandoned streaming cleanup, lock release,
fresh approval/denial/expiry/replay and fixed Music command validation. No real
microphone, native application, music or inference was executed by the agent.
Final normal CI is recorded on draft PR #11; no repeated OCR/RAG acceptance campaign.

## Deployment and retained evidence

Existing running services were not restarted or patched in memory. Port 8003
health/authorized voice status remain OK at backend `765421a`, STT ready. One local
read showed normal memory pressure and existing Capture preflight headroom; it is
not a sustained resource benchmark or admission guarantee for a later request.
New backend queue fixes require a separately authorized deployment/restart before
live voice verification. The Capture case below tests an unchanged local controller
and can use the existing backend without a restart. Do not imply it verifies the
new queue fix. Updated CLI code is picked up by a new CLI process only.

Reuse owner-confirmed listening cancellation/subsequent capture and prior speech
Ctrl+C evidence from [Phase 10.9](audit/PHASE_10_9_RELIABILITY_REPORT.md). Preserve
first continuous Capture lifecycle/pause/resume PASS and all recognition failures.
Simulated worker failure/recovery is not native hardware recovery evidence.

## Next single owner case — continuous Capture cancellation

Use the existing private port-8003 owner environment supplied in chat, not .env from
another backend. Close other interactive acceptance CLIs first. From the MVP root:

```bash
source /absolute/private/library-acceptance/owner-env.sh
mosaic_cancel_case_dir="$(mktemp -d /private/tmp/mosaic-cancel-XXXXXX)"
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/capture.py \
  --backend "$MOSAIC_API_URL" --microphone --max-minutes 1 \
  --output "$mosaic_cancel_case_dir/session.capture"
```

This only opens the command interface. Enter `start`, say **“This is a cancellation
check.”**, then enter `cancel` within about three seconds of recording starting,
before the first eight-second transcription chunk. Do this once. Expect final
`state=cancelled`, `worker_reaped=true`, no late transcript/playback/action and no
recording continuing after exit. Exit code 130 is intentional cancellation.
`audio_coverage_complete=false` is expected for a cancelled partial capture; it is
not a recognition failure. Report final state/reaped status and whether recording
stopped. No personal transcript is required. If resource preflight defers, stop and
report deferral; do not lower budgets or force loading. If cleanup remains releasing,
keep the CLI open and report it instead of starting another capture or restarting
services. Do not batch transcription/endpoint/tool cases into this attempt.

## Remaining blockers — no gate waived

- Deploy queue changes under owner authorization before live affected-API checks.
- Physical endpoint-shutdown cancellation/recovery and voice transcription/thinking
  cancellation; stale response/audio absence under actual native timing.
- Physical continuous Capture cancellation (next case) and cancellation during
  in-flight transcription/partial checkpoint recovery.
- Native/Music fresh approval, rejection/expiration, no replay and truthful actual
  application/playback outcomes; remaining acoustic/production gates.

Priorities 2–5 remain deferred in this increment. No English latency improvement,
GPU/idle optimization, recognition fix or multilingual acceptance is claimed.
[Contract 1.0.1](FRONTEND_BACKEND_CONTRACT.md) changes cancellation documentation and
source snapshots only; paths/operations/request schemas remain backward compatible.
