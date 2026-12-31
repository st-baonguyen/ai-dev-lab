---
paths:
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - '**/*.spec.ts'
  - 'e2e/**'
---

# Tests

Unit tests run on Vitest (`pnpm test`, `pnpm test:watch`; config in `vitest.config.mts`: `@/` alias, `server-only` stubbed so service files can be imported). Playwright (e2e) and Stryker (mutation) arrive at L6: do not install them, or any other test tool, as a side effect of another task; ask first.

- Unit tests live in `tests/`, never next to the code, under the same path as the file they test: `shared/utils/pagination.ts` → `tests/shared/utils/pagination.test.ts`. End-to-end tests live in `e2e/`. ESLint reports a test file anywhere else. Import the code through `@/`, and `describe`, `it`, `expect` from `vitest` explicitly (no globals). Prevents: tests mixed in with app code, and tests nobody finds or runs.
- The file name picks the environment: `*.test.ts` runs in Node, `*.test.tsx` in jsdom with Testing Library. A test that renders a component or a hook is a `.test.tsx`, also when the hook is a `.ts` file. Prevents: `document is not defined`, and server code tested as if it ran in a browser.
- Render with `renderUi` from `tests/support/render.tsx` (texts and toasts included), find elements by role and visible text, and act through the `user` it returns. An async Server Component is awaited first: `renderUi(await UserMenu())`. One that is private to its page can only be rendered with the page, which React warns about and may stop supporting (`LoginError`): avoid adding more. Prevents: tests tied to class names, and a copy of the providers in every file.
- jsdom has no modal dialogs: `tests/support/setup-ui.ts` replaces `showModal()` and `close()`. Check the real Esc key, focus trap and backdrop in a browser. Prevents: trusting a green test for something it never ran.
- A test ends every promise it left open in a transition (`Promise.withResolvers`). Prevents: later tests in the file hanging, because React makes transitions wait for each other.
- CI runs `pnpm test:coverage`, which fails when statements, branches, functions or lines fall below 90% for `app/`, `core/`, `shared/` and `proxy.ts` together; a file no test imports counts as 0%. Add the missing test. Never lower the threshold, exclude a file or write a test without a real assertion to pass. Prevents: a number that no longer says anything.
- Test business rules (Part 2 of a service) as plain functions with plain values: no Prisma, no Next.js, no mocks. Prevents: tests that break on every query change and still prove nothing about the rule.
- Tests that need a database use the local compose Postgres (`localhost:5433`), never the `DATABASE_URL` in `.env` when it points elsewhere. Prevents: a test run wiping a shared or hosted database.
- Test through the public surface: a use case's result or thrown `AppError`, a route handler's status and `{ error: { code } }`, what the user sees on screen. Do not assert on private helpers or Prisma call arguments. Prevents: tests that fail on every refactor.
- One behavior per test, named after it ("rejects a duplicate email with CONFLICT"). Assert error codes and status codes, not message text. Prevents: tests that fail on a copy change.
- Never weaken, skip or delete a failing test to make a change pass. Fix the code, or ask when the test itself looks wrong. Prevents: a green run that no longer checks anything.
- No committed `.only` or `.skip`; no fixed `setTimeout` waits in e2e tests (wait for an element or a response instead). Prevents: a suite that silently runs one test, and flaky e2e runs.
- In a change with a spec (`docs/specs/`), every criterion has a test whose title starts with its ID: `it('FEAT-02-AC1 lists only the topics whose name contains the text', ...)`. The `test-writer` agent writes these tests before the implementation, they fail for the right reason (`scripts/spec-check.sh red <spec>`), and they are committed first. After that only that agent changes them; a hook blocks everyone else. `scripts/spec-check.sh trace <spec>` shows a criterion without a test. Prevents: criteria nobody checks, and tests bent to fit the code.
