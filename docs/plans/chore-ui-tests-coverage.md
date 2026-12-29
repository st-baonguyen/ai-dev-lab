# Test UI còn lại và ngưỡng coverage 90% (`chore/ui-tests-coverage`)

- **Trạng thái:** đã duyệt. Là phần 2 của [plan chung](chore-auth-ui-tests.md), nội dung giữ nguyên. Merge sau PR `chore/auth-ui-tests`.

## Thay đổi

- **Test:** `ConfirmDialog`, `EmptyState`, `Skeleton`, `useZodForm`, `useUnsavedChanges`, `ToastContext`, `QueryProvider`, `LocaleSwitcher`, `AppHeader`, trang chủ, trang 404, trang lỗi, `global-error.tsx` và phần metadata của root layout.
- **Bản thay thế cho `showModal()` / `close()`** trong `tests/support/setup-ui.ts`.
- **Coverage:** `@vitest/coverage-v8`, script `test:coverage`, ngưỡng 90% cho cả bốn chỉ số, job `test` trong CI chạy lệnh này. `vitest` được ghim ở 5.1.2.
- **Tài liệu:** `CLAUDE.md`, `README.md`, rule về test, dòng 3.8 của `L5.md`.

**Interface:** không đổi route, schema, env hay code của app.

## Verification

1. `pnpm test:coverage` pass, cả bốn chỉ số từ 90% trở lên.
2. Bỏ một file test lớn trong bản sao: lệnh phải trả mã lỗi khác 0.
3. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm build` đều pass.
