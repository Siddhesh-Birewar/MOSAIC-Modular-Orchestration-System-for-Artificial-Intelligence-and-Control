# MOSAIC Capture — English WAV foundation

[Processing/structured notes](CAPTURE_PROCESSING.md) now builds separate source-linked
derivatives; first continuous physical lifecycle PASS is recorded separately from
recognition accuracy. Original file-mode behavior remains available.

Continuous microphone Core is now implemented with physical acceptance pending.
See [controls, privacy, stable interface and first owner case](CAPTURE_CORE.md).
The file-mode details below remain valid; the earlier file-only development boundary
has been superseded by the explicitly approved Core increment.

This first development increment transcribes an **existing, explicitly selected**
mono 16 kHz PCM16 WAV (up to 30 minutes). Continuous microphone acceptance is **pending**; the separate Core mode reuses
supervised cleanup while ordinary voice limits/release gates remain.
No new model, dependency, LLM generation, summarization, notes indexing or tool action.
The backend must already have the installed local Whisper executable/model configured.

From the MVP worktree root, with an approved disposable localhost backend and its
owner token already in `MOSAIC_API_TOKEN`:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/capture.py \
  --backend http://127.0.0.1:8002 \
  --audio /absolute/path/english-dictation.wav \
  --output /absolute/path/new-transcript.jsonl
```

Choose real paths yourself. This command does not start/reconfigure a backend, read
`.env`, change ports 8000/8001, download a model or convert unsupported formats.
The bounded verification backend was temporary; do not assume it is still running.
No credential command-line flag: credentials stay in the request header/environment,
never transcripts or console diagnostics. Missing credentials fail before dispatch.

## What is saved

A **new, mode-0600 JSONL file**, never overwriting existing files/symlinks, contains:

- A header with language=en, expected sample frames and overlap size.
- Ordered chunk records: exact returned text, start/end sample frames, selected
  language/detected language when supplied, transcription timing and review warnings.
- A summary with complete/partial/cancelled state, processed frame coverage, chunk
  count and `word_accuracy_verified=false`, `overlap_deduplicated=false`.

This is a user-requested transcript artifact, **not an application log**. It contains
personal data if you dictate personal content; protect it as you would a private
note. No automatic persistent copy, source path, credentials or raw audio is added
by Capture. Existing backend transcription uses temporary audio under existing policy.
Output flush/fsync checkpoints completed chunks; disk/I/O failure can still leave
an incomplete final JSONL record. Existing source audio is never modified/deleted.

## Boundaries and recovery

The file reader holds one bounded 24-second chunk, with 0.5-second overlap to avoid
cutting words without context. Individual uploads retain the backend's existing
30-second/2-MB limits. Requests are sequential and localhost-only, redirects are
not followed, responses are size-bounded. Enabled resource policy reserves the
configured local voice-worker budget before each Whisper process; critical/unknown
pressure or insufficient headroom rejects it before launch. Defaults remain unchanged.

Ctrl+C closes transport and retains completed chunks with a cancelled summary;
backend disconnect supervision reaps its child and releases the resource lease.
Authentication, admission, language/script validation, empty/invalid transcription,
input truncation and HTTP failure stop with a partial artifact, without retrying,
skipping a segment or inventing text. Request timeout bounds individual I/O waits;
a run deadline is checked between chunks. Automatic resume is not implemented.

**All audio frames processed does not prove every word was recognized.** Overlap can
repeat boundary words; sparse text is flagged only as a review hint, since silence
can be legitimate. Text is verbatim and overlaps are not silently deduplicated.
Review every chunk before treating it as complete notes. Repeated-source recognition
failed in a synthetic trial; the nonrepeating trial preserved the source with a
number-format change and expected overlap. See [actual evidence](MVP_RESOURCE_ENGLISH_CAPTURE.md).
No physical/production acceptance is claimed; PR #10/#11 stay draft, Phase 11 NO-GO.
