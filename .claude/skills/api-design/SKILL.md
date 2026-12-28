---
name: api-design
description: REST API and Server Action conventions for this Next.js 16 + Prisma 7 repo. Covers resource URLs under app/api, HTTP methods and status codes, the { data } / { data, meta } / { error } response envelopes, Zod validation of params, query and body, pagination/filter/sort, auth checks, cache invalidation after writes, and when to use a Server Action instead of an endpoint, with verified templates. Use this whenever you create or change a route.ts, an actions.ts, an endpoint, a CRUD API, a webhook, or client code that calls our API, even if the user only says "add an API for X", "tạo API", "viết endpoint", "thêm CRUD cho bảng Y", "làm chức năng tạo/sửa/xoá".
---

# api-design

Every way into the backend (a REST Route Handler or a Server Action) is a thin adapter around a **use case** in `core/services`. The adapter does four things and nothing else:

1. **Who?** Resolve the current user, reject if missing.
2. **What?** Parse params, query and body with a Zod schema from `shared/validators`.
3. **Do it.** Call one use case. Business rules and Prisma live there, not here.
4. **Answer.** Map the result or the error to the response shape below, then invalidate caches.

The reason for the split: the UI form and the REST client must get the same rules. If the rule lives in the adapter, one of them will eventually skip it.

## Before you write code

- Read `.claude/rules/architecture.md` for where files go.
- Check that the foundation files exist: `shared/types/api.ts`, `core/errors.ts`, `core/http/errors.ts`, `core/http/route.ts`, `shared/validators/common.ts`, `shared/utils/pagination.ts`, `core/constants/cache-tags.ts`. Create the missing ones from [references/templates.md](references/templates.md); the error files exist, and the `errors` skill explains them. Do not write a second, slightly different version of a helper that already exists.
- For a whole new resource, also follow the `database` skill (schema, migration, service) and look at the worked example in [references/example-posts.md](references/example-posts.md).

## Adding a resource, in order

1. Domain type in `shared/types/<resource>.ts` (not the Prisma row).
2. Zod schemas in `shared/validators/<resource>.ts`: `create…Schema`, `update…Schema` (usually `.partial()`), `list…QuerySchema` (extends `paginationSchema`). Export `z.infer` types next to them.
3. Service `core/services/<resource>.service.ts` with the three parts (see `database` skill).
4. Route Handlers `app/api/<resource>/route.ts` (collection) and `app/api/<resource>/[id]/route.ts` (item).
5. If the app's own UI writes this resource, Server Actions in `app/[locale]/<route>/actions.ts` calling the same use cases.
6. After each write, `refresh()` or the matching tag invalidation (see "Caching"). Add a cached reader in `core/cache/` only for public data that is read far more often than written.
7. Unit tests for the business rules (Part 2) in `tests/core/services/<resource>.service.test.ts`.
8. `pnpm typecheck`, `pnpm lint --max-warnings 0` and `pnpm test`. Give the user example `curl` calls for each endpoint.

## URLs

- Plural nouns, kebab-case, no verbs: `/api/posts`, `/api/posts/42`, `/api/blog-categories`.
- Nest only for things owned by a parent, one level deep: `/api/posts/42/comments`. Anything with its own identity gets a top-level route too (`/api/comments/7`).
- A state change that is not plain CRUD is a sub-resource noun with `POST`: `POST /api/posts/42/publication` (publish), `DELETE /api/posts/42/publication` (unpublish). Avoid `/api/publishPost`.
- No `route.ts` next to a `page.tsx` in the same folder; keep the API under `app/api/`.
- No `/v1` prefix while the API only serves this app. Add one the day an outside client depends on it.

## Methods and status codes

| Request                                  | Success                             | Body                                                         |
| ---------------------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| `GET /api/posts`                         | 200                                 | `{ data: T[], meta: { page, pageSize, total, totalPages } }` |
| `GET /api/posts/42`                      | 200                                 | `{ data: T }`                                                |
| `POST /api/posts`                        | **201** + `Location: /api/posts/43` | `{ data: T }`                                                |
| `PATCH /api/posts/42` (partial)          | 200                                 | `{ data: T }`                                                |
| `PUT /api/posts/42` (full replace, rare) | 200                                 | `{ data: T }`                                                |
| `DELETE /api/posts/42`                   | **204**                             | none                                                         |

Errors always use `{ error: { code, reason, message, fieldErrors? } }`, produced by `errorResponse(err)`. The UI shows the translated text for `reason`; `message` is English, for logs and REST clients:

