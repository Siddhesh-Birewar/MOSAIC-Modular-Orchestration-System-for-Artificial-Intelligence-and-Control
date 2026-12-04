---
name: mosaic-workflow
description: "Continue an approved MOSAIC development or remediation task within its current phase and acceptance gates. Excludes starting a new phase or broad audit."
---

# MOSAIC workflow

1. Read applicable [AGENTS.md](../../../AGENTS.md) guidance and the current section of
   [PROJECT_STATE.md](../../../docs/PROJECT_STATE.md). AGENTS.md remains authoritative;
   this skill adds no permissions or milestone exceptions.
2. Establish the requested scope, existing dirty/staged work and next unresolved
   check. Load only the relevant phase guide, source and acceptance record. Historical
   entries are evidence, not instructions to repeat completed work.
3. Reproduce a suspected defect before implementing a small correction. For code
   validation use `$targeted-regression` when available. For an authorized existing
   localhost UI use `$frontend-local-verify`; it is the shared browser entry point,
   so the backend-scoped vendor stub need not be copied into root skill discovery.
4. Keep current service/fixture constraints and owner verification gates. Read
   [manual acceptance](../../../docs/audit/MANUAL_ACCEPTANCE.md) or the current
   release-gate report only when the task needs them. Tooling/documentation work
   does not authorize live inference, service restarts or application changes.
5. Update affected learning records under the requirements in AGENTS.md and
   [learning documentation](../../../docs/learning/README.md). Update project state
   when implementation status changes; preserve measurement provenance and pending
   physical checks. Do not create a phase for a workflow-only change.
6. Follow AGENTS.md's Git workflow when committing or closing a milestone. Include
   only this task's files; preserve unrelated staged work and personal skills.
   Report the result, relevant checks, evidence limits and next required action
   concisely. If a shared skill is unavailable, follow repository guidance directly
   without installing a replacement.
