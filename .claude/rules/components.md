---
paths:
  - "**/*.tsx"
---

# UI components

Use the `components` skill for placement rules and the primitives (`ConfirmDialog`, `SubmitButton`, `EmptyState`, `Skeleton`, toasts).

- No text in components, `aria-label`s and page titles included: add a key to `vi.json`, `en.json` and `ko.json` in `core/i18n/messages/` and read it with `useTranslations` / `getTranslations`. `Link`, `useRouter`, `usePathname` and `redirect` come from `@/core/i18n/navigation`. Prevents: a screen that stays in one language, and links that lose the locale.
- Destructive actions (delete, purge, cancel, overwrite) open a confirmation dialog with a red destructive button. Critical data asks the user to type the resource name. Cancel on the left, primary action on the right, everywhere.
- Submit buttons disable and show a spinner the moment they are pressed (`formState.isSubmitting` in a form, `useTransition` pending elsewhere). Prevents: double submission.
- Loading uses skeletons shaped like the content (`loading.tsx` or a Suspense fallback), never a blank area or a full-page spinner. Long uploads show a % progress bar.
- Every mutation ends with a toast: success auto-dismisses after 3–5 s; errors say why and what to do, and stay until dismissed.
- Forms use React Hook Form through `useZodForm` (`shared/hooks/`), not `useState` per field or a bare `useForm`. Prevents: forms that validate differently from each other and from the server.
- Forms validate inline on blur (then on change once touched) with the same Zod schema the server uses, show server `fieldErrors` under the field, and warn about unsaved changes before leaving.
- Modals focus their first input (or the safe default button), close on Esc, submit on Enter.
- Lists and tables never render empty: show an `EmptyState` with a message and a next action.
- Each data-loading segment has an `error.tsx` (or `catchError` boundary) with a Retry button.
- Components in `shared/components/` receive data and actions through props and never import `core/services`.
