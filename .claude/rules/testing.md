---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.spec.ts"
  - "e2e/**"
---

# Tests

Unit tests run on Vitest (`pnpm test`, `pnpm test:watch`; config in `vitest.config.mts`: Node environment, `@/` alias, `server-only` stubbed so service files can be imported). Playwright (e2e) and Stryker (mutation) arrive at L6: do not install them, or any other test tool, as a side effect of another task; ask first.

- Unit tests live in `tests/`, never next to the code, under the same path as the file they test: `shared/utils/pagination.ts` → `tests/shared/utils/pagination.test.ts`. End-to-end tests live in `e2e/`. ESLint reports a test file anywhere else. Import the code through `@/`, and `describe`, `it`, `expect` from `vitest` explicitly (no globals). Prevents: tests mixed in with app code, and tests nobody finds or runs.
- Test business rules (Part 2 of a service) as plain functions with plain values: no Prisma, no Next.js, no mocks. Prevents: tests that break on every query change and still prove nothing about the rule.
- Tests that need a database use the local compose Postgres (`localhost:5433`), never the `DATABASE_URL` in `.env` when it points elsewhere. Prevents: a test run wiping a shared or hosted database.
- Test through the public surface: a use case's result or thrown `AppError`, a route handler's status and `{ error: { code } }`, what the user sees on screen. Do not assert on private helpers or Prisma call arguments. Prevents: tests that fail on every refactor.
- One behavior per test, named after it ("rejects a duplicate email with CONFLICT"). Assert error codes and status codes, not message text. Prevents: tests that fail on a copy change.
- Never weaken, skip or delete a failing test to make a change pass. Fix the code, or ask when the test itself looks wrong. Prevents: a green run that no longer checks anything.
- No committed `.only` or `.skip`; no fixed `setTimeout` waits in e2e tests (wait for an element or a response instead). Prevents: a suite that silently runs one test, and flaky e2e runs.
- From L6: each test names the spec criterion it covers (`FEAT-xx-ACn`), and tests are committed before the implementation. Prevents: criteria nobody checks.
