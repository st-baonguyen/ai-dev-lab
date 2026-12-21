---
name: errors
description: How errors are modelled, thrown, mapped and shown in this Next.js 16 + Prisma repo. Covers the AppError classes in core/errors.ts, which layer throws and which layer catches, mapping to HTTP status and the { error } envelope, ActionResult for Server Actions, Prisma error codes (P2002, P2025, P2003), Zod validation errors, notFound()/redirect() inside try/catch, error.tsx / global-error.tsx / not-found.tsx with Next 16's retry prop, logging, and user-facing error messages and toasts. Use this whenever you write a try/catch, throw from a service, return an error from a route handler or action, add an error boundary, display an error to the user, or debug a 500, even if the user only says "xử lý lỗi", "bắt lỗi", "báo lỗi cho user", "handle errors", "why is it 500".
---

# errors

Two kinds of failure, handled in opposite ways:

- **Expected** (bad input, not signed in, not allowed, not found, duplicate, rule broken). They are part of normal use. Model them as `AppError` subclasses, let them travel up to the entry point, and turn them into a clear response or message there.
- **Unexpected** (a bug, the DB is down). Do not try to recover in place. Let them propagate; the entry point logs the full error on the server and shows a generic message, or the nearest `error.tsx` renders with a Retry button.

The point is that every layer knows its job: the user always gets a message they can act on, and a developer can always find the real cause in the logs.

## Foundation files

`shared/types/api.ts` (codes, envelopes, `ActionResult`), `core/errors.ts` (classes), `core/http/errors.ts` (mapping). If any is missing, create it from [references/templates.md](references/templates.md) before writing code that needs it. Use the existing ones if present.

| Class                                     | `code`             | HTTP |
| ----------------------------------------- | ------------------ | ---- |
| `ValidationError(message?, fieldErrors?)` | `VALIDATION_ERROR` | 400  |
| `UnauthenticatedError()`                  | `UNAUTHENTICATED`  | 401  |
| `ForbiddenError(message?)`                | `FORBIDDEN`        | 403  |
| `NotFoundError(resource, id?)`            | `NOT_FOUND`        | 404  |
| `ConflictError(message, fieldErrors?)`    | `CONFLICT`         | 409  |
| `BusinessRuleError(message)`              | `BUSINESS_RULE`    | 422  |
| anything else                             | `INTERNAL_ERROR`   | 500  |

Add a new class only for a new `code`; otherwise reuse these with a specific message.

## Who does what

| Layer                                | Responsibility                                                                                                                                                                                                               |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/services` Part 1 (data access) | Catch Prisma errors you can explain and rethrow as `AppError` with context: `P2002` → `ConflictError("A post with this slug already exists.", { slug: [...] })`, `P2003` → `ConflictError`. Rethrow anything else untouched. |
| Part 2 (rules)                       | Pure: return `boolean` or a value. No throwing, no messages.                                                                                                                                                                 |
| Part 3 (use cases)                   | Decide and throw: `NotFoundError` for a missing target of a mutation, `ForbiddenError` when Part 2 says no, `BusinessRuleError` for a broken rule. Read-one use cases return `null` instead of throwing.                     |
| Route Handler                        | `try { … } catch (err) { return errorResponse(err, "METHOD /path") }`. Turn a `null` from a read use case into `NotFoundError`.                                                                                              |
| Server Action                        | `try { … } catch (err) { return toActionFailure(err, "nameAction") }`. Returns `{ ok: false, error }`; never throws an expected error at the client.                                                                         |
| Server Component page                | `null` → `notFound()`. Let unexpected errors reach `error.tsx`. Do not wrap in `try/catch` to render a message.                                                                                                              |
| Client component                     | Read `ActionResult`: `fieldErrors` under the fields, `message` in an error toast. For REST calls, catch `ApiClientError`. For render errors, rely on `error.tsx` / `catchError`.                                             |

`errorResponse` and `toActionFailure` both call `toAppError`, which also converts a stray `ZodError` (→ 400 with `fieldErrors`) and common Prisma codes. That is a safety net, not a reason to skip translating Prisma errors in Part 1 with a better message.

## Rules that prevent real bugs

- **Never swallow.** No empty `catch {}`, no `catch (e) { return null }` that hides a failure as "not found". If you catch, you either translate (rethrow an `AppError`) or handle completely (respond, log).
- **Never leak internals.** Unknown errors, Prisma messages and stack traces never reach a response or the UI. `toAppError` replaces them with a generic message and the server log keeps the original. Server Component errors already arrive in `error.tsx` with a generic message and a `digest` that matches the server log.
- **Never catch Next.js control flow by accident.** `redirect()`, `notFound()`, `forbidden()` work by throwing. In a `try` that may contain them, call `unstable_rethrow(err)` first in the `catch` (`toActionFailure` already does). Better: call `redirect()` after the `try` block.
- **Never throw strings or bare `Error` for expected cases.** `throw new Error("not found")` becomes a 500.
- **Never answer 200 with an error body**, and never use `console.log` for errors. Use `console.error` with context (route or action name, ids), no personal data.
- **Do not reveal what the user may not see.** For records a user must not know exist (another user's draft), answer `NotFoundError`, not `ForbiddenError`.

## Writing messages

A message says what happened and what to do next, in the user's terms:

- Good: "A post with this slug already exists. Choose another slug." / "Published posts can only be deleted by an admin. Unpublish it first." / "Title is required."
- Bad: "Unique constraint failed on the fields: (`slug`)" / "Error 409" / "Something went wrong" (for an expected case) / "Invalid input" with no field.

Field-level problems go in `fieldErrors` keyed by the form field name, so the form can show them inline.

## Error UI (Next.js 16.4)

Every route segment that loads data gets an `error.tsx`. Its props changed in Next 16: `error` is `unknown` (narrow before reading `.message` or `.digest`), and recovery is `retry()` (re-fetches and re-renders). `reset()` still exists but does not re-fetch, so prefer `retry`.

```tsx
"use client"; // error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/shared/components/ui/Button";

export default function PostsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest =
    error instanceof Error && "digest" in error
      ? String(error.digest)
      : undefined;
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 p-12 text-center"
    >
      <h2 className="text-lg font-semibold">
        We couldn&apos;t load the posts.
      </h2>
      <p className="text-sm text-black/60 dark:text-white/60">
        Check your connection and try again.
        {digest && (
          <>
            {" "}
            If it keeps failing, report code <code>{digest}</code>.
          </>
        )}
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
```

- `app/global-error.tsx` replaces the root layout when it fails, so it renders its own `<html>` and `<body>`. Add one if the app has none.
- `not-found.tsx` next to pages that call `notFound()`, with a link back to the list.
- Around a widget that may fail without taking the page down (a sidebar chart), use `catchError` from `next/error` to build a component-level boundary instead of a whole-segment `error.tsx`. Read `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/catchError.md` first.
- Error boundaries do not catch errors in event handlers or after `await` in a transition callback. There, read the `ActionResult` (or catch `ApiClientError`) and show a toast.
- Toast rules (from the UI/UX doc): errors stay until dismissed and say why plus how to fix; success auto-dismisses after 3–5 s. See the `components` skill.

## Done checklist

- [ ] Expected failures are `AppError` subclasses with actionable messages; no string throws
- [ ] Prisma errors translated in Part 1 where a better message exists
- [ ] Route handlers end in `errorResponse`, actions in `toActionFailure`; no empty catch
- [ ] `redirect()`/`notFound()` not swallowed by a `catch`
- [ ] No internal message, stack or Prisma text reaches the client
- [ ] Data-loading segments have `error.tsx` with `retry`; missing records use `notFound()`
