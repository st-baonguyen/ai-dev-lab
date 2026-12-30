---
paths:
  - 'core/**'
---

# core/ layer

- Each `core/services/<resource>.service.ts` starts with `import "server-only"` and has three parts in this order: **Part 1 data access** (Prisma queries + row → domain mapping, not exported), **Part 2 business rules** (pure, exported for tests), **Part 3 use cases** (exported, one per user task). See the `database` skill template. Prevents: guessing where a bug lives.
- No React, no `next/*` imports in `core/services`. The current user comes in as a parameter (`actor`), never read from cookies inside a service. Prevents: rules that cannot be unit-tested in Node.
- Part 2 functions take plain values and return plain values: no Prisma, no `await`, no `new Date()` hidden inside (pass `now` in when time matters).
- Use cases throw `AppError` subclasses from `core/errors.ts` (`NotFoundError`, `ForbiddenError`, `ConflictError`, `BusinessRuleError`, `ValidationError`) with an English message for logs and REST clients. The user reads the translated text of `reason`, so add a `reason` when the general text of the code does not tell them what to do (see the `errors` skill). Never throw strings or bare `Error` for expected cases. Prevents: every failure becoming a 500.
- Read-one use cases return `T | null`; mutations throw `NotFoundError` when the target is missing.
- Return domain types from `shared/types`, never raw Prisma rows.
- `core/errors.ts` and `core/api-client/**` must stay free of `server-only` imports: client code uses them.
- `core/db/prisma.ts` is the only Prisma client in the app; only Part 1 of a service imports it, and `core/auth.ts` for the Better Auth adapter.
- `core/cache/**` is the one place in `core/` that imports `next/cache`: `'use cache'` wrappers around use cases, for public data only (no actor, cookies or headers inside). Call a cached reader only after a runtime API (`await connection()`, `searchParams`, `request.url`), otherwise Next prerenders it at build time, where the Docker build has no database. Prevents: one user's data cached and served to another, and a build that connects to the DB.
