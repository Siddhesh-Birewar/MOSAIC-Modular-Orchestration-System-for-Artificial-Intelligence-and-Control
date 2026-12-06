# I02 — private local text conversations

**Native owner update, 2026-12-07:** the owner reports a successful real
`qwen3:1.7b` response of `I02 OK` to the bounded prompt, followed by Ready.
This supersedes the older empty-response and admission-blocked attempts for
that particular native run. The owner subsequently confirmed progressive
visible text and reopening the completed conversation from history. Together
with existing deterministic command-bar and transport checks, the bounded I02
native real-chat gate is closed by owner/fixture evidence; no independent
production timing trace is claimed.
See [native acceptance evidence](I11_NATIVE_REAL_ACCEPTANCE.md).

Implementation on `integration/mosaic-desktop-mvp`, based on I01 `b1fee96`. Qwen3 1.7B cold calibration is owner-reported complete; a later frontend attempt unlocked and submitted but returned an empty assistant response. No merge, release tag, Phase 11 acceptance or audio/native gate closure.

## Bounded actual I01 environment acceptance

Executed separately from synthetic fixtures on 2026-12-05: the existing loopback Ollama daemon answered `/api/tags` and `/api/ps` (five installed models, none loaded). An authorized isolated backend on 127.0.0.1:18082 used an ephemeral owner token, in-memory DB, disabled automation/neural warmup, no filesystem roots or applications. Actual results: `/health` 200, unauthenticated `/resources` 401, authenticated `/resources` 200, `/health/ollama` 200, `/models` 200 with five installed models, and isolated listener recovery 200. Actual telemetry reported total RAM 25769803776 bytes, available RAM 7788511232 bytes and normal memory pressure; CPU was null on the first sample and remains unavailable rather than fabricated. No owner service was restarted, no model was loaded and no inference was requested. The measured run used a temporary read-only driver before I02 edits; the tracked helper reproduces that check without inference. The repeatable bounded check is `PYTHONPATH=backend:. python scripts/acceptance/i02_owner.py`.

## Connected operations and limits

The frontend delegates only: GET/POST `/conversations`, GET/PATCH/DELETE `/conversations/{uuid}`, POST `/conversations/{uuid}/reset`, POST `/chat/stream`. Server preflight additionally reads `/openapi.json` and `/resources`. Browser operations are explicitly enumerated, with strict methods, UUID/model/message validation and bounded bodies. No generic backend path/URL proxy is exposed. JSON responses are cancelled at 2 MiB before unbounded buffering; stream frames and total bytes are also limited. History shows the latest 50 backend summaries; opening a conversation retrieves authoritative user/assistant messages. No rename/archive endpoint exists: those controls are unavailable. Model changes use the actual PATCH contract and backend validation; there is no silent model switching.

The existing non-voice path did not advertise usable reasoning preferences: it accepted the field but only applied non-default reasoning in voice mode. I02 sends `default` and clearly marks additional reasoning/response preferences unavailable. It does not misuse voice mode to enable them.

The global command bar submits from any workspace, navigates to the active chat, preserves conversation context, supports Enter/Shift+Enter, blocks duplicate in-flight submissions, and exposes Stop. Draft input is retained until successful completion; deferral/error/cancellation never turns into a simulated answer or an automatic resubmission. History can be explicitly refreshed to resolve interrupted-turn ambiguity. Switching pages does not unmount the chat controller; switching live/demo modes cancels the old stream and clears the displayed mode's history before fetching the selected provider. Live and demo drafts also have separate page-memory slots; mode-mismatched rows are hidden synchronously before effects run, and mode changes clear stale busy locks. Browser checks verified a blank demo draft and restoration of the live draft. Demo history is a distinct in-memory store and never enters the backend.

## Private authorization boundary

I01's read-only diagnostic header is not authorization for private chat. Private operations are disabled unless both server-held `MOSAIC_API_TOKEN` and a **distinct** `MOSAIC_CHAT_UNLOCK` passphrase (32+ characters) are provisioned. The owner enters the separate passphrase into the local private-chat unlock form. It is cleared immediately after submission; the backend bearer token is never entered into the browser.

