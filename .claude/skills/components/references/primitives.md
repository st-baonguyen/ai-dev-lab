# UI primitives

All of these exist. Read the file for its props before you use it, extend it rather than writing a second version, and keep its texts in `core/i18n/messages/`. This page only lists what the code does not tell you.

`QueryProvider` and `ToastProvider` are mounted once in the root layout, `app/[locale]/layout.tsx`, inside `NextIntlClientProvider`: the toasts need translations.

## Components: `shared/components/ui/`

- **`PageContainer.tsx`** — sets the width, the padding that goes with it and a flex column. It has no gap and no alignment: pass those in `className`. A new width is a new entry in `WIDTHS`, not a `max-w-*` in `className`, which would compete with the one already set.
- **`Button.tsx`** — `Button`, `buttonClasses`, `Spinner`. `pending` disables the button and shows a spinner. Use `buttonClasses()` on a `<Link>` that acts as a button.
- **`SubmitButton.tsx`** — with `useZodForm` pass `pending={form.formState.isSubmitting}`; without `pending` it reads `useFormStatus`, which only works under `<form action={…}>`.
- **`ConfirmDialog.tsx`** — opens on mount, so render it only while needed: `{target && <ConfirmDialog … />}`. `confirmLabel` names the action ("Delete post"). `confirmText` makes the user type that text first. It is a modal `<dialog>`: everything outside it, toasts included, is dimmed and cannot be clicked. Close it before you show a toast.
- **`EmptyState.tsx`** — `action` is the next step, e.g. a link styled with `buttonClasses()`.
- **`Skeleton.tsx`** — `Skeleton`, `TableSkeleton`. Size a skeleton like the content it stands for.
- **`Input.tsx`**, **`Textarea.tsx`** — a styled `<input>` and `<textarea>` that take all their props, `{...form.register("name")}` included.
- **`Pagination.tsx`** — links, so it works in a Server Component. `hrefFor` is a function: a Server Component cannot pass it to a Client Component. Keep the filter in the address it returns. It shows nothing for a single page. Pass `meta.page` from the use case, not the page that was asked for, which may be past the end.
- **`Field.tsx`** — `id` must match the control inside, and `error` is the translated text. Give the control `aria-invalid={!!error}` and, while there is an error, `aria-describedby="<id>-error"`.

## Contexts: `core/contexts/`

- **`ToastContext.tsx`** — `useToast()` returns `success(text)` and `error(text)`. Both take translated text. Success disappears after 4 s, an error stays until dismissed.
- **`QueryProvider.tsx`** — the server makes a new client per request, or one user's data could reach another. With the first query, also set `retry` to skip an `ApiClientError` with status 400–499: the default repeats every error 3 times, so a 401 would show about 7 s late.

## Hooks: `shared/hooks/`

- **`useZodForm.ts`** — `useZodForm(schema, { defaultValues })` returns the React Hook Form object plus `setServerErrors(fieldErrors)`. An edit form also passes `values`, the data from the server: when it changes, every field the user has not edited follows. Errors from the schema and from the server become text through the same function, `toFieldError`, and the `Validation` messages.
- **`useErrorMessage.ts`** — returns a function that turns an `ApiError` or `ApiClientError` into the translated text of its `reason`. Never show `error.message`: it is English.
- **`useUnsavedChanges.ts`** — `useUnsavedChanges(isDirty, form.reset)` warns before the tab closes or reloads. For navigation inside the app, pass the returned `confirmLeave` to `onNavigate` of the links that leave the form. Not `onClick`: that also runs on Ctrl/Cmd+click, which opens a new tab. The second argument empties the form when the user agrees to leave: Next.js keeps the hidden page, so the draft would still be there on return.
