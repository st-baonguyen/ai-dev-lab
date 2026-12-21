---
paths:
  - "**/*.ts"
  - "**/*.tsx"
---

# TypeScript

Use the `typescript` skill for the patterns behind these rules.

- No `any`, no `@ts-ignore`, no non-null `!`. Use `unknown` and narrow it, or parse it with Zod. Prevents: type errors that surface in production instead of in `tsc`.
- Input types come from Zod schemas (`z.infer<typeof schema>`), not hand-written duplicates. Prevents: the validator and the type drifting apart.
- Use `import type` for type-only imports. Prevents: server modules pulled into a client bundle through a type import.
- Exported functions in `core/` and `app/**/actions.ts` declare their return type. They are contracts other layers rely on.
- Model outcomes with discriminated unions (`ActionResult<T>`, `{ status: 'idle' | 'loading' | … }`) and end `switch` statements with a `never` check.
- No barrel `index.ts` files that mix server and client modules.
- Run `pnpm exec tsc --noEmit` and `pnpm lint` before calling the work done.
