# I01 — integration foundation learning guide

Current implementation, not a released milestone. See [I01 evidence and boundary](../../integration/I01_FOUNDATION.md).

## 1. Problem
Independent backend and visual frontend did not share a secure local connection.
## 2. Necessity
Health and resources must be truthful before connecting chat or personal data.
## 3. Prerequisites
Verified backend/frontend source commits, contract 1.0.1, Node/pnpm and Python backend dependencies.
## 4. Technologies
Existing Next route handlers, React context, Fetch/AbortController, FastAPI, existing ToolExecutor resource route; no new rendering library.
## 5. Selection rationale
A fixed same-origin development adapter keeps credentials on the server and preserves the backend HTTP boundary.
## 6. Alternatives/trade-offs
Direct browser-to-backend requests violate the existing origin policy. Wildcard CORS and bundled bearer tokens are rejected. Native IPC/secure credential storage is future I11 work. The read-only bridge trusts local processes, not cross-origin websites.
## 7. Architecture/data flow
Browser → [GET handler](../../../frontend/particle-preview/app/api/connection/route.ts) → [collect](../../../frontend/particle-preview/lib/integration/server.ts) → four existing backend GETs → typed snapshot → [ConnectionBoundary](../../../frontend/particle-preview/components/integration/connection.tsx).
## 8. Algorithms/mathematics
Bytes are rendered as GiB by dividing by 1024³; null remains unavailable. One chained timer prevents overlap. Resource deferral uses explicit backend codes, not a guessed OOM diagnosis.
## 9. Chronological implementation
Verified both branches and draft PRs; imported the exact frontend checkpoint on a backend-based branch; inspected actual routes/auth; added adapters, bounded scope and UI state; wrote focused tests and disposable fixture. No backend implementation was rewritten.
## 10. Important code
`configuration`, `allowed`, `collect`, `decodeResources`; `BackendProvider.snapshot`, `DemoProvider.snapshot`; `ConnectionBoundary`, `BackendWorkspace`; existing backend `LocalHTTPBoundary`, `require_capability`, resource route and `ResourceManager.status` remain authoritative.
## 11. Communication
[ConnectionProvider](../../../frontend/particle-preview/lib/integration/types.ts) is replaceable; UI does not receive bearer credentials or arbitrary transport URLs. Remaining workspaces are previews.
## 12. Commands
Run frontend commands in `frontend/particle-preview`; disposable fixture commands from repository root. Exact commands and source provenance are in the I01 integration guide. Never paste credentials into commands or logs.
## 13. Errors/root causes/solutions
The first production build failed because a dependency symlink escaped Turbopack's hermetic root. Installing the frozen lock locally fixed that setup issue. The disposable HTTP readiness check initially rejected Next’s normalized internal request URL; browser authority is now validated using the exact Host plus supplied Origin and Fetch Metadata, while backend origin remains fixed. Missing credentials, 401, 403, disabled capability, protocol errors, timeout and disconnection remain separate UI states.
## 14. Performance experiments
I01 adds one 30-second polling lifecycle, paused when hidden; no animation-loop changes. Previous avatar performance acceptance is still open. No new hardware performance result is inferred from build or fixture tests.
## 15. Security
Loopback only, exact-origin/Host checks, no wildcard CORS, fixed read-only routes, server environment token, no browser storage, no arbitrary forwarding/mutations. Disposable tests use generated credentials and an in-memory DB. No personal transcripts or secrets in records.
## 16. Testing
Node tests cover boundary rejection, typed response projection, absent telemetry, auth states, resource deferral, cancellation, timeout and recovery. Existing backend contract/resource tests and real HTTP fixture verify compatibility. Actual results are recorded in the I01 guide; fixture runtime/telemetry is synthetic.
## 17. Git milestones
Backend base e5b71a7, frontend source 6e2db1e; branch integration/mosaic-desktop-mvp. PR #10/#11 remain drafts, main/prototype branches unchanged, no completion tag or merge.
## 18. Limitations
No chat, voice, Capture, personal data writes, privileged tools, automation, native shell or production auth provisioning. Existing physical/security gates remain open. Model discovery does not prove inference availability or permission to load a model.
## 19. Rebuilding exercises
Write an adapter against a fake fetch; test cross-origin/Host rejection; prove a null CPU value stays unavailable; disconnect/reconnect a disposable backend; switch explicitly to demo; check browser traffic contains one same-origin poll and no bearer header.
## 20. Educational content
Demonstrate why localhost still needs an origin boundary, how a server-only token avoids browser storage, and why missing metrics must not become zero. Show mock-vs-live mode as an explicit choice.
