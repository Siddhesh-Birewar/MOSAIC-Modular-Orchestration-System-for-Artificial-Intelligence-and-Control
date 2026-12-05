# MOSAIC frontend production polish — in progress

**Status:** work in progress on `feature/mosaic-ui-production-polish`, based on the
verified I02 integration checkpoint `dad1466c95a48b3787c17760d3e28ab5a61980a1`.
This guide records only work and checks completed on this branch. No real-model
inference, physical acceptance, FPS profile, release, merge or tag is claimed.

## 1. Problem

The integrated chat retained the submitted text in the global composer while also
showing an optimistic user row, inserted a blank assistant row before tokens,
exposed unsupported conversation actions and showed dense, dim text. The global
background had competing layer styles.

## 2. Necessity

People need to understand whether a turn is running, deferred, stopped or saved,
and recover text without losing newer input. The approved avatar/orb/halo identity
must sit in the same environment as the workspaces.

## 3. Prerequisites

I02 frontend source is at the `dad1466` checkpoint on
`integration/mosaic-desktop-mvp`. The separate feature branch and worktree were
created because the active audit checkout contains unrelated dirty files.

## 4. Technologies

Existing Next.js 16, React 19, TypeScript, CSS, Fetch and Web Streams are reused.
The existing integration fixture uses Python/FastAPI/uvicorn with an in-memory
store and deterministic synthetic streaming. No dependency or model was added.

## 5. Selection rationale

CSS custom properties establish shared type and radius values. A small React-only
Markdown subset stays safe and avoids adding a rendering package. The existing
provider, transport and backend remain the authority for data and cancellation.

## 6. Alternatives and trade-offs

No visual redesign or renderer rewrite was made. Full Markdown, virtualization,
new model compatibility scoring, backend API changes and invented resource
telemetry were excluded. Current history remains a bounded native select and only
backend-reported model facts appear in the details popover.

## 7. Architecture and data flow

`MosaicDashboard.submitMessage` clears the visible composer and calls
`ChatState.send`. `components/chat/state.tsx` retains a recoverable page-memory
draft, renders one optimistic user turn, batches stream tokens and replaces rows
with the provider's canonical conversation after success. `chat/view-model.ts`
filters empty assistant rows and maps safe error categories; `chat/view.tsx`
renders messages and controls.

## 8. Algorithms and mathematics

Existing 50 ms token batching is unchanged. Resource code mapping uses exact
categories; it does not estimate memory. Model size display converts actual bytes
to binary units. `visibleMessages` removes only assistant messages whose text is
empty after trimming.

## 9. Chronological implementation

Started from `dad1466`. Added root atmosphere and readable tokens, then chat draft
recovery, empty-row suppression, readable status cards, Markdown blocks/code copy,
model details, contextual actions, and confirmation. A browser pass found that
draft recovery appeared during active generation; the view now hides it until the
turn is no longer busy. Menu actions gained explicit accessible labels. The I02
fixture gained distinct alternate loopback ports after the default frontend port
was found occupied. A later browser review reported a remaining pink tint. The
page and presence backgrounds were changed to solid black and CSS backdrop and
atmosphere backgrounds were cleared; renderer/canvas styles stayed unchanged.

## 10. Important source

- [`mosaic-dashboard.tsx`](../../../frontend/particle-preview/components/mosaic-dashboard.tsx): `submitMessage`, persistent composer.
- [`state.tsx`](../../../frontend/particle-preview/components/chat/state.tsx): `useController`, `send`, `refresh`, `stop`.
- [`view.tsx`](../../../frontend/particle-preview/components/chat/view.tsx): `RealChatScreen`, `SafeMarkdown`, `CodeBlock`.
- [`view-model.ts`](../../../frontend/particle-preview/lib/chat/view-model.ts): `visibleMessages`, `chatStatusCopy`.
- [`globals.css`](../../../frontend/particle-preview/app/globals.css): root gradient, shared type tokens, conversation and responsive styles.
- [`i02_local_check.py`](../../../scripts/acceptance/i02_local_check.py): isolated loopback fixture launcher and HTTP check.

## 11. Communication

