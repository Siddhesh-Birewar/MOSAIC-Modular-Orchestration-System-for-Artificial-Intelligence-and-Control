# I02 — private local text conversations

Implementation on `integration/mosaic-desktop-mvp`, based on I01 `b1fee96`. Owner-supervised inference acceptance is pending; no merge, release tag, Phase 11 acceptance or audio/native gate closure.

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
2. Run `PYTHONPATH=backend:. python scripts/acceptance/i02_owner.py --serve --model qwen3:8b` (only if that installed local model is your intended selection). The helper refuses occupied 18082/3140, starts isolated services with no grants to native applications/filesystem and enabled nonexclusive resource admission (retaining configured MOSAIC_RESOURCE budget environment values and repository defaults otherwise), and prompts securely for a NEW 32–128-character local chat unlock. Never type the backend bearer token into that prompt or the browser.
3. Open http://127.0.0.1:3140, choose Chat, unlock using that new passphrase, and select the same installed model. Check I01 status/resources. No inference is invoked by startup, discovery or unlocking.
4. Submit exactly one bounded text prompt: `Reply with exactly I02 OK.` Do not request voice, files, tools or actions. Resource admission may defer the model; if it does, stop this acceptance attempt and record the code. Do not lower budgets, unload shared models, switch models or force another load to make it pass.
5. If admitted, verify progressive text, Thinking/Responding (no speaking animation), one canonical user/assistant turn, context when reopening the conversation and unchanged orb/halo. Use Stop if it stalls; the helper bounds orchestration/request time at 45 seconds. Do not automatically retry.
6. Report completion or the deferral/cancellation category without personal transcript or credentials. Ctrl-C closes only the isolated services; all test conversations are in-memory. Existing rendering-performance, native/physical and Phase 11 security gates remain open.
