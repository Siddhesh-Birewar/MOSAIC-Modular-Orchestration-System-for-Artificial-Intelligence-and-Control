# Capture processing and structured notes — independent MVP draft

The first physical recording lifecycle/pause/resume passed; recognition did not.
[Owner evidence and private-journal metadata](audit/CAPTURE_FIRST_PHYSICAL.md).
This increment keeps raw Capture immutable and creates separately revisioned private
cleaned transcripts and notes. No automatic task/reminder creation or execution,
no summarization, new model, new notes database or production-service changes.

## Workflow

From the MVP worktree root, with an existing private session directory, choose a
**new** derivative directory (use `.capture` suffix so Git ignores it):

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/process_capture.py create \
  --session "$CAPTURE_FIXTURE/physical-english.capture" \
  --output "$CAPTURE_FIXTURE/processed.capture"
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/process_capture.py export \
  --bundle "$CAPTURE_FIXTURE/processed.capture" \
  --output "$CAPTURE_FIXTURE/capture-notes.md"
```

Session/fixture variables must already refer to your approved private data; this
command does not start or restart a backend. Token from `MOSAIC_API_TOKEN`, if set,
is withheld from source/derivatives using existing application policy. Generated
transcripts are private artifacts, not logs or content to paste into Git.

Artifacts:

- `manifest.json`: exact raw-journal path/hash and processing version. Raw bytes are
  never written by this layer; every revision/export rechecks the source digest.
- `cleaned-0001.json`: safe whitespace/terminal-punctuation pass, one source-linked
  passage per checkpoint, uncertainty flags and explicit annotation references.
- `notes-0001.json`: complete passages under deterministic topic headings, editable
  through new revisions. Adjacent same-topic passages share a heading in Markdown.
- `*-0002.json`, etc.: immutable derivative revisions; old versions remain. Existing
  files/output symlinks are never overwritten. Directory 0700, files 0600/fsynced; completed writes publish atomically without
  replacing existing files, so interrupted edits leave the prior revision usable.

Deterministic headings recognize conservative technical categories or use “Source
passage”; they are organizational aids, not generated topic summaries. No guessed
technical normalization: original Python/Pandas/NumPy/Scikit-learn/CPP/C++ spellings,
case-sensitive identifiers and genuine repetitions are preserved. A potentially
misrecognized word is flagged, not changed into a likely technical term. Numbers
(including percent signs, signs and number words) require source review. The program
cannot reconstruct an absent opening phrase or know which number was intended.

Whole non-speech annotations, including BLANK_AUDIO, stay raw and are explicitly
listed in coverage; they are omitted only from cleaned reading prose. Meaningful
bracketed/quoted content is retained. Apparent boundary repetitions remain unless
Core already has strict timing/audio evidence; this processor never fuzzy-deletes
words or silently trusts a shortened display string. Coarse current timestamps are
insufficient to attribute the owner's repetitions to the half-second overlap.

## Optional local grammar/paragraph intelligence

Only against an updated, approved disposable backend providing `/capture/format`:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/process_capture.py enhance \
  --bundle "$CAPTURE_FIXTURE/processed.capture" \
  --backend http://127.0.0.1:8002 --model gpt-oss:20b
```

The existing running port 8002 backend was **not** restarted or modified for this
increment; it may not expose the new route. Do not repeatedly call it or restart
ports 8000/8001. Actual verification used the new backend in-process with disposable
in-memory data. It returned **resource_memory_budget** before model dispatch; all
cleaned/notes content remained. No forced loading, reduced margin, cloud fallback,
new model download or retry. Cold model comparisons remain separately deferred.

Endpoint requires owner auth, enabled resource policy, allowlisted installed local
model/capabilities, shared inference slot, existing cancellation and resource lease.
It has no filesystem paths, conversation history, memories, RAG, tools or notes/task
write operation. Source data uses application context/output policy; unsafe/secret
context defers rather than mutating raw text. The token never enters a prompt.

One bounded request per source passage (≤3000 characters), ≤32 passages/180 seconds
between requests, each server stream ≤60 seconds. No tool action is possible.
Boolean-off/low reasoning uses verified model capabilities; defaults/budgets and
shared retention are preserved. User Ctrl+C closes transport and preserves prior
validated derivatives. Failure/admission/busy stops with deferred status, not a
false “processed” result.

The proposal may correct punctuation, paragraph layout and narrow one-for-one grammar
(e.g. a be-verb agreement). A deterministic word/order/number/term/identifier check
rejects summaries, missing content, altered numbers, negation removal, novel content,
collapsed repetitions and other substitutions. Rejecting a proposal retains the
previous cleaned text with a review flag. This is **not semantic proof**: punctuation
or grammar can affect meaning, and human review remains necessary. More substantial
grammar rephrasing is conservatively deferred to explicit editing. If resources are
unavailable, intelligent grammar/paragraph correction is not claimed completed.

## Editing and export

Write your intended correction in a private UTF-8 file, then:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/process_capture.py edit \
  --bundle "$CAPTURE_FIXTURE/processed.capture" --block C0002 \
  --text-file /absolute/private/corrected-passage.txt
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/process_capture.py verify \
  --bundle "$CAPTURE_FIXTURE/processed.capture"
```

Optional `--heading` edits the organizational heading. Owner edits create a new notes
revision, preserve the cleaned/raw versions, and identify source-content differences
for review. Later formatting never overwrites owner-edited notes. All meaningful
source IDs must remain referenced for export; coverage lists changed content,
annotations and uncertain numbers. Owner corrections are not silently called verified
against audio. Keep the edit file private; literal corrections need not enter shell
arguments/history.

Export to a **new** Markdown file. All passages remain present; source links point
to an in-document catalog with journal record and media timestamps. The manifest
locates the private raw journal, but private machine paths are not inserted into a
shareable Markdown export. Source HTML/Markdown is escaped to avoid active markup,
external image loads and misleading source links. Content that mentions a reminder,
task or shell command stays inert text. Nothing publishes into the existing notes
API/database or automation scheduler automatically; the standard notes API remains
unchanged for a later explicit import/editor integration.

## Coverage and acceptance limits

“Source IDs complete” proves every durable checkpoint is represented once, including
annotations. “Content preservation check passed” proves conservative lexical checks
against saved text. Neither proves that Whisper recognized every spoken word, that
an owner correction is true, or that a missing opening can be recovered. Partial/
failed source sessions retain their status. Every result labels linguistic
completeness unverified. Private derivative files remain unencrypted locally.

Focused tests use synthetic journals, fake transports and disposable databases.
They cover raw immutability, source mutation, revision conflicts, numeric/sign/term
preservation, genuine repeats, annotations, source gaps, escaped Markdown, grammar
validation, auth, resource deferral, rejected tools and disconnect cleanup. All
physical recognition/cancellation/production gates stay open. PR #10/#11 draft;
Phase 11 NO-GO, no merge or milestone tag.


## N01 recovery-first increment — 2026-12-15

[Implementation and acceptance boundary](integration/N01_CAPTURE_NOTES.md): native Notes can review explicitly staged durable Capture journals and approve idempotent canonical Library imports without inference. Raw checkpoints/available timing/epochs and deterministic NotesBundle views are preserved; existing edit/history/search/export are reused. Live recording remains blocked on shared microphone ownership and an authenticated lifecycle bridge. No physical acceptance, device use, model/budget change, merge or tag.