Successful unlock issues a cryptographically random 256-bit, process-local grant lasting 15 minutes. Only a reference in page memory holds the grant; no cookies, localStorage, sessionStorage, IndexedDB or URLs contain it. Reloading the page locks chat. The server stores a bounded grant registry, limits unlock failures to five per minute, and supports explicit lock/revocation. Grants authorize the same configured owner's conversation history, not multiple user identities; unauthorized callers and other unissued grants cannot read it. Native credential storage/multi-user identity is outside I02. A malicious local process with access to the owner's process memory/environment is outside this development boundary; do not expose listeners publicly.

Every private mutation/read uses a same-origin POST with the custom I02 header and in-memory grant header. Exact configured Host and Origin are required; cross-site Fetch Metadata, incoming bearer headers and arbitrary routes are rejected. No CORS allow header is added. Requests and responses use no-store; the server injects the owner token only toward the fixed loopback backend. Mutation request IDs are bounded and remembered for the session, rejecting replay/duplicate writes; no non-idempotent request is automatically retried. Owner credentials and chat text are never application logs. Messages containing the configured owner token, unlock passphrase or active grant are rejected before reaching the backend/model.

## Necessary backend safety extension — contract 1.0.2

## Owner-reported unlock failure — 2026-12-06

The owner reported that the separate Qwen3 1.7B frontend acceptance displayed
`unlock_rejected`. Source tracing localizes that code to the **POST `/api/chat/session`
unlock exchange**, before any private conversation operation or chat/model submission.
The route returns it only when private chat is configured as enabled but the grant function
returns no session. The configured passphrase must be a distinct server-side value of at
least 32 characters; the supplied code must be a string no longer than 256 characters and
is compared byte-for-byte. The grant code also returns no session after five rejected
attempts in a minute or when its bounded registry is full. Existing responses intentionally
combine these causes. No sanitized log from the owner run distinguishes a missing/invalid
code, a mistyped/different passphrase, the rate limit or registry capacity, so that
sub-cause cannot be proven without credential-bearing diagnostics.

This code is not emitted by the later chat operation: an absent, expired or revoked grant
returns `chat_locked`; a rejected backend bearer credential returns `unauthorized`; a
Host/Origin boundary failure returns `forbidden`. The unlock endpoint does not call the
backend, so a frontend/backend pairing error cannot by itself produce `unlock_rejected`.
The owner runner passes the generated token and separate unlock value to both child process
environments and prints the exact frontend URL. A disposable two-process fixture using
random credentials and free localhost ports confirmed the paired frontend/backend path.
No owner credential was read or printed during this investigation, and no model was loaded.

The fixture verified locked state, wrong-passphrase rejection, grant issuance, grant-based
status, a page-refresh request without its in-memory grant, explicit revocation and denial
after revocation. Reload starts the browser controller locked because its capability is a
page-memory reference; the existing server grant remains inaccessible to that page until it
expires or is explicitly revoked. Grants retain the 15-minute lifetime.

The frontend now translates unlock rejection and later authorization failures into direct
instructions to unlock private chat again. If a stream ends without a terminal event, it
checks session status only; it does not retry inference. An expired/revoked session clears
local authorization and asks the owner to unlock again. Backend-auth and wrong-origin
failures get separate setup guidance. Auth errors render as alerts rather than raw internal
codes. The parallel particle UI branch changes only the halo component, so these chat files
do not overlap its work.

Separately, the owner reports the earlier cold calibration completed at 58.271 tokens per
second with 128 generated tokens but no recorded visible text. The calibration runner is
designed to discard token payloads and emit only numeric metrics, so the current record
cannot prove whether text events were rendered. Keep that content/stream observation as a
separate pending investigation; it was not retried during this authentication work.

Focused verification: frontend typecheck and production build passed; all 20 Node
integration tests passed; the real HTTP disposable fixture passed using a synthetic runtime
and no Ollama model. The first fixture invocation stopped at its preflight because fixed
ports were already occupied; the helper was changed to select free loopback ports, without
touching the listeners, and then passed. A later rerun with the host system Python stopped
before backend readiness because that interpreter had no project `uvicorn` dependency; the
same fixture passed with the existing backend Python environment. No unrelated listener was
contacted or changed by the failed invocation.

## Necessary backend safety extension — contract 1.0.2

