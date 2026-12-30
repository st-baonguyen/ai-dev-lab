---
name: database
description: Data-layer conventions for this repo (Prisma 7 + PostgreSQL 17 via docker compose). Covers schema design (ids, timestamps, relations, onDelete, indexes, enums), the safe migration workflow (DATABASE_URL check, migrate dev, generate, renames, seed with upsert), and where and how queries live — the three-part service in core/services with explicit select, mapping to domain types, pagination, transactions, N+1 avoidance, race-free uniqueness and Prisma error translation. Use this whenever you add or change a model, field, relation, index or enum, write a migration or seed, write any Prisma query, create a service, or the user says "thêm bảng", "thêm cột", "sửa schema", "migration", "query DB", "lấy dữ liệu từ database", even without naming Prisma. For exact Prisma API or CLI syntax, also use prisma-client-api or prisma-cli.
---

# database

The database is reached from one place: **Part 1 of a service in `core/services/`**, through the `server-only` singleton in `core/db/prisma.ts`. Pages, route handlers, actions and components never import Prisma. This keeps every query next to the permission check that guards it and the mapping that hides columns the rest of the app should not see.

Prisma 7 specifics that differ from older habits (details in `CLAUDE.md` and the `prisma-*` skills):

- Import from `@/generated/prisma/client` on the server; client code imports types/enums from `@/generated/prisma/browser`. Never `@prisma/client`.
- The datasource URL is in `prisma.config.ts`, not in `schema.prisma`.
- `migrate dev` no longer runs `generate`; run `pnpm prisma generate` yourself.
- The `prisma-*` skills come from Prisma and are written for any project. Here, read `prisma …` and `npx prisma …` as `pnpm prisma …`, and use the import paths above instead of theirs.

## Safety first

Before any command that writes to a database (`migrate dev`, `migrate reset`, `db push`, `db seed`, a script that writes):

```bash
docker compose up -d db        # make sure the local db is running
pnpm prisma migrate status     # only reads; its "Datasource" line ends with the host
```

The host must be `localhost:5433` (the compose db), or `db:5432` inside the dev container. This asks Prisma itself, so it shows the database the next command will really use, without the password. Do not open or grep the env file: the agent guards block it because it holds secrets.

Exit code 1 is normal while migrations are pending. If the host is another one, no `Datasource` line appears, or it reports failed or diverged migrations, stop and ask the user. Do not run `migrate reset` or `db push` without asking even locally if the user may have data they care about. Never use `db push` for tracked schema: it changes the database without a migration, so other environments cannot reproduce it.

## Changing the schema

1. Edit `prisma/schema.prisma` following the conventions below, then `pnpm prisma format`.
2. Check the database host (above).
3. `pnpm prisma migrate dev --name <snake_case_description>` (e.g. `add_comment`, `add_post_slug`).
4. `pnpm prisma generate`.
5. Read the generated SQL in `prisma/migrations/<timestamp>_<name>/migration.sql`. Look for `DROP` statements and for `NOT NULL` columns added to tables that already have rows.
6. Update `prisma/seed.ts` if the new model needs sample data (with `upsert`, see below).
7. Update domain types, validators and the service, with unit tests for new rules. Then `pnpm typecheck` and `pnpm test`.

Changes that need extra care:

- **Rename** a field or model: Prisma generates `DROP` + `ADD`, which loses data. Run `migrate dev --create-only`, replace them with `ALTER TABLE … RENAME COLUMN …`, then `migrate dev`.
- **New required column on a table with rows**: give it a `@default(...)`, or add it optional, backfill, then make it required in a second migration.
- **Never edit a migration that is committed or already applied.** Add a new migration instead. Editing history makes environments disagree about the schema.

## Schema conventions

Follow the existing style of `prisma/schema.prisma` first; these fill the gaps:

```prisma
model Comment {
  id        String   @id @default(uuid(7)) @db.Uuid   // every id is a UUID v7
  body      String
  postId    String   @db.Uuid
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  authorId  String   @db.Uuid
  author    User     @relation(fields: [authorId], references: [id], onDelete: Restrict)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([postId])          // Postgres does not index foreign keys for you
  @@index([authorId])
}
```

