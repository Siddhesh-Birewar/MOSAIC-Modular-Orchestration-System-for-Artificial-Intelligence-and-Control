# Independent product controls — implementation and open physical gates

[Text service](../../../backend/app/personal/text_notes.py), [source pipeline](../../../backend/app/capture_processing.py), [shortcut store](../../../backend/app/personal/shortcuts.py), [power owner](../../../backend/app/display_awake.py), [tests](../../../backend/tests/test_product_actions.py), [procedure](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md).

## 1. Problem

Useful text/manual actions must proceed while real recording acceptance stays open.

## 2. Need

Preserve source material, require honest save receipts, and keep tool authority explicit.

## 3. Prerequisites

Baseline 1c7d73b and existing private grants, ToolExecutor, SQLite and NotesBundle.

## 4. Technologies

Existing Pydantic/FastAPI, SQLite, React and asyncio; no packages or models installed.

## 5. Selection rationale

Reuse the existing Notes pipeline and action approval transport rather than new recorders/databases/shells.

## 6. Alternatives and trade-offs

Desktop text insertion avoids a provider API but cannot prove source audio accuracy or make Wispr offline. In-app keybindings avoid changing global native controls.

## 7. Architecture/data flow

Exact inserted text → immutable source row → NotesBundle → explicit CaptureImport → Library/readback. Shortcut definition → ToolExecutor → current permission/fresh approval → receipt.

## 8. Algorithms/mathematics

SHA-256 binds raw text; request IDs make repeat staging idempotent; shortcut revisions invalidate stale decisions; a lock serializes owned power starts.

## 9. Chronology

Baseline tests; source/shortcut tables; reviewed text UI; typed actions/power controls; cleanup retry; regression/build checks; documentation. Failed fixtures are recorded separately.

## 10. Important code

TextNotes.create/review/save; NotesBundle.from_source; Shortcuts.save/get; DisplayAwake.start/stop; shortcutMatches; retryVerifiedMicrophoneCleanup.

## 11. Communication

Enumerated same-origin productivity operations for records/status, existing scoped desktop action decisions for execution. No generic forwarding.

## 12. Commands

Owner procedure lists the exact separately approved launch and deterministic phrases. No command was run against an owner record, Wispr process or real caffeinate.

## 13. Errors/root causes

Fixed an exception-shadowing branch and synthetic old-schema fixture; failed readback never emits saved status. Stale shortcut decisions cannot execute a changed definition.

## 14. Performance experiments

No physical WER/latency/RAM/power measurement. Critical-pressure fixtures verify saves do not require LLM admission.

## 15. Security

No credentials/approvals persisted in shortcuts, arbitrary shell/flags/PIDs, external API upload or force-clear of active microphones.

## 16. Testing

Synthetic restart/migration/search/export, permission/ticket/revision, fake owned process and client source-readback tests. Real insertion/hotkeys/screen effects remain open.

## 17. Git milestones

1c7d73b remains preserved as the N01B baseline; implementation is a later feature-branch checkpoint, with no main merge or release tag.

## 18. Limitations

Custom keys are focused-app Control+Option+letter only. No global key manager, Wispr audio ownership, notebook/RAG expansion or forceful microphone recovery.

## 19. Rebuild exercise

Use disposable fixtures to preserve mixed-language inserted text, reject a stale shortcut approval, cancel fake power spawn and replay only an ended-track acknowledgment.

## 20. Educational content

Explain why an action definition is not authorization and why a process receipt is not physical screen verification, using synthetic examples.
