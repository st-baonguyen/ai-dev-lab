---
name: components
description: How to build pages and UI components in this Next.js 16 App Router repo, following the team's layered architecture and UI/UX rules. Covers thin pages, Server vs Client Components, where components and hooks live, Suspense skeletons, empty and error states with Retry, confirm dialogs for destructive actions (typed confirmation for critical data), pending/disabled submit buttons, success and error toasts, forms with React Hook Form and Zod, when to use TanStack Query, unsaved-changes guard, focus and keyboard handling, with verified primitives (ConfirmDialog, SubmitButton, EmptyState, Skeleton, Field, ToastProvider, QueryProvider, useZodForm). Use this whenever you create or edit a page.tsx, layout, loading.tsx, error.tsx, a form, table, list, modal, button or any .tsx UI, even for a small UI change, and when the user says "làm màn hình", "tạo trang", "tạo form", "thêm nút xoá", "hiển thị danh sách", "UI/UX".
---

# components

This skill defines how UI is built here: where the code goes (the layers are in `.claude/rules/architecture.md`) and how it behaves. It gives you primitives that already follow these rules, so each screen does not reinvent a modal or a toast.

## Where things go

| What                                                                                | Where                                             |
| ----------------------------------------------------------------------------------- | ------------------------------------------------- |
| Route entry (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) | `app/[locale]/<route>/`                           |
| Component used by one route                                                         | `app/[locale]/<route>/_components/PascalCase.tsx` |
| Domain component reused across routes (`PostCard`)                                  | `shared/components/<domain>/`                     |
| Generic primitive (`Button`, `ConfirmDialog`, `Skeleton`)                           | `shared/components/ui/`                           |
| Client hook (`useZodForm`, `usePostSearch`)                                         | `shared/hooks/useX.ts`                            |
| Cross-cutting context (toasts, theme)                                               | `core/contexts/`                                  |

Components in `shared/components/` get data and callbacks through props; they never import `core/services` or a route's actions. Route-private components in `_components/` may import their route's `actions.ts`.

## Pages are thin Server Components

A page gets data, composes components and holds no logic. It gets the data by awaiting a **use case** from `core/services`, not through a hook or `useEffect`.

```tsx
type PostsPageProps = PageProps<'/[locale]/admin/posts'>;

export default function AdminPostsPage({ searchParams }: PostsPageProps) {
  const t = useTranslations('AdminPosts');

  return (
    <PageContainer className="gap-6">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <Suspense fallback={<TableSkeleton rows={5} columns={3} />}>
        <PostList searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function PostList({
  searchParams,
}: Pick<PostsPageProps, 'searchParams'>) {
  const actor = await requireSuperAdmin();
  const parsed = listPostsQuerySchema.safeParse(await searchParams);
  const query = parsed.success ? parsed.data : listPostsQuerySchema.parse({});
  const { data: posts } = await listAllPosts(query, actor);
  return <PostTable posts={posts} />;
}
```

- `cacheComponents` is on: the DB read and `await searchParams` sit inside `<Suspense>`, so the static shell (heading, layout) renders at once and the build never touches the DB.
- A page starts with `PageContainer` and never renders its own `<main>`: the root layout has the only one, around every page. Prevents: a page with two `<main>` or none.
- No Prisma, no `fetch('/api/…')` to our own API, no business rules in a page.
- A page only some users may see checks the user itself, next to the read, and the use case checks again: a hidden link is not protection, and the use case is also called from elsewhere. An admin page calls `requireSuperAdmin()` from `core/auth.ts` first: a guest goes to the sign-in page, any other user gets the not-found page.
- A missing record → `notFound()`; bad search params → defaults, not a crash.
- Server Components by default. `'use client'` only on the leaf that needs state, effects, event handlers or browser APIs (the table with a delete button, the form), never on the page.
- Props crossing into a Client Component must be serializable: plain objects, arrays, `Date`, Server Actions. No class instances, no other functions.

## Texts and languages

The app runs in Vietnamese, English and Korean, so a string written in a component shows in one language only.

- Every text is a key, `aria-label`, placeholder and page title included. Add it to `vi.json`, `en.json` and `ko.json` in `core/i18n/messages/`, under a namespace named after the screen (`AdminPosts`). `tests/core/i18n/messages.test.ts` fails when a file lacks a key; `tsc` rejects a key that does not exist.
- Read it with `useTranslations("AdminPosts")`, in Server and Client Components alike. In an `async` component or `generateMetadata`, use `await getTranslations("AdminPosts")` from `next-intl/server`.
- Variables and plurals go in the message (`"{title} was deleted."`), never glued together in code: word order differs per language. Dates and numbers go through `useFormatter` / `getFormatter`.
- `Link`, `useRouter`, `usePathname` and `redirect` come from `@/core/i18n/navigation`, with paths that leave out the locale (`/admin/posts`). `notFound` and `unstable_rethrow` still come from `next/navigation`.

