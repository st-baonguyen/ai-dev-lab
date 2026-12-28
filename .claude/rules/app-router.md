---
paths:
  - "app/**"
---

# App Router files

- Read the matching guide in `node_modules/next/dist/docs/` before using caching, `fetch`, Server Actions, `error.tsx` or dynamic APIs. This is Next.js 16.4: `error.tsx` receives `{ error: unknown, retry }` (use `retry`; `reset` still exists but does not re-fetch), route `params`/`searchParams` are Promises, `updateTag` only works in Server Actions. Prevents: code written from memory of Next 13–15 that fails to build.
- Server Components by default. Put `'use client'` on the smallest leaf that needs state, effects or browser APIs. Prevents: whole pages shipped as client JS.
- `page.tsx` stays thin: read params, call a use case from `core/services`, pass the result to components. No Prisma, no business rules, no `fetch('/api/...')` to our own API from a Server Component. Prevents: logic that cannot be reused or tested, and a needless HTTP hop.
- A read use case returns `null` for a missing record; the page calls `notFound()`. Prevents: a missing record rendered by `error.tsx` as a crash.
- `cacheComponents` is on: a DB read or a runtime API (`cookies()`, `headers()`, `searchParams`) must sit inside `<Suspense fallback={<Skeleton…/>}>` (or `loading.tsx`). Prevents: the `blocking-route` build error.
- The Docker build has no database. Do not wrap a DB read in `'use cache'` unless it runs only after a runtime API (`await connection()`, `cookies()`), and check with `pnpm build` against a stopped DB. Prevents: a build that passes locally and fails in Docker.
- Type route props with the generated globals: `PageProps<'/[locale]/posts/[id]'>`, `LayoutProps<'/[locale]'>`, `RouteContext<'/api/posts/[id]'>`. Every page is under `app/[locale]/`, so a page route without `/[locale]` is a type error.
- Each route segment that loads data gets a `loading.tsx` or Suspense skeleton and an `error.tsx` with a Retry button (see the `components` and `errors` skills).
- Never put `route.ts` and `page.tsx` in the same segment.
