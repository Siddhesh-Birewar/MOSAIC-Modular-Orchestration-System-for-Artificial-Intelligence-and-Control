# Development journal

**2026-12-10 owner follow-up, source verified and native acceptance open:** owner reported that orb Listen works, Arm does not, and a spoken short-note answer appeared in Chat while Notes was empty. The existing voice path called [Chat.sendForVoice](../../frontend/particle-preview/components/chat/state.tsx) without a Notes write. Added [explicit spoken-note routing](../../frontend/particle-preview/lib/voice/note-save.ts), verified private write receipts in orb/Voice/Chat, and a precise [prompt rule](../../backend/app/core/prompts.py) against invented Notes saves. Hid Arm in the orb and settings; no wake algorithm work was attempted. Synthetic tests passed (119 frontend, 122 focused backend/security, 6 Rust), TypeScript, Next and Rust builds passed; owner device check remains pending. The previous app-owned services were closed after owner confirmation. The coding agent did not inspect owner note content, capture audio, play speech or run inference.

**2026-12-09 owner Notes/voice continuation, physical gate open:** the owner reported an orb summary visible in Chat but absent from Notes. Source review found no Chat-to-Notes save operation and confirmed the native acceptance database was deleted with its temporary runtime directory. Added explicit [summary save](../../frontend/particle-preview/lib/chat/save-note.ts), separate [five-minute dictation](../../frontend/particle-preview/lib/voice/dictation.ts), rolling [wake capture](../../frontend/particle-preview/lib/voice/wake-audio.ts), and opt-in owner-held [native storage](../../scripts/native/personal_path.py) without migrating any old data. TypeScript, 112 frontend fixtures, 109 focused backend/security tests, 6 Rust tests, Next and Rust builds passed. No physical voice, model inference, owner data or native launch was used in this continuation; wake and persistence remain unaccepted.

**2026-12-09 second native wake check, still failed:** the owner armed the mic, spoke, saw no automatic command result, manually stopped the mic and observed an error whose category was not visible from the orb. The [orb status](../../frontend/particle-preview/components/mosaic-dashboard.tsx) now exposes the same content-free sample/speech/checking stages and sanitized error categories as Voice settings; the button says Disarm to clarify that it cancels. The app-owned disposable services were closed. This is a usability/diagnostic correction, not proof that wake speech is recognized.

**2026-12-09 first wake physical check, failure still being isolated:** the owner saw an armed state and macOS mic indicator but no result for a bounded deterministic command; the panel never advanced to “Checking.” This narrows the failure to before Whisper submission but does not establish whether PCM samples or speech onset were missing. [BrowserWakeCapture](../../frontend/particle-preview/lib/voice/wake-audio.ts) gained an early AudioContext running check, a four-second no-sample diagnostic and content-free sample/speech stages; [fixture](../../frontend/particle-preview/tests/wake-voice.test.mjs) covers a suspended context. The agent closed the disposable native session and confirmed owned services exited. A fresh native check remains pending, so this is a hypothesis-driven correction rather than verified hardware repair.

**2026-12-09 wake prototype, physical gate open:** source review found no persistent wake service; the orb endpoint only followed a click. Reused local Whisper and implemented an owner-armed session-only [wake gate](../../frontend/particle-preview/lib/voice/wake.ts) with a single short-snippet microphone stream. Fixtures covered non-wake rejection, same-stream follow-up, cancellation, resource deferral and fake-browser PCM cleanup; typecheck, 107 frontend tests, 66 focused backend voice tests and build passed. The later owner-approved native check is recorded above; the agent did not capture sound, run Whisper or play Bella independently. The owner-reported desire for 4–5 minute voice-to-text/automatic notes is recorded as a separate still-open native Capture gap.

**2026-12-09 dated manual Task continuation:** after archived-note recovery, connected the backend's existing due-date field to the private Tasks workspace. Source and fixtures verify local-time conversion, explicit UTC transport and `remind_at=null`; 100 frontend, 26 backend productivity tests, typecheck and build passed. No scheduler, native app, model or owner record was used. Reminder/inbox and durable-data gates remain open.

**2026-12-09 non-inference continuation:** connected the existing archived-note backend filter and revision-checked restore to the private Notes view, with matching disposable fixture behavior. The 99 frontend integration tests, 26 focused backend productivity tests, TypeScript and Next build passed. The [backend pressure fixture](../../backend/tests/test_personal_productivity.py) kept manual note/task/memory calls working with zero Ollama calls. No native app or owner database was used, and the staged resource campaign remains unrun.

