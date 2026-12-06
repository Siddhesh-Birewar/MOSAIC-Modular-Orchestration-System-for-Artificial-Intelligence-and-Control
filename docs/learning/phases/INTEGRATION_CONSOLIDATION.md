# Integration consolidation review — 20-topic guide

**Status:** review only; no merge applied. Read the [branch review](../../integration/BRANCH_CONSOLIDATION_REVIEW.md).

1. **Problem:** Independently verified MOSAIC branches now overlap in chat, dashboard and documentation.
2. **Necessity:** Textual auto-merge does not prove auth, draft, voice and visual behavior remains correct.
3. **Prerequisites:** Integration `6e1d55c`, branch refs and unchanged draft PR/main gates.
4. **Technologies:** Git ancestry, `merge-base`, `diff` and read-only `merge-tree`; no new dependency.
5. **Selection rationale:** Read-only merge simulation identifies conflicts without changing a worktree.
6. **Alternatives/trade-offs:** Direct merge would be faster but could mix unfinished fixtures and acceptance states.
7. **Architecture/data flow:** I02 auth/resources → UI polish → I03 presence → I04 Capture fixture → I05 productivity → desktop docs.
8. **Algorithms/mathematics:** A common ancestor plus two tips determines the three-way merge; conflict count is not a correctness score.
9. **Chronological implementation:** Inspected refs, shared source paths, merge bases and merge-tree output, then wrote integration order.
10. **Important code:** [chat state](../../../frontend/particle-preview/components/chat/state.tsx), [dashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx), [chat transport](../../../frontend/particle-preview/lib/chat/transport.ts).
11. **Communication:** The UI track was notified of I05 route and dashboard overlap before integration.
12. **Commands:** From the integration checkout, use `git merge-base`, `git diff --name-only` and `git merge-tree --write-tree`; do not merge into main.
13. **Errors/root causes/solutions:** Shared appended docs and divergent I02 chat state/view cause content conflicts; resolve against source and test evidence.
14. **Performance experiments:** None; merge simulation is not a runtime or memory test.
15. **Security:** Preserve server-held token, short-lived grants, draft reconciliation and resource admission while resolving conflicts.
16. **Testing:** Merge-tree identifies conflicts; actual consolidated regression and owner acceptance remain pending.
17. **Git milestones:** Review branch begins at `6e1d55c`; no merge or tag.
18. **Limitations:** Plan cannot establish production acceptance or visual behavior until a consolidated branch is tested.
19. **Rebuilding exercise:** Compare the two `chat/state.tsx` tips and write a combined state transition without losing empty-turn or draft recovery guards.
20. **Educational content idea:** Show why a clean textual merge can still break a state machine, using synthetic chat and voice events.
