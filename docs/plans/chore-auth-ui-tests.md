# Test phần đăng nhập, UI và ngưỡng coverage 90% (`chore/auth-ui-tests`)

- **Trạng thái:** đã duyệt, gồm ngưỡng coverage trong CI. Sau review vòng 1, bạn yêu cầu nâng ngưỡng từ 80% lên 90%.

## Context

Unit test đang chạy qua 91/306 câu lệnh (30%). `core/auth.ts`, action đăng nhập, route callback và mọi file `.tsx` là 0%. PR này thêm test cho phần đăng nhập, cài jsdom và Testing Library, rồi test form và hộp xác nhận. CI sẽ báo đỏ khi coverage dưới 90%.

## File thay đổi

| File                                                                                                    | Số  | Việc                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`, `pnpm-lock.yaml`                                                                        | 2   | Dev dependency: `jsdom` 31.3.0, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.15, `@vitest/coverage-v8` 5.1.2; ghim `vitest` ở 5.1.2 vì gói coverage đòi đúng bản đó; script `test:coverage` |
| `vitest.config.mts`                                                                                     | 1   | Hai project: `*.test.ts` chạy bằng Node như cũ, `*.test.tsx` chạy bằng jsdom. Coverage tính trên `app/`, `core/`, `shared/`, `proxy.ts`, ngưỡng 90%                                                                                               |
| `.github/workflows/ci.yml`                                                                              | 1   | Job `test` chạy `pnpm test:coverage` thay cho `pnpm test`. Tên job giữ nguyên, nên không phải sửa ruleset trên GitHub                                                                                                                             |
| `tests/support/setup-ui.ts`, `render.tsx`, `intl-server.ts`                                             | 3   | Dọn DOM sau mỗi test; bản thay thế cho `showModal()` / `close()`; hàm render kèm file dịch và toast; bản thay thế cho `next-intl/server`, vốn chỉ chạy trong Server Component                                                                     |
| `tests/core/auth.test.ts`                                                                               | 1   | Đăng nhập Google từ đầu đến cuối, `getCurrentUser()`, thiếu biến env                                                                                                                                                                              |
| `tests/app/[locale]/login/actions.test.ts`                                                              | 1   | `signIn`, `signOut`: đúng địa chỉ chuyển hướng theo ngôn ngữ, locale lạ về `vi`, lỗi trả về dạng `{ ok: false }`                                                                                                                                  |
| `tests/app/api/auth/callback/google/route.test.ts`                                                      | 1   | Trả nguyên response của Better Auth; lỗi thành 500 và không lộ chi tiết                                                                                                                                                                           |
| `tests/app/[locale]/login/_components/LoginForm.test.tsx`, `SignOutButton.test.tsx`                     | 2   | Gửi đúng ngôn ngữ, khoá nút khi đang chờ, toast khi action báo lỗi và khi mất kết nối. `SignOutButton` nằm ở `tests/app/[locale]/_components/`                                                                                                    |
| `tests/shared/components/ui/ConfirmDialog.test.tsx`                                                     | 1   | Focus ban đầu, gõ đúng chữ mới xác nhận được, Enter, huỷ, không đóng được khi đang chờ                                                                                                                                                            |
| `tests/shared/hooks/useZodForm.test.tsx`, `useUnsavedChanges.test.tsx`                                  | 2   | Lỗi đã dịch theo từng ô, lỗi từ server, dữ liệu hợp lệ mới gửi; cảnh báo khi rời form chưa lưu                                                                                                                                                    |
| `tests/app/[locale]/_components/UserMenu.test.tsx`, `LocaleSwitcher.test.tsx`                           | 2   | Khách thấy nút đăng nhập, người đã đăng nhập thấy tên và nút đăng xuất, lỗi thì ẩn menu; đổi ngôn ngữ giữ nguyên trang và query                                                                                                                   |
| `tests/app/[locale]/login/page.test.tsx`, `tests/app/[locale]/error.test.tsx`                           | 2   | Câu báo khi huỷ hoặc lỗi đăng nhập; trang lỗi có mã lỗi và nút thử lại                                                                                                                                                                            |
| `tests/core/contexts/ToastContext.test.tsx`                                                             | 1   | Toast thành công tự tắt sau 4 giây, toast lỗi ở lại đến khi bấm đóng                                                                                                                                                                              |
| `tests/app/global-error.test.tsx`, `tests/app/[locale]/{layout,page,not-found,[...rest]/page}.test.tsx` | 5   | Trang lỗi gốc có nút thử lại; layout dựng đủ ba ngôn ngữ và đặt tiêu đề; trang chủ; trang 404 dẫn về trang chủ; URL lạ trả 404                                                                                                                    |
| `tests/app/[locale]/_components/AppHeader.test.tsx`, `tests/core/contexts/QueryProvider.test.tsx`       | 2   | Header dùng được khi chưa biết người dùng là ai; dữ liệu đã tải còn nguyên khi provider được gắn lại                                                                                                                                              |
| `tests/shared/components/ui/{EmptyState,Skeleton}.test.tsx`                                             | 2   | Chỉ hiện phần được truyền vào; báo đang tải đúng một lần cho trình đọc màn hình                                                                                                                                                                   |
| `.claude/rules/testing.md`, `CLAUDE.md`, `README.md`                                                    | 3   | Ghi quy ước `.test.tsx` = jsdom, file dùng chung ở `tests/support/`, các thư viện mới, lệnh `pnpm test:coverage` và ngưỡng 90%                                                                                                                    |
| `.claude/rules/architecture.md`, `.claude/agents/code-reviewer.md`, `eslint.config.mjs`                 | 3   | Theo góp ý của review: chỗ nào nói test là `*.test.ts` thì thêm `*.test.tsx`. Không đổi luật ESLint                                                                                                                                               |
| `docs/ai-levels/evidence/L5.md`                                                                         | 1   | Dòng 3.8: CI chạy `pnpm test:coverage`                                                                                                                                                                                                            |

**Chia thành 2 PR nối tiếp**, merge theo thứ tự:

1. `chore/auth-ui-tests`: jsdom, Testing Library, hai project của Vitest, `tests/support/`, và test của phần đăng nhập (`auth`, action, route callback, trang đăng nhập, `LoginForm`, `SignOutButton`, `UserMenu`).
2. `chore/ui-tests-coverage`: các test UI còn lại, `@vitest/coverage-v8` và ngưỡng 90% trong CI. Ngưỡng nằm ở PR sau vì chỉ đạt được khi có đủ test.

**Interface:** không đổi route, schema, env hay code của app.

**Không làm:** phần render của root layout (cần bản server của `next-intl`, `pnpm build` kiểm tra); `@testing-library/jest-dom`; Playwright, Stryker; test với Postgres thật.

## Quyết định

- **Chạy Better Auth thật, chỉ thay database và Google.** Database dùng adapter bộ nhớ có sẵn trong Better Auth, Google là `fetch` giả. Nhờ vậy test chạy đúng cấu hình trong `core/auth.ts`, và CI không cần Postgres. Đổi lại, không test được Prisma adapter và cột trong DB.
- **`getCurrentUser()` cần các trường hợp:** có phiên, không có cookie, cookie giả, phiên hết hạn, `DEV_ACTOR_ID` thắng phiên thật, và production bỏ qua `DEV_ACTOR_ID`.
- **Ngưỡng 90% áp dụng cho cả bốn chỉ số** (câu lệnh, nhánh, hàm, dòng), tính chung toàn repo chứ không theo từng file. File chưa có test vẫn được tính là 0%, và không loại trừ file nào để làm đẹp số.
- **Cần test gần như mọi file để tới 90%.** Chỉ số hàm là khó nhất: trước khi thêm 9 file test cuối, nó mới được 81,7%. Sau khi thêm, đo được 97% câu lệnh, 95% nhánh, 98% hàm, 98% dòng.
- **Chỉ CI chặn theo coverage.** `pnpm test` và hook pre-push giữ nguyên để chạy nhanh; muốn xem trước thì chạy `pnpm test:coverage`.
- **Không cài `jest-dom`:** đọc thẳng `disabled`, `textContent` là đủ.

## Chỗ dễ sai

- **PR sau phải có test cho UI.** Còn dư khoảng 9 hàm không có test thì CI đỏ, nên các PR quiz phải viết test cùng lúc với màn hình.
- **Server Component async:** `UserMenu` được gọi và chờ kết quả rồi mới render. `LoginError` không export nên phải render cả trang; React ghi cảnh báo cho cách này, và nó có thể hỏng khi nâng cấp React.
- **jsdom 31.3.0 chưa có `showModal()`**, nên phải thay bằng bản giả. Test chỉ chứng minh `ConfirmDialog` xử lý đúng sự kiện `cancel` và `close`. Phím Esc thật, giữ focus trong hộp và lớp nền vẫn phải xem trên trình duyệt.
- **Better Auth ghi cảnh báo** vì app để Postgres sinh id còn adapter bộ nhớ thì không. Test tự cấp id và chặn đúng cảnh báo đó, không tắt log khác.
- **Token trong test** là chuỗi giả tạo lúc chạy, để gitleaks không báo nhầm.
- **PR sẽ có nhãn `t6-need-human-review`**, vì sửa `package.json`, `vitest.config.mts`, `eslint.config.mjs`, `CLAUDE.md`, `.claude/` và `.github/`.

## Verification

1. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm build` đều pass.
2. `pnpm test` pass khi DB tắt; 129 test cũ vẫn chạy ở project `node`.
3. Chạy `pnpm test` 5 lần liên tiếp, không lần nào lỗi.
4. Test phải đỏ khi làm hỏng code. Thử lần lượt trong một bản sao ngoài repo: bỏ phần xoá token; cho production dùng `DEV_ACTOR_ID`; bỏ `toLocale`; bỏ kiểm tra `confirmText`; bỏ chặn huỷ khi `pending`; bỏ `setServerErrors`.
5. `pnpm test:coverage` pass, cả bốn chỉ số từ 90% trở lên. `core/auth.ts`, `actions.ts`, `route.ts`, `ConfirmDialog`, `LoginForm`, `useZodForm`, `useUnsavedChanges` đều từ 90% câu lệnh trở lên.
6. Tạm bỏ một file test lớn trong bản sao: `pnpm test:coverage` phải trả mã lỗi khác 0.
7. Tra OSV cho các package mới trong lockfile.
