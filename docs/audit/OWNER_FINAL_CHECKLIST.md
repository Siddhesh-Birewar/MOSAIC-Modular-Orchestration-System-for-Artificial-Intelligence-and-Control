# Owner actions after automated Phase 10.6 checks

Use the documented disposable fixture and backend on port 8001. Keep the
normal backend on port 8000 untouched.

1. Finish the active request in the acceptance CLI normally. Verify the CLI
   returns to its prompt. Rerun the bounded model checks with
   `backend/.venv/bin/python scripts/acceptance/run_all.py --fixture "$mosaic_fixture" --real-model`.
   Set `mosaic_fixture` to the disposable directory printed during setup.
   If the connection remains open, report the visible CLI status without
   capturing transcript text or tokens.
   Verify disconnection with `lsof -nP -iTCP:8001` before rerunning the model
   checks. A listening server is expected; the old CLI-to-server ESTABLISHED
   pair should close. If it does not, do not restart until its state is reported.
2. Listen to Stable, Fast and Balanced playback. Confirm actual audible onset,
   Hindi pronunciation, static, distortion, overlaps, repeated words, Markdown
   speech and cancellation recovery. Use [voice commands](MANUAL_ACCEPTANCE.md#3-voice-and-playback).
3. Speak short English, Hindi and Hinglish synthetic prompts into the microphone.
   Confirm transcript preview, selected language and rejection of wrong words.
4. Complete actual macOS application launch and Apple Music consent only through
   fresh individual approvals. Check explicit denial does not trigger a repeat.
5. Supervise graceful shutdown and restart of only the disposable port 8001
   backend. Confirm retained IDs, project records, notifications and backup
   recovery with the [restart procedure](MANUAL_ACCEPTANCE.md#10-restart-and-backup-recovery).

Physical playback, microphone capture, consent, live side effects and supervised
process control require the owner. All other pending checks remain in the
[test matrix](ACCEPTANCE_TEST_MATRIX.md) for automation.
