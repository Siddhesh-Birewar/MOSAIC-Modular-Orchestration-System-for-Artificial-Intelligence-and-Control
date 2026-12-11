# Personal data recovery and restart verification

Base inspected: `feature/personal-alpha-native-shell@9c0208a`, 11 December 2026.
No microphone, playback, inference or native application launch ran in this correction.

## Findings and protected copies

- Existing personal database: schema 6, 0 notes, 0 tasks, 0 memories, 1 conversation / 16 messages.
- Surviving temporary sessions: 1 conversation / 20 messages; 1 / 8; one empty database. Each has zero notes, note revisions, tasks and memories.
- All four originals have integrity-checked SQLite snapshots under `~/Library/Application Support/MOSAIC/personal-alpha/backups/`, mode 0600 inside a 0700 directory. Originals remain unchanged. Counts are per file; copies/history can overlap.
- No other MOSAIC SQLite files/backups were found in the original repository, permanent worktrees, Downloads project copies or MOSAIC Application Support. A non-MOSAIC package-cache database was excluded. The temporary scan covered only surviving `mosaic*` runtime directories in `/private/tmp` and the current macOS TMPDIR; this is not whole-disk/Time Machine recovery.
- Closed temporary directories can already have been deleted. Chat answers are not Notes records. No saved note records were found to restore; recovering a note-like answer requires the owner to review Chat and use Save to Notes.

## Corrected normal launch

From `~/Projects/MOSAIC-worktrees/personal-alpha-native`:

```sh
scripts/native/MOSAIC.command
# equivalent:
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data
```

`--desktop` now defaults to personal storage as well. `--desktop --voice --disposable-data` explicitly selects developer data and an incognito WebView. `--personal-data` and `--disposable-data` cannot be combined. Invalid storage or permissions stops startup instead of creating a temporary fallback. The existing private productivity grant, exclusive database lease, localhost services and cancellation/resource policies remain enforced.

Supported appearance/voice preferences already stored in localStorage survive in the personal WebView at the fixed loopback origin. Chat/productivity grants remain in server memory; Keychain device identity yields a new launch credential. Browser preferences are not a backup of Notes. Do not store credentials/conversation content in localStorage.

Explicit app selections can be remembered by launching with `--allow-app Calculator` (repeat for each selected supported app); this replaces the saved selection. Omitting the flag reuses it. `--clear-app-permissions` revokes saved selections. The profile is validated, atomic and owner-only; it grants no arbitrary executable, shell or automatic one-time tool approval. No Settings editor was added in this correction.

## Reviewed recovery — no automatic merge

The [recovery CLI](../../scripts/native/recovery.py) prints schema, integrity and counts without note/message contents. Never open a backup through a generic backend merely to count it: backend startup can migrate it.

```sh
# BACKUP is an exact integrity-checked snapshot selected by the owner.
backend/.venv/bin/python -m scripts.native.recovery inspect --source "$BACKUP"
# OUTPUT must be a NEW filename inside an existing private 0700 directory.
backend/.venv/bin/python -m scripts.native.recovery stage --source "$BACKUP" --output "$OUTPUT"
backend/.venv/bin/python -m scripts.native.recovery plan-conversations --source "$OUTPUT"
```

Review the selected source, schema, counts and exact plan fingerprint. Close MOSAIC and its owned services before importing. Only after explicit owner review, pass that plan's SHA-256 value:

```sh
backend/.venv/bin/python -m scripts.native.recovery import-conversations --source "$OUTPUT" --approve-sha256 "$REVIEWED_SHA256"
```

The destination is fixed to the validated personal DB. It is backed up before startup/migration; an active backend lease prevents writes. Import inserts conversations/messages in one transaction and refuses duplicate IDs, changed plans or project-linked messages. It never updates/deletes records or imports grants, plugins, automation rules or application permissions. Duplicate/import conflicts require review, not an automatic retry. This import was tested with fixtures only; no owner conversation was merged. Source schema other than 6 requires separate staging/migration review. Notes/tasks/memories found in a future backup require a separate reviewed import using their validated services, preserving revisions/provenance; this tool does not silently flatten them.

## Verification and remaining owner gate

Synthetic tests recreate a backend against the same file and read back Notes, Tasks, Memory and conversation messages. Separate tests cover WAL-complete backups, exclusive output creation, import rollback on conflict, permissions/revocation and personal/default versus disposable launch environments. Rust tests and the offline native build verify compilation. These do not prove physical WKWebView preference/restart behavior.

Executed verification: 67 focused Python tests passed (recovery, launcher, services, personal profile, persistence and productivity); 6 Rust tests passed; `cargo build --offline` passed. Shell syntax and introduced documentation links passed. Python reported the existing FastAPI/Starlette TestClient deprecation warning. Frontend source was unchanged, so the prior frontend build was not rerun. Initial fixture failures and corrections are recorded in the learning journal.

For owner acceptance: launch personal mode; create a uniquely named synthetic note, task and memory; change voice speed/halo settings; close normally. Obtain a fresh approved launch, verify all synthetic records and preferences, and inspect conversation history. Check Notes storage says persistent. Test disposable mode separately only if desired; never use it to verify personal data. Two native launches require fresh approval under AGENTS.md. No automatic model call is necessary for CRUD.

Backups contain private data, remain outside Git and are not automatically deleted. This patch snapshots on each personal launch; retention/space management remains owner-controlled. SQLite and browser preferences are protected by macOS owner permissions, not application-level encryption; use FileVault/device security as appropriate.