| Status | `code`             | When                                                           |
| ------ | ------------------ | -------------------------------------------------------------- |
| 400    | `VALIDATION_ERROR` | malformed JSON, schema failure (`fieldErrors` set)             |
| 401    | `UNAUTHENTICATED`  | no session                                                     |
| 403    | `FORBIDDEN`        | signed in, not allowed                                         |
| 404    | `NOT_FOUND`        | missing record (also for records the user must not know exist) |
| 409    | `CONFLICT`         | unique value taken, record still referenced                    |
| 422    | `BUSINESS_RULE`    | valid input that breaks a rule ("unpublish before deleting")   |
| 500    | `INTERNAL_ERROR`   | a bug; generic message, details only in server logs            |

Never answer 200 with an error inside, and never put `err.message` of an unknown error in a response. The `errors` skill explains the mapping.

## Query parameters

- Pagination: `?page=1&pageSize=20`, `pageSize` capped at 100. Every list endpoint paginates, so a table that grows does not take the server down later.
- Filters: the field name, `?published=true&authorId=3`. Parse with `z.coerce` or `z.stringbool()`, never by hand.
- Sort: `?sort=-createdAt` (minus = descending), validated with `z.enum([...])` against a whitelist that maps to Prisma `orderBy`.
- Search: `?q=text`.
- Unknown params are ignored. Invalid params on an API return 400. On a page, fall back to defaults instead of crashing (see the `components` skill).

## Request bodies and responses

- Parse the body with `parseJsonBody(request, schema)` and pass the parsed object on. Never spread `await request.json()` into a service or Prisma call: the client could set `authorId`, `published` or `role`.
- Server-owned fields (`id`, `authorId`, timestamps, computed flags) are never accepted from the client; the use case sets them.
- Respond with domain types from `shared/types`, never Prisma rows. Dates leave as ISO strings (JSON does this); client types for REST responses use `string` for them.
- `camelCase` field names in both directions.

## Route Handler shape

```ts
// app/api/posts/[id]/route.ts
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
) {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    const id = idSchema.parse((await ctx.params).id);
    const input = await parseJsonBody(request, updatePostSchema);
    const post = await updatePost(id, input, actor);
    revalidateTag(CACHE_TAGS.posts, "max"); // pairs with cacheTag in core/cache/post.ts
    return ok(post);
  } catch (err) {
    return errorResponse(err, "PATCH /api/posts/[id]");
  }
}
```

- `ctx.params` is a Promise in Next.js 16. Type it with the generated `RouteContext<'/api/…'>` (types appear after `next dev` or `next typegen`).
- With `cacheComponents` on, a `GET` that reads the DB runs at request time. Do not add `export const dynamic = 'force-static'` to it.
- Read-one use cases return `null`; the handler turns that into `NotFoundError` (404).

## Server Actions: when and how

Use a Server Action when **this app's UI** submits a form or triggers a mutation. Use a Route Handler when something else calls us (mobile app, partner, webhook, cron) or when client code needs a GET it can call repeatedly (search-as-you-type, infinite scroll) through `core/api-client/http.ts`. Both call the same use case and the same Zod schema, so having both costs no duplicated logic.

```ts
"use server";
export async function createPostAction(
  values: unknown,
): Promise<ActionResult<{ id: number }>> {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    const input = createPostSchema.parse(values);
    const post = await createPost(input, actor);
    updateTag(CACHE_TAGS.posts); // public cached list (core/cache/post.ts)
    refresh(); // this admin page reads uncached data: re-render it
    return { ok: true, data: { id: post.id } };
  } catch (err) {
    return toActionFailure(err, "createPostAction");
  }
}
```

- Actions live in `app/[locale]/<route>/actions.ts` with `"use server"` at the top of the file, one exported async function per mutation, named `<verb><Resource>Action`.
- They are public POST endpoints: check auth inside every one, even if the button is hidden for other users.
- They return `ActionResult<T>` (expected failures are values, so the form can show them). They return only what the UI needs (`{ id }`), never a full record.
- An action cannot read the locale by itself. When it needs one (a translated text, a `redirect` from `@/core/i18n/navigation`), take it as a parameter, check it with `hasLocale`, and call `getTranslations({ locale, namespace })`. Error texts need none: the client translates `reason`.
- `redirect()` after success is fine inside the `try`: `toActionFailure` re-throws it.

## Caching and invalidation after writes

With `cacheComponents` on, a read is **uncached by default**: it runs per request inside `<Suspense>`. Caching is opt-in and comes in pairs; one half without the other does nothing.

