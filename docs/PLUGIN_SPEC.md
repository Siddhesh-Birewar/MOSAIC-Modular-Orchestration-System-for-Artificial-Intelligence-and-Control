# Phase 9 plugin architecture and MCP

Phase 9 is a stacked draft on Phase 8. The implementation roadmap target is 80%.
Released progress is v0.6.0 / 50%. The combined owner checklist remains pending.

## Registry, transport and providers

`PluginManager` exposes metadata, health, lifecycle, reviewed capabilities and grants.
SQLite schema 4 preserves plugin enablement, non-secret configuration, capability
fingerprints, grants and the latest 500 content-free plugin audit events. Invocation
arguments, results, credential values, session handles and approvals stay out of its
audit table. Approvals and process state are in memory. An interrupted operation
requires a new request. A persisted ready capability record does not start a process.

- **System** groups the existing battery, RAM, CPU, disk, uptime, OS and model status tools.
- **Authorized files** and **Applications** retain their original identifiers, root checks
  and launch approvals. Existing native groups start enabled for compatibility.
- **Projects and GitHub** groups the same owner-only registered project capabilities.
  The existing GitHub opt-in, read-only routes and credential settings still apply.
- **Apple Music** starts disabled. Phase 10.9 offers explicit `music_play`,
  `music_pause` and `music_status` to the model only after owner enablement.
  `music_play_pause`, `music_next` and `music_previous` remain direct-only.
  Every operation needs fresh approval. The installed Music scripting dictionary
  declares separate play and pause operations; no uncertain-state toggle is used
  for a resume request. New voice Apple Events and consent remain owner-pending. A timeout or
  cancellation may leave a submitted Apple Event in effect. A successful return means
  the event completed, with player state returned only by the status command.
  Owner-confirmed direct pause/resume samples are recorded in the Phase 10.9
  report. Generic automation definitions retain their existing Music action
  vocabulary; the new play/pause operations are direct/voice capabilities only.
- **Calendar, reminders and web search** have provider protocols. They have no live
  adapter in this phase. Music library/account/search and playlist changes are deferred.

The stdio client implements the final **2025-11-25** MCP revision with initialize,
capabilities, initialized notification, bounded tool/resource pages, calls, resource
reads, cancellation and cleanup. A server must answer with that exact supported revision.
Official versioning identifies **2026-07-28** as current, using stateless version
selection. The Python SDK v2 documents both eras. This implementation selects the
final handshake revision for the audited local subset. A narrow stdlib transport
controls child environment, message size before JSON parsing and process reaping.
The full SDK was evaluated and is absent from this environment. Streamable HTTP
needs its own configured endpoint, transport and authentication policy. It is deferred,
along with modern stateless discovery, prompts, subscriptions, sampling, roots and
elicitation. Host-side server requests are refused and server instructions omitted.

## Local configuration

Set `MOSAIC_MCP_CONFIG` to the path of an owner-reviewed JSON file before backend
startup. The filename `.mosaic-mcp.local.json` is ignored by Git. The API can register
an ID from this file. Executable, arguments and permissions originate in the file
and its reviewed capabilities. A changed file requires a server restart. Registering
a changed configuration clears grants and disables the entry for review.

Each `servers` entry accepts `id`, `name`, `transport:"stdio"`, canonical
`executable`, `executable_sha256`, canonical `cwd`, fixed `args`,
`script_sha256` for a reviewed Python script, `env_refs`, a `tools` name-to-risk
map, exact `resources` URIs, `timeout` and `max_bytes`. Python uses exactly
`-I /canonical/reviewed/script.py`. Runtime digest checks pin the main executable
and reviewed Python script. Shells, common package managers, URL arguments and
remote/network configuration are rejected. Install or review any server yourself
outside Mosaic. A local executable runs with the OS user's privileges, can load
dependencies and may have filesystem or network access. The host's configuration
and approval checks govern MCP requests. They do not sandbox that program.

