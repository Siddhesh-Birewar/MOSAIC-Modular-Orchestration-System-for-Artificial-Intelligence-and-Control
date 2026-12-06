# Desktop shell architecture preparation — 20-topic guide

**Status:** decision record only. Read [the ADR](../../architecture/I11_DESKTOP_SHELL_ADR.md)
with the current [Next transport](../../../frontend/particle-preview/lib/integration/server.ts).

1. **Problem:** MOSAIC needs native windows around its existing localhost frontend/backend.
2. **Necessity:** Packaging must preserve same-origin authentication and resource safeguards.
3. **Prerequisites:** I02/I03 acceptance and an arm64 synthetic shell spike remain open.
4. **Technologies:** Current Next.js Node routes and Python/FastAPI; Tauri 2 and Electron are evaluated, not installed.
5. **Selection rationale:** Tauri is a first spike candidate for OS webview hosting; measured rendering, security and memory decide.
6. **Alternatives/trade-offs:** Electron offers Chromium consistency but bundles a multi-process runtime; both require supervision and a local Next server for current routes.
7. **Architecture/data flow:** Native host → local Next server → authenticated loopback FastAPI. Renderer receives no API token.
8. **Algorithms/mathematics:** No performance calculation is claimed; future memory comparisons must avoid unified-memory double counting.
9. **Chronological implementation:** Inspected current route handlers, official framework docs and packaging constraints, then wrote an ADR. No framework installation.
10. **Important code:** [connection route](../../../frontend/particle-preview/app/api/connection/route.ts), [chat operation](../../../frontend/particle-preview/app/api/chat/operation/route.ts), `configuration`/`allowed` in [server.ts](../../../frontend/particle-preview/lib/integration/server.ts).
11. **Communication:** Same-origin routes and narrow future native commands; no raw renderer IPC or token in URLs.
12. **Commands:** From this worktree, `git diff --check` and `git status --short`; no build/packaging command exists yet.
13. **Errors/root causes/solutions:** Static export lacks dynamic POST route handling; retain Next runtime until a replacement is reviewed.
14. **Performance experiments:** None. Tauri/Electron host memory and orb rendering are unmeasured.
15. **Security:** Fresh launch token, local binds, origin checks, short-lived grants, narrow commands, explicit mic permission.
16. **Testing:** ADR source-link review only; future spike needs synthetic origin/IPC denial and arm64 lifecycle tests.
17. **Git milestones:** Isolated `docs/i11-desktop-architecture` branch starts at `6e1d55c`; no merge or tag.
18. **Limitations:** No signed bundle, Python sidecar, native window, microphone or offline installer built.
19. **Rebuilding exercise:** Draw process boundaries and explain why a static page cannot handle current chat POSTs.
20. **Educational content idea:** Compare a webview shell with a bundled Chromium shell using labeled architectural facts and future measured results.