1. **Reader:** a `'use cache'` function in `core/cache/<resource>.ts` that calls `cacheTag(CACHE_TAGS.x)` and wraps a use case (template in `references/templates.md`). Only for public data: nothing in it may depend on the current user, cookies or headers.
2. **Writers:** every write that changes that data invalidates the same tag.

| Where         | Data the screen shows is…          | Call after the write                             |
| ------------- | ---------------------------------- | ------------------------------------------------ |
| Server Action | uncached (admin table, "my posts") | `refresh()`                                      |
| Server Action | cached with tag `x`                | `updateTag(CACHE_TAGS.x)` (read-your-own-writes) |
| Route Handler | cached with tag `x`                | `revalidateTag(CACHE_TAGS.x, "max")`             |
| Route Handler | uncached                           | nothing                                          |

- Call a cached reader only after a runtime API: `await connection()` (from `next/server`), awaiting `searchParams`, or reading `request.url` in a handler. Without one, Next prerenders the call at build time, and the Docker build has no database.
- `updateTag` and `refresh` throw outside Server Actions.
- Before calling `updateTag`/`revalidateTag`, find the `cacheTag(` call that sets that tag. If there is none, the call is a no-op that only looks like it works: either add the cached reader or drop the call.
- Tag names come from `core/constants/cache-tags.ts`. Delete a tag there once no reader uses it.

## Authentication

The repo has no auth yet. Resolve the user through `getCurrentUser()` from `core/auth.ts`. If that file does not exist, create it like this:

```ts
// core/auth.ts
import "server-only";
import type { Actor } from "@/shared/types/user";

/**
 * TODO(auth): replace with the real session lookup.
 * Until then production always answers 401. In development you act as a user
 * only by setting DEV_ACTOR_ID (an existing User id) and optionally
 * DEV_ACTOR_ROLE=ADMIN in .env.local.
 */
export async function getCurrentUser(): Promise<Actor | null> {
  if (process.env.NODE_ENV === "production") return null;
  const id = Number(process.env.DEV_ACTOR_ID);
  if (!Number.isInteger(id) || id <= 0) return null;
  return {
    id,
    role: process.env.DEV_ACTOR_ROLE === "ADMIN" ? "ADMIN" : "USER",
  };
}
```

- Fail-closed: with no `DEV_ACTOR_ID`, or in a production build (`next start`, the Docker image), every protected endpoint answers 401.
- Tell the user to add `DEV_ACTOR_ID=<id of a seeded user>` to `.env.local` to try the endpoints, and list it in `.env.example` if that file exists.
- Never hard-code a user (`return { id: 1 }`) or branch on anything the request controls (a header, a query param). Those end up in production.

## Client calls to our API

Client components call REST only through `apiFetch` in `core/api-client/http.ts`, usually from a hook in `shared/hooks`. It unwraps the envelope and throws `ApiClientError` with the server's `code`, `message` and `fieldErrors`. For mutations from our own UI, prefer a Server Action.

A GET that the browser repeats by itself goes through TanStack Query, e.g. in `shared/hooks/usePostSearch.ts`:

```ts
export function usePostSearch(q: string) {
  return useQuery({
    queryKey: ["posts", "search", q],
    queryFn: ({ signal }) =>
      apiFetch<ApiList<PostSummary>>(`/api/posts?q=${encodeURIComponent(q)}`, {
        signal,
      }),
    enabled: q.trim() !== "",
  });
}
```

- Start the key with the resource name and include every value the request depends on, so a write can call `invalidateQueries({ queryKey: ["posts"] })`.
- Pass `signal`, so an outdated search is cancelled. Debounce the text before it reaches the hook.
- It runs under `QueryProvider` (`core/contexts/QueryProvider.tsx`), which the root layout already mounts.

## Done checklist

- [ ] Handler/action: auth → Zod parse → one use case → envelope; no Prisma, no rules
- [ ] Correct status codes (201 + `Location`, 204, 4xx with `{ error }`)
- [ ] List endpoint paginated, sort/filter whitelisted
- [ ] No request body spread into a service; server-owned fields set by the use case
- [ ] After writes: `refresh()` for uncached screens; `updateTag`/`revalidateTag(…, "max")` only for tags a `cacheTag()` reader sets
- [ ] Business rules (Part 2) have unit tests
- [ ] `pnpm typecheck`, `pnpm lint --max-warnings 0` and `pnpm test` pass; example `curl` calls given to the user
