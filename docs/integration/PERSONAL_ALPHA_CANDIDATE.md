# MOSAIC personal alpha integration candidate

**Status:** isolated work in progress on `integration/mosaic-personal-alpha`. This
record tracks source provenance and verification; it is not owner acceptance or a
production release. Base: `integration/mosaic-desktop-mvp` at `6e1d55c`.

## Incremental integration

1. I02 calibration preparation: cherry-picked `d539212` as `4d27d09` without
   changing resource budgets or starting inference. Existing project virtual
   environment ran 71 focused backend tests successfully. The system Python lacked
   pytest; no dependency was installed.
2. UI polish: reviewed source commits `c67efcf` and `5cbd406` at remote tip
   `5cbd406`. Ported the CSS, accessible chat presentation, safe formatting and
   draft recovery selectively. Kept the newer integration branch's authorization,
   canonical history reconciliation, empty-response guard, resource assessment
   and exact admission diagnostics. The polish branch itself was not merged.
   Initial symlinked dependencies failed the Next build's workspace-root check;
   a local copy of existing ignored dependencies resolved that build setup issue.
   The 25 frontend tests, TypeScript check and production build then passed.
   Target commit: `1b68a87`.
3. I03: cherry-picked `8158f3e` and `19f9ad9` as `7c6a2e0` and `a2767ca`.
   Independent I02/I03 documentation additions were kept together. The dashboard
   now uses one active `VoiceSession` fixture to derive the assistant presentation;
   actual playback-start, not generated text, enters Speaking. No microphone or
   audio capability was activated. The combined frontend reached 38 passing tests.
4. I04: cherry-picked `a9306c5` as `668c86d`; only independent documentation
   additions conflicted. Its Capture adapter and tests remain fixture-only, with
   no live session-control bridge. Focused Voice/Capture tests and typecheck passed.
5. I05: cherry-picked `7af763f` as `21f54a2`. Kept the I03 dashboard voice
   controller, the UI polish draft restore, and the new productivity route together
   during the dashboard conflict. The separate I05 grant does not inherit I02 chat
   authority. All 50 combined frontend tests, typecheck and build passed.
6. Capability labels distinguish live read-only diagnostics, live transport awaiting
   owner acceptance, explicit fixture data, locked/disabled operations and resource
   deferral. These labels do not authorize or start operations. The typed source is
   [`capabilityFor`](../../frontend/particle-preview/lib/integration/capabilities.ts).

## Final automated verification

The consolidated candidate passed 51 frontend Node tests, TypeScript typecheck and
Next production build. The backend's focused I02/resource/contract suite passed 91
tests with one existing Starlette/httpx deprecation warning. The frontend contract
export check reported version 1.0.3 with 99 paths and 132 operations. None of
these checks loaded a model or used an owner database. A source diff against
`6e1d55c` confirmed no change to `backend/app/resources.py` or
`backend/app/core/config.py`; the 3072/512/4096 MiB profile and larger-model
budgets remain in their original code. One `SilverParticleHalo` instance is mounted
outside workspace routing and one `useVoiceFixture` controller is created in the
dashboard; browser canvas counts matched those source relationships.

The UI polish tip is suitable for **selective** integration, as above. Its full
branch still forks before later I02 security/resource changes, so a wholesale
merge would regress those files. Its own guide leaves all-workspace keyboard and
contrast review, full responsive campaign and avatar/halo FPS profiling open.
Those checks remain owner/review blockers for any production claim.

## Browser fixture evidence

An isolated Chrome session used the production Next build on 127.0.0.1:3161 with
an intentionally unavailable backend origin. No owner data, model or device was
accessed. The [full presence](../learning/phases/screenshots/personal-alpha-full.png),
[orb](../learning/phases/screenshots/personal-alpha-orb.png) and
[compact Capture view](../learning/phases/screenshots/personal-alpha-compact.png)
were visually inspected. There was one `.silver-particle-halo` and one face canvas
before/after navigation; the orb control changed the rendered face into a visible
particle orb and back. The Voice fixture displayed Listening, stayed Thinking
through synthetic response/synthesis, and entered Speaking only after the explicit
simulated playback-start click. Capture disclosed that no recording occurred.
At 800×600, body scroll width matched the viewport. These observations do not
measure frame rate, memory, native behavior or physical audio.

## Native prerequisite check

Read-only host observations on 2026-12-06: Apple Silicon `arm64`, macOS `27.2.1`,
selected Xcode Command Line Tools and clang, macOS SDK 27.2, Node v26.14.0 and
npm 11.21.3. `rustc`, `cargo` and `rustup` were absent from `PATH` and the default
`~/.cargo/bin`, so the installed Rust
target list and a native WebView build could not be checked. Desktop-only Tauri
permits Command Line Tools; full Xcode is needed for iOS, not this spike. The
[official prerequisites](https://v2.tauri.app/start/prerequisites/) give the Rust
installer command below. These are **owner-review commands, not commands run here**:

```sh
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
rustc --version
cargo --version
rustup target list --installed
```

Confirm the installed host target is `aarch64-apple-darwin`. Only after reviewing
the native spike scope would the owner install the [official Tauri CLI](https://v2.tauri.app/reference/cli/)
with `cargo install tauri-cli --version "^2.0.0" --locked`. No system tool or
framework was installed by this candidate. The [ADR](../architecture/I11_DESKTOP_SHELL_ADR.md)
and [prerequisite spike](../spikes/I11_TAURI_FEASIBILITY.md) remain separate from
production packaging.

## Operating modes and open gates

Live text chat remains protected by its separate expiring owner grant and resource
admission. Explicit demo data never substitutes for a live failure. Voice and
Capture are fixture-only pending physical/security acceptance; I05 private records
require their own grant and owner-data acceptance. This candidate cannot be merged
to `main` or tagged until the manual gates and consolidated browser/security review
are complete. See the [branch review](BRANCH_CONSOLIDATION_REVIEW.md) on the
independent documentation branch for the dependency order.

The [owner acceptance checklist](PERSONAL_ALPHA_ACCEPTANCE.md) separates the next
real-model, private-data, native and physical checks from this fixture verification.

**Later isolated follow-up:** The owner installed Rust after this candidate was
verified. The [native spike](../spikes/I11_PERSONAL_ALPHA_NATIVE.md) is based on
`5963925` and does not change the candidate branch or close its acceptance gates.