The original authenticated stream could advertise and execute tools. To keep I02 genuinely text-only, the existing ChatRequest gains optional strict boolean `text_only`, default false for compatibility. No backend route was added: the inventory remains 99 paths / 132 operations. With text_only true, the backend rejects voice/RAG/project context and non-default reasoning, requires enabled resource admission, suppresses saved-memory retrieval, tool definitions/execution and automation proposals, and refuses action requests with the existing unperformed-action notice. Existing clients retain their default behavior.

The I02 proxy forcibly sets text_only true and all other modality/context switches false. Before dispatch it verifies the backend OpenAPI advertises the guard; older backends that ignore unknown request fields remain blocked. It also requires enabled, nonexclusive resource policy. Real Ollama requests retain ResourceManager admission; no budgets are lowered, models warmed or shared models unloaded. Resource deferrals now use readable, reason-specific copy; the memory case shows latest available memory, protected headroom and “required not reported” when the backend omits a request estimate. The display labels this as a current host sample, not the denial-time measurement. Its refresh only reads the existing connection/resources snapshot and does not retry chat.

## Owner-reported Qwen acceptance and admission investigation

The owner-supervised Qwen3 8B attempt on the actual MacBook Air M4 connected and authenticated, selected `qwen3:8b`, and submitted a message. The backend returned `resource_memory_budget`; the frontend displayed Resource deferred and retained the message. No inference or stream completion occurred. Record this as successful protection and **blocked real-model acceptance**. The exact formula, local metadata, live memory observations, measurement caveats and safe next step are documented in [I02 resource admission](I02_RESOURCE_ADMISSION.md). No resource policy was changed.

## Streaming and rendering

Incremental fatal UTF-8 decoding tolerates arbitrary network splits and CRLF frames. Frame/total limits, ordered start/token/done validation, a terminal error state and EOF-without-done rejection prevent false completion. Only explicitly projected events/text reach the browser; hidden reasoning, tool metadata and unsupported events are not forwarded. Model/user Markdown is rendered through a small React-only subset (paragraphs/headings/emphasis/code/HTTP(S) links), with long inline sequences rendered as escaped plain text, raw HTML escaped and no HTML/code execution or automatic image fetching.

Tokens are batched every 50ms. Avatar and halo renderer elements are memoized independently; their geometry, materials, mask and animation sources are unchanged. Actual lifecycle maps thinking/responding to the thinking visual, never speaking; deferred/error/disconnected/cancelled are explicitly labeled. Both microphone controls and getUserMedia activation are disabled in I02. Stop invalidates the local generation epoch before aborting, sends an authenticated stop for the active request, and aborts the upstream stream. Component cleanup also aborts. Cancellation is a request and does not prove physical/audio acceptance.

## Focused verification

Executed focused checks:

- Production Next build and TypeScript passed; ten Node parser/session/transport tests passed.
- 22 backend text-only, contract-snapshot and existing conversation/stream compatibility tests passed (one existing Starlette/httpx deprecation warning).
- Actual HTTP across the production frontend and disposable backend passed: locked history, separate unlock, conversation creation/retrieval/list/model/reset/delete, completed streaming, deferral, midstream disconnection, explicit stop, backend producer finally-close marker, recovery after stop, and credential non-disclosure in service logs.
- Browser: a locked global submission retained its draft; owner fixture unlock enabled chat; model selection and progressive Markdown response worked. Two immediate Enter events produced one additional turn (four message rows total after two turns). Actual presence labels were Thinking → Responding → Standing by, never Speaking. HTML-like model text created zero img/script/onerror/javascript-link DOM nodes and did not execute; emphasis rendered correctly. Voice input remained disabled; no cookies or chat-secret browser storage were present. Resource deferral displayed resource_memory_budget and retained the original draft. Navigation to Notes preserved generation; the global Stop control cancelled it, retained the draft and suppressed late tokens. Explicit history refresh restored the four canonical rows from the two completed turns. Live → demo showed no real rows or history entries; demo produced its own two synthetic rows. Returning to live restored the original real history and its two canonical rows, with the demo answer absent.

