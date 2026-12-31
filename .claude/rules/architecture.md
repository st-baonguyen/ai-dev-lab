# Architecture: where code goes

A layered architecture on the Next.js App Router. Never create a top-level `pages/` or `src/pages/` folder: Next.js would treat it as the old Pages Router.

Top-level folders: `app/` (routes only), `core/`, `shared/`, plus `tests/` (unit tests) and tooling folders `prisma/` (schema, migrations, seed), `generated/` (Prisma output, git-ignored, never edited), `scripts/` (shell scripts for people, the agent flow and CI; no app code) and `public/`. Do not add another top-level code folder such as `lib/` or `utils/`.

| What the code does                                                            | Where it goes                                                     |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Route entry: `page`, `layout`, `loading`, `error`, `not-found`                | `app/[locale]/<route>/` (thin)                                    |
| Component used by one route only                                              | `app/[locale]/<route>/_components/`                               |
| Server Actions of a route                                                     | `app/[locale]/<route>/actions.ts` (`'use server'`, thin)          |
| REST endpoint                                                                 | `app/api/<resource>/route.ts`, `app/api/<resource>/[id]/route.ts` |
| Prisma query + mapping row → domain type                                      | `core/services/<resource>.service.ts`, Part 1 (not exported)      |
| Business rule, permission check (pure)                                        | same file, Part 2                                                 |
| Use case = one user task (data + rules)                                       | same file, Part 3 (what entry points call)                        |
| Prisma client singleton                                                       | `core/db/prisma.ts` (`server-only`)                               |
| Current user lookup, admin page guard (`getCurrentUser`, `requireSuperAdmin`) | `core/auth.ts` (`server-only`)                                    |
| Cached reader of public data (`'use cache'` + `cacheTag`)                     | `core/cache/<resource>.ts`                                        |
| Error classes, HTTP/action error mapping                                      | `core/errors.ts`, `core/http/`                                    |
| Client-side calls to our REST API                                             | `core/api-client/`                                                |
| TanStack Query hook (`useQuery` over `core/api-client`)                       | `shared/hooks/use<Resource>….ts`                                  |
| Global client state, React contexts, `QueryProvider`                          | `core/store/`, `core/contexts/`                                   |
| Constants, enums, cache tags                                                  | `core/constants/`                                                 |
| Languages, translated texts, locale-aware `Link`/`useRouter`                  | `core/i18n/` (texts in `core/i18n/messages/<locale>.json`)        |
| Generic UI primitive (Button, Modal, Skeleton)                                | `shared/components/ui/`                                           |
| Domain component reused by several routes                                     | `shared/components/<domain>/`                                     |
| Client hook with state or lifecycle                                           | `shared/hooks/`                                                   |
| Pure helper (format, parse, calculate)                                        | `shared/utils/`                                                   |
| Domain types, DTOs, `ActionResult`, API envelopes                             | `shared/types/`                                                   |
| Zod schemas and their `z.infer` input types                                   | `shared/validators/`                                              |
| Unit test of any of the above                                                 | `tests/<same path>.test.ts(x)`, never next to the code            |

Pages and their actions live under `app/[locale]/`. Only `app/api/`, `global-error.tsx` and shared files such as `globals.css` sit directly in `app/`.

## Dependency rules

Allowed:

- `app/` → `core/services` use cases (Part 3), `core/cache`, `core/auth`, `core/http`, `shared/*`
- `core/services` → `core/db`, `core/errors`, `core/constants`, `shared/types`, `shared/utils`, `shared/validators`
- `core/cache` → `core/services` use cases, `core/constants`, `next/cache`
- `core/auth` → `core/services/user.service`, `core/db` (for the Better Auth adapter only), `core/i18n`, `next/headers`, `next/navigation`
- `shared/hooks` → `core/api-client`, Server Actions, `shared/utils`

Forbidden, and the mistake each rule prevents:

- Prisma (`core/db/prisma`, `@/generated/prisma/client`) outside `core/services` → queries and permission checks scattered over pages and handlers, one of them forgets the check. Two exceptions: `core/http/errors.ts` imports `Prisma` to recognize error codes (`P2002`, `P2003`, `P2025`), never to query, and `core/auth.ts` hands the client to Better Auth's adapter, which reads and writes the auth tables itself.
- `core/services` importing React or `next/*` → business rules that cannot run in a plain Node test and break when moved between a page, an action and a route handler. Next-specific wrappers (caching) go in `core/cache`.
- A `'use client'` file importing `core/services`, `core/db`, `core/auth`, `core/cache` or the generated `client` → server code and secrets pulled into the browser bundle. Client code imports Prisma enums and types from `@/generated/prisma/browser`.
- `shared/components` importing `core/services` → generic UI tied to one data source; pass data and actions in as props.
- `shared/utils` importing anything in `core/` → circular imports; utils stay a leaf.
- TanStack Query for data a page can read on the server, or `useMutation` for our own UI's writes → a second copy of the data that `refresh()` and `updateTag` do not update. Use it only for GETs the browser repeats by itself; writes are Server Actions.
- Business logic or Prisma calls inside `route.ts`, `actions.ts` or `page.tsx` → the same rule written twice (REST and UI) and drifting apart.

## Deliberate choices

Reviewers should not flag these as violations:

- **Pages call use cases directly**, without a hook in between. In a client-side app, hooks handle loading and error state in one place. A Server Component has no hooks and does not need them: it calls the use case on the server, `<Suspense>` + `loading.tsx` handle loading and `error.tsx` handles errors. Client Components still never import `core/services`.
- **The browser's HTTP client is `core/api-client/http.ts`**, not a file in `core/services`, because everything in `core/services` is server-only and could not be imported by the browser.
- **No `core/router/` or `core/layouts/`**: the App Router routes by folder and composes `layout.tsx` files. Route guards go in `proxy.ts` (cheap redirects) and are re-checked in each page, action and handler, which are the real security boundary.
- **`z.infer` input types live next to their schema in `shared/validators/`**, not in `shared/types/`, so the type cannot drift from the schema that checks it. `shared/types/` holds what is not derived from a schema (domain types, envelopes).

The `api-design`, `database`, `errors`, `components` and `typescript` skills hold the detailed patterns and templates.
