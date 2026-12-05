# I02 — real text chat integration

Implementation on the integration branch, owner-supervised real-model acceptance pending. [Evidence, security and exact owner instructions](../../integration/I02_CHAT.md).

## 1. Problem
The global composer returned simulated replies and had no private-session boundary.
## 2. Necessity
Private history and mutations require stronger authorization than I01 diagnostic reads.
## 3. Prerequisites
I01 b1fee96, verified backend e5b71a7, finalized visual 6e2db1e, contract now 1.0.2, loopback-only services and separate owner unlock.
## 4. Technologies
Existing Fetch, Web Streams, AbortController, Node crypto, React and FastAPI. No new package or rendering engine.
## 5. Selection rationale
An expiring random server grant in page memory avoids persistent browser credential storage. Enumerated operations preserve the backend's authority and prevent arbitrary proxying.
## 6. Alternatives/trade-offs
I01's custom header alone is inadequate. Browser bearer tokens, wildcard CORS and arbitrary proxies were rejected. HttpOnly cookies would persist a credential in browser storage; this development foundation instead loses its grant on reload. Native secure storage and multi-user authorization remain future work.
## 7. Architecture/data flow
[Session gate](../../../frontend/particle-preview/lib/chat/session.ts) → [enumerated transport](../../../frontend/particle-preview/lib/chat/transport.ts) → existing authenticated backend conversation/stream routes → [SSE projection](../../../frontend/particle-preview/lib/chat/wire.ts) → [chat state](../../../frontend/particle-preview/components/chat/state.tsx) → existing composer and [safe Markdown view](../../../frontend/particle-preview/components/chat/view.tsx).
## 8. Algorithms/mathematics
256-bit random grants, 15-minute TTL, bounded registry/replay sets, strict UUIDs, incremental fatal UTF-8 decoding, bounded SSE frames and ordered terminal states. Token React updates are coalesced at 50ms; rendering engines remain imperative and independently memoized.
## 9. Chronological implementation
First checked actual health/auth/Ollama/resources with an isolated memory backend and no inference. Inspected real routes and found no rename/archive APIs. Added explicit text-only backend guard because owner streaming could enable tools and memory. Added private session, typed operations, SSE state machine, controller/view and tests. Published compatible contract 1.0.2 with unchanged route count. Owner-reported Qwen3 8B admission then returned `resource_memory_budget` before inference. Read-only source, metadata and host inspection confirmed the configured formula; backend policy stayed unchanged. Added an explanatory deferred view and safe projection of the existing host sample timestamp/reserve.
## 10. Important code
`unlock`, `grant`, `boundary`, `handle`; `events`, `conversation`; `BackendChatProvider`, `DemoChatProvider`; `ChatBoundary`, `RealChatScreen`, `SafeMarkdown`, [ResourceDeferredNotice](../../../frontend/particle-preview/components/chat/resource-deferred-notice.tsx), [resource copy/formatting](../../../frontend/particle-preview/lib/chat/resource-deferred.ts) and [resource projection](../../../frontend/particle-preview/lib/integration/server.ts). Backend [ChatRequest](../../../backend/app/schemas.py), [stream_chat/_messages](../../../backend/app/api/intelligence.py) and [ResourceManager](../../../backend/app/resources.py) remain authoritative.
## 11. Communication
Only public start/token/done/error projections reach the browser. Hidden reasoning/tool metadata is never rendered. Incomplete EOF is failure. Cancellation is propagated upstream and producer closure is checked using a content-free fixture marker. Resource codes map to readable copy; the frontend says required bytes are unavailable when the backend omits them and labels available memory as the latest host sample. Refresh invokes connection diagnostics only.
## 12. Commands
Run `pnpm run test:integration`, `pnpm run typecheck` and `pnpm run build` from `frontend/particle-preview`. Use [I02 instructions](../../integration/I02_CHAT.md) for the isolated HTTP fixture and owner-supervised launch. Never pass credentials on command lines. The [resource report](../../integration/I02_RESOURCE_ADMISSION.md) includes the exact source-derived MiB/GiB arithmetic and measured-value caveats.
## 13. Errors/root causes/solutions
The first HTTP fixture attempt raced frontend readiness against backend import/startup; an explicit backend readiness check fixed it. Immediate port reuse encountered TCP TIME_WAIT; the probe now uses SO_REUSEADDR while still refusing actual listeners. Two edit commands initially used the wrong working directory and made no changes; rerunning from repository root corrected them. Owner Qwen admission failed safely because current available memory was below the cold threshold; exact denial-time bytes are not retained. The UI no longer exposes the small internal code as the only explanation. No production credentials or private data were involved.
## 14. Performance experiments
No new FPS claim. Text updates are batched, private operations are single-flight, engine components are memoized, and the notice adds no animation loop. Frontend/backend process RSS was sampled only as current footprint; no Qwen peak or context allocation was measured. Existing avatar performance acceptance remains open.
## 15. Security
Exact Host/Origin, custom client/grant headers, no wildcard CORS, no cookies/storage, no-store responses, replay rejection, bounded inputs and fixed routes. Owner API token remains server-only. Text-only guard suppresses tools, memory, proposals and other modalities. Resource admission must be enabled and nonexclusive; no shared model eviction or budget lowering. The refresh button reads the sanitized status snapshot and never dispatches the retained message.
## 16. Testing
For this follow-up, `pnpm run test:integration` passed **19 tests**, `pnpm run typecheck` passed, and `pnpm run build` passed. Earlier I02 backend text-only/compatibility, real HTTP CRUD/cancellation/recovery and browser fixture checks are separate implementation evidence. No new browser screenshot or real inference is claimed; the owner-reported model request is blocked before inference.
## 17. Git milestones
Stay on integration/mosaic-desktop-mvp. Main and original frontend/backend branches are untouched. Focused frontend/resource follow-up commit `9535ff7`; PR #10/#11 remain draft, Phase 11 NO-GO. Push as work in progress only; no completion tag or merge while manual real-model acceptance is outstanding.
## 18. Limitations
Latest 50 conversation summaries; bounded history payload; no rename/archive API, text reasoning preferences only default, no voice/microphone/playback/Capture/tools/plugins/automation. Single-process development grant registry; restart/reload locks the browser and worker sharing is not supported. Markdown is a safe subset, not a full HTML renderer. Backend currently does not return required or denial-time available bytes; no frontend estimate substitutes for them. The 7 GiB cold budget remains uncalibrated on Apple Silicon.
## 19. Rebuilding exercises
Split one emoji across byte chunks; truncate before done; send duplicate mutation IDs; try I01 headers against private history; cancel a slow producer; verify stale tokens cannot update a new generation; inspect HTML-like model text without creating DOM event handlers.
## 20. Educational content
Demonstrate why localhost private writes still need authorization, how UTF-8 chunks differ from SSE events, why EOF is not completion, and how resource deferral preserves an unsent draft without secretly switching models. Explain that psutil macOS `available` is an OS estimate and that a source-derived admission threshold is not a model peak measurement.
