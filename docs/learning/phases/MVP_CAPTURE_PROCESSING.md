# Independent MVP — source-linked Capture processing and notes

Current implementation from `5c10712`; not a released phase. First physical Capture
lifecycle/pause/resume PASS, recognition OPEN. [Evidence](../../audit/CAPTURE_FIRST_PHYSICAL.md).
PR #10/#11 draft; Phase 11 NO-GO. Personal raw/derived artifacts remain outside Git.

## 1. Problem

Raw STT contains recognition errors, annotations and uncertain repetitions. Making
it readable must not hide missing words or create a misleading “complete” summary.

## 2. Necessity

Useful notes need corrections, organization and editing while preserving provenance.
Recording mechanics passing does not make every word, number or technical term true.

## 3. Prerequisites

Immutable source references, SHA-256, JSON revisions, token sequences, coverage
maps, Markdown escaping, resource leases, prompt injection and cancellation.

## 4. Technologies

Existing Python re/difflib/json/hashlib, Pydantic/FastAPI/HTTPX, Ollama adapter,
ApplicationPolicy and Capture journal. No new model/dependency/database/frontend.

## 5. Selection rationale

Reuse raw checkpoints and existing model auth/policy/locks/admission. Deterministic
surface cleanup and source links work offline even when model memory is unavailable.
Keep private export/revisions separate from existing notes database until an explicit
future import; no duplicate database or schema migration.

## 6. Alternatives and trade-offs

No summarizer, guessed word replacement, fuzzy overlap deletion or cloud formatter.
Strict lexical/order/number/identifier checks reject many fluent rewrites. That
limits grammar improvement but keeps substantial changes for explicit owner review.
Keyword headings are coarse organization, not generated summaries.

## 7. Architecture and data flow

Raw journal read/hash → source IDs → cleaned revision → structured notes revision →
coverage verification → new Markdown export. Optional local formatter proposes text
per passage under resource admission; only checked proposals create new revisions.
Owner edits remain separate and are never overwritten by later formatting.

## 8. Algorithms and mathematics

One source ID per raw chunk; annotations represented explicitly. A Counter detects
missing/duplicate/unknown IDs. SequenceMatcher checks ordered word tokens, signs,
percentages and identifiers; allow punctuation/case plus narrow one-for-one grammar.
Source hash rechecked before each write/export. This is conservative lexical evidence,
not a semantic proof or recognition of missing speech.

## 9. Chronological implementation

Inspected the private journal without copying text to Git; confirmed pause/epoch/gap,
frame coverage and cleanup. Recorded owner recognition defects. Built deterministic
private bundle/edit/export, then a bounded owner-only formatter and CLI. Added
synthetic regressions, made the owner's private derivatives, and attempted formatting
once: resource_memory_budget deferred it before model dispatch. Kept raw unchanged.

## 10. Important code

[NotesBundle/read_source/formatting_check/coverage](../../../backend/app/capture_processing.py),
[format_transcript](../../../backend/app/api/capture_notes.py),
[processing CLI/intelligent](../../../scripts/process_capture.py), and
[tests](../../../backend/tests/test_capture_processing.py). Reuses CaptureSession's
`inspect_session`, OllamaClient leases and existing notes API unchanged.

## 11. Communication

CLI sends bounded English text, source ID and explicit optional model to an
owner-authenticated local endpoint. Application context/output policy treats source
as untrusted data. No paths/tools/history/memories/RAG sent to formatting; no note,
conversation, task or scheduler mutation. No default .env read or service restart.

## 12. Commands

[Create/enhance/edit/verify/export commands](../../CAPTURE_PROCESSING.md) run from MVP
root with existing venv and `PYTHONPATH=backend:.`. Owner correction enters through
`--text-file`, not a private passage in shell history. Output paths must be new/private.
Focused test: `../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_capture_processing.py`.

## 13. Errors and solutions

Missing opening, technical substitution, page-count/unit error and boundary
repetitions remain STT findings; a formatter cannot know intended words. Whole
BLANK_AUDIO markers move out of reading prose with an explicit raw annotation
reference. Inference denial defers, never retries/changes models or loses artifacts.
Source mutation, output collision, unsafe edits or failed checks stop safely.

## 14. Actual verification

214 affected checks passed (8.77 s); 27 processing checks passed after atomic
revision-publication hardening (0.79 s), existing deprecation warning. Private owner
bundle: 15 meaningful blocks + 2 annotation references, source IDs/word preservation
pass, raw bytes unchanged. One actual admitted-path attempt returned
resource_memory_budget, zero reservations afterward, lock released; no generation
or grammar-quality benchmark. Final deterministic CI is recorded in draft PR #11.
Pause state 63.645649 s → recording 95.076205 s, 31.553347 s captured wall gap;
122.2 s audio/17 chunks. Not linguistic completeness or audible-onset evidence.

## 15. Security and privacy

Raw never written; private 0700/0600 revision artifacts. No private transcript,
source digest, UUID, credentials or personal paths in repository evidence. Source
secrets rejected using shared policy. Formatter only allowlisted installed local
models, enabled budgets, locks/cancellation, no tools; no cloud/download/fallback.
Export escapes user markup and keeps private machine paths in manifest, not Markdown.

## 16. Testing methodology

Synthetic source journals/fake models and disposable DBs. Assert immutable bytes,
annotation coverage, repeated-word retention, numeric signs/units/negation/technical
spelling, narrow grammar, rejection of summaries/tools, revision preservation,
source mutation, escaped Markdown, deferred inference and disconnect lease cleanup.
Personal recording verified only through private execution; no personal fixture in tests.

## 17. Git milestones

Continues `codex/mvp-resource-foundation` after `5c10712`, same isolated worktree,
dependent draft PR #11. Use `git log 5c10712..HEAD` for final increment. PR #10 remains
draft; no merge, release tag, version bump, phase percentage or Phase 11 GO.

## 18. Limitations

Recognition/linguistic completeness and cancellation/production gates remain open.
Coarse chunk times cannot prove overlap words. Grammar proposals are unverified
on real model output while resources are blocked. Lexical checks do not prove meaning.
Existing notes UI/database import, automatic resume and rich desktop editing are
not added. Private local transcript/notes storage is unencrypted.

## 19. Rebuilding exercises

Create a synthetic journal with a genuine repeat and wrong unit. Verify no automatic
“correction.” Omit a source ID and block export. Edit a number deliberately; inspect
the changed-content flag and preserved earlier revision. Simulate 503 and disconnect;
prove no retries, duplicate notes or leaked lease. Never use personal transcripts in Git.

## 20. Educational content

Explain lifecycle PASS versus STT accuracy, source-linked notes versus summaries,
annotation accounting, token/order preservation limits, source hashes and why model
admission deferral is usable behavior. Show synthetic examples only, with uncertainty
visible; never claim raw missing speech was recovered by intelligent formatting.
