# MOSAIC integration frontend

Approved frontend source `6e2db1e41f2b35e32c25dcd52b3fdc59b8341375`, imported into backend base `e5b71a74de377255f5d045462d1f2f60fa44f3c2` on `integration/mosaic-desktop-mvp`. Avatar/orb/halo/CSS remain unchanged.

I01 connects only health, authentication status, runtime availability, model discovery and resources. Other workspaces remain previews. Explicit Demo mode is separate; connection failure never selects it automatically.

From this directory: `pnpm install --frozen-lockfile`, `pnpm run build`, `pnpm run typecheck`, `pnpm run test:integration`. `pnpm run dev` / `pnpm run start` bind `127.0.0.1:3140`. Configure backend origin and token only in the server environment; never use NEXT_PUBLIC variables or browser storage.

See the [I01 security boundary, feature matrix, run instructions and verification](../../docs/integration/I01_FOUNDATION.md). Backend owner services are not started or restarted automatically.