The backend event allowlist remains unchanged. Thinking/responding, deferred,
cancelled, disconnected and failed states use text labels. Resource deferral shows
only a general safe explanation and the original code in details; required/available
bytes appear only if a future backend response supplies them.

## 12. Commands

From `frontend/particle-preview`: `pnpm run typecheck`, `pnpm run test:integration`,
and `pnpm run build`. From repository root, the fixture command is
`PYTHONPATH=backend:. python scripts/acceptance/i02_local_check.py --serve`.
Optional `MOSAIC_I02_FRONTEND_PORT` and `MOSAIC_I02_BACKEND_PORT` choose distinct
unused loopback ports. The browser run used the existing project Python 3.14.5
environment; system Python 3.13.9 hit an existing backend import failure before
the fixture started.

## 13. Errors, causes and solutions

The fixture first refused default port 3140 because a Node listener already owned
it. No process was stopped. Using ports 3141/18084 let the fixture run. An initial
attempt with host Python 3.13.9 failed importing existing
`backend/app/automation/store.py` with `TypeError: 'function' object is not
subscriptable`; using the project's Python 3.14.5 environment allowed the fixture
to start. No backend code was modified for that environment issue.

## 14. Performance experiments

TypeScript and production build completed. Browser checks observed progressive
fixture text and a responsive screenshot at the available 505 px wide viewport.
A matching 1440×900 chat before/after screenshot pair and a current black-background
browser capture are archived below. No
before/after frame profile, layout benchmark, network-latency benchmark or
particle performance measurement was taken. Rendering performance remains pending.

## 15. Security

The UI uses the existing same-origin adapter, expiring grant, explicit stop and
text-only backend guard. No new transport, credential storage, filesystem access,
model loading or automatic retry was added. Markdown links still allow only HTTP(S);
React escapes raw HTML. Fixture credentials are public test-only values and are not
added to records or logs.

## 16. Tests and verification

**Current verification on this branch:** `pnpm run typecheck` passed, production
`pnpm run build` passed, and 19 Node tests passed. The synthetic I02 HTTP fixture
passed auth/history/model/stream/deferral/cancellation/recovery/no-secret-logging
checks on 3143/18086. A baseline build at `dad1466` also passed, and its fixture
HTTP suite plus empty-chat browser view ran on 3144/18087. Browser checks verified a successful synthetic turn, visible
composer clearing, no duplicate user row, safe literal HTML, resource deferral,
draft restore, Stop plus history refresh, action menu and Escape-dismissed delete
dialog. A follow-up production build passed; browser computed styles reported
`rgb(0, 0, 0)` for the app and presence backgrounds, with no background image, and
the particle canvas retained its 691×633 browser geometry. These do not prove real
inference or hardware performance.

## 17. Git evidence

Verified base: `dad1466c95a48b3787c17760d3e28ab5a61980a1` on
`integration/mosaic-desktop-mvp`. Feature branch: `feature/mosaic-ui-production-polish`.
Git evidence for this work begins at the verified base above; the feature branch
history records implementation commits. No merge or milestone tag is intended by
this independent frontend track.

## 18. Limitations and pending work

The all-workspace audit, desktop and orb screenshots beyond the archived chat pair,
full keyboard/contrast review, real owner inference, and avatar/halo FPS profiling
remain open. No full-screen, half-width or expanded/collapsed-navigation campaign
was completed. Existing model/runtime limitations and I02 owner acceptance remain.

Desktop chat screenshots (synthetic fixture; 1440×900): [checkpoint before](screenshots/frontend-polish-before.png), [polished after](screenshots/frontend-polish-after.png).

Current solid-black background preview (synthetic fixture): [browser capture](screenshots/frontend-polish-black-background.png).

## 19. Rebuilding exercises

Write a provider test that defers before the first token and assert that no empty
assistant node appears. Type a second draft while a slow request is active, then
force failure and confirm restore never replaces the newer text. Test non-HTTP link
schemes, long fenced code and keyboard focus when closing the confirmation dialog.

## 20. Educational content

Show how an optimistic UI reconciles with canonical server history, why a retained
draft is different from duplicated visible text, and how a status component can
explain resource policy without inventing measurements.
