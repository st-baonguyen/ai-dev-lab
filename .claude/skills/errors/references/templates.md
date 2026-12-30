# Error-handling foundation files

All of these exist. Read them before writing code that depends on them, and change them in place; this page only shows how they fit together and how to add to them.

| File                           | What it holds                                                                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `shared/types/api.ts`          | `ErrorCode`, `ErrorReason`, `FieldError`, the REST envelopes, `ActionResult`. No server code, so it can be imported anywhere |
| `core/errors.ts`               | `AppError` and its subclasses                                                                                                |
| `core/http/errors.ts`          | `toAppError`, `errorResponse`, `toActionFailure`, the HTTP status per code                                                   |
| `shared/utils/field-errors.ts` | `toFieldError`: a Zod issue → `{ key, params }`. Used by the server and by `useZodForm`, so both give the same text          |
| `core/i18n/messages/*.json`    | `Errors.<reason>` and `Validation.<key>`: what the user reads                                                                |

An error travels as codes and becomes text only in the browser:

```
AppError { code, reason, fieldErrors } → ApiError → useErrorMessage()(error)       → toast
                                                  → form.setServerErrors(fieldErrors) → under the field
```

## Add a reason

Without a `reason`, the user reads the general text of the `code`. Add one when a more specific text helps them fix the problem.

1. `shared/types/api.ts`: `export type ErrorReason = ErrorCode | "TOPIC_NOT_EMPTY";`
2. `core/i18n/messages/{vi,en,ko}.json`: `"Errors": { "TOPIC_NOT_EMPTY": "…" }`, which says what happened and what to do next.
3. `tests/core/http/errors.test.ts`: add it to `REASONS`. TypeScript fails until you do.
4. Throw it:

```ts
throw new BusinessRuleError(`Topic ${id} still has questions.`, {
  reason: 'TOPIC_NOT_EMPTY',
});
```

## Add a field error key

For a problem with one field that Zod cannot see, such as a name that is already taken.

1. `shared/types/api.ts`: add the key to `FieldErrorKey`, e.g. `"taken"`.
2. `core/i18n/messages/{vi,en,ko}.json`: `"Validation": { "taken": "…" }`. A limit goes in as a parameter: `{min}`.
3. `tests/core/http/errors.test.ts`: add it to `PARAMS`.
4. Throw it, keyed by the name of the form field:

```ts
throw new ConflictError(`Slug ${slug} is taken.`, {
  fieldErrors: { slug: [{ key: 'taken' }] },
  cause: err,
});
```
