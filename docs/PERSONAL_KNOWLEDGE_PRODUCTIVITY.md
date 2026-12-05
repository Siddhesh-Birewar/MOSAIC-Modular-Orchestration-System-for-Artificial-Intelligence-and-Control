# Personal knowledge and productivity — independent MVP

Implemented on `codex/mvp-resource-foundation`, following `80b1400`. Synthetic
verification passes; deployment and owner acceptance of this increment remain
pending. PR #10/#11 stay draft, Phase 11 NO-GO. No personal Capture notes were
imported and no running service, fixture, model or dependency was changed.

## One library, explicit import

[Library](../backend/app/personal/library.py) extends the existing canonical `notes`
and learning `subjects` tables. Schema 6 adds metadata, revisions, FTS and task links
in the same private SQLite database. Transactional migration backfills old notes;
triggers keep legacy `/notes` creates, edits and deletes consistent. Archived notes
are excluded from default legacy/library listings, but remain directly readable by
an authorized owner. Curated memory is unchanged; importing a note does not add it
to prompts, change protected identity or authorize actions.

Only an authenticated owner can approve a Capture import. The local CLI validates
the NotesBundle and includes every source checkpoint reference. Stored provenance
includes a session URN, raw digest, raw record/frame references, source-text digests,
cleaned/notes revision numbers and a notes digest. It is an **owner-attested link**,
not server-side verification of a file the backend cannot access. The API does not
fetch source paths. Keep the private Capture bundle to resolve these references;
the library stores approved notes, not a backup of raw audio/transcripts.

Import retries with the same source/revision/payload return the existing note;
a changed payload using that import identity returns 409. Owner edits never change
the original Capture bundle or silently overwrite an existing approved import.
Library edits keep immutable snapshots and preserve initial provenance. Source
coverage describes the linked raw checkpoints, not linguistic completeness, and
is explicitly `unverified` for recognition completeness.

## API contract

All routes require the existing owner bearer token; guest/missing credentials are
denied. Personal responses use `Cache-Control: no-store`. Do not put credentials
in query strings, source text or committed command files.

- `POST /library/capture-imports`: note fields, `capture` provenance and strict
  `approved: true`. `false` is rejected; there is no automatic extraction/import.
- `POST /library/notes`: `title`, `content`, optional `category`, `subject_id`,
  `tags`, `archived`. Subjects reuse `/learning/subjects`; tags are normalized.
- `GET /library/notes`: optional `q`, `subject_id`, `tag`, `archived` (default false),
  offset-aware `created_after`/`created_before`, `limit` and `offset`.
- `GET /library/notes/{id}` and `GET /library/notes/{id}/revisions`: current note
  and ordered snapshots, including original Capture provenance.
- `PUT /library/notes/{id}`: full note replacement plus current `revision`.
  Omitted optional fields take defaults. Stale revision returns 409.
- `PUT /library/notes/{id}/archive`: current `revision` and strict `archived`.
- `GET /library/notes/{id}/export`: escaped Markdown download with provenance.
- `POST /library/notes/search`: `query`, `mode` (`keyword` default, `semantic` or
  `hybrid`), optional `subject_id`, `tag`, `top_k` (1–20).
- `POST /library/notes/{id}/semantic-index`: current `revision`, explicit opt-in.
- `POST /productivity/tasks`: `title`, optional `description`, `note_id`,
  `origin` (`manual` or `ai_proposal`), `priority` (`low`, `normal`, `high`),
  offset-aware ISO `due_at` and `remind_at`. A due date alone does not schedule.
- `GET /productivity/tasks`: optional `state`, `priority`, `note_id`, offset-aware
  `due_before`, `limit`, `offset`. Task links pin the source note revision.
- `GET /productivity/tasks/{id}`; `PUT` uses full task body plus current `revision`.
- `POST /productivity/tasks/{id}/approve`: current `revision`, strict `approved`.
- `POST /productivity/tasks/{id}/complete` or `/cancel`: current `revision`.

Use ISO timestamps such as `2027-01-15T09:00:00+05:30`; naive times and numeric
Unix inputs are rejected. Stored task times normalize to UTC. No implicit timezone
or silent daylight-saving conversion is added by a future UI.

