# Obsidian Cobalt

Baseline `ba1168b` on `feature/personal-alpha-native-shell`.

The floating host already requested transparency and disabled native shadows. The previous workspace stylesheet applied an almost opaque charcoal fill to the entire floating controls region. The new region has no fill, border, shadow or backdrop filter. Individual controls have their own glass surfaces. There is one mounted live particle renderer, and the native drag, pin, hide, dashboard and microphone commands are reused.

Hover or keyboard focus reveals the five circular controls. Chat opens and focuses the compact multiline composer. Escape closes it and refocuses Chat while keeping the draft. Stop stays visible during an active voice turn or generation. The microphone master-off control stays visible while capture, wake, rearming or cleanup evidence makes it relevant. Approval prompts, resource deferrals, and Notes save results still use the existing authenticated state.

Neutral charcoal surfaces and shared cobalt accents supersede the earlier purple theme. Existing blur, glass and text-size preferences are retained. Old interface accent values are ignored. Particle geometry, color preferences, native security, backend contracts and resource budgets remain under their existing controls. The two screenshots described in the owner brief were absent from the attachment.

## Native review

Quit the current MOSAIC session when ready to replace it. Build and run with disposable storage.

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && NEXT_TELEMETRY_DISABLED=1 npm run build)
cargo build --manifest-path src-tauri/Cargo.toml
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --disposable-data --inspect-window
```

Float the assistant and drag it across a bright section of the desktop. Check the wallpaper around the orb and between its controls, then try hover, Tab, Chat and Escape. Return to Home and open Chat, Notes and Settings to compare the neutral surfaces and selected states. Use synthetic content. Native wallpaper transparency and physical voice acceptance remain open until observed on the rebuilt app.

## Verification

The frontend TypeScript check, production Next.js build, native debug build, 161 frontend tests, 83 focused backend tests, 9 Rust tests and contract 1.0.3 verification passed. The first frontend run exposed that the drag guard fixture still inspected the old component file. The fixture now follows the extracted grip and verifies the same movement threshold, native dispatch and separation from listening.