Only dedicated `MOSAIC_MCP_<ID>_<NAME>` variables may be passed. The child receives
those values alone. No inherited PATH, HOME, Python loader settings or service
credentials are passed automatically. Reusing the backend or configured GitHub
credential under a dedicated alias is rejected. Availability reports name and
presence only. Keep values in ignored local configuration. Avoid authorizing any
server that requires broad access. Digest pins do not verify transitive libraries
or protect against an attacker that already controls the OS account.

## Exact approval and output handling

Enablement, review of a discovered fingerprint and per-call approval are three
separate controls. The owner specifies risk in the local config. An MCP annotation
never grants access. Supported risks include read-only, local or external writes
and sensitive data. Destructive or unknown risks are excluded. Only granted
read-only tools may be exposed to a model after a separate visibility choice.
All MCP tool calls and resource reads require a fresh, expiring approval.

ToolExecutor binds approval to conversation, namespaced tool, canonical arguments,
scope, generation and reviewed capability fingerprint. It rechecks enabled state
and grant before execution. The same live process rediscovers the tool before
dispatch. Schema/config/permission changes invalidate earlier approvals. A process
has no access to the approval endpoint through the model. Disable cancels tracked
operations and prevents future invocation. Cancellation sends a release notification
where possible, closes stdin and reaps the process group with bounded escalation.
There is no automatic retry, resume or idle MCP daemon. One operation per server,
two total tracked operations, and a short per-server launch interval bound churn.

Input and output object schemas use a bounded JSON Schema 2020-12 subset through
jsonschema. References, regexes, composition and open nested objects are excluded.
Discovery admits only locally named tools/resources. Text is filtered under the
identity/disclosure policy, structured JSON is validated, resource links are
represented without opening them and binary content is rejected. Protocol errors
and tool error results never become completion events. A successful third-party
reply is evidence of protocol completion. It cannot independently prove side
effects or the truth of its content. Known secret filtering is defense in depth.

Ordinary authenticated model turns add up to four relevant, explicitly reviewed
MCP tool schemas totaling at most 6000 bytes, based on tool-name terms. Project and
RAG contexts provide no tools. An external tool must be the only call in its turn.
Results cannot trigger secondary actions. Identity responses bypass plugin discovery.
Existing voice modes, typed approvals and waiting for orchestration still apply.

## Authenticated API

- `GET /plugins`, `GET /plugins/configured`, `GET /plugins/audit`.
- `GET /plugins/{id}`, `GET /plugins/{id}/health`, `GET /plugins/{id}/permissions`.
- `POST /plugins/{id}/register`, `PUT /plugins/{id}/enable`,
  `PUT /plugins/{id}/disable`, `POST /plugins/{id}/refresh`,
  `POST /plugins/{id}/cancel`.
- `PUT /plugins/{id}/permissions` accepts `name`, `kind` (`tools` or `resources`),
  current `digest`, `approved` and optional `model_visible`.
- `POST /plugins/invoke` accepts `tool_id`, `arguments`, `conversation_id`
  and optional `approval_id`. Use the existing authenticated
  `POST /approvals/{id}/decision` for the owner's decision, then invoke the exact
  request with that approval ID. For resources use the reviewed resource tool ID
  with an empty object. Read-only RAG/project constraints remain server-enforced
  in chat regardless of client settings.

SQLite and its backups remain private and unencrypted. Single-owner authentication
grants explicit owner API access. There is no multi-user plugin role, OS sandbox,
automatic external operations or universal prompt injection defense.

[Exact commands and manual checks](PLUGINS_ACCEPTANCE.md).
[MCP versioning](https://modelcontextprotocol.io/specification/versioning).
[Handshake lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
[Stdio and Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
[Python SDK migration guide](https://py.sdk.modelcontextprotocol.io/migration/).
[Apple scripting dictionary](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/OpenaScriptingDictionary.html).
