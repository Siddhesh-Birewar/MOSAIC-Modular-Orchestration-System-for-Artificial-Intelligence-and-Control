# MOSAIC particle preview

Approved downloaded frontend checkpoint, preserved separately from the existing v0 app and visual prototypes. Frontend simulation only.

Baseline: repository branch `v0/mosaic-premium-frontend`, revision `2212b86`. Its `src/` architecture differs from the download; an exact export ancestor is not established. No existing frontend or backend files are replaced.

Run from this directory: `pnpm install --frozen-lockfile`, then `pnpm exec next dev --hostname 127.0.0.1 --port 3100`. Check types with `pnpm exec tsc --noEmit`.

Checkpoint includes the shared silver halo, projected silhouette mask, reversible face/orb engine, cached workspace dimming and adaptive rendering. Performance and responsive acceptance remain in progress; this is not a completed milestone.
