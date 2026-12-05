# I01 — local integration foundation

Status: I01 implemented and disposable HTTP acceptance passed; owner-environment acceptance remains pending. No merge, release tag or Phase 11 acceptance.

## Verified sources

- Backend base: `codex/mvp-resource-foundation`, `e5b71a74de377255f5d045462d1f2f60fa44f3c2`.
- Imported frontend tree: `543d839053eb4124e8168b65c538d99b06884cf7`.
- Final frontend: `frontend/particle-performance-checkpoint`, `6e2db1e41f2b35e32c25dcd52b3fdc59b8341375`.
- Local `project (2)` source matched that checkpoint except one trailing blank line in `app/page.tsx`.
- Approved avatar/orb prototype: `feature/rose-orb-avatar-integration`, `5f12a62f53ed9b9db9177b202623b37f03e7a627`.
- Approved orb: `feature/rose-particle-orb`, `70e66e5993d1b9e4f8c5a51245a1abf33cfe12e3`.
- Frontend v0 baseline: `2212b869e1caa0a7e702975052de2da7705075f6`. Exact download ancestry is unproven; the final checkpoint is the import authority.
- Import: `frontend/particle-preview/` from the final checkpoint; provenance is recorded rather than merging its older backend ancestry.
- Integration branch: `integration/mosaic-desktop-mvp`, based only on the verified backend revision.
- Public GitHub read confirmed PR #10 and #11 remain drafts. No PR or main changes are part of I01.
- Published contract is still **1.0.1**; backend application version is **0.6.0**. Read [contract](../FRONTEND_BACKEND_CONTRACT.md), [OpenAPI](../contracts/openapi.v1.json) and [inventory](../contracts/interface.v1.json). No backend route/schema change is introduced.

## Feature integration matrix

- **Ready / connected in I01:** `GET /health` for backend health; `GET /health/ollama` for runtime availability; `GET /models` for installed models and backend-reported loaded state; owner-only `GET /resources` for authentication evidence and resource status. Connection indicator derives from these results. Authentication status is inferred from the existing protected resource request; there is no invented login or auth-status endpoint.
- **Ready, deferred to later integration:** chat/SSE/history (I02); voice states (I03); Capture (I04); library/memory/tasks (I05); document/OCR/RAG (I06); project/GitHub context (I07); plugins/MCP/approvals (I08); automation/inbox (I09); settings/model mutation (I10). These still render preview content; no corresponding live calls are implemented here.
- **Requires additional backend work:** production credential provisioning/session revocation, richer typed response models for currently untyped dictionary handlers. Browser token entry/storage is intentionally absent.
- **Requires native desktop capability:** shell packaging/credential-store integration (I11), OS notification delivery and wake guarantees. Native tools retain existing registered-tool and approval requirements.
- **Planned:** complete end-to-end production acceptance (I12); no automatic model loading or selection.
- **Blocked by safety acceptance:** Phase 11 security/physical acceptance; unresolved voice/playback/native/cancellation gates and PR #10/#11 combined owner acceptance. I01 neither satisfies nor bypasses these gates.

## Security boundary

Browser → same-origin `GET /api/connection` → four fixed loopback backend GETs. The browser sends only `X-Mosaic-Client: i01`. The Next server obtains `MOSAIC_API_TOKEN` from its private process environment, injects it **only** into `/resources`, and never returns or logs it. No token form, URL token, localStorage, session cookie or `NEXT_PUBLIC` credential is used. No generic proxy path, arbitrary URL, mutation, tool invocation or hosted proxy exists.

Both configured origins must be plain HTTP loopback origins without credentials, paths, query or fragment. Frontend request Host must match the configured authority; framework-normalized internal request URLs are not treated as browser authority. Supplied Origin must match exactly; Fetch Metadata must be same-origin when present. The custom header prevents cross-site simple requests; no CORS allow headers are emitted. Backend Host, peer, Origin and bearer checks remain unchanged. Forwarding does not copy browser Authorization, Origin, cookies or other headers. Backend redirect following is disabled. Responses are projected onto I01 fields; backend error strings are not exposed.

Trust boundary: a local process can call the frontend with the explicit client header; local processes are trusted for this read-only local diagnostic bridge. A server configured with an owner token delegates only the four enumerated read capabilities to its same-origin UI. This is a development connection foundation, not a native credential vault or a claim of production isolation against malicious local processes. Do not expose either listener publicly. Production browser session provisioning requires a separate reviewed design.

The existing production analytics component is removed from the imported layout. Pre-existing font styling is preserved; I01 transport itself makes no cloud requests. The new live views reuse the approved workspace heading, glass card, row and button classes; no CSS changes were introduced.

## Provider and lifecycle

