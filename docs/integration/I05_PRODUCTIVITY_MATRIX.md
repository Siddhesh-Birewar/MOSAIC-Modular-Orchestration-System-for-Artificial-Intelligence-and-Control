# I05 productivity integration — capability and authorization matrix

**Status:** isolated fixture-first implementation on `feature/i05-productivity-fixtures`.
No owner records were read or changed during verification. The browser defaults to an
empty in-memory fixture. Private local operations require a separately configured
`MOSAIC_PRODUCTIVITY_UNLOCK`, explicit unlock, a 15-minute process-local grant and
same-origin request checks. The server retains `MOSAIC_API_TOKEN`; it never sends the
backend bearer token to browser JavaScript. Private mode is disabled when the separate
unlock is not configured. See [auth](../../frontend/particle-preview/lib/productivity/auth.ts),
[enumerated planner](../../frontend/particle-preview/lib/productivity/operations.ts),
[server transport](../../frontend/particle-preview/lib/productivity/transport.ts)
and [fixture](../../frontend/particle-preview/lib/productivity/fixture.ts).

| Capability | Existing route or source | Classification / I05 status |
| --- | --- | --- |
| Persistent notes: list, get, manual create, full-replacement edit | `GET/POST /library/notes`, `GET/PUT /library/notes/{identity}` | Supported without inference; I05 adapter. Writes need explicit UI action and private grant in live mode. |
| Tags, subject and archive | Note schema, `PUT /library/notes/{identity}/archive` | Supported without inference; tags normalized by backend; archive is not secure deletion. I05 exposes tags/archive; subject assignment is preserved on edit, not yet offered as a selector. |
| Note revisions and Markdown export | `GET /library/notes/{identity}/revisions`, `/export` | Supported without inference; I05 adapter/UI. Stale revision returns 409; no automatic overwrite. |
| Note keyword search | `GET /library/notes?q=…` or `POST /library/notes/search` with `mode=keyword` | Supported without inference; I05 uses bounded GET query. |
| Hard delete of canonical library note | No `/library/notes/{identity}` DELETE route | Unsupported in I05. Legacy `/notes/{id}` exists but is not used to bypass canonical revision/provenance behavior. |
| Source provenance / Capture import | `GET /library/notes/{identity}`, `POST /library/capture-imports` | Read provenance supported; import requires explicit `approved:true` and valid CaptureSource. I05 does not import or mutate owner Capture data. |
| Manual memories: list, search, create, edit, enable/disable, delete | `/memories`, `/memories/search`, `/memories/{memory_id}` | Supported without inference; separate private grant. Delete requires two-step UI confirmation. Protected identity and secret-data checks remain backend enforced. |
| AI-generated memory proposal | No I05 proposal/approval route | Unsupported here; no automatic memory write. |
| Manual tasks: list, create, edit, complete, cancel | `/productivity/tasks` and per-task routes | Supported without inference; I05 forces `origin:manual`, null due/remind fields on creation/update. Revision checks apply. |
| AI task proposal / approval | `origin:ai_proposal`, `POST /productivity/tasks/{identity}/approve` | Requires explicit approval. I05 never creates an AI proposal or calls approve. |
| Reminders | Task `remind_at` plus explicit `/approve`; existing local scheduler/inbox | Requires explicit owner approval and existing scheduler checks. I05 does not schedule reminders or expose native notifications. |
| Knowledge collections/documents list and keyword search | `GET /knowledge/collections`, `GET /knowledge/documents`, `POST /knowledge/search` with `mode:keyword` | Supported without model inference; I05 exposes documents/keyword results only. Existing index must already exist. |
| Semantic/hybrid search and note indexing | `POST /knowledge/search` semantic/hybrid, `POST /library/notes/{identity}/semantic-index` | Requires model/resource admission; I05 does not call these routes or retry deferrals. |
| Knowledge ingestion from local path | `POST /knowledge/documents/from-path` through `ToolExecutor` | Requires narrow filesystem authorization and explicit permission; unsupported in I05 UI. |
| Native desktop notifications, floating windows | No current I05 native bridge | Requires future desktop functionality; unsupported here. |

The [workspace](../../frontend/particle-preview/components/productivity-workspace.tsx)
shows empty/loading/record/error/disconnect/resource states, manual create/edit,
keyword search, note revisions/export and two-step memory deletion. It keeps fixture
and private data separate and retains unsaved input on failures. The synthetic
[tests](../../frontend/particle-preview/tests/productivity-fixture.test.mjs) and
[transport tests](../../frontend/particle-preview/tests/productivity-transport.test.mjs)
do not start a backend, load a model, access a microphone or read an owner database.
Owner-environment private-data acceptance and a security review remain open before
any production claim or main merge.