## Client-side data (TanStack Query)

Pages read on the server. Use `useQuery` only when the browser must fetch by itself after the page has loaded: search as you type, infinite scroll, polling.

- The hook lives in `shared/hooks/` and calls `apiFetch` from `core/api-client/http.ts`; the `api-design` skill has the pattern.
- Not for data the page can pass as props, and no `useEffect` + `fetch`.
- Writes from our UI stay Server Actions, not `useMutation`. `refresh()` and `updateTag` do not touch the Query cache, so after a write call `queryClient.invalidateQueries({ queryKey })` for any query that shows the changed data.

## Primitives

Everything in this table exists in `shared/components/ui/`, `core/contexts/` or `shared/hooks/`: reuse it. What is not obvious from the code is in [references/primitives.md](references/primitives.md). A full worked screen (list + delete + create form) is in [references/example-admin-posts.md](references/example-admin-posts.md).

| Need                           | Use                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Frame of a page                | `PageContainer` (`width`: sm / md / 2xl / 4xl, the default), gaps and alignment through `className`           |
| Any button                     | `Button` (`variant`: primary / secondary / destructive / ghost, `pending`) or `buttonClasses()` on a `<Link>` |
| Form submit                    | `SubmitButton` (`pending`, `pendingLabel`)                                                                    |
| Destructive confirmation       | `ConfirmDialog` (`destructive`, `confirmText` for typed confirmation, `pending`)                              |
| Loading placeholder            | `Skeleton`, `TableSkeleton`                                                                                   |
| No data                        | `EmptyState` (`title`, `description`, `action`)                                                               |
| Label + control + inline error | `Field`                                                                                                       |
| Text or number input           | `Input`, or `Textarea` for several lines, inside a `Field`                                                    |
| Pages of a list                | `Pagination` (`page`, `totalPages`, `hrefFor`)                                                                |
| Success/error feedback         | `useToast()` from `core/contexts/ToastContext.tsx`                                                            |
| Text of a server error         | `useErrorMessage()`: `ApiError` → translated text of its `reason`                                             |
| Form state and validation      | `useZodForm(schema, { defaultValues })`: React Hook Form with our defaults and translated errors              |
| GETs the browser repeats       | `useQuery` in a `shared/hooks` hook, under `QueryProvider` (see "Client-side data")                           |
| Leave-page warning             | `useUnsavedChanges(isDirty, form.reset)`                                                                      |

## UI/UX rules and how to meet them

**Destructive actions.** Delete, purge, cancel an order, overwrite: always a `ConfirmDialog` with a red `destructive` confirm button whose label names the action ("Delete post", never "OK"). For critical data (published content, a whole project, anything with many children) pass `confirmText` so the user types the name. Button order is the same everywhere: Cancel left, primary right. Render the dialog only while it is needed (`{target && <ConfirmDialog … />}`).

**No double submission.** The moment a submit or delete is pressed, the button is disabled and shows a spinner: `SubmitButton` inside a form, or `pending` from `formState.isSubmitting`/`useTransition` passed to `Button`/`ConfirmDialog`.

**Loading.** Skeletons shaped like the coming content: `loading.tsx` for the route, `<Suspense fallback={<…Skeleton />}>` around each slow part. No blank areas, no centered full-page spinner. Long uploads or jobs show a % progress bar (`XMLHttpRequest.upload.onprogress`; `fetch` has no upload progress).

**Feedback.** Every mutation ends in a toast. Success: short, auto-dismisses (the provider uses 4 s). Error: the translated text of the server's `reason` (it says why and how to fix), stays until dismissed. Never `error.message`, which is English. Show the toast where the `ActionResult` arrives, and close the dialog first in every case: a toast behind an open modal is dimmed and cannot be dismissed.

```tsx
const errorMessage = useErrorMessage();
const [pending, startTransition] = useTransition();
function confirmDelete(post: PostSummary) {
  startTransition(async () => {
    try {
      const result = await deletePostAction(post.id);
      setToDelete(null);
      if (result.ok) toast.success(t('deleted', { title: post.title }));
      else toast.error(errorMessage(result.error));
    } catch (err) {
      unstable_rethrow(err);
      setToDelete(null);
      toast.error(tToast('connectionError'));
    }
  });
}
```

**Forms.**