## Retrieval without compulsory inference

Keyword search uses SQLite FTS5 AND-matching whole tokens, without stemming or
prefix expansion; punctuation-sensitive terms such as `C++` additionally require
a literal occurrence. It does not acquire the inference lock or load a model.
Title/content are searched; subject/tag/creation time are explicit list filters.

Optional semantic indexing/search reuses KnowledgeService, its embedding model,
capability checks, locks, resource admission and cancellation. Resource policy must
be enabled. Saving/importing/editing notes never loads embeddings. Index only when
resources permit; deferred notes remain fully usable through keywords. This
milestone used deterministic fake embeddings, not a new live model comparison.

Each indexed revision has a distinct document. Edits/archive invalidate it; deleted
notes leave a tombstone that excludes stale documents from knowledge retrieval.
Unarchive requires explicit reindexing. Semantic/hybrid library searches only cover
current indexed notes; responses report unindexed notes. Narrow subject/tag scope
if more than 1,000 candidates or 20 indexed documents would be searched (409).
No silent keyword fallback or model download occurs.

## Tasks and reminders

Manual tasks start `open`; AI-derived tasks start `proposed` and cannot be completed
or scheduled until explicit owner approval. Editing an AI proposal reopens approval.
No extractor, chat tool or model output can invoke this owner decision automatically.
Reminder creation always requires the separate revision-bound approval endpoint,
even for manual tasks. Past reminder times are rejected.

Approved reminders reuse the existing scheduler's one-shot `notify` workflow,
permissions, cancellation and persistent inbox. They do not launch an application,
run an extracted command, create a recurring workflow or trigger OS notifications.
Scheduler must be enabled in the owning backend; disabled scheduler returns 409 and
keeps the proposal inactive. Basic notes/tasks work with the scheduler off.

Editing, completing, cancelling or rejecting disarms the prior schedule and stops
its run. Rearming requires a fresh approval. Generic automation edit/enable/run/
delete cannot bypass the linked task; safe disable remains allowed. Restart/due
execution preserves existing at-most-once notification behavior. View
`GET /automations/inbox` for delivery; task `reminder_state` distinguishes scheduled,
notification_recorded, needs_approval and inactive. Inbox persistence does not prove
that a human saw a notification or that a sleeping Mac woke at the requested time.

Bounds: 2,000 personal tasks, existing scheduler definition limit (100), note content
50,000 characters and the existing HTTP body-size limit. No silent truncation or
automatic task extraction. A crash before a newly created disabled definition is
linked can leave an inert draft; inspect it through existing automation management.
SQLite is local and permission-restricted, **not encrypted**. Semantic copies and
historical revisions remain local private data; archive is not secure deletion.

## Owner command after a supervised isolated deployment

No restart was performed for this milestone. The currently running Capture backend
has not been migrated by these tests. Use only a separately authorized disposable
backend running this revision before importing; retain production/acceptance data.
In an existing terminal with the matching owner token available in the environment,
from the MVP worktree root:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/import_capture_notes.py \
  --backend http://127.0.0.1:8002 \
  --bundle /absolute/private/processed.capture \
  --title 'Reviewed study notes' --tag study --approve
```

Replace the bundle placeholder with an owner-reviewed NotesBundle. The CLI requires
`--approve` and an environment token before sending anything; it sends the reviewed
notes and provenance only to a validated local backend, without redirects/proxies.
Do not run it against the existing acceptance fixture by habit. Native UI, actual
owner import, physical reminder delivery and real semantic inference are pending;
recognition/cancellation and all other unresolved release gates remain tracked.

## Verification

25 new deterministic tests cover approval/auth, migration/restart, provenance,
legacy compatibility, revision conflicts, exact keywords during held inference,
resource deferral, semantic scope/staleness/edit races, Markdown safety and scheduler
restart/one-shot/denial/disarm. The affected selection passed **268 tests**, 1
integration deselected, in 18.04 s. Existing TestClient deprecation warning remains;
no dependency was changed. See [learning guide](learning/phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).
