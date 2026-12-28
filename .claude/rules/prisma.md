---
paths:
  - "prisma/**"
  - "core/db/**"
  - "prisma.config.ts"
---

# Prisma schema, migrations, seed

Use the `database` skill for schema conventions and the workflow, `prisma-cli` / `prisma-client-api` for Prisma 7 commands and APIs.

- Prisma 7: the generator writes to `generated/prisma` at the repo root (git-ignored; never edit or commit it). Import from `@/generated/prisma/client` (server) or `@/generated/prisma/browser` (types/enums in client code), never `@prisma/client`. App code uses the singleton from `core/db/prisma.ts`, which is `server-only`; only `prisma/seed.ts` builds its own client because it runs outside Next. Prevents: a second connection pool per hot reload, and the client leaking into a browser bundle.
- Before `migrate dev`, `migrate reset`, `db push` or `db seed`, run `pnpm prisma migrate status` and read the host in its `Datasource` line: it must be `localhost:5433` (`db:5432` in the dev container). Exit code 1 is normal while migrations are pending; other problems it reports, such as failed or diverged migrations, need the user. If it is another host, or no such line appears, stop and ask. Do not open the env file: the agent guards block it. Prevents: wiping a shared or hosted database.
- Schema changes go through `pnpm prisma migrate dev --name <snake_case>`, then `pnpm prisma generate` (Prisma 7 does not generate automatically). Never `db push` for tracked schema. Prevents: a schema that no migration reproduces.
- Never edit a migration that is already committed or applied; add a new one. For a rename, use `--create-only` and change the generated `DROP`/`ADD` into `ALTER TABLE … RENAME`. Prevents: data loss and drift between environments.
- New models: `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`, explicit `onDelete` on relations, `@@index` on every foreign key column.
- The seed must be idempotent: `upsert` on a unique key, not `create`. The current `prisma/seed.ts` still uses `create` (known gap, noted in `CLAUDE.md`): convert it to `upsert` the next time you change it. Prevents: the second `db seed` failing on unique constraints.
