# Chuyển unit test vào `tests/` (`chore/tests-folder`)

- **Trạng thái:** đã duyệt.

## Context

Unit test đang nằm cạnh code. Từ nay mọi unit test nằm trong `tests/`, tách khỏi file `.ts` / `.tsx` của app.

## File thay đổi

| File                                            | Số  | Việc                                                                                                                                      |
| ----------------------------------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 6 file `*.test.ts`                              | 6   | `git mv` vào `tests/`, giữ nguyên cây thư mục của code. Đổi import tương đối (`./errors`) thành `@/…`. Không sửa nội dung test            |
| `eslint.config.mjs`                             | 1   | Báo lỗi khi có `*.test.ts(x)` / `*.spec.ts(x)` nằm ngoài `tests/` và `e2e/`; `*.spec.ts(x)` trong `tests/` cũng báo, vì Vitest không chạy |
| `.claude/rules/testing.md`, `architecture.md`   | 2   | Đổi quy ước vị trí test; thêm `tests/` vào danh sách thư mục cấp cao nhất và bảng "code nằm ở đâu"                                        |
| `.claude/skills/errors/references/templates.md` | 1   | Hai chỗ trỏ tới `core/http/errors.test.ts` đổi sang đường dẫn mới                                                                         |
| `CLAUDE.md`                                     | 1   | Dòng mô tả `pnpm test`                                                                                                                    |

Vị trí mới:

| Trước                               | Sau                                       |
| ----------------------------------- | ----------------------------------------- |
| `proxy.test.ts`                     | `tests/proxy.test.ts`                     |
| `core/http/errors.test.ts`          | `tests/core/http/errors.test.ts`          |
| `core/i18n/messages.test.ts`        | `tests/core/i18n/messages.test.ts`        |
| `core/i18n/request.test.ts`         | `tests/core/i18n/request.test.ts`         |
| `shared/utils/field-errors.test.ts` | `tests/shared/utils/field-errors.test.ts` |
| `shared/utils/pagination.test.ts`   | `tests/shared/utils/pagination.test.ts`   |

**Interface:** không đổi route, schema, env, package hay code của app.

**Không làm:** sửa các plan cũ trong `docs/plans/` và evidence (ghi lại lịch sử); đổi `e2e/` (vẫn dành cho Playwright ở L6).

## Quyết định

- **`vitest.config.mts` giữ nguyên** (`**/*.test.ts`). Nếu chỉ quét `tests/`, một test đặt nhầm chỗ sẽ bị bỏ qua mà không ai biết. Giữ như cũ thì test đó vẫn chạy, và ESLint báo sai chỗ ở pre-commit và CI.
- **Hệ quả với Semgrep:** danh sách bỏ qua mặc định của Semgrep có `tests/`, nên CI có thể không quét file test nữa. Chấp nhận, vì test không nằm trong bản chạy thật. Gitleaks và ESLint vẫn kiểm tra `tests/`.

## Verification

1. `git ls-files -co --exclude-standard | grep -E '\.(test|spec)\.tsx?$'` chỉ ra file trong `tests/`.
2. `pnpm test`: vẫn 6 file, 122 test, đều pass.
3. `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm format:check`, `pnpm build` đều pass.
4. Tạo tạm `shared/utils/tmp.test.ts`: lint phải báo lỗi; chép vào `tests/` thì không báo. Xoá file tạm.
5. `git grep` không còn đường dẫn test cũ trong `CLAUDE.md` và `.claude/`.