Startup-race and TIME_WAIT fixture failures were fixed in the acceptance helper; no owner services were touched. Deterministic fixtures use actual backend HTTP authentication, conversation store and streaming routes with in-memory data and a synthetic model only. They are not real-model inference or device acceptance. The fixture refuses occupied ports and only terminates its own children.

Commands from repository root:

- `PYTHONPATH=backend:. python scripts/export_frontend_contract.py --check`
- `python -m pytest backend/tests/test_i02_text_only.py backend/tests/test_frontend_contract.py backend/tests/test_backend.py -q`
- `node --experimental-strip-types --test frontend/particle-preview/tests/chat.test.mjs`
- `npm --prefix frontend/particle-preview run build`
- `python scripts/acceptance/i02_local_check.py` (optional `--serve` for isolated browser verification; only its synthetic fixture unlock is public in source).

## Exact owner-supervised real-model test

1. Use the integration checkout and its backend Python environment. Build with `pnpm --dir frontend/particle-preview run build` and check types first. Do not reuse an owner DB or change existing services.
2. Run `PYTHONPATH=backend:. python scripts/acceptance/i02_owner.py --serve --model qwen3:8b` (only if that installed local model is your intended selection). The helper chooses available loopback ports, starts isolated services with no grants to native applications/filesystem and enabled nonexclusive resource admission (retaining configured MOSAIC_RESOURCE budget environment values and repository defaults otherwise), and prompts securely for a NEW 32–128-character local chat unlock. Never type the backend bearer token into that prompt or the browser.
3. Open the exact localhost URL printed by the runner, choose Chat, unlock using that new passphrase, and select the same installed model. Check I01 status/resources. No inference is invoked by startup, discovery or unlocking.
4. Submit exactly one bounded text prompt: `Reply with exactly I02 OK.` Do not request voice, files, tools or actions. Resource admission may defer the model; if it does, stop this acceptance attempt and record the code. Do not lower budgets, unload shared models, switch models or force another load to make it pass.
5. If admitted, verify progressive text, Thinking/Responding (no speaking animation), one canonical user/assistant turn, context when reopening the conversation and unchanged orb/halo. Use Stop if it stalls; the helper bounds orchestration/request time at 45 seconds. Do not automatically retry.
6. Report completion or the deferral/cancellation category without personal transcript or credentials. Ctrl-C closes only the isolated services; all test conversations are in-memory. Existing rendering-performance, native/physical and Phase 11 security gates remain open.

## Empty assistant response follow-up — 2026-12-06

Owner-reported: after a successful unlock, the qwen3:1.7b frontend request created a conversation, displayed the user turn and ended idle without visible assistant text or error. Earlier calibration reached exactly 128 of 128 output tokens at 58.271 tokens/second; first visible content and first streamed token timestamps were null. These are owner observations, not a captured hidden-reasoning transcript.

Source tracing found that the isolated profile supplied `num_ctx=4096` and `num_predict=128`, but no `think` value. Ollama 0.24.0 and the installed Qwen3 model advertise boolean thinking; Ollama documents top-level `think: false` for direct content. The parser forwards `message.content` and omits `message.thinking`. At the cap, reasoning-only output could therefore produce no token event. The backend then accepted the terminal event, persisted an empty assistant answer and emitted `done`; the frontend cleared the composer and returned idle. The exact hidden-reasoning length and Ollama termination reason were not recorded in the owner run, so thinking exhaustion is supported rather than directly measured.

The isolated Qwen3 1.7B profile now explicitly disables thinking. Its context, output allowance, provisional memory budget and host headroom are unchanged. The backend counts content and thinking characters without storing the thinking text, records token count and termination category on an empty response, emits a sanitized error and skips blank persistence. The frontend rejects an empty terminal event, preserves input, reloads canonical history and displays a readable alert. Malformed and incomplete streams retain their existing error paths. Deterministic tests use fake streams and no Ollama inference. Owner acceptance must be repeated separately.

## Resource admission reliability follow-up

The owner reports repeated qwen3:1.7b `resource_memory_budget` and distinct 8.22/7.22 GiB memory readings. Source tracing, exact admission arithmetic, timestamp limitations, versioned diagnostics and the bounded calibration protocol are in [I02 resource reliability](I02_RESOURCE_RELIABILITY.md). The model and host budgets are unchanged.