- Validate inline with the same Zod schema as the server (`shared/validators`): `useZodForm(schema, { defaultValues })` checks a field on blur, then on every change once touched. Spread `{...form.register("title")}` on the control and read `form.formState.errors.title?.message`.
- Submit with `onSubmit={form.handleSubmit(submit)}` and call the action with `form.getValues()`, the raw input. Not with the argument of `submit`: that is already parsed, the server parses again, and a schema that changes a type (`z.stringbool()`, text to `Date`) rejects its own output. With `<form action={…}>`, React resets the inputs after every submit, so a failed submit would wipe what the user typed.
- On failure pass `result.error.fieldErrors` to `form.setServerErrors`, which shows them under the same fields. The server parses again with the same schema; client validation is only for comfort.
- Wrap the action call in `try/catch`: an offline or failed request rejects, and `error.tsx` does not catch event handlers. In the `catch`, call `unstable_rethrow(err)` first (a `redirect()` in the action also arrives there), then show the `Toast.connectionError` text.
- If success leads to another page, navigate inside `useTransition` and keep the button pending until then.
- An empty text field submits `""`. For an optional field the schema turns it into `null` (see `createPostSchema` in the `api-design` example), so the database keeps one form of "no value". Not `undefined`: an update would then keep the old text.
- Do not write messages in the schemas: a schema message wins over the translated text of `useZodForm`, so it would show in one language. A `.refine()` gets the general `Validation.invalid` text; for a value that repeats another one, add the issue with `params: { key: 'duplicate' }` in a `.superRefine()` (see `questionSchema`).
- Give every text field the default value `""`, not `undefined`, otherwise `isDirty` is wrong.
- For a number input use `<Input inputMode="numeric">` with `register("limit", { setValueAs: parseNumberInput })` (`shared/utils/number-input.ts`): empty becomes `null`, so an optional number is `.nullable()` in the schema. Not `valueAsNumber`: it turns an empty input into `NaN`. Not `type="number"`: the browser reports text it cannot read, such as `-`, as empty, which would save "no value".
- A change rechecks only the field being edited. When a rule compares two fields, recheck the other one if it was touched, or its error stays after the user fixes this one: `register("start", { onChange: () => { if (form.getFieldState("end").isTouched) void form.trigger("end"); } })`, and the same on `end` if the error can show under `start`.
- Use `Controller` / `useController` only for a component without a native input, and for radio buttons whose value is not text: React Hook Form ignores `setValueAs` on them, so `register` would give `"2"` instead of `2`.
- `useUnsavedChanges(isDirty, form.reset)` warns on tab close/reload; pass its `confirmLeave` to `onNavigate` of in-app Cancel/Back links.
- An edit form passes what the server sent as `values`: `useZodForm(schema, { defaultValues, values })`. React Hook Form reads `defaultValues` only once, and Next.js keeps hidden pages (one per language), so without `values` a kept form shows old data and saving it undoes a change made elsewhere. Fields the user has edited keep their text.
- Next.js hides a page instead of unmounting it and keeps its state for a while, so reset a form that is done: `form.reset()` when it leaves the page, after a create or an edit; `form.reset(values)` after an edit that stays on the page, or the text from before the edit would come back. Not `form.reset(values)` before leaving: React Hook Form compares new `values` with the last ones it was given, so if someone sets the old value back, the kept form would go on showing yours.
- Build control ids with `useId()`: Next.js keeps hidden pages in the document, so a fixed id can exist twice and the label then points at the hidden form.
- Every control has a `<label>` (`Field`), `aria-invalid` and `aria-describedby` pointing at its error.
- The first field gets `autoFocus`; Enter submits (a real `<form>` with a submit button).

**Modals.** Built on `<dialog>` (`ConfirmDialog` shows the pattern): opens with `showModal()` so focus is trapped, focuses the first input or the safe default button, Esc closes, Enter submits.

**Empty states.** A list or table with no rows renders `EmptyState` with a friendly message and the next action ("Create post"), never an empty `<table>`. Distinguish "nothing yet" from "no results for this filter" (offer "Clear filters").

**Errors.** Each data-loading segment has `error.tsx` with a Retry button (`retry` prop in Next 16; see the `errors` skill). Wrap independent widgets with a `catchError` boundary so one failure does not blank the page.

## Styling

Tailwind v4 utilities (configured through `@tailwindcss/turbopack`; tokens `bg-background`/`text-foreground` from `app/globals.css`). Use `red-600` for destructive and error states. Support dark mode with `dark:` variants like the primitives do. Keep class lists in the component; extract a primitive when the same cluster appears three times.

## Done checklist

- [ ] Page is a thin Server Component; slow reads inside `<Suspense>` with a skeleton; `loading.tsx` and `error.tsx` present
- [ ] `'use client'` only on leaves; no `core/services` import from client or shared components
- [ ] Destructive actions confirmed (typed confirmation for critical data), red, Cancel left / primary right
- [ ] Buttons disabled with a spinner while pending; every mutation ends in a toast
- [ ] No `useQuery` for data the page could read on the server
- [ ] Forms: `useZodForm`, inline validation with the shared schema, server field errors shown, unsaved-changes guard, first field focused
- [ ] No text in the code: every string is a key in all three message files; `Link`/`useRouter` from `@/core/i18n/navigation`
- [ ] A restricted page checks the user, and so does its use case
- [ ] Empty lists show `EmptyState` with a next action
- [ ] `pnpm typecheck`, `pnpm lint --max-warnings 0` and `pnpm test` pass
