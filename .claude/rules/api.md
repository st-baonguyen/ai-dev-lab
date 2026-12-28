---
paths:
  - "app/api/**"
  - "app/**/actions.ts"
  - "core/http/**"
  - "core/api-client/**"
---

# REST Route Handlers and Server Actions

Use the `api-design` and `errors` skills for the full conventions and templates.

- Both entry points do the same four steps: resolve the current user, validate input with a Zod schema from `shared/validators`, call one use case from `core/services`, map the result. Prevents: a rule enforced in the UI action but not in the REST endpoint.
- Every handler and action checks authentication and authorization itself; both are public HTTP endpoints. Prevents: data changed by a direct `POST`.
- Never pass the request body straight to a service or Prisma. Parse it, then pass only the parsed fields. Prevents: mass assignment (a client setting `authorId` or `published`).
- REST responses: `{ data }` for one item, `{ data, meta }` for lists, `{ error: { code, reason, message, fieldErrors? } }` for errors, with the status codes from the `api-design` skill (201 + `Location` on create, 204 on delete). Never return 200 with an error body.
- Route handlers wrap their body in `try { … } catch (err) { return errorResponse(err) }`. Server Actions return an `ActionResult` and use `toActionFailure(err)`; they do not throw expected errors at the client.
- After a write: a Server Action calls `refresh()` when the screen reads uncached data. For data cached in `core/cache/` with `cacheTag(tag)`, actions call `updateTag(tag)` and Route Handlers call `revalidateTag(tag, 'max')`. Never invalidate a tag that no `cacheTag()` sets: the call does nothing. Prevents: a stale list after a write that looked handled.
- Return DTOs from `shared/types`, never Prisma rows. Prevents: new columns (password hashes, internal flags) leaking to clients.