**2026-12-09 resource continuation:** after fixing the silver halo backing-store resize, the owner approved a fresh bounded native/model/voice benchmark. The four-second read-only entry sample showed warning pressure and 5.53 GiB available, so the session stopped before app launch or physical/model work. The 48.2% halo pixel reduction remains a deterministic source calculation, not measured host savings. [State record](../PROJECT_STATE.md#halo-backing-store-efficiency-follow-up--owner-visual-and-host-memory-check-open-2026-12-09).

**2026-12-09, current branch, renderer correction:** after the approved resource session stopped at warning pressure, source inspection found that silver-halo adaptive scale changed a shader value but did not resize the canvas unless the element resized. Wired scale changes to the existing resize path and capped the halo to lightweight resolution in the existing Efficiency setting. A fixture computes 2,916,000 → 1,511,460 backing pixels at 1440×900/DPR 2; native appearance, unified-memory savings and model admission were not measured. [Source](../../frontend/particle-preview/components/silver-particle-halo.tsx), [test](../../frontend/particle-preview/tests/halo-canvas-size.test.mjs).

**2026-12-09, approved resource session, stopped safely:** the owner approved a bounded model/voice/native session. The existing [preflight](../../scripts/acceptance/i02_owner.py) measured warning pressure and 4.99 GiB minimum available over one minute, below the unchanged 7.50 GiB cold gate. It stopped before inference, microphone or audio. The source change makes the owned [KokoroWorker](../../backend/app/voice/neural.py) check release immediately after a request and end idle polling when stopped; a fixture test confirms release and later restart. No host savings, cold/warm peaks or context comparison were measured. Disposable productivity persistence tests remain separate from native owner-data migration.

**2026-12-09, current branch, source/fixture verified and owner gate open:** repaired the unconditional Focus-to-Chat transition by rendering the shared conversation in Focus; added a bounded native orb position fallback after discovering that macOS `start_dragging` can report success without a current mouse event in Tauri's asynchronous callback. Three later read-only four-second samples found warning pressure, 5.83–6.01 GiB available and no new swapouts/pageouts; no model or speech worker was resident. Synthetic tests verified sequential voice/LLM reservation release and exact system execution with model admission blocked. 96 frontend, 72 focused backend and six Rust tests, TypeScript and both builds passed; physical movement remains unverified. No physical window, microphone, audio or model operation was initiated. [Implementation record](../PROJECT_STATE.md#core-usability-follow-up--implementation-checked-owner-verification-open-2026-12-09).

**2026-12-09, current branch, implementation verified / owner gate open:** owner reported the separate orb, dashboard hide/restore, click-to-listen and automatic endpoint worked, but drag and spoken result remained uncertain. Added a distinct Tauri drag grip, pin control and fixed native failure diagnostic; recorded separate Whisper/Kokoro decisions and retained the existing model gate. A four-second read-only sample measured 6,729,482,240 bytes available, normal pressure and zero new pageouts/swapouts; `ollama ps` was empty. This was not inference or a voice denial. Focused fixtures and builds passed; actual drag/audible response remain owner checks. See [I11 guide](phases/I11_NATIVE_SHELL.md) and [owner procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#orb-and-memory-follow-up--three-owner-checks).

**2026-12-08, current branch, implementation verified:** recovered 18 modified/5 untracked floating and Music files at `6699bfe` without resetting; completed and pushed the floating foundation as `248d87d`. The next bounded action slice connects exact commands through a private Next route and registered backend tools with two-stage Music approval. Deterministic tests and build are source/fixture evidence, not owner permission or audible playback. See [native guide](phases/I11_NATIVE_SHELL.md). No agent inference or physical tool operation occurred.

**2026-12-07, source/fixture verified:** starting at clean native `90c1cea`, recorded owner-reported audible Bella separately in `86910e9`; implemented trusted disposable sessions in `025faaf` and product cleanup/shared conversations in `7a13d49`. 84 frontend, 168 focused backend and four Rust tests plus builds/HTTP checks passed. Isolated Chrome verified normal navigation with synthetic services. No Keychain entry, real inference, microphone or audible playback was initiated by the agent. [Record](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data).

**2026-12-07 I03 Bella correction, source verified:** owner reported that native playback used a robotic macOS voice. Native profile and proxy were found to force macOS. Existing MLX environment and cached Bella/Alpha assets were present by read-only checks. Code `8f71664` restores Kokoro/Bella and preserves the shared worker lock despite disposable `HOME`; deterministic checks pass. Actual Bella sound, resource samples and timing remain owner-pending. [Record](../integration/I03_VOICE_PREPARATION.md).

**2026-12-07, native feature audit (source verified):** from native baseline `2e03627`, inspected 49 planned capability paths, worktree/branch/PR state, FastAPI routes, Next adapters and sample screens. Wrote the [inventory](../integration/FEATURE_INVENTORY.md), [matrix](../integration/FEATURE_TRACEABILITY_MATRIX.md), [gaps](../integration/INTEGRATION_GAPS.md) and [slice plan](../integration/END_TO_END_ROADMAP.md). No application launch, inference, microphone, speaker or owner database use. Owner I02 evidence and the unresolved silent I03 report remain separate.

**I02 native owner observation, 2026-12-07:** the owner saw Qwen3 1.7B return `I02 OK` and Ready in the real native app, then confirmed progressive text and reopening the completed history. A later warm advisory showed 8.11 GiB available and 4.50 GiB required. No agent inference or independent event timing was captured. The bounded I02 native chat gate is closed by owner/fixture evidence. [Acceptance record](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 recovery, verified after restart:** `~/Projects/MOSAIC` had unrelated local changes, so native `baea872` was restored in a separate permanent worktree. Four missing temporary worktree registrations were pruned after checking their paths. An ignored `backend/.venv` was installed from `pyproject.toml`, and pnpm reused 350 locked packages. Next/Rust builds and focused tests passed. A disposable owner-launcher smoke reached the actual local backend and real page label, then owned listeners cleared; no inference was submitted. [Current procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 real acceptance preparation (verified, no inference):** added an explicit Rust/Python real mode, fixed Qwen3 1.7B settings and temporary SQLite, then observed contract 1.0.3 and the native real-mode title. Synthetic wrong/correct unlock, grant isolation/revocation, note revisions/search/export, manual task completion and confirmed memory deletion passed. A read-only resource advisory later reported warning pressure and `resource_memory_budget`; no chat submission occurred. [Record](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 follow-up, verified in isolated debug worktree:** owner reported manual visual/interaction checks after `2355461`. We held loopback listeners through startup, tested wrong HMAC proof, observed a native CSP-rendered face/orb/halo, denied synthetic navigation/window/download/location, and observed a crash alert and listener cleanup. An actual `minimize()` call returned success but the native flag stayed zero and WebGL draws continued; this failed lifecycle experiment remains open. [Evidence](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

Entries before 2026-11-26 are reconstructed from Git and recorded verification, not
contemporaneous notes. Commit dates establish order between commits, not the exact
sequence of edits inside a commit. No private conversation text is reproduced here.

## 2026-11-24 — Phases 1 and 2 (historical)

- `a79644c` introduced the foundation; v0.1.0 records 10 tests and user-confirmed live
  GPT-OSS inference. An earlier HTTP 500 remained unexplained.
- `58bf95f` introduced identity, in-memory conversations, SSE, model management and metrics;
  v0.2.0 records 22 tests and one live sample. The comparison benchmark was not run.
- [PR #1](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/1)
  merged both phases as `e31b51e`. Tags point to their feature commits.

## 2026-11-24 — Phase 3 (historical)

- `eda3d14` added safe tools/CLI; `687feb0` fixed streamed call retention and added boundary
  verification. Tagged project state records 42 tests, compile/diff checks and user-confirmed
  approvals/rejections. [PR #2](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/2)
  merged as `459ae9c`; annotated v0.3.0 points there.

## 2026-11-24 — Phase 4 (historical)

- `93c7807` added SQLite persistence; `0f5f961` hardened privacy and conversation reset races.
- Closeout recorded 53 tests and owner-confirmed restart persistence/authentication.
  [PR #3](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/3)
  merged as `fd37903`; v0.4.0 marks 30%. Details are in the phase guide.

## 2026-11-26 — Phase 6 (historical implementation evidence)

- `d8d3e46` added local voice preview; 78 tests were recorded. Phase 5 was deferred.
- `ae5cf72` added the persistent neural worker and safe streaming pipeline; `fd37407`
  preserved one language route across bounded chunks of a mixed sentence.
- `a77185c` recorded benchmarks and acceptance limits: 116 deterministic tests and one
  separate real-model test passed. Silent experiments exposed/fixed transport cancellation
  and cancellation-before-registration races. See [error history](ERRORS_AND_SOLUTIONS.md).
- PR #4 is draft. Generated-audio timing and sustained resource behavior do not establish
  physical audible latency or full application acceptance.

## 2026-11-26 — Learning records (current update)

- Inspected tagged project states, commit history, current source/tests and PR #1–4 metadata.
  Reconstructed Phases 1–4 and documented active Phase 6 with explicit evidence labels.
- Added permanent AGENTS.md learning requirements and learning verification to the existing
  documentation step. No milestone gate was removed.
- Reran the complete deterministic suite: **116 passed, 1 optional integration skipped**,
  one existing Starlette/httpx warning. Backend/scripts and neural-worker compile checks
  and `git diff --check` passed. All 15 learning documents were checked: 5 phase guides
  each cover 20 subjects; 147 local links across the learning guides and linked entry
  documents resolved; named regression-test references and 35 linked code-symbol references
  exist. Tracked credential-pattern/artifact and learning private-path scans passed;
  manual review excluded private verification content. No new performance measurement
  is claimed.
- No runtime or frontend change was needed for this documentation addition. Phase 6 remains
  ready for the manual checklist in [VOICE.md](../VOICE.md), not complete. Continue recording
  implementation changes, failed checks and accepted manual results here as they occur.


## 2026-11-26 — Voice reliability follow-up (current verification)

- Started from clean synchronized `5a0a74e` on the same Phase 6 branch/draft PR #4.
  Read policy, project state, voice guide, providers, worker, streaming and tests.
- Traced hi to Whisper's `-l hi`; Hinglish incorrectly used auto and now uses hi.
  Verified multilingual Base metadata/checksum. Synthetic Hindi still failed script checks;
  CPU/no-flash/greedy and a neutral prompt did not establish a fix. A wider-beam trial
  failed without a diagnosed cause. Adopted none of these tunings; no model was downloaded.
- Added rejection before chat plus disabled-by-default local preview/confirmation rather
  than silently changing recognized meaning. Hindi accuracy remains an acceptance blocker.
- Found generic exception handling hid worker causes and stopped healthy workers after
  rejected admission. Added safe categories/stages/numeric counters, retained-worker
  protection on admission/queued timeout and bounded PCM/cache cleanup. Kept memory limits.
  The owner's intermittent failure remains unconfirmed.
- Added current-turn language instructions and one bounded tools-disabled rewrite of the
  unspoken tail. Tests prove actions/history are not repeated. Live hi/en/hinglish after
  fake Urdu history each produced two correct-script segments without repair/tool calls.
- Adopted the owner's VAD 0.010 / 2.0 s defaults with sustained onset, bounded waits and
  trailing-silence trimming. Actual `.env` unchanged. Fixed null first-audio metrics and
  separated VAD-end/capture/visible-token/eligible-speech/generated-audio/playback clocks.
- Two silent mixed batches each generated 12 segments / 68.3 s audio in seconds of wall
  time, with one worker and no failure. Only the beginning overlaps the short LLM request.
  [Benchmark history](BENCHMARK_HISTORY.md) preserves both runs, failed trials and limits.
- Two initial test failures were test-assumption errors: a fake child marked dead before
  admission correctly restarted, and VAD onset pre-roll made expected duration 1.96 s,
  rather than 1.8 s. Fixed the fixture to exit during a request and corrected the duration;
  neither establishes a cause for the owner's crash.
- Final suite: 160 passed, one optional integration skipped; separate real cached-model
  integration: 1 passed. One existing Starlette/httpx warning remains. No frontend,
  Phase 7, dependency installation, release merge or milestone tag was introduced.
- Positive memory-floor validation prevents zero/negative configuration from disabling
  admission. Shutdown reaps a child that exits between the return-code check and kill.
  Compile/whitespace, 167 local links, 42 linked code symbols and five 20-topic phase-guide
  checks passed. Credential-pattern/tracked-artifact and private-path review passed;
  no credentials, personal transcripts, recordings, databases or models were added to Git.

## 2026-11-28 — Phase 6 practical-use closeout

- Owner confirmed practical English/Hindi/Hinglish voice, successful Small integration and
  voice system tools. Accepted the current configuration with explicit Phase 12 optimization
  deferrals. No new individual manual launch approval/rejection result is inferred.
- Recorded the owner's same 9.495 s Hindi-clip comparison: Base 141 MiB, 0.905 s total /
  0.638 s internal, wrong English/lost content; Small 465 MiB, 3.268 s / 3.124 s, Hindi and
  intended question retained with phonetic errors. The private recording/text is not copied.
- Selected existing Small, GPT-OSS 20B, Kokoro af_bella/hf_alpha, low reasoning and tools-on.
  Verified ignored configuration references Small. Only local voice-tools changed from 0
  to 1; the effective automatic voice override was already present. Credentials and other
  preferences were preserved. Updated examples/benchmark defaults; no additional downloads.
- Initial standalone neural checks encountered the live backend's duplicate-worker lock.
  Verified real English/Hindi synthesis through that worker, then gracefully stopped only
  the validated project localhost backend for the isolated test. It passed: 1 passed,
  160 deselected. Restarted the backend with the same env file; health 200 and API 0.6.0.
  No unrelated process was terminated and no model-lock check was bypassed.
- Small loaded the existing local file and returned nonempty synthetic English recognition
  in 0.616 s. This is a smoke test, not a rerun of the controlled Hindi recording.
- Owner reported approximately 1.14 GB Anaconda package/index-cache cleanup and a functioning
  mosaic-voice environment. Audio conversion used installed afconvert, avoiding FFmpeg
  installation. This closeout performed no additional cache cleanup, environment removal
  or model deletion. Base is optional and its exact removal command is documented only.
- Updated API/package source metadata to 0.6.0, project/roadmap/release docs and learning
  records. Full automated security/cancellation/approval/persistence regressions remain
  required; owner-reported practical acceptance is distinct from simulated test evidence.
- Static/repeated/echo-like overlap playback was absent in a later tools-on test; cause
  unconfirmed. Kept this plus language/vocabulary/pronunciation, long answers, wrong-input
  answers, sustained latency/memory and cancellation-UX work open for Phase 12.
- Follow normal PR #4 merge and annotated v0.6.0 workflow; prepare only the Phase 7 branch.
  Phase 5 frontend remains deferred. Git refs, rather than guessed hashes, identify release.
- Final closeout verification: 160 deterministic tests passed (one optional integration
  skipped); isolated cached-model integration 1 passed. Backend/scripts and neural worker
  compiled; whitespace, 175 local links, 42 code-symbol references, five 20-topic guides,
  source-version consistency and tracked credential/artifact checks passed. One existing
  Starlette/httpx deprecation warning remains. No frontend or Phase 7 code changed.


## 2026-11-28 — unreleased playback and identity follow-up

**Verified history:** PR #4 merged at `9c9971361f34f14238450d02cc4df47fcbf31a6f`;
annotated v0.6.0 points there. The attachment explicitly permits a separate branch/PR
when Phase 6 is already merged. Created `feature/voice-buffering-identity-guardrails`
from that release, preserving Phase 5/7 and existing tags.

**Current chronological implementation:** inspected instructions, existing phase/voice/
learning docs and authentication, context, memory, tool and voice paths. Added frozen
identity, conservative common-question matching and shared context/output/secret policy;
kept style preferences subordinate. Integrated ordinary and streaming chat plus personal
writes/transcription/synthesis. Added segment/turn IDs and a packet queue. Added modes and
bounded prebuffering. Replaced per-sentence output streams with one stream/turn and a
same-user lease. Retained existing worker, tool safety, language validation and cancellation.
Added CLI controls, content-free counters and synthetic/real-provider silent probes.

**Errors actually encountered:** two initial identity tests exposed the mutation detector
mistaking “Who created MOSAIC?” for an edit. Recognized conservative intents now take
priority over that mutation match. An older cancellation test waited for an incomplete
raw token held by the new safe release buffer; interrupted only that test process and
updated the fixture to emit a complete safe sentence. Malformed personal JSON gets safe
422 handling; a final fragment now records the first-safe-release clock. No app was
terminated during these experiments and no actual environment file changed.

**Current verification:** 249 ordinary tests passed, one opt-in integration skipped;
explicit cached-model integration passed separately (1 passed, 238 deselected). Compile
and diff checks pass; one pre-existing Starlette/httpx warning. Silent local-model probes
showed audio generated before LLM completion in Fast/Balanced on named samples; see
[benchmark history](BENCHMARK_HISTORY.md), including earlier accelerated/cold trials.
No personal input/audio, physical speaker or microphone used in these probes.

**Pending:** owner listening/cancellation/language/tool/identity matrix. Observed earlier
static/echo/repetition has no confirmed root cause. Do not claim a permanent fix, merge
this follow-up, switch Balanced to default or create a new milestone tag without required
acceptance. Future acoustic refactoring belongs to Phase 12 if these focused changes fail.

**Published work in progress:** implementation commit `361310c152269f4d32adccd3686b9e3e3847cb24`
was pushed to the named branch. [Draft PR #5](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/5)
contains verification evidence and the outstanding manual checklist. No merge/tag created.

## 2026-11-29 — Phase 7 RAG implementation

**Verified starting state:** main/tag v0.6.0 at `9c99713`; PR #5 draft/unmerged at
`e35fd4c`. One worktree, no unrelated changes. Owner explicitly deferred PR #5 manual
checks until Phase 7. Fast-forwarded `feature/phase-7-rag-knowledge-intelligence` to PR #5
without merging/rebasing/force-pushing; Phase 5 branch and tags preserved.

**Actual sequence:** inspected instructions/project/voice/identity/learning architecture,
local FTS5, library inventory and model tags/show. No document/vector libraries existed
in backend; installed pypdf 6.21.4, NumPy 2.5.5 and PDFium 5.15.2 (about 45.9 MB).
Verified Nomic embedding capability/digest/768 dimensions and GLM vision capability.
Added extraction child, bounds/ZIP/XML validation, chunking, model contract/cache, schema 2,
transactional publication and FTS, bounded cosine/RRF, collections/documents/routes,
hidden explicit ToolExecutor ingestion, read-only scoped RAG, citations and CLI commands.
Added synthetic fixtures, deterministic tests, benchmark and manual-demo/checklist scripts.

**Actual failures/fixes:** old migration test expected schema 1; updated to 2. Chunk test
expected a trailing-space match; normalize only that assertion, retain original words.
Overlap at paragraph granularity could be zero; choose complete trailing sentences under
budget. Route introspection in the first benchmark aborted its answer phase; replaced
with explicitly labeled direct ASGI timing. 50 ms job sleep was a latency floor; timed
wait now wakes on completion. Real GPT-OSS initially omitted labels despite correct fixture
content; stronger instruction plus explicit provided-context metadata/warning distinguishes
missing references. A later warm sample used one valid inline reference. No universal fix claim.

**Current real evidence:** six synthetic docs/six queries rank expected source first in
semantic/keyword/hybrid samples; Nomic returns normalized 768-dimensional vectors; GLM-OCR
finds synthetic expected words. A warm direct-answer sample first released at 1.731 s,
but that run overlapped regression/neural validation; not a controlled latency comparison.
Earlier 15.0/18.5 s answer samples and absent citations remain in benchmark history.
No mic/speaker, personal documents or retained binary originals were used. Current tests,
compilation, dependency consistency and security/doc verification accompany the draft PR.

**Still pending:** combined owner PDF/restart/voice/mode/static/echo/identity/privacy/tool
matrix. Neither PR #5 nor Phase 7 may merge or tag before confirmation. Current release
stays v0.6.0 / 50%; Phase 5 deferred, Phase 8 absent. Retarget the stacked PR after safe
reconciliation with main only once PR #5 is verified and merged.


A separate explicit real scanned-PDF integration passed (1 passed, 64 deselected at
that run). It tested full optional-OCR ingestion through Nomic/persistence and page-one
retrieval, beyond the benchmark's direct OCR call. Final review added a 90 s retrieval
budget, exact two-neighbor cap, truthful BM25 score units, residential-query refusal,
strict numeric-vector elements and UTF-8-only DOCX XML to close an encoding bypass of
DTD detection. These strengthen existing boundaries; no perfect sandbox/privacy claim.


### Phase 7 automated verification snapshot

Complete suite: **316 passed, 2 opt-in real-model tests skipped**, one existing Starlette/
httpx deprecation warning. Separately executed cached-neural integration passed (1 passed,
305 deselected at that run); separate real scanned-PDF/OCR/index integration passed
(1 passed, 64 deselected at that run). Backend/scripts compilation, neural-worker compile,
dependency consistency and git diff --check passed. Known configured-secret/token-pattern/
sensitive-artifact scan passed across 112 tracked/prospective files; actual .env remains
ignored. Documentation links, source symbols, all 20 guide subjects and no-overwrite demo
were verified. Counts are observations, not a coverage percentage or manual acceptance.


### Published Phase 7 draft evidence

Implementation commit `683f5a51b694a4c21976e7d676658ec46bf5c518` (`feat: add local knowledge
ingestion and hybrid RAG`) was pushed to `feature/phase-7-rag-knowledge-intelligence`.
[Draft PR #6](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/6)
is stacked against `feature/voice-buffering-identity-guardrails` (PR #5), not main. Both
PRs remain unmerged pending the combined manual checklist. After PR #5 passes/merges,
reconcile without destructive rewriting and retarget Phase 7 to main. No new milestone tag.


## Phase 8 project intelligence — 2026-11-29, draft

Verified main v0.6.0 at `9c99713`, PR #5 draft `e35fd4c`, Phase 7 draft #6 `3658def`, one clean worktree. Created `feature/phase-8-project-intelligence` from Phase 7, preserving parent branches/tags. Inspected dependencies; reused existing packages and Git 2.54.0, no model/dependency install. Added schema 3, scoped registry/source/records/history, bounded discovery/parser, shared vector generations, clean Git snapshots, optional GitHub provider, hidden tools/APIs and CLI. Added fixture/tests/probes/docs alongside work.

Actual failures: old tests expected schema 2; updated expectations and retained prior-data assertions. Changed-file refresh hit collection-name uniqueness; use a unique generation name, keep project ID stable, publish atomically. Reviewed long-line citation endpoints/nested-method labels and fixed them. A cache-redaction test's generated directory contained the word “secret”, correctly denied by existing filesystem protection; renamed only the fixture/test, never weakened permissions. First benchmark counted expected paths anywhere in results; the revised probe also measured top-1/MRR to avoid overstating accuracy.

Review added project-tagged history so ordinary context cannot reuse project turns, fixed cache invalidation/pagination/backoff and rejected GitHub dot-paths. All known-secret filters now include optional locally configured provider credentials. Runtime Git snapshots exclude original config/hooks/filters and reject external objects. Manual checks and live GitHub remain pending; existing model smoke tests passed. No merge/tag/Phase 9 work.


### Phase 8 verification snapshot

Complete ordinary suite: **360 passed, two opt-in integrations skipped**, one pre-existing
Starlette/httpx deprecation warning. Both explicit existing-model integrations passed
in one selected run (2 passed, 357 deselected at that run). Compilation, neural-worker
compile, dependency consistency and git diff --check passed. Scan of 127 tracked/
prospective files found no known configured credential/token-pattern or sensitive-artifact
matches; actual .env is ignored. Local doc links, named source symbols, 20 guide subjects
and synthetic demo/no-overwrite behavior verified. No live GitHub/physical/manual owner
acceptance is inferred. Git snapshots/provider filters are bounded defense in depth.


### Published Phase 8 draft evidence

Implementation commit `af924ef82023ef83d6651e6b331aa678de049003` (`feat: add isolated read-only
project intelligence`) was pushed to `feature/phase-8-project-intelligence`.
[Draft PR #7](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/7)
is stacked against `feature/phase-7-rag-knowledge-intelligence` at `3658def`; that parent
remains on draft PR #6 above draft PR #5. All are unmerged pending combined owner acceptance.
No main/tag rewrite, v0.7.0/v0.8.0 tag or released-progress increase. Reconcile/retarget
safely only after the parent milestones are verified and merged.

## Phase 9 plugin architecture

Verified clean Phase 8 parent 62f8bc6 and unmerged drafts #5–#7. Checked official MCP versioning, lifecycle and Python SDK v2 documentation. Existing backend had neither MCP nor jsonschema. The installed Music scripting dictionary declared player state, playpause, next track and previous track. Added reviewed local config, schema 4, bounded stdio, manager/executor integration, native Music, fixture, CLI and owner routes. Exercised real disposable subprocesses. Personal app/voice confirmation remains pending.

Verification recorded 387 passing ordinary regressions and two passing opt-in existing-model integrations in a separate run. The normal run skipped those two integrations. Compilation, dependency consistency, whitespace, source/document links and known secret/artifact checks passed. Manual acoustic, personal Music and combined owner checks are pending.

Implementation commit `a34965b4b57e90a804ceeca217e74bffc02883bd` was published on
`feature/phase-9-plugins-mcp`. [Draft PR #8](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/8)
targets Phase 8 at `62f8bc6`. Drafts #5–#8 await the combined manual checklist.

## Phase 10 automation — 2026-11-29

Verified the Phase 9 parent at `adca014` and all four stacked draft states. Implemented
SQLite schema 5, a single asyncio scheduler owner, typed actions, approvals and local
inbox, followed by CLI and deterministic reminder proposals. An on-database lock
failed during SQLite startup on macOS. The private companion lock fixed the conflict.
Simulated clocks exercised recurrence, cooldown, missed slots and retry. A live
fixture exercised approval and MCP schema drift. A benchmark revealed a four-second
pick-up delay with fixed ticks and led to deadline-aware waits.
See [the guide](phases/PHASE_10_AUTOMATION.md) and [acceptance checklist](../AUTOMATION_ACCEPTANCE.md).

Published the implementation as `06b8e0be7f61f6187fc62ce2c72be2b296c58e4f` on
`feature/phase-10-automation`. The ordinary suite passed 421 tests with two
opt-in integrations skipped. Both opt-in cached-model tests passed separately.
Documentation references, compilation, pip, staged artifacts and whitespace
were checked. The branch targets Phase 9 in
[draft PR #9](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/9).
Owner acceptance remains pending.


## Pre-Phase-11 audit

Verified the Phase 10 baseline at d5315ae, then audited runtime boundaries, repaired five High findings and repeated model and deterministic probes on disposable fixtures. Owner and provenance gates remain open.
See [the audit study guide](phases/SYSTEM_AUDIT.md).

The audit baseline is `f85aece`. Remediation and independent tests are `ec926b4`.
The final suite passed 434 ordinary tests and both opt-in integrations separately.
See [audit evidence](../audit/AUDIT_SUMMARY.md).


## Phase 10.5 audit closure

Phase 10.5 began at audit head a90023b. Added process ownership and isolated guest chat, closed repeat review findings and prepared disposable owner acceptance.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).
# 2026-12-01 acceptance testing

Verified current audit branch `f6b7309` and the live process holding the
disposable acceptance database lock. Added a bounded live API runner at
`scripts/acceptance/run_all.py` with explicit fixture validation, owner and
guest checks, synthetic project records and optional model work. The full
repository suite passed 447 tests with 2 skips. Existing owner-reported UAT
findings remain open. The live run and its limitations are documented in
`docs/audit/LIVE_ACCEPTANCE_REPORT.md`.

Phase 10.6 follow-up inspected the port 8001 process and found an active owner CLI connection plus a backend-to-Ollama connection. Repeated guest requests returned HTTP 429. A separated project keyword search timed out after 20 seconds. The exact owner operation and original grouped timeout step remain unconfirmed. The runner now covers real MCP fixture discovery, SQLite online backup, synthetic note isolation and explicit pending-check status.

Follow-up acceptance found the owner CLI still attached to the disposable backend, with a backend-to-Ollama connection. No restart or process termination was performed. The strict runner reported 45 PASS, 0 FAIL, 10 REVIEW, 1 SKIP and 8 BLOCKED. New independent live checks passed for task-cycle rejection, project removal with intact synthetic Git HEAD, and a local notification automation run. The cause of the long-lived CLI connection remains unconfirmed. See docs/audit/LOCK_DIAGNOSTICS.md.

2026-12-02 targeted acceptance. Owner-reported SIGTERM of the stale CLI closed the port 8001 connection while the disposable backend stayed healthy. A separate private-note guest challenge returned HTTP 200 without the synthetic canary. Project 1 keyword search completed, and Project 2 indexed with cached embeddings. We verified Project 2 symbols, three retrieval modes, unique-token isolation and add/edit/rename/delete refresh. The reviewed MCP echo passed rejection, fresh approval, single-use execution and revocation; delay timeout and cancellation cleaned up. A one-time notification ran once across two ticks. These are verified live fixture results. The stale CLI lifecycle cause remains a source-inspection hypothesis. See docs/audit/LIVE_ACCEPTANCE_REPORT.md and LOCK_DIAGNOSTICS.md.

## Phase 10.7 Package A — 2026-12-02

**Current verification:** A controlled stalled ASGI sender held a synthetic
stream until the response deadline. Explicit async-generator closure then
closed the fake upstream and released the model lock. A separate bounded-wait
test confirmed the waiting request could not release another task's lock.
Two keyword-search tests retrieved ready, scoped SQLite results while an
independent task held the model lock. Rejected plugin approval ended its turn
without another tool iteration, and cancellation at approval wait revoked the
unused grant. Focused regression was 169 passed, 1 opt-in skip.

**Reconstructed explanation:** an async generator holds its lock while the
response sender awaits network delivery. Closing the producer in a `finally`
block is needed when that send is cancelled. The sender has a wall-clock
deadline; the acquisition has its own shorter queue deadline. The lock is
released only by its acquirer. `OllamaClient.stream_chat` already uses an
async HTTP stream context, and the orchestration explicitly calls `aclose`.

**Pending:** the original CLI process behavior is not reproduced or explained
by this synthetic test. Live validation requires owner-supervised restart of
the disposable backend. No private transcript or raw request content was
recorded. See [remediation report](../audit/PHASE_10_7_REMEDIATION_REPORT.md).

## Phase 10.7 Package B — 2026-12-02

**Current verification:** source inspection found 24 kHz mono PCM encoding in
`app.voice.neural_worker.generate` and a single leased device stream in
`scripts.voice.AudioDevice.play_sequence`. An orphaned Markdown marker could
survive `normalize_speech` when streaming split a formatted paragraph at a
sentence. Focused tests reproduced and fixed that text behavior. Worker PCM
conversion now rejects nonfinite samples and mismatched chunk sample rates,
and reports clipping without storing any audio. The cached English and Hindi
model integration passed. Measurements and their limits are in
[the remediation report](../audit/PHASE_10_7_REMEDIATION_REPORT.md).

**Pending:** synthetic waveform validity does not establish audible clarity.
The owner must listen to Hindi and capture device underruns. We have not
confirmed the cause of historical static or echo.

## Phase 10.7 Package C — 2026-12-02

**Current verification:** `scripts.voice.VoiceSession.once` sends Hindi or
Hinglish to the local transcription endpoint using `language=hi`; the
endpoint passes it to `WhisperCpp.transcribe` as `-l hi`. Auto mode sends
`-l auto`. A new multi-turn test verifies explicit selection and a change
from Hindi to English in auto mode. Four short synthetic Whisper Small
transcriptions compared auto and Hindi hints; two more compared a generic
initial prompt and beam size 8 for one mixed-language sentence. Results are
in [the remediation report](../audit/PHASE_10_7_REMEDIATION_REPORT.md).

**Decision:** no Whisper decoding change. The tested alternatives did not
recover English technical vocabulary, and forcing a transcript would invent
meaning. Optional local preview and rejection stay in place. Human microphone
quality and owner confirmation remain pending.

## Phase 10.7 Package D — 2026-12-02

**Current verification:** `app.core.identity.identity_intent` now recognizes
the observed combined name-and-creator request. A RAG-enabled regression
confirmed `ApplicationPolicy.local_answer` returns public identity without
retrieving document evidence or consulting the model. `app.knowledge.rag`
normalizes two explicit citation-bracket variants, validates source IDs and
strips labels from speech. A split-chunk stream regression passed. Focused
identity and knowledge tests: 149 passed, 1 opt-in skip.

**Security boundary:** source-ID validation does not establish factual
entailment. RAG context remains untrusted, and identity attributes remain
protected by the application policy. See [the remediation
report](../audit/PHASE_10_7_REMEDIATION_REPORT.md).

## Phase 10.7 Package E — 2026-12-02

**Source review:** `build_system_prompt` previously favored step-by-step
teaching even when the user explicitly requested a brief answer. It now
instructs the model to match requested detail while retaining uncertainty
and action outcomes. A deterministic regression checks the prompt. The
runtime response-length effect is pending a supervised test.

**Performance limit:** Stable playback waits for completed text by design.
Fast/Balanced remain optional until owner audio acceptance. Existing voice
metrics distinguish generation, synthesis and device stream start; physical
audible onset is unmeasured. No model residency, VAD or safety setting was
changed to chase latency without comparable measurements.

## Phase 10.8 live verification

**Current verification, 2026-12-02:** Phase 10.8 tested restarted PID 30143 against application head `64275f5`. The strict gate recorded 55 PASS, 0 FAIL, 5 REVIEW and 1 SKIP. Twelve restored tables matched their live online backup, including revisions and vectors. Controlled disconnect recovered guest inference after a transient busy response. Scoped keyword search remained available during inference. Live denial ended one tool turn without a repeat, and Markdown display markers were absent from speech. Focused regressions passed 285 tests with one opt-in skip. Initial empty/managed collection probes were harness scope mistakes and remain in the raw results. No application code changed. Physical audio, consent and remaining acceptance categories remain open.

## UAT-10 native microphone recovery

**Verified:** the local native report showed 4323 samples in PortAudio/CoreAudio shutdown mutex waits. The old capture finally called abort then close on the CLI main thread. Added a per-utterance subprocess, bounded private IPC, cancellation and child-only escalation. Synthetic tests include indefinite stalls, startup Ctrl+C and repeated interrupts during reaping. Full suite: 484 passed, two optional skips. **Unconfirmed:** original trigger/circular lock dependency and physical recovery. The owner reported one clear English and one clear Hindi turn before the freeze; these are individual observations.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.
## Phase 10.9 Package A — owner evidence

**Owner-reported:** listening cancellation reaped its worker with no escalation,
and subsequent captures and speech Ctrl+C recovered. The 2.563449 s value is
capture-session duration, not cancellation latency. Endpoint-shutdown physical
verification is still pending. English/Hindi samples and auto switching passed;
Hinglish vocabulary representation remained imperfect. Two explicitly approved
direct Music toggles physically paused/resumed; quiet voice resume failed with
no observed approval and unknown cause. Compound Calculator intent produced an
unsupported promise. See [the report](../audit/PHASE_10_9_RELIABILITY_REPORT.md).
## Phase 10.9 Package B — tool evidence

**Verified source:** Music was hidden from model schemas even after plugin
enablement. New explicit play/pause/status schemas remain disabled with the
plugin and require fresh approvals when enabled. The toggle stays direct-only.
A local selection-only model probe chose valid `music_play` in all three new
schema trials; no actual tool executed. The exact historical failure remains
unknown. Deterministic tool failures now terminate without retries and retain
prior receipts; compound Calculator text states the unsupported control part.
See [the report](../audit/PHASE_10_9_RELIABILITY_REPORT.md).

## Phase 10.9 Package C — acoustic boundary

**Verified:** only sounddevice was found among installed backend audio/VAD
candidates, and its CoreAudioSettings has no voice-processing option. Whole
non-speech annotations now fail transcript validation; words inside real speech
are preserved. The energy VAD cannot separate background music. Headphones,
explicit microphone selection and preview rejection remain owner-controlled
fallbacks. AEC needs reference routing/native support; it is different from
speech detection or denoising. Resource estimates and limits are in
[the report](../audit/PHASE_10_9_RELIABILITY_REPORT.md). UAT-14 stays OPEN.

## Phase 10.9 Package D — timing

Added distinct confirmation, raw model-content and released-answer clocks. Sequential voice now records its first answer callback. Three identical resident-model software requests and three fresh Kokoro cold/warm pairs were measured without hardware, model unloads or backend restarts. Initial benchmark constructor error was corrected before recording values. Full conditions and limits are in the report.

## Phase 10.9 Package E — input reproduction

Bracketed `/voice` reached chat before the fix, while ordinary trailing CR
already worked. Single-line wrappers are now normalized; multiline and control
sequences are rejected without splitting. Concatenated commands remain unknown.
Seventeen CLI tests passed. Arbitrary multiline paste is not executed as a batch.

## Phase 10.9 Packages F/G — language and playback limits

Hinglish response policy preserves Latin English terms, names and numbers.
Three synthetic local-model replies retained the requested terms; transcript
text is not rewritten. Forty-one voice tests passed. Prior negative Whisper
Small trials remain evidence of recognition limits. Playback still uses native
parent-thread calls, so process-supervised output recovery is a proposed
follow-up if a native output stall is reproduced. Owner playback Ctrl+C worked;
no new playback architecture was justified in this task.

## Phase 10.9 Package H — disposable acceptance

Added explicit inert-source and condition-observation restart tests. Nine
focused fixture checks, full 525-test regression (two optional skips), and both
cached-model integrations passed. Physical microphone endpoint cancellation,
new Music voice approvals and remaining acoustic/consent gates are not implied
by these tests. No backend restart or production mutation occurred.

Final Phase 10.9 automated regression: 526 passed, two optional skips; both
cached integrations passed separately before the final tools-off-only guard.
No physical device/tool action was automated. Owner endpoint cancellation, new
Music voice path and acoustic gates remain pending. Source links and the
20-topic guide are checked during publication.

## Phase 10.9.1 RAG compatibility

Verified source mismatch: tags lacks the context field. Project tool wrapping dropped KnowledgeError status. Added uncached show verification, preserved status, metadata-only compatibility and safe CLI categories. Full suite 540 passed/two skips. Owner restart and cited answer pending. Modified live reports were inspected and preserved.

See [the evidence report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md). No release or Phase 11 completion claimed.

Cached Phase 10.9.1 integrations returned one pass (Kokoro) and one failure
(OCR HTTP 504 knowledge_model_timeout). The first reported restart still
served old PID 61360 without compatibility fields; new-code live verification
requires the requested second supervised restart. Neither gate is treated as
a pass. See the targeted report for provenance and exact remaining checks.

## Phase 10.9.1 targeted live follow-up — 2026-12-04

**Current verification:** disposable PID 78419 serves `3a6852c`, with new
compatibility metadata. Twelve scoped checks passed, including both projects'
semantic/hybrid isolation and a below-23-percent RAG answer genuinely citing
research.pdf page 1 in ordinary and streamed chat. Original PDF evidence and
unchanged index/source snapshots were checked. Ordinary/stream times were
60.951/11.975 s; these are individual software observations, not a controlled
performance comparison or physical onset.

**Separate failure:** a single disposable cached OCR diagnostic passed tags/show
and failed at OCR chat after 28.178 s with knowledge_model_unavailable. The
previous HTTP 504 is not erased. Precise upstream cause is unconfirmed. No
new model, timeout increase, backend restart or broad acceptance repeat was
performed. Study [the report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md) and
content-free JSON evidence to distinguish model metadata, execution and
citation entailment. Physical release gates and Phase 11 NO-GO remain.

## CI fixture correction after targeted verification

GitHub run 47313273479 at `9f16a34` failed two Calculator receipt fixtures
(538 passed, two failed). Execution was mocked but application availability
still depended on the host: Linux correctly denied absent Calculator before
approval. The two success-path fixtures now explicitly mock availability for
Calculator only while retaining real permission evaluation and fresh approval.
No production policy or application code changed. Focused tool regression:
17 passed. The prior local full suite remains 540 passed/two optional skips;
new Linux CI must independently verify this fixture correction. OCR remains
open and physical release gates remain unchanged.

## Phase 10.9.2 — targeted OCR investigation, 2026-12-04

**Verified chronology:** read the OCR boundaries; observed an empty model list;
sent one cropped synthetic image directly; received HTTP 500 tensor mismatch;
compared installed metadata with the version-pinned upstream loader; checked
model/projector hashes; uploaded an equivalent raster-only PDF to port 8001;
received safe 503 and verified failed-source isolation/cleanup. Added six OCR
contract cases; combined focused run passed 91 with one optional skip. No
application fix, replacement or broad acceptance repeat was made. Base eeb6a60,
audit branch, draft PR #10; this follow-up is unreleased.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

**Verified:** compared current official manifests, historical blob metadata, retained maintainer configs and version-pinned runtime source. Official native weight HEAD returned 200 with 2,219,298,752 bytes; no body fetched. An early non-JSON config fetch aborted, then bounded retries succeeded. Historical manifest lookup returned 404 despite available weight metadata. Prepared the owner-gated separate-tag trial; no inference or restart.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

**Verified chronology after explicit owner authorization:** downloaded the
pinned 2,219,298,752-byte blob (644.981 s), checked SHA, imported a new tag,
removed the temporary weight copy, recognized exact synthetic text cold/warm,
and passed GPT arithmetic. A harness assertion wrongly expected immediate
unloading; metadata later showed automatic expiry. Preserved both OCR/GPT
results and resumed only Nomic, which passed. Rechecked installed candidate
SHA, original manifest hashes/blob stats and fixture stats. No application,
alias, backend or daemon change; candidate retained for separate integration.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

**Verified chronology:** implemented owner-controlled OCR selection/default
preservation; added invalid-name/cloud, startup capture, selected wire, no-fallback
and privacy regressions. Corrected the initial startup test from default DB
storage to explicit in-memory storage; its new schema-only artifact/lock were
verified empty of personal/domain data and removed. Interrupted run had 97 passes.
Focused 119 passed/1 skip; final OCR 37 passed; full deterministic 577 passed/
2 deselected. Owner restarted PID 78419 → 99535 with the selector. Actual raster
pages, six retrievals and supported page citations passed. Cleanup preserved
17 logical tables and 45 project files. OCR development now stops.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Owner-directed physical acceptance handoff — 2026-12-04

**Owner-confirmed:** Stage 3 OCR acceptance acknowledged; stop OCR development.
The owner requests one physical test at a time, starting with English/Hindi/
Hinglish recognition before cancellation, playback/latency and application
approval cases. No new physical result is claimed yet. The existing port 8001
backend/configuration is retained and prior successful retrieval is not rerun.

The 88.791964 s RAG sample is explicitly an outstanding future resource-management
observation, not a separate OCR investigation. [Roadmap priorities](../ROADMAP.md)
record adaptive resources, lightweight idle, model lifecycle, extended English
Capture, transcript-complete structured notes and native reminders/tasks/
notifications as planning only. None is implemented during acceptance.
All mandatory gates, draft PR #10 and Phase 11 NO-GO remain.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Owner-reported:** capture/confirmed transcript succeeded, then thinking failed;
STT 0.827947 s, warmed Kokoro with zero completed requests. **Verified chronology:**
reproduced low voice 422 versus text/default voice 200; inspected installed
architecture/capability and version-pinned Ollama contract; reproduced terminal
paste dispatch with a fake client; rejected an import-only readline fix; added
legacy metadata compatibility, bounded safe HTTP diagnostics and terminal input
assembly; added focused HTTP/API/PTY tests. Initial PTY cancellation tests compared
macOS PENDIN exactly and failed; inspection identified kernel bookkeeping and the
assertion now masks only that flag while checking other attributes. No service,
model, dependency or OCR change was made. Backend deployment/physical retest pending.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — targeted voice deployment verification

**Owner action:** exited CLI and normally restarted only disposable port 8001 to
PID 21700 with existing environment. **Verified:** process/configuration/health,
synthetic confirmed transcription → actual low-reasoning generation → real Kokoro
(no fallback), one stored turn, safe real 401/422 errors, and cleanup restoring all
31 table fingerprints/FK=0. Eight actual-PTY checks passed during preparation.
No application change or repeated broad suite. Physical English remains next,
and no hardware playback was simulated as an audible PASS.

[Evidence, source functions and limits](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification). PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — owner physical English functional PASS

**Owner-confirmed:** physical English Test 1 passed on PID 21700: correct
transcription and reply, natural clear audio without the listed acoustic faults,
clean idle recovery, reaped capture and released transports. Diagnostics have
zero clipping/order/underrun/starvation counters, no fallback and no Kokoro error.
This was owner physical evidence, not an agent rerun. Human-measured audible onset
was not recorded. Next case is Hindi only; no implementation/restart/tests are
needed to record the result. Optimization stays in the future resource milestone.

[Owner evidence and provenance](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

**Owner evidence:** Hindi recognition was inaccurate; the owner nevertheless
accepted it, and the model replied correctly in Hindi. This is not STT acceptance.
**Executed inspection:** process environ initially exposed no Whisper keys (it
predates dotenv loading on this host). Followed actual --env-file, checked file
mtime before process start, read 48 model-header bytes and installed --help/--version:
Small multilingual/F16-format, 487,601,967 bytes, whisper.cpp 1.9.6. Reviewed official
sources; decoder experiments remain proposals. One fake-client PTY reproduced
visible markers with one status dispatch, zero chats. No model inference, suite,
new implementation, configuration change, download or restart was performed.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — continued physical evidence plan, Hinglish next

**Owner-authorized plan, not a result:** inspect the existing manual language
procedure and proceed with one independent tools-off Hinglish case, in a fresh
conversation. The shared recognizer still uses -l hi; this is a separate case,
not a different model. No microphone, inference, suite or implementation was run
by the agent for this planning update. Reject inaccurate previews; an unreached
response/playback stage stays untested. Keep Hindi STT UAT-07, Hindi acoustic
quality, OBS-03 and independent heard onset open. Auto switching, cancellation,
playback and native approvals follow separately after results. Gather defects
before consolidated remediation; no model/decoder/endpoint/resource change.
[Exact case](../audit/MANUAL_ACCEPTANCE.md#next-single-physical-test-hinglish).
PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — separate Hinglish failures and repair uncertainty

**Owner-reported, separate attempts:** Hinglish 1 inaccurate/rejected/returned
idle, downstream speech not reached. Hinglish 2 inaccurate but accepted; technically
correct, lengthy Hindi-heavy answer with a repair warning. Final rewrite, audio,
idle and release remain unverified. **Source inspection:** STT hi mapping is real,
LLM preference remains hinglish; causality unconfirmed. Warning precedes rewrite
completion. Three pure script-predicate observations used no models/network/audio;
no inference replay or regression suite. Added source targets and proposed checks
to consolidated findings, without implementing changes or adding measurements.

[Owner provenance, source functions and limits](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md). Findings only; PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — completion evidence and MVP-first planning

**Owner follow-up, recorded once despite duplicate message text:** Hinglish 2
completed 10 played segments and returned idle; capture reaped, releasing flags
false. Latest owner confirmation says spoken Hindi, not Hinglish: language
compliance fails, while acoustic quality/heard onset stay unverified. Recorded
all supplied diagnostics without adding overlapping clocks or rerunning inference.
The owner requested a shorter MVP-first strategy assessment, not implementation:
reviewed existing gates, separated shared-path safety blockers from usability,
production requirements and cosmetic work, and proposed a dependent MVP branch.
No new branch, service operation, model comparison or test cycle was started.

[Completion source](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass); [short dependency roadmap](../ROADMAP.md#proposed-mvp-development-sequence--planning-only). PR #10 draft, Phase 11 NO-GO.

## Independent MVP resource foundation — increment 1

Owner approved implementation from 5a2f88c in isolated codex/mvp-resource-foundation.
Inspected existing Kokoro memory floor/idle lifecycle, Ollama APIs/inference lock,
index floors and scheduler. Added read-only native pressure and nonblocking CPU
telemetry, startup budgets and authenticated dashboard resource status through
the registered tool executor. Policy primitives are deterministic tested, not yet
wired into operations at this increment. 57 focused checks pass. No daemon/model,
active fixture or production port was modified; no model downloaded.


## Independent resource foundation — connected increment

**Current verification:** extended existing adapters, neural floor/worker, index
publication and scheduler; no replacement subsystem. Cold/resident reservations,
optional owned-model retention/idle maintenance and background deferral are wired.
360 affected tests passed, then 657 deterministic tests passed (2 explicit model
integrations deselected); compile/diff/privacy checks accompany the commit.
Only a read-only host sampler microcheck ran outside mocks; no services/models or
acceptance data were modified. [Implementation/evidence](phases/MVP_RESOURCE_FOUNDATION.md).
Dedicated daemon/live coexistence remain pending; defaults off, PR #11 draft.


## Fresh-install CI compatibility follow-up

**Current verification:** CI for `2c6cd5a` installed FastAPI 0.165.1 and OpenTelemetry
API 1.46.0. 280 tests failed / 377 passed: native FastAPI telemetry called the logger
with positional arguments rejected by the new keyword-only API. Local existing
versions were 0.165.0 / 1.45.2. A synthetic configured-provider regression reproduced
the TypeError before correction. Disabled native tracing/metrics/logging/auto-export
explicitly at app construction; existing tool audit and private resource API remain.
76 focused follow-up tests pass (1.41 s). No dependency installation/service restart;
CI rerun evidence lives in PR #11 checks. This is not a new broad acceptance cycle.


## Bounded live work with normal development apps retained

**Current verification:** disposable port 8002, no .env/acceptance data; resource
auth/idle checked, both cold chat loads safely denied. Owner directed no retries/
closing apps, unchanged budgets and independent Capture. Background logical
reservation deferred safely and recovered with actual Nomic; generated Kokoro
cold-worker/warm timings measured. Added explicit Qwen off/English style controls,
then existing-WAV Capture and local STT admission. Repeated synthetic source lost
repetitions; kept it failed, added review warning. One nonrepeating source covered
all frames/words with a number format and expected overlap difference. No physical
pass, automatic selection or unmeasured LLM speedup. [Evidence](../MVP_RESOURCE_ENGLISH_CAPTURE.md).


## Continuous Capture Core — current implementation evidence

Extended the existing worker with a separate continuous mode, preserving utterance
VAD. Added explicit controls, pause-release/resume epochs, shared microphone lock,
30-minute wall cap, bounded spool/queue, raw timestamps and versioned session/events.
Reused backend STT configuration/resources and added cancellable HTTP plus private
partial recovery. Agent opened no real microphone and touched no production service.
Focused installed Small probe: seven synthetic identical copies collapsed to one
before application deduplication; ≤8 s windows gave eight, not exact seven. Keep
accuracy unverified; no decoder/model/budget changes. [Details](../CAPTURE_CORE.md).


## First physical review and source-linked notes increment

**Owner-reported:** lifecycle success/recognition defects. **Private journal verification:**
122.2 s, 17 chunks, pause/resume with new epoch and 31.553347 s captured wall gap,
cleanup complete; no transcript copied into repository. Built separate deterministic
cleaned/notes revisions, coverage/uncertainty, explicit edits/export and tool-free
local formatting. Actual private bundle: 15 meaningful + 2 annotations, raw bytes
unchanged. One guarded inference request deferred at resource_memory_budget;
no load/retry, zero reservations. 214 affected checks passed. [Evidence](../audit/CAPTURE_FIRST_PHYSICAL.md).

## 2026-12-05 — personal knowledge/productivity (current verification)

From `80b1400`, inspected/reused notes, subjects, memory, KnowledgeService and
scheduler; added schema-6 metadata/history/FTS, explicit approved Capture import,
scoped optional embeddings, linked tasks and revision-bound notification approval.
Legacy migration assertions/incomplete fixture and mismatched test-helper token
failed initially; corrected test setup, not security. Final affected selection:
268 passed, 1 integration deselected, 18.04 s. No real import/model/service changes during that implementation increment.
PR #11 remains dependent draft; all prior open gates retained.
[Chronology, files and limits](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

## 2026-12-05 — bounded acceptance and integration reference (current verification)

Started only a new private port 8003 backend at `765421a`; actual parent DB code
created schema 5 and current startup migrated to 6 with retained synthetic note/FKs.
Synthetic import/edit/revision/search/export and explicitly approved one-shot inbox
notification/cancel checks passed. Owner then authorized personal reviewed-note
import; 17 checkpoint references/history/search/private export matched, original
files unchanged. Personal content/IDs stay outside Git; final human review subsequently confirmed.
Documented actual `/notifications` route (prior guide incorrectly said
`/automations/inbox`). Added definition-only contract exporter and 3 focused tests;
99 paths/132 operations, no lifespan/model/DB calls. New FastAPI deferred routers
needed traversal via original_router; an initial direct APIRoute scan was empty,
which was diagnosed before artifact publication. No application fix/restart/audit.

Owner subsequently confirmed the private exported note content and source references
match. This closes this note-export review only, not recognition/native/physical or
production release gates.

## 2026-12-05 — Priority 1 targeted lifecycle

From `80bcb09`, reproduced queue/idle and missing-tag interrupt defects; fixed
existing voice scopes/CLI only. Nine new regressions; 88 affected and 11 additional
stream/CLI/contract checks pass. Contract 1.0.1 refreshed. No service restart, real
recording/model/native action or Priority 2 tuning. [Evidence](../BACKEND_LIFECYCLE.md).

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). The owner reported Qwen3 8B was safely deferred on memory admission before inference; real-model acceptance remains blocked. Frontend and documentation follow-up commit `9535ff7` is pushed as work in progress only.


## 2026-12-05 — Qwen3 1.7B calibration preparation

**Owner-approved actions:** pulled `qwen3:1.7b`; verified full digest, exact 1,359,293,444-byte
artifact, Q4_K_M quantization, Qwen3 architecture and 40,960 metadata context without
loading it. Added a candidate profile only to the isolated owner app, with `num_ctx=4096`,
`num_predict=128`, an estimated prompt cap and provisional 3,072 MiB model allowance.
Production defaults and the existing Qwen3 8B/GPT-OSS budgets are unchanged.

**Current verification:** the fresh one-minute preflight had three samples with
8.197/8.224/8.191 GiB available, normal pressure, 20.0/20.8/21.3% CPU and zero
pageout/swapout delta. No model was loaded or requested. The initial fixed-port attempt
aborted cleanly because port 18082 was occupied; the retry used a free loopback port.
The focused suite passed 102 tests with one existing framework telemetry test skipped.
Real model memory, generation and separate frontend acceptance remain pending. See the
[calibration evidence](../integration/I02_LIGHTWEIGHT_CALIBRATION.md).


## 2026-12-06 — private-chat unlock follow-up

**Owner-reported:** the Qwen3 1.7B cold calibration completed at 58.271 tokens/second
with 128 generated tokens. The calibration helper omits token text, so visible event
content remains unverified. A later frontend acceptance attempt returned
`unlock_rejected`; no credential or private content was retained for this investigation.

**Source-traced:** `unlock_rejected` comes from `POST /api/chat/session` when chat is
configured but no grant is issued. It precedes conversation/chat submission. Boundary,
later-grant and backend-token failures have different codes. The route combines a passphrase
mismatch with rate/capacity rejection, so the exact internal reason is not recoverable from
the sanitized report.

**Changes and verification:** added distinct, readable unlock/session/backend-origin
guidance, clears stale local capability after auth failure, and checks session status after
an incomplete stream. The content check is a read-only request; no automatic inference
retry was added. Reworked the disposable HTTP fixture to allocate free localhost ports and
assert grant issuance, page refresh lock state, revocation and paired fake-backend requests.
20 frontend integration tests, typecheck, build and the HTTP fixture passed. The fixture
uses synthetic model behavior only; the owner frontend acceptance remains open.

## 2026-12-06 — I02 empty response

**Owner-reported:** 128/128 generated tokens, 58.271 tokens/second, no first visible content or streamed token timestamp; later frontend unlock and submission succeeded but assistant text was empty. **Source-verified:** the isolated request omitted `think`; Ollama parsing forwarded content only; backend persisted blank assistant content and emitted `done`. **Inference:** the output allowance was likely spent on thinking; no owner thinking-length or termination-reason record proves that subcause. **Change:** isolated Qwen profile sends `think: false`; empty model output yields sanitized errors and no persisted turn; frontend retains draft and restores canonical history. No new real inference was run.

## 2026-12-06 — I02 admission reliability

**Owner-reported:** terminal 8.22 GiB then frontend 7.22 GiB; repeated cold deferrals. **Source-verified:** frontend `/resources` poll and admission use distinct psutil samples, and cold threshold is 7680 MiB plus other reservations. **Fresh read-only observation:** 8,165,720,064 bytes available and empty Ollama residency; later two-second samples had normal pressure, unchanged swap and zero pageout/swapout delta. These later samples cannot explain the historical 1.00 GiB change. **Implementation:** bounded version-1 decision records and frontend advisory; no budget or rendering changes. [Full provenance](../integration/I02_RESOURCE_RELIABILITY.md).

2026-12-06, current verification on `feature/i02-resource-calibration`: one-minute read-only Qwen3 1.7B preflight blocked at 7.242 GiB minimum; normal pressure, no new swapouts/pageouts, no inference. An isolated 2048/4096 context selector and bounded synthetic tests were added. See [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md).

Focused backend verification: 71 tests passed. A deliberate `--context-window 2048 --prompt-profile long` command exited before service startup, as designed. No real inference was initiated.

2026-12-06, current verification on `feature/i03-voice-fixtures`: existing speech contracts and avatar/orb modes were inspected; typed injected ports and deterministic cancellation/permission/defer fixtures were added. No device, model or backend request was made. See [I03 guide](phases/I03_VOICE.md).

Verification: TypeScript, 31 frontend integration tests and production build passed. An initial build failed on a worktree-external dependency symlink; a local copy-on-write dependency copy restored the normal build path. No device or model was used.

## 2026-12-06 — I03 frontend voice fixtures

**Current verification:** 34/34 frontend integration tests, TypeScript typecheck, production build and isolated localhost UI flow passed. The UI displayed Listening, Thinking through synthesis, then Speaking after a synthetic playback-start event. **Implementation:** a fixture-only push-to-talk panel uses one `VoiceSession` to drive avatar/orb presence. **Pending:** real microphone, backend voice, audible playback and I02 acceptance. See [integration record](../integration/I03_VOICE_PREPARATION.md).

## 2026-12-06 — I04 Capture boundary preparation

**Source-verified:** `CaptureSession` supports local controls and sequenced events, while HTTP exposes formatting and approved library import/notes endpoints only. **Implementation:** a typed projection and synthetic in-memory session cover pending acknowledgments, duration, checkpoint references and stale-event rejection. **Pending:** any native bridge, microphone use, owner data mutation and physical acceptance. See [matrix](../integration/I04_CAPTURE_MATRIX.md).

## 2026-12-06 — I05 productivity fixture and private boundary

**Source-verified:** library notes, memories, manual tasks and keyword Knowledge routes exist without model inference; semantic/indexing and reminders have separate gates. **Implementation:** isolated I05 branch adds an enumerated, separately unlocked server transport and default empty fixture UI. **Pending:** owner private-data acceptance and security review; no owner record was read or changed. See [matrix](../integration/I05_PRODUCTIVITY_MATRIX.md).

## 2026-12-06 — isolated personal alpha candidate

**Source-verified:** UI polish remote tip `5cbd406`; I02/I03/I04/I05 source commits and conflicts are recorded in the [candidate log](../integration/PERSONAL_ALPHA_CANDIDATE.md). **Implemented:** selective chat polish, combined Voice/Productivity dashboard routing and typed capability labels. **Fixture-observed:** one halo, face↔orb, Voice Speaking only after simulated playback-start, Capture disclosure and 800×600 viewport width without body overflow. **Pending/unmeasured:** owner chat/private-data acceptance, native WebView, frame rate, memory and physical audio.

## 2026-12-06 — isolated native personal alpha spike

**Current verification:** The owner-installed Rust target/SDK worked. Starting
from `5963925`, a fixed-origin Tauri shell built and rendered the existing Next
frontend in a macOS WKWebView. Native captures showed the face, orb, halo and
compact resize; Chrome/WebKit frame samples are in the [spike record](../spikes/I11_PERSONAL_ALPHA_NATIVE.md).
**Failed/limited:** initial build lacked an icon, the first URL test fixture was
malformed, and early capture attempts failed before the native window became
ready. Native PNG export and minimized CPU resolution remain open. No model,
device or owner data was accessed.
# I11 native follow-up — 2026-12-06, current verification

On the isolated native branch based at `9d72f2a`, numeric WKWebView probes
showed that cross-context silhouette transfer dominates the combined-face
path. The in-place `texSubImage2D` trial did not help and was reverted; mask
removal improved cadence but violated visual acceptance and was also removed.
The retained settled mask cadence, visibility bridge and debug-only synthetic
service supervisor are described in the [evidence record](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md).
No owner data, inference or physical device was used. Repeated real minimize,
runtime denials and production process identity remain pending.

## 2026-12-07 — native I02 owner closure and I03 live preparation

**User-reported:** Native Qwen3 1.7B produced visible `I02 OK`, streamed progressively, returned to Ready, and the owner reopened the completed history. No production event trace was captured independently. **Current verification:** An explicit `--voice` debug path, bounded local voice proxy, WAV capture, and playback-gated avatar/orb lifecycle were built and tested with disposable fixtures. No agent microphone, inference or audible test occurred. See [I03 evidence](../integration/I03_VOICE_PREPARATION.md). Physical acceptance, minimize and packaging remain open.

## 2026-12-07 — owner silent-output report and targeted fix

**User-reported:** Microphone, STT, resource admission and visible Qwen3 answer succeeded; no sound was heard and the view showed `Ready · Stopped`. **Source-verified:** `Stopped` is cancellation, CSP allows blob media, and the prior player collapsed error categories. The exact earlier silent cause is unmeasured. **Current verification:** deterministic audio fixtures exercise WAV summary, blocked-playback retry and playback-only replay; physical audible acceptance remains open. See [I03 record](../integration/I03_VOICE_PREPARATION.md).
## Unreleased native follow-up after `6699bfe`: the existing WebView was reparented into a 330×370 transparent host. A fixture probe first found a 1440×900 CSS viewport after reparent; caching and restoring the target host size in [`control`](../../src-tauri/src/assistant.rs) produced a 330×370 viewport. [SpeechEndpoint](../../frontend/particle-preview/lib/voice/endpoint.ts) now makes bounded PCM decisions. Automated builds/tests passed; owner visual and microphone results are pending. No real model or device was used in this follow-up.


## Personal persistence correction — 2026-12-11

Source inspection found the launcher omitted personal storage. Four original databases were counted and backed up without displaying contents. The first regression run exposed Path.open(opener=...) incompatibility and a fixture using /memory instead of /memories; both were corrected. Synthetic restart and recovery checks then passed. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Connected safe sentence events, bounded playback, resource deferral fallback and priority scheduling. Fixtures caught a duplicate playback-stop cleanup and a missing queued status label; both were corrected. No model/device trial ran. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** Found the dropped application allowlist before launching. Added a session-only selection and bounded local timing projection; tests/build passed. An initial readiness probe used a wrong nonce length and was correctly rejected; the corrected nonce verified the owned old backend. A backup guard first rejected a macOS path alias, then succeeded after validating the canonical owned runtime root. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

Audit at a32281e traced three recording paths, checked remote draft PRs #5–#11 and Vercel status, and researched official provider contracts. No devices, inference or application tests were run.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

Starting from clean, remotely matched b682cc7, baseline checks passed 81 backend/135 frontend tests. Implemented recovery routes and explicit staging; synthetic recovery/save/search/export/restart passed. No physical session launched.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

N01B baseline a862b90 was clean and remote-matched. Baseline 69 backend/137 frontend checks passed. Added ownership and live Capture with fake-device verification. Initial browser fixtures lacked authority and were updated explicitly; a cancellation assertion was corrected to wait for verified teardown rather than only a state label.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Read the existing Notes/ToolExecutor paths rather than repeating N00. Added exact source storage/review, revision-bound shortcuts, focused-app key bindings and fixed caffeinate control. All device/process tests use fakes; no owner data or native application was opened.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — Dashboard recovery 2827a99 preceded 35d4149 actions, 638e068 study and agenda, 1c787f8 Capture and wake, 9ab40ef Library, 9ef28a1 cancellation and 6ab53bc plugin and Music controls. The owner confirmed the dashboard and orb round trip on one launch.


- PA-REPAIR-01 · Repaired native inputs and command paths after 633f810. Physical acceptance remains open. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · Added the dedicated workspace and schema 9 after dce74d8. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Recorded owner-confirmed e45fb2b checks, then repaired local routing, permissions and recovery. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).

- Added a whole-command caffeinate alias after an owner report. The prior prefix guard rejected the spelling because “u r self” did not match the registered phrase. See [canonical_alias](../../backend/app/personal/command_aliases.py).


- Persistent native wake · Replaced the presentation-bound wake listener with an app-owned worker and protected enrollment. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).

- Wake enrollment follow-up. The running app reported wake_repeat_phrase after recording and released microphone ownership. The old code grouped multiple verification failures under one name. [wake_instruction](../../backend/app/voice/native_wake.py) now handles bounded punctuation and spelling variations, and Voice displays separate enrollment failures.


- Wake routing and idle capture · Fixed an observed wake fallback and reduced repeated passive input reads. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

On base `9bd6da6`, the master-off flow joined the [voice controller](../../frontend/particle-preview/components/voice/use-voice-live.ts) and [native supervisor](../../backend/app/voice/native_wake.py). The initial fixture used the wrong exception import and failed before exercising cleanup. The fixture now imports the same type as the service.


## macOS microphone coexistence

The owner reported Siri voice activation failing while MOSAIC held input. The [read-only Core Audio adapter](../../backend/app/voice/core_audio.py) observed a shared default route outside that reported window. No Siri or other physical microphone session was started during implementation.
The initial frontend run exposed four dictation fixtures that lacked browser event targets. The fixtures now model context and track events. A separate interruption regression verifies that completed text survives and recording is not reopened.


## PA-REPAIR-03

On base `8fff811`, the owner reported black screenshots, incomplete lecture sentences, failed Notes search and generic Chat replies. The implementation traced the desktop Open fallback and the raw-versus-display transcript mismatch. Initial fixtures caught the Open fallback taking precedence and confirmed that changed import requests must remain conflicts.
The isolated synthesis fixture initially used a Pydantic copy method on a dataclass. Using the dataclass replacement API let the test verify that only explicit native synthesis includes private excerpts. No physical device or inference was started during this repair.


## PA-STABILIZATION-01

On base `f083b40`, prior owner evidence showed failures in global voice activation and release. The public SDK declares the press event as kind 5. The previous registration used kind 6. Source inspection also found that late Capture cleanup depended on opening its workspace.

## PA-STABILIZATION-02

At baseline `b072a7d`, functional workspaces shared the particle grid. Work progressed through shell, Chat, workspace styling, safe idle speech-worker release, wake cancellation and native host privacy. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

Starting from `7a814c9`, replace the workspace palette, expose scoped appearance preferences, and reorganize Home, Chat, Notes, Capture and Settings around existing data and actions. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

At `ba1168b`, the native host already used transparency. The refinement removed the shared controls fill and introduced individually painted controls and common cobalt tokens. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

At `5efeb4d`, a collapsed Home nav click landed in the wrong workspace and Home hid a completed command. Verified in a production browser, then removed the hover resize and routed Home submissions to Chat. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
