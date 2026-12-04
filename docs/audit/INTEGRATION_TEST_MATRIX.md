# Cross-component integration checks

- **Document → RAG → chat/tool boundary** passed with synthetic untrusted instructions
  and enforced read-only orchestration. Cached GLM-OCR and Nomic exercised raster
  extraction through persisted retrieval. SQL-backed test control verifies project
  managed collections cannot be queried as general knowledge.
- **Project → scoped history/memory → voice and text** passed with separate synthetic
  projects. A project turn and task data did not become ordinary context. Tool requests
  in scoped evidence did not execute. Citation metadata follows the authorized index.
- **MCP → chat → attempted next action** passed with the local fixture. An approved
  echo could not authorize a secondary call. Discovery/schema changes invalidated
  approval before dispatch. No third-party or new transport was used.
- **Voice → streamed tool → approval** fixed and retested. An approval event arrives
  before any claimed outcome and a rejected action yields a safe text/speech notice.
  The mocked launcher did not run upon rejection. Stable and generated output were
  verified separately from manual acoustics and Mac permissions.
- **Secrets → streaming, storage and outputs** passed for known/plain/encoded or
  fragmented canaries covered by policy tests. Direct executor, JSON validation and
  minimal child environment exercised new independent boundaries. Arbitrary or
  transformed private facts remain an untested general case.
- **Automation → live plugin/permission state → restart** passed with harmless
  local children and synthetic durable state. Disabled definitions cannot run.
  A changed grant/revision cannot be reused. Approval rejection or revocation blocks
  later steps. External uncertainty is terminal and not automatically replayed.
- **Database/queue → cancellation → lifecycle** passed fixture cancellation and restart
  tests. The short mixed workload spans chat, retrieval, subprocess approvals and
  scheduler/inbox work. This establishes bounded-run cleanup only. Full concurrent
  backend writer isolation, crash during a real external action and sustained
  resource pressure were not tested.
- **Optional external accounts and physical hardware** manual verification pending.
  The audit did not add a LaunchAgent, change accounts, run untrusted binaries,
  verify a real Apple Music event or change GitHub data through the provider.

See [functional inventory](FUNCTIONAL_TEST_MATRIX.md), [benchmark evidence](PERFORMANCE_AUDIT.md)
and [owner acceptance](MANUAL_ACCEPTANCE.md).
