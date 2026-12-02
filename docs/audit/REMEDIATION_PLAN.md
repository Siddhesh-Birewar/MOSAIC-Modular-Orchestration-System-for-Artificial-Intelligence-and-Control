# UAT remediation order

Phase 10.7 work is now underway. See the
[finding checklist and package evidence](PHASE_10_7_REMEDIATION_REPORT.md).
The historical plan below remains the source of proposed acceptance checks.

1. Close privacy and authorization evidence for UAT-03 and approval denial
   behavior for UAT-11 using synthetic records and fresh explicit requests.
2. Diagnose physical audio defects UAT-08–10 with owner listening and status
   captures, then rerun cancellation and playback regression tests.
3. Reproduce language and transcription UAT-02, UAT-06 and UAT-07 with short
   synthetic speech. Preserve preview rejection and selected language.
4. Check identity and citation UAT-01 and UAT-12 with exact source text and
   references. Keep the Unicode matcher issue H-01 in the test harness.
5. Reassess latency and response length UAT-04 and UAT-05 with cold and warm
   timings after reliability and security issues are understood.

For OBS-01 and OBS-02, first let the owner finish the active acceptance CLI
request and verify its connection closes normally. Retry guest inference and
each project index/search separately on an idle backend. If the lock remains
occupied, investigate `app.api.intelligence.stream_chat`,
`app.api.guest.chat`, `Projects.index`, `Projects.search` and request cancellation
before changing implementation. The normal backend stays untouched.

The latest check found the CLI connection still open. The next diagnostic step
is a normal CLI completion, followed by an idle guest turn and separate Project
1 search and Project 2 index/search. A persistent 429 without an active client
would move cancellation cleanup to the highest-priority investigation. The
strict report remains red until the owner can confirm this idle state and
mandatory tests run.

Every implementation change belongs in a later remediation task with focused
tests. The [Phase 11 gate](PHASE_11_READINESS.md) stays closed until owner
acceptance and critical findings are resolved.

## Consolidated implementation packages from final targeted acceptance

1. **Streaming ownership and cancellation.** Inspect
   `app.api.intelligence.stream_chat` and its nested `events`,
   `app.models.ollama_client.OllamaClient.stream_chat`, and
   `scripts.chat.MosaicCLI.send_message`. Define an end-to-end wall-clock
   deadline covering generation, delivery and approval waits. Ensure client
   disconnect or cancellation closes the Ollama stream and releases
   `inference_lock`. Preserve launch receipts and single-use approvals.
   Test a stalled SSE reader, normal CLI exit, SIGTERM, mid-generation
   cancellation, approval wait and a subsequent guest turn. OBS-01's exact
   stale-stream cause remains unconfirmed. Do not change the lock until a
   controlled reproduction identifies the held task.
2. **Keyword retrieval independence, UAT-13.** In
   `app.projects.service.Projects.search`, take `knowledge.model_lock` only for
   semantic and hybrid modes. Verify `KnowledgeService._search` keyword path
   remains SQL-only and preserves project authorization, ready revision and
   stale reporting. Test keyword latency while a separate inference holds the
   model lock, plus concurrent index publication and removed-root denial.
3. **Original UAT-01–12.** Keep the [source targets and reproduction checks](UAT_DEFECT_REGISTER.md)
   open. Address security and approval findings first,
   then physical voice defects, multilingual transcription, citations and
   response quality. Each change needs a focused regression and renewed owner
   acceptance where sound or OS consent is involved.
4. **Recovery gate.** Run the existing disposable restart and restore procedure
   under owner supervision. Verify retained project IDs, notes, collections,
   automation records and a single active backend lease. Keep any synthetic
   workflow disabled before restart. Record physical audio and actual macOS
   consent separately from software tests.