`ConnectionProvider` separates presentation from transport. `BackendProvider` calls the same-origin endpoint and handles abort, timeout, protocol and unavailable failures. `DemoProvider` is an explicit synthetic mode, never an error fallback. Live connection is default and mode is not persisted. One `ConnectionBoundary` owns one non-overlapping 30-second refresh timer; hidden documents cancel the request and stop polling, visibility resumes once. Mode changes/unmount cancel in-flight work and ignore stale responses. Reconnect is manual and disabled during a pending request. The existing avatar/halo animation loops are unchanged.

Backend health, runtime, model discovery and authenticated resources succeed or fail independently. Missing, rejected, disabled, forbidden and unknown authentication states are distinct. Resource deferral is classified from existing `resource_*` codes. Unknown/null measurements display **Unavailable**, never zero. Failed refreshes discard previous values rather than silently showing stale live data. Public discovery can work without an owner credential. No inference, downloads, warmup or automatic eviction is requested.

## Run context

From `frontend/particle-preview/`, install with the existing lock: `pnpm install --frozen-lockfile`; then `pnpm run build`, `pnpm run typecheck`, `pnpm run test:integration`.

For normal local use, start the existing authorized backend separately on loopback. In the frontend server process supply `MOSAIC_BACKEND_ORIGIN` (default `http://127.0.0.1:8000`), `MOSAIC_FRONTEND_ORIGIN` (default `http://127.0.0.1:3140`) and the same private `MOSAIC_API_TOKEN` as that backend, using your local secret provisioning. Never put the credential into a public variable, command argument, source file or browser. `pnpm run dev` and `pnpm run start` bind only `127.0.0.1:3140`.

For disposable acceptance, from repository root, use an environment with `backend[dev]` installed: `python scripts/acceptance/i01_local_check.py` (or `--serve` for browser verification). It refuses occupied ports 18081/3140, generates an ephemeral credential in memory, launches only its own backend and frontend children, uses an in-memory database, disables automation/neural warmup and grants no roots or applications. It never restarts owner services. Runtime discovery and telemetry are synthetic; HTTP routing, authentication and authorization use the actual backend implementation. Ctrl-C closes only those children. No fixture database or credential file is written.

## Verification record

Current verification (disposable services only):

- `pnpm run build` / production Next build passed with TypeScript error bypass disabled; separate `tsc --noEmit` passed.
- Six Node transport/provider tests passed: origin/Host constraints, allowed routes/auth injection, null telemetry, invalid/missing/disabled auth, outage/recovery/timeout/cancellation/protocol errors and explicit demo behavior.
- 51 existing backend tests passed across `test_frontend_contract.py`, `test_resources.py`, `test_resource_integrations.py` (two dependency deprecation warnings; no backend source changes).
- `i01_local_check.py --serve` passed actual HTTP checks: authenticated production frontend connection, runtime discovery, model name/loaded/size, exact synthetic CPU/memory/RSS projection, actual backend missing/invalid bearer rejection, proxy missing/invalid credential states, same-origin rejection at both boundaries, backend outage without demo fallback, restart/reconnection, and no disposable token in responses, service logs or built static assets.
- Approved CSS, face/orb geometry/engine, presence component and halo source are byte-identical to frontend checkpoint 6e2db1e. Browser at http://127.0.0.1:3140 verified LOCAL BACKEND / AUTH AUTHENTICATED, model i01-fixture:1 / Loaded / 1.00 GiB, CPU 12.5%, memory available 8.00 GiB of 16.00 GiB, disk 100.00 GiB and backend RSS 0.06 GiB. Explicit demo selection displayed synthetic model data and DEMO / PREVIEW; returning to live mode restored the fixture. The rose orb rendered visibly with the silver halo; face restoration remained available and browser errors were empty. Exactly one halo canvas remained. Nine observed same-origin poll entries had a minimum gap of 30282ms; navigation did not create a separate polling loop. Client static JS contained no MOSAIC_API_TOKEN configuration reference.

The initial HTTP fixture readiness check failed until the transport stopped treating Next's framework-normalized internal URL as browser authority; exact configured Host, supplied Origin, Fetch Metadata and the custom client header remain required. No backend boundary was weakened. Existing full-desktop rendering performance acceptance remains open; I01 does not claim a new 60 FPS result. No model quality, native device or physical acceptance follows from synthetic fixtures.

## Integration sequence

I01 connection/auth/health/resources → I02 chat/stream/history → I03 voice and avatar state → I04 Capture → I05 personal knowledge/memory/tasks/reminders → I06 documents/OCR/RAG → I07 projects/GitHub → I08 plugins/MCP/approval → I09 automation/notifications → I10 settings/models → I11 native shell → I12 production acceptance. Only I01 is implemented.

Final packaging review: no backend source changes, generated dependencies, build outputs, local environment files or private fixture data are included. The full approved frontend is imported with exact tree provenance; only I01 adapter/provider/UI wiring, focused acceptance helpers and documentation are added. The final production build and TypeScript checks pass. Disposable fixture services and the isolated browser are closed after verification; owner services are untouched.
