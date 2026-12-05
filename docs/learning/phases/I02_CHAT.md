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
First checked actual health/auth/Ollama/resources with an isolated memory backend and no inference. Inspected real routes and found no rename/archive APIs. Added explicit text-only backend guard because owner streaming could enable tools and memory. Added private session, typed operations, SSE state machine, controller/view and tests. Published compatible contract 1.0.2 with unchanged route count.
## 10. Important code
`unlock`, `grant`, `boundary`, `handle`; `events`, `conversation`; `BackendChatProvider`, `DemoChatProvider`; `ChatBoundary`, `RealChatScreen`, `SafeMarkdown`. Backend [ChatRequest](../../../backend/app/schemas.py), [stream_chat/_messages](../../../backend/app/api/intelligence.py) and existing ResourceManager remain authoritative.
## 11. Communication
Only public start/token/done/error projections reach the browser. Hidden reasoning/tool metadata is never rendered. Incomplete EOF is failure. Cancellation is propagated upstream and producer closure is checked using a content-free fixture marker.
## 12. Commands
Run the focused Node test from frontend or repository root, backend pytest from root, build from frontend. Use [I02 instructions](../../integration/I02_CHAT.md) for the isolated HTTP fixture and owner-supervised launch. Never pass credentials on command lines.
## 13. Errors/root causes/solutions
The first HTTP fixture attempt raced frontend readiness against backend import/startup; an explicit backend readiness check fixed it. Immediate port reuse encountered TCP TIME_WAIT; the probe now uses SO_REUSEADDR while still refusing actual listeners. Two edit commands initially used the wrong working directory and made no changes; rerunning from repository root corrected them. No production credentials or private data were involved.
## 14. Performance experiments
No new FPS claim. Text updates are batched, private operations are single-flight, engine components are memoized, and no new animation loop is introduced. Existing avatar performance acceptance remains open.
## 15. Security
Exact Host/Origin, custom client/grant headers, no wildcard CORS, no cookies/storage, no-store responses, replay rejection, bounded inputs and fixed routes. Owner API token remains server-only. Text-only guard suppresses tools, memory, proposals and other modalities. Resource admission must be enabled and nonexclusive; no shared model eviction or budget lowering.
## 16. Testing
Focused deterministic Node parser/transport/session tests, backend text-only and compatibility tests, real HTTP fixture CRUD/cancellation/recovery, and isolated browser interaction checks. Actual owner read acceptance and synthetic model tests are recorded separately. No real inference has been automatically invoked.
## 17. Git milestones
Stay on integration/mosaic-desktop-mvp. Main and original frontend/backend branches are untouched. PR #10/#11 remain draft, Phase 11 NO-GO. No completion tag or merge without outstanding manual acceptance.
## 18. Limitations
Latest 50 conversation summaries; bounded history payload; no rename/archive API, text reasoning preferences only default, no voice/microphone/playback/Capture/tools/plugins/automation. Single-process development grant registry; restart/reload locks the browser and worker sharing is not supported. Markdown is a safe subset, not a full HTML renderer.
## 19. Rebuilding exercises
Split one emoji across byte chunks; truncate before done; send duplicate mutation IDs; try I01 headers against private history; cancel a slow producer; verify stale tokens cannot update a new generation; inspect HTML-like model text without creating DOM event handlers.
## 20. Educational content
Demonstrate why localhost private writes still need authorization, how UTF-8 chunks differ from SSE events, why EOF is not completion, and how resource deferral preserves an unsent draft without secretly switching models.
