# Phase 9 — plugins and MCP

Current implementation follows Phase 8 commit `62f8bc6`. The project tracks an 80%
implementation target. The released milestone is v0.6.0 / 50%, with physical and
combined manual acceptance pending.

## 1. Problem

MOSAIC needs a documented way to discover and call reviewed integrations without
giving servers, documents or generated responses authority over the host.

## 2. Why this is needed

A shared lifecycle makes enablement, grants, approvals, errors and cancellation
consistent. Native adapters can reuse the same permission boundaries as existing
tools. A protocol adapter can translate an external tool result into data the
application already knows how to handle.

## 3. Prerequisites

Study Phase 3 ToolExecutor and approvals, the Phase 6 identity/output guards, and
Phase 7/8 read-only context. Learn interfaces, typed schemas, JSON-RPC IDs,
asynchronous tasks, subprocess pipes, process groups, timeouts and SQLite foreign
keys. Authentication identifies the owner capability. Authorization decides what
that request may do.

## 4. Technologies

The application reuses FastAPI, Pydantic, SQLite, asyncio and the existing executor.
JSON Schema validation uses jsonschema 4.26.0. The transport implements the final
MCP 2025-11-25 handshake revision. The installed macOS Music dictionary supplies
the vocabulary for a small fixed Apple Events adapter.

## 5. Selection rationale

A narrow stdio adapter lets the host cap bytes before parsing, explicitly clear
the child environment and reap worker process groups. JSON Schema validation
reuses a maintained validator. The synthetic fixture lets the owner test the
boundary without a personal integration.

## 6. Alternatives and trade-offs

The official Python SDK v2 supports both handshake and modern stateless MCP. The
current spec is 2026-07-28. This implementation chooses a final handshake subset
with predictable process constraints. SDK adoption and Streamable HTTP would
require checking transport bounds, endpoint authorization and authentication.
Short-lived sessions add startup overhead and avoid retaining an idle worker.
See [the protocol decision](../../PLUGIN_SPEC.md).

## 7. Architecture and data flow

Reviewed local config -> authenticated registration -> enable -> initialize and
discover -> inspect and grant exact capability -> executor validation and owner
approval -> fresh session and live schema check -> protocol call -> filtered result
-> existing response and speech release gates.

## 8. Algorithms and mathematics

A SHA-256 fingerprint covers canonical capability JSON, negotiated server version
and launch configuration identity. A generation counter changes on administrative
review or discovery changes. The approval digest includes these values plus the
canonical arguments and scope. Timeouts measure a wall-clock budget. Platform
clock samples in the benchmark use monotonic differences.

## 9. Implementation order

Verified parent commits and official protocol docs. Inspected dependencies and the
installed Music scripting dictionary. Added local config, schema 4 and the stdio
adapter, followed by plugin state, executor binding, API and CLI. Built the fixture,
ran acceptance-oriented tests and measured the disposable benchmark. The existing
neural and raster-PDF integrations were run with their explicit options.

## 10. Files and symbols

- [contracts.py](../../../backend/app/plugins/contracts.py) defines `ServerConfig`, `PluginMetadata` and provider protocols.
- [stdio.py](../../../backend/app/plugins/stdio.py) defines `StdioSession` and `connect`.
- [manager.py](../../../backend/app/plugins/manager.py) defines `PluginManager`, `check_schema` and `namespace`.
- [tools.py](../../../backend/app/plugins/tools.py) defines `MCPTool` and `MusicTool`.
- [executor.py](../../../backend/app/tools/executor.py) validates and consumes exact approvals.
- [plugins.py](../../../backend/app/api/plugins.py) defines authenticated owner routes.
- [mcp_fixture.py](../../../scripts/mcp_fixture.py) is the disposable server.

## 11. Component communication

Stdio sends one UTF-8 JSON-RPC message per line. The request ID matches a response.
Initialize declares the supported version and capabilities. List methods advance
with bounded cursors. Cancellation notifies the server where possible, then the
process exits on EOF or host signal escalation. HTTP MCP would use an authenticated
endpoint and has different transport rules. The tool response arrives as untrusted
text, JSON or references and goes through the application's existing output policy.

## 12. Commands and purpose

From the repo root use
`backend/.venv/bin/python scripts/create_mcp_fixture_config.py --output .mosaic-mcp.local.json`
to generate the reviewed fixture pin. Use `/mcp register fixture`, `/plugin enable fixture`,
`/mcp refresh fixture` and `/mcp tools fixture`. Grant the displayed fingerprint and call
the displayed tool ID with disposable JSON. The full startup, call and cancel syntax
is in [the combined checklist](../../PLUGINS_ACCEPTANCE.md).

## 13. Errors and fixes

The package inventory showed MCP and jsonschema absent. The local transport uses
stdlib and adds only the schema-validation dependency family. Fixture faults
exercise unsupported versions, crashes, malformed/oversized frames and timeouts.
The audited design refuses changed schemas before dispatch and cancels before
retaining a child. These test inputs represent controlled failures.

## 14. Benchmarks

The synthetic fixture measured eight discoveries in about 27 ms end to end,
initialization in about 20 ms and an approved fresh-session echo in about 43 ms.
An isolated same-session protocol echo took about 0.066 ms. Cancellation and reap
took about 256 ms. Detailed clocks, bytes and exclusions are in
[benchmark history](../BENCHMARK_HISTORY.md).

## 15. Security

Use least privilege for executable pins, dedicated environment variables,
capabilities, explicit grants, project isolation and expiring approval. External
annotations and response instructions carry no authority. The broker runs under
the owner's account. Its bounds and credential filtering complement OS-level
isolation. SQLite stays unencrypted and owner authentication is single-user.

## 16. Testing

Fixture integration checks process launch, pagination, calls/resources, reduction
of hostile output, schema changes, authorization, exact approval/replay/expiry,
timeouts, crash, cancellation and cleanup. Mocked Music tests verify the fixed
script and Automation-denial category. A stream test verifies an approved MCP
result cannot trigger a secondary tool. Existing regressions cover voice, RAG,
project isolation and persistence. Manual audio and personal app tests are pending.

## 17. Git, pull requests and milestones

`feature/phase-9-plugins-mcp` starts at `62f8bc6` above draft PR #7, which
depends on #6 and #5. The journal records the published Phase 9 commit and PR.
Release and roadmap acceptance remain separate from implementation.

## 18. Limitations

The transport supports the bounded handshake-era stdio subset. Streamable HTTP,
modern stateless discovery, server prompts, subscriptions, sampling and other
server-initiated features are deferred. Calendar, reminders and web search only
have interfaces. Third-party server code with OS access can exceed the host's
semantic assumptions. Protocol success alone cannot prove external effects.

## 19. Rebuilding exercises

Write a minimal JSON-RPC echo server and trace IDs for one call. Change a property
schema after review and observe denial. Test whether a change in arguments or
scope consumes an old approval. Add a disposable timeout then verify the PID exits.
Compare same-session and fresh-session timing. Use synthetic values only.

## 20. Educational content

Demonstrate discovery followed by enablement, capability review and invocation
approval. Draw two pipes for stdio. Compare a healthy and malformed wire frame.
Animate a fingerprint change invalidating review and a cancelled child closing its
pipes. Discuss why an OS process boundary alone gives limited isolation.
