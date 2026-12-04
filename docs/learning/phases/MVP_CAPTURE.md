# Independent MVP — bounded English Capture foundation

**Current implementation/verification**, 2026-12-05, on the existing resource branch;
not a released phase. [Measurements and failed trials](../../MVP_RESOURCE_ENGLISH_CAPTURE.md)
are separate from owner physical acceptance. PR #10/#11 draft, Phase 11 NO-GO.

## 1. Problem

The existing voice turn accepts at most 30 seconds. A longer recording needs bounded
processing without losing source positions or silently claiming complete notes.

## 2. Necessity

Capture prepares long-form English dictation before later structured notes. First
support an explicitly chosen WAV; do not change supervised microphone behavior yet.

## 3. Prerequisites

Learn PCM frames/sample rate, overlapping windows, iterators, HTTP authentication,
async resource leases, cancellation and the difference between coverage and accuracy.

## 4. Technologies

Existing Python wave/json/os/dataclasses and HTTPX. Existing Whisper.cpp Small via
the authenticated endpoint. No dependency, decoder tuning or model change.

## 5. Selection rationale

Stream one small window rather than holding a long recording in RAM. Reuse the
endpoint's 30-second/2-MB validation, language checks and child cleanup.

## 6. Alternatives and trade-offs

No unbounded upload, bigger microphone cap, forced model, LLM rewrite or silent
word deduplication. Half-second overlap helps boundaries but can repeat a word;
keep that ambiguity visible instead of guessing intended meaning.

## 7. Architecture and data flow

Explicit WAV → WavChunks → sequential localhost /voice/transcribe?language=en →
validation → private JSONL chunk checkpoint → final frame-coverage summary.
ResourceManager.transcription reserves local-worker headroom inside the voice lock.
No conversation, tool action, note indexing or cloud request is involved.

## 8. Algorithms and mathematics

24-second windows, 0.5-second overlap at 16 kHz: 384,000 frames/window and 8,000
overlap frames. Next start = previous end − overlap. Validate ordered contiguous
coverage; do not sum overlap twice. At most 30 minutes input, streamed. A sparse
hint below 0.5 recognized words/s on a ≥10-second chunk requires review, not invented
words or proof the speaker was talking continuously.

## 9. Chronological implementation

After safe chat-load rejection, completed resource/synthesis/background checks and
explicit English controls. Owner directed independent Capture despite blocked model
comparisons. Added the WAV iterator/private writer, local transport and STT lease;
then fake-transport tests and two synthetic live fixtures. Repeated source collapsed;
added a sparse review hint. A nonrepeating source retained the words with a number
format change and explicit overlap. No microphone or physical playback trial.

## 10. Important code

[capture.py](../../../backend/app/capture.py): `Chunk`, `WavChunks`, `capture`.
[CLI](../../../scripts/capture.py): `run_capture`, `main`.
[resources.py](../../../backend/app/resources.py): `ResourceManager.transcription`.
[voice API](../../../backend/app/api/voice.py): `transcribe`, `_connected`.
[Tests](../../../backend/tests/test_capture.py) cover these boundaries.

## 11. Communication

Owner token stays in HTTP headers; language is explicitly en. The backend applies
validation and resource admission before launching Whisper. Leases release in
finally, including disconnect/cancellation. Returned text is never a tool instruction.

## 12. Commands

From the MVP root with the existing venv and explicit disposable backend/token,
use the command in [CAPTURE.md](../../CAPTURE.md). Focused tests:
`PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_capture.py`.
No automatic service startup, .env reading, model download or audio conversion.

## 13. Errors and solutions

Repeated synthetic speech produced missing repetitions: mechanics completed but
word completeness failed. Retain raw text, mark review and avoid decoder/model
changes. Empty/wrong-script/invalid text, admission, HTTP, truncated input or changed
source stops with a partial artifact. Existing-file/symlink output is never replaced.
A fixture URL/name mistake and an oversized TTS request were corrected in the
harness only; see the evidence report, not a new application defect register.

## 14. Performance evidence

Nonrepeating generated 32.625 s WAV → 1.897636 s total, two chunks; backend STT
1.227153/0.662185 s, observed Whisper peak RSS 905,101,312 bytes, normal pressure,
zero remaining reservations. File cache coldness was not controlled. Source alignment
had no deletions, `nine`→`9` and an expected overlap `Friday`. Repeated fixture 34.8 s
→ 2.868339 s but missing repeated words; never call that accuracy PASS.
This does not prove microphone quality, general STT completeness or audible latency.

## 15. Security

Only explicit local input/output; private 0600 exclusive-create artifact. No default
filesystem grants, shell commands, credentials/transcripts in diagnostics, redirects,
cloud origin, model fallback or implicit persistent notes. A transcript artifact is
intentionally private content, not a diagnostic log. Source audio stays unchanged.

## 16. Testing

Fake HTTP tests cover 75-second input with bounded uploads, overlap/order, cancellation,
partial results, scripts, auth, redirects even with a redirect-enabled injected client,
secret echo rejection, FIFO/truncation and existing/symlink output. Resource tests
prove reject-before-worker and lease cleanup without confusing Kokoro's identity.
197 affected checks passed; 15 Capture checks passed after transport hardening.
Final deterministic CI results are in PR #11; no repeated broad live acceptance.

## 17. Git evidence

Built from `b8437c8` on `codex/mvp-resource-foundation` in the isolated worktree.
See `git log b8437c8..HEAD` and dependent draft PR #11 for final commits. No merge,
tag or roadmap percentage increase. Original audit branch/dirty records preserved.

## 18. Limitations

File-first foundation, not continuous microphone Capture. Only PCM16 mono 16 kHz;
no automatic conversion/resume/summary/overlap merge. Silence can cause partial stops.
Coverage proves processed frames, not every word. Disk failure may leave a partial
last JSONL line. Existing I/O timeouts and between-chunk deadline bound requests;
no promise of immediate cancellation of arbitrary OS disk stalls.

## 19. Rebuild exercises

Generate a synthetic 75-second WAV, inspect start/end frames, then cancel during
chunk two and prove chunk one remains. Make a fake server return 503 or redirect;
prove one request and no secret/error text in the artifact. Compare raw text with
known source words without silently changing the saved transcript.

## 20. Educational content

Show why a long WAV need not consume large RAM; explain overlap, frame coverage
versus semantic coverage, literal transcripts versus generated notes, and why safe
rejection/partial status is better evidence than a fabricated complete result.
