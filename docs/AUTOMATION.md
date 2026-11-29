# Phase 10 automation

MOSAIC can run owner-reviewed local workflows while the backend is active.
New definitions and templates require separate creation and enable requests.
The implementation targets 88% of the roadmap. The release stays at v0.6.0 / 50%
while the combined manual checklist is pending.

## Scheduling and ownership

The backend uses asyncio, SQLite schema 5, and the platform IANA time zone database
through Python's `zoneinfo`. It adds no dependencies. A scheduler takes a
nonblocking `flock` on a private companion file next to the canonical database path.
Phase 10.5 rejects a second backend on that database before startup recovery.
Keep the database and lock files in a trusted local directory. Leave the lock files
in place. A hard-linked database or unsupported locking platform fails closed.
Use one backend worker. See [storage ownership](audit/PHASE_10_5_CLOSURE.md#persistent-ownership).

An enabled definition stores its pending UTC instant. The scheduler checks the clock
at least every five seconds while active, and wakes sooner for a known deadline, a setting change or a finished job. It records
the occurrence and advances the schedule in the same transaction. History has a unique
automation/revision/slot key, and an automation can have one active execution.
The scheduler runs at most two workflows and two condition polls at a time. It records
skips on overlap or a full queue. The registry has a 100-definition limit and the queue
holds at most 24 runs. Manual runs require the current enabled revision and are limited
to one request per five seconds per automation.

- `manual` runs by request. Other trigger types also accept an explicit run request.
- `once.at` takes an ISO datetime with an offset. A past time previews no future slot.
- `daily.at` and `weekly.at` take a local time. Weekly uses integers Monday 0 to
  Sunday 6. Nonexistent DST times are skipped. A repeated wall time uses the
  first occurrence. Preview returns the next five UTC and local times.
- `interval.seconds` runs on an elapsed-time grid of 60 to 604800 seconds while
  enabled. Historical slots coalesce. Pause and resume start a new future schedule.
- `condition` observes on a 60 to 86400 second interval. GitHub has a 300-second
  minimum and also uses the existing provider cache and backoff. Cron is deferred.

The default time zone is `Asia/Kolkata`. Change it with
`MOSAIC_AUTOMATION_TIMEZONE`. Set `MOSAIC_AUTOMATION_ENABLED=0` to turn off the
scheduler for a backend process. It requires the existing owner bearer token.

## Conditions and actions

Numeric comparisons `lt`, `lte`, `gt` and `gte` work with:
`battery` (percentage), `disk` (free bytes on the system volume), `learning_due`
(topic revision dates today or earlier), and `project_deadlines` (unfinished project
tasks due within 24 hours, including overdue). A true first sample or a false-to-true
crossing fires once. A missing reading preserves the previous observation. Every
observed edge is consumed, including those suppressed during cooldown.

The `changed` operator works with `project_status`, `git_revision`, `github_issues`
and `github_pulls`. Its first sample establishes the baseline. Git reads the current
authorized HEAD through Phase 8's fixed snapshot adapter. GitHub requires a configured
repository on that authorized project and `MOSAIC_GITHUB_ENABLED=1`. The monitor can
target a specific `item_number` or compare the provider's first page of up to ten records.
The issues feed can include pull requests, per GitHub's API. Only bounded metadata
such as state, number and update time contributes to the change detection digest.
Older cached data marked stale does not count as a new observation. Monitoring is
periodic, so a change that happens and reverts between polls can be missed.
See [GitHub issues](https://docs.github.com/en/rest/issues/issues?apiVersion=latest)
and [pull requests](https://docs.github.com/en/rest/pulls/pulls).

A workflow has at most eight ordered steps, a 1–120 second timeout including approval
waits, an 8 KiB serialized definition budget, and a 1 KiB output budget per step.
Dependencies name earlier steps. Supported kinds are:

- `read_tool` for battery, disk, RAM and uptime through ToolExecutor.
- `query` for learning due count, one project's task counts and Git HEAD, or up to
  five returned keyword matches from one ordinary knowledge collection.
- `compute` for `sum_counts` on referenced earlier steps.
- `notify` for fixed owner text and a projection of referenced numeric or Git facts.
- `approval` for a fresh local gate before later steps.
- `plugin` for reviewed MCP reads or a fixed Apple Music operation. Each invocation
  requires fresh approval, including read-only calls. Project and knowledge scopes
  cannot dispatch plugins. Plugin output is excluded from downstream data.

A project summary reports owner records and Git facts. It does not infer progress or
make LLM recommendations. The daily briefing combines learning and project tasks.
Calendar remains a provider interface. The deterministic reminder grammar accepts
English requests such as **Remind me to revise every day at 8 PM** via text or a
recognized voice transcript. Review the returned proposal, confirm creation, and
enable the exact revision in a separate operation. An unrelated chat or identity
question follows its existing path. Automation uses zero LLM calls.

## Authorization and recovery

The enable digest binds the definition ID and revision, exact workflow, argument
values, permissions, scopes, and current capability manifests and generations.
The backend revalidates before actions and after awaited reads. Editing or disabling
revokes the grant and cancels active work. Re-enabling requires a new review if
capabilities changed. Project directories must still match their authorized root and
device/inode. Managed project collections cannot be queried as ordinary knowledge.
ToolExecutor and PluginManager continue to enforce fresh invocation approvals and
live MCP schema review. Untrusted content never chooses another action, input or scope.

SQLite tracks queued, running, waiting, succeeded, failed, skipped, cancelled,
interrupted and unknown outcomes with step IDs, approval state, timing and safe error
categories. Run history does not record raw inputs, private source text or results.
Cancellation stops subsequent steps. Earlier inbox inserts or external effects remain.
A crash with an outstanding external call can yield `unknown_outcome`, even if the
operation never reached the provider. No external attempt is automatically retried.
One 60-second retry is available for a timeout in a workflow consisting only of safe
reads and computation. At restart, the new scheduler owner marks active rows interrupted
or unknown. It never replays those rows. There is no exactly-once guarantee for external
side effects.

After a due time exceeds the configured grace period, `missed=skip` records a skip,
`notify` additionally writes one inbox event, and `once` runs one catch-up workflow
without an interactive action. The backend cannot run while the Mac is powered off.
It may pause during sleep. On resumption it applies the same missed-run policy.

## Notification delivery and macOS

The authenticated local inbox keeps up to 250 entries and provides stable IDs, severity,
source references, read state and creation time. The run ledger keeps 500 terminal rows
plus active runs. Deleting a definition deletes its run history and leaves existing
inbox entries with their source references cleared. Retention limits rows rather than
truncating the allocated SQLite file. Reports pass through the shared context and
output policy. All stored content remains under the single-owner bearer and OS account
boundary, and SQLite is unencrypted. Secret detection is limited to recognized patterns
and known configured values. A reviewed MCP child retains the OS user's privileges.

The CLI reads the inbox. macOS banners are deferred. A future native app can request
permission in context through Apple's UserNotifications framework. A future optional
user LaunchAgent should use reviewed absolute arguments, a private environment-file
location, localhost binding and content-free service logs. The Mac must be running
for the local app to execute. Phase 10 installs no agent or desktop helper.
See [Apple notification authorization](https://developer.apple.com/documentation/UserNotifications/asking-permission-to-use-notifications)
and [Apple's launchd guide](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html).

## API

All routes require the local bearer. JSON write requests are capped at 16 KiB.

- `GET/POST /automations` lists definitions or creates a disabled one.
- `GET/PUT/DELETE /automations/{id}` inspects, replaces or deletes a definition.
  Replace uses `{"revision":1,"definition":{...}}`. Delete uses `?revision=1`.
- `PUT /automations/{id}/enable` and `/disable` accept `{"revision":1}`.
- `POST /automations/{id}/run` accepts the revision and returns a queued run with
  HTTP 202. `POST /automations/runs/{run_id}/cancel` cancels it.
- `GET /automations/runs`, `GET /automations/{id}/runs` and
  `GET /automations/status` show history and scheduler status.
- `POST /automations/preview` takes a definition. `POST /automations/propose` takes
  `{"text":"Remind me to revise every day at 8 PM"}`. Neither persists anything.
- `GET /automations/templates` and `POST /automations/templates/preview` list
  templates or return a proposed definition from `name` and, where needed,
  `project` or `threshold`. The returned definition can be submitted unchanged.
- `GET /automations/approvals` lists live exact requests.
  `POST /automations/approvals/{approval_id}/decision` accepts `{"approved":true}`
  or false. Approval can be consumed only by its original run and step.
- `GET /notifications?unread=true`, `PUT /notifications/{id}/read` and
  `DELETE /notifications/{id}` manage the inbox.

See [exact CLI commands and combined manual acceptance](AUTOMATION_ACCEPTANCE.md)
and [the Phase 10 learning guide](learning/phases/PHASE_10_AUTOMATION.md).
