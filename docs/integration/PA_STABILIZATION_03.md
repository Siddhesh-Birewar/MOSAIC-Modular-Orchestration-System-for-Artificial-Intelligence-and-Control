# PA-STABILIZATION-03 · Obsidian Glass

The implementation builds on `7a814c9` and keeps the full-width workspace layout. Home and the native floating assistant retain the original particle geometry, morph, and motion settings. Functional screens use a shared charcoal glass theme with the existing particle stage behind the interface. Chat uses denser glass in the reading column.

- Home quick actions open real workspaces. Its agenda displays due-today tasks and unread reminders from the authorized local collection.
- Chat groups stored conversations by local date. Drafts, source actions, resource deferrals, recovery and the existing model controls stay in the Chat flow.
- Notes uses a searchable collection, reader/editor and collapsible details. A successful private save returns the verified readback to the reader. Creation time appears when provided by the existing API. Desktop text and dictation use their existing review and save paths.
- Settings persists bounded workspace appearance values locally. Restoring workspace defaults resets ambient visibility, blur, glass opacity, accent and text size. It leaves the separate particle and voice preferences under their existing controls.
- Music controls enter Chat through the existing authenticated deterministic path for approval and confirmed tool results. The buttons use local routing only. Capture displays only measured microphone levels and retains its existing lifecycle.

The supplied brief described four reference images, but the attachment contained text only. The implemented design follows that written specification. Native screenshot comparison, physical rendering quality and comparable foreground and minimized performance measurements are open. Microphone shutdown, Siri coexistence, multilingual recognition and the prior grey recording stay in the [stabilization defect register](PA_STABILIZATION_02.md).

## Short visual review

From the permanent worktree, build and launch the disposable inspection profile after closing any current session you want to replace.

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && NEXT_TELEMETRY_DISABLED=1 npm run build)
cargo build --manifest-path src-tauri/Cargo.toml
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --disposable-data --inspect-window
```

Open Home, Chat, Notes and Settings at normal and narrow widths. Check that the face and halo remain recognizable behind the full-width workspaces and that long text stays readable and clear of the composer. Save and reopen a synthetic note, then change and reset the appearance settings. Open Capture and float the assistant once. Use [the personal launcher](../../scripts/native/MOSAIC.command) to return to persistent storage after inspection.

## Verification and resource sample

TypeScript, 161 frontend integration tests, 89 focused backend tests and 9 Rust tests passed. The production Next.js and native debug builds passed. The existing backend contract 1.0.3 was verified.

A separate four-second read-only host sample during the build and test run showed 9.03 GiB available of 24 GiB, 3.74 GiB compressed, normal macOS memory pressure and zero additional swapouts or pageouts. Build activity overlapped the sample. It provides no comparable visual-performance or GPU measurement and establishes no change in model-admission reliability.