- Models `PascalCase` singular, fields `camelCase`. The existing models have no `@@map`, so do not add table mapping to new ones.
- New models get `createdAt` and `updatedAt`.
- Every relation states `onDelete` on purpose: `Cascade` for owned children (a post's comments), `Restrict` when deletion must be blocked, `SetNull` for optional links. The default surprises people.
- `@@index` on each foreign key and on columns used in `where`/`orderBy` of list queries. `@unique` (or `@@unique([a, b])`) for business uniqueness such as slugs or "one vote per user per post"; the constraint is the source of truth, not a check in code.
- Unique only among some rows ("one open attempt per user and set"): a partial index, `@@unique([userId, quizSetId, mode], where: { status: "IN_PROGRESS" }, map: "Attempt_single_open_key")`. It uses the `partialIndexes` preview feature, already on in the schema. Give it a `map` name: two of them on the same columns would otherwise get the same one.
- Rows the app cannot work without go into the migration as `INSERT`, with fixed UUIDs and `updatedAt` set by hand: Docker runs the migrations but not the seed.
- Closed sets of values are a Prisma `enum`, not a free `String`.
- Optional (`?`) only when "no value" is a real state.
- Money uses `Decimal`, never `Float`. `Decimal` and `BigInt` do not survive `JSON.stringify`: convert them in the mapper.

## Queries: the service's Part 1

The template is [references/service-template.md](references/service-template.md) (`post.service.ts`). Copy its structure:

- `import "server-only"` at the top; import `prisma` from `@/core/db/prisma`.
- **Explicit `select`** defined once with `satisfies Prisma.<Model>Select`, the row type derived with `Prisma.<Model>GetPayload<{ select: typeof … }>`, and a `to<Model>(row)` mapper returning the domain type from `shared/types`. A new column (say `passwordHash`) then never leaks by accident.
- Part 1 functions are not exported and are named for what they do to data: `findPostById`, `findPosts`, `insertPost`, `updatePostRow`, `deletePostRow`.
- **Paginate every list** that users or imports make grow (topics are a short list made by hand, so `listTopics` returns them all): `skip/take` from `toSkipTake(query)`, `take` capped at 100 by the validator, and `count` in the same `prisma.$transaction([findMany, count])` so the total matches the page. For infinite feeds, use cursor pagination (`cursor`, `skip: 1`, `take`).
- **No N+1**: never query inside a loop over results. Load relations with nested `select`/`include`, or collect ids and query once with `where: { id: { in: ids } }`.
- **Multi-step writes** use an interactive transaction, `prisma.$transaction(async (tx) => { … })`, with every query inside using `tx`. Keep it short: no HTTP calls or slow work inside.
- **Race-free uniqueness**: insert and catch `P2002`, instead of "check if exists, then insert" (two requests can both pass the check).
- **Ownership in the write**: when only the owner may change a row, scope the write itself, e.g. `updateMany({ where: { id, authorId: actor.id }, data })` and treat `count === 0` as not found, or check in Part 3 before writing. Never trust an id from the client alone.
- **Translate Prisma errors here** when you can say something useful: `P2002` → `ConflictError` naming the field, `P2003` → `ConflictError` ("still in use" / "no longer exists"), `P2025` → `NotFoundError`. Rethrow everything else (see the `errors` skill).
- Raw SQL only through the tagged template, ``prisma.$queryRaw`… ${value}` ``, which sends values as parameters. Never `$queryRawUnsafe` or `$executeRawUnsafe` with user input.
- No queries at module scope, and none that run while `next build` prerenders: the Docker build has no database (see `.claude/rules/app-router.md`).

## Parts 2 and 3 in one line each

Part 2 holds pure business rules (`canEditPost(post, actor)`) with no Prisma and no `await`. Each rule gets a unit test in `tests/core/services/<resource>.service.test.ts`, with plain values and no mocks; one case per branch, the refused ones included. Part 3 holds the exported use cases that combine Part 1 and Part 2, throw `AppError`s and return domain types. Read-one use cases return `T | null`.

## Seed

`prisma/seed.ts` builds its own client (it runs outside Next) and must be idempotent: `upsert` on a unique field (`where: { email }`), not `create`. Run it only against the local DB: `pnpm prisma db seed`.

## Done checklist

- [ ] Prisma imported only in `core/services` (and `prisma/seed.ts`), from the generated client path
- [ ] Migration created with `migrate dev --name …`, SQL read, `generate` run, the host was local
- [ ] New model: timestamps, `onDelete`, `@@index` on foreign keys, `@unique` where the business needs it
- [ ] Queries use an explicit `select` and map to domain types; lists paginated; no query in a loop
- [ ] Multi-writes in a transaction; uniqueness enforced by constraint + `P2002`
- [ ] Business rules (Part 2) have unit tests
- [ ] Seed uses `upsert`; `pnpm typecheck`, `pnpm lint --max-warnings 0` and `pnpm test` pass
