# Targeted personal knowledge acceptance — 2026-12-05

Backend revision `765421a` on the independent MVP branch. This is a bounded
acceptance record, not a new broad audit. Current documentation/tooling follow-up
makes no application implementation changes. PR #10/#11 draft; Phase 11 NO-GO.

## Verified using disposable synthetic data

- New localhost **8003** backend; private directory/DB/env, no shared fixture reuse.
- Actual database implementation from parent `80b1400` created schema 5 and a
  synthetic legacy note. Current startup migrated to schema 6, preserved its content
  and created revision 1; SQLite foreign_key_check returned no errors.
- Health OK; owner 200, missing/guest credentials 401 for the personal library.
- Resource policy enabled with unchanged default budgets; exclusive_ollama=false,
  no neural warmup, no inference requested. Filesystem roots/application allowlist
  empty, no MCP/provider configuration; existing 8000/8001/8002 services untouched.
- Approved synthetic Capture import kept all provenance; same-payload retry returned
  the same note. Exact keyword/tag search found it. Edit produced revision 2 while
  retaining revision 1/source links. Old revision update returned 409.
- Markdown download retained numbers/source references and no-store header; saved
  privately. No server-side raw path fetching or semantic model loading.
- AI task linked to note revision 2 stayed proposed/inactive; completion before
  approval was denied. Explicit approval activated one one-shot Notify definition.
  An actual due-time poll observed exactly one persisted `/notifications` inbox
  record. A separately approved then cancelled reminder produced no record after
  its due time. Stale approval was rejected. No OS notification or action executed.

## Owner-approved personal import

Owner explicitly approved import in chat after synthetic checks. The reviewed
private Capture notes imported at revision 1. All **17** raw checkpoint references,
raw digest and source note revision matched the private bundle. Keyword lookup,
history and escaped Markdown export passed. Original bundle hashes remained
unchanged. No personal content, source digest, UUID, token, DB, private export or
machine fixture path is included in this record or generated frontend contracts.

The personal note was not edited and no personal reminder was scheduled. Mutation
and reminder cases above use synthetic data; do not imply the owner approved a
real reminder. Owner reviewed the private exported library note and confirmed its
content/source references match. Recognition defects
and linguistic completeness remain open even when source-ID coverage is complete.

## Retained gates and next checks

- Owner confirmed exported note content/source references match; future UI integration
  must resolve same-origin transport and secure credential provisioning first.
- Physical microphone cancellation, endpoint shutdown/recovery and native/Music
  approval/denial/no replay requirements remain open as previously recorded.
- Native reminder delivery, sleep/resume behavior, independently heard onset,
  sustained playback and Hindi/Hinglish quality are not established here.
- No OCR/RAG/project retrieval reruns, model comparisons, budget changes, downloads,
  production DB mutations, shared daemon changes, merges or release tags.

[Backend contract](FRONTEND_BACKEND_CONTRACT.md) is documentation-only and includes
unsupported integration capabilities explicitly. The isolated process remains
available for owner review; stop only that process when the owner is finished.
Do not delete the new private database/export while approved personal notes are
needed; retain the original source bundle independently.
