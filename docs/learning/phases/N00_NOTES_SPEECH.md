# N00 learning guide — audit only

[Detailed source-linked audit](../../audit/N00_NOTES_SPEECH_ARCHITECTURE.md). Current source review and historical evidence are distinct; implementation is pending approval.

## 1. Problem

Native short voice, long dictation and durable Capture offer different guarantees.

## 2. Necessity

A better recognizer alone cannot restore an unsaved draft or create a library record.

## 3. Prerequisites

Read AGENTS, Security and physical gates; distinguish source, historical and owner evidence.

## 4. Technologies

Existing Python/FastAPI, SQLite, whisper.cpp, Ollama, Kokoro, Next and Tauri remain unchanged.

## 5. Selection rationale

Reuse existing durable journal and library instead of adding another database.

## 6. Alternatives and trade-offs

MLX changes runtime; Turbo changes model; OpenWhispr adds an application; Wispr adds cloud processing.

## 7. Architecture/data flow

CaptureSession → WhisperCpp → raw journal → NotesBundle → approved Library import → Notes UI.

## 8. Algorithms/mathematics

WER=(S+D+I)/N; RTF=processing/audio duration. Exact time-aligned overlap removal protects genuine repetition.

## 9. Chronology

N00 inspected a32281e, traced source and historical acceptance, queried GitHub, researched official providers, then documented proposals. No implementation experiment ran.

## 10. Important code

Read CaptureSession.start/inspect_session, WhisperCpp.transcribe, NotesBundle.create/revise and Library.import_capture.

## 11. Communication

Existing voice HTTP route is bounded; Capture lifecycle is in-process, not an existing REST API. Native proxy currently drops segment timing.

## 12. Commands

Read-only Git commands are in the command reference. No application launch, benchmark or installation is authorized by this guide.

## 13. Errors/root causes/solutions

Historic Chat-only saves and temporary launch defaults were corrected earlier; native durability and missing timing remain gaps. Opening omission is still a hypothesis investigation.

## 14. Performance experiments

No new results. Historical Capture ~0.058 RTF does not imply complete transcription; future identical-audio candidate tests need approval.

## 15. Security

Keep local grants, protected headroom, ToolExecutor, private journal paths and no automatic cloud fallback.

## 16. Testing

N00 checked document links and Git metadata only. Future auth, cancellation, recovery and save fixtures cannot substitute for physical acceptance.

## 17. Git milestones

Audited implementation a32281e; native upstream matched. PRs #5–#11 remain drafts. No merge or milestone tag.

## 18. Limitations

Physical long dictation, multilingual accuracy, native restart and release gates remain open.

## 19. Rebuilding exercise

On paper, trace a synthetic partial transcript through crash/review/import; identify which operation is durable. Do not run device tests without approval.

## 20. Educational content

Explain frame coverage versus word completeness with a synthetic repeated phrase; never publish private recordings.
