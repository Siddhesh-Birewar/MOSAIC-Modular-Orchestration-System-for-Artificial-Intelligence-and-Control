# Remediation log

1. Independently audited `d5315aeeb9994a79079810c172455ffd9a8e6c0d` and committed
   [baseline evidence](BASELINE.md) as `f85aece`. No production persistence or
   configuration was used for mutation tests.
2. Added peer/Host/origin/bearer checks and local service URL policy. Added structured
   result checks, least-environment provider children, bounded child output and
   descriptor link checks. Refused newer or multiply linked DBs. Scoped project
   discovery limits and known-token checks cover source filenames.
3. Held all model prose on tool-capable iterations until orchestration settles.
   Added deterministic rejected and app-submitted outcomes. Preserved Fast/Balanced
   streaming for tool-free modes and Stable for the default. Updated the provider
   test doubles to cover asynchronous reaping and added independent boundary tests.
4. The first intermediate regression runs exposed outdated subprocess mocks and
   expectations for a trusted final model refusal. They were updated to assert child
   termination/reaping and the deterministic refusal. Initial corpus generator and
   soak invocation failed before running fixtures. Fixed quoting/module search path
   and ran both. An initial dependency script name collision was fixed before the
   patched OSV scan. See [results](AUDIT_SUMMARY.md).
5. Installed patched pip and pytest only in a disposable overlay. Prepared a pinned
   least-privilege verification workflow. GitHub branch protection was inaccessible
   via the non-admin endpoint. Kept live owner credentials, database, models,
   branch protection, earlier drafts and tags intact.
6. Deferred application-wide standby writer coordination, a native sandbox,
   owner/guest authority separation and encrypted database migration. Some require
   additional design or owner approval. [Readiness](PHASE_11_READINESS.md)
