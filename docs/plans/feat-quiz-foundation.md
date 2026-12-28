# PR 3a: lớp lỗi dùng chung (`feat/quiz-foundation`)

- **Trạng thái:** đã duyệt 2026-12-27, đã code trong PR này. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md). File này từng là plan chung của PR 3. Phần chuẩn bị đã merge ([#22](https://github.com/st-baonguyen/ai-dev-lab/pull/22)); [3b](feat-quiz-ui-primitives.md) và [3c](feat-quiz-form-toast.md) nay có plan riêng.

## Context

Từ PR 4, chỗ nào cũng cần báo lỗi. PR này dựng lớp lỗi theo template của skill `errors`. Template viết cứng chữ tiếng Anh, còn app có ba ngôn ngữ, nên phần chữ đổi thành mã để dịch.

## File thay đổi (13 file)

| File                                                 | Số  | Việc                                                                                                             |
| ---------------------------------------------------- | --- | ---------------------------------------------------------------------------------------------------------------- |
| `shared/types/api.ts`                                | 1   | Thêm `ErrorReason`, `FieldError` (`{ key, params? }`); `FieldErrors` chứa `FieldError[]`; `ApiError` có `reason` |
| `core/errors.ts`                                     | 1   | `AppError` và 6 lớp con; `reason` mặc định bằng `code`; không import `server-only`                               |
| `shared/utils/field-errors.ts` và test               | 2   | Đổi `ZodError` thành `FieldErrors` kèm con số giới hạn; dùng chung cho server và form                            |
| `core/http/errors.ts` và test                        | 2   | `toAppError`, `errorResponse`, `toActionFailure`                                                                 |
| `core/i18n/messages/{vi,en,ko}.json`                 | 3   | Khoá `Errors.<reason>` và `Validation.<key>`                                                                     |
| `.claude/rules/architecture.md`                      | 1   | Ghi ngoại lệ import Prisma (sẽ hỏi bạn trước khi sửa)                                                            |
| `.claude/rules/api.md`, `.claude/skills/api-design/` | 3   | Thêm `reason` vào mô tả và template của response lỗi (thêm sau review)                                           |

**Interface:** không có route, Server Action, schema hay env mới.

**Không làm:** UI, toast, `core/api-client`, `core/auth.ts`, schema Zod của quiz.

## Quyết định

- **Dịch lỗi ở client.** Server trả mã `reason`, client hiện `Errors.<reason>`. `message` giữ tiếng Anh, chỉ cho log và REST, không đưa lên màn hình. PR sau có quy tắc riêng thì thêm một `reason`.
- **Lỗi ô nhập nói rõ giới hạn**, ví dụ "Tối đa 200 ký tự" hay "Nhập số từ 1 trở lên". Con số lấy từ chính schema Zod, nên đổi giới hạn trong schema thì câu lỗi đổi theo (đã thử với `zodResolver`). Server trả mã và tham số, ví dụ `{ key: "tooLong", params: { max: 200 } }`. Lỗi không nhận ra thành `invalid`.
- **Khoá của `fieldErrors` là đường dẫn đầy đủ**, ví dụ `options.0.text`, vì form câu hỏi (PR 6) có 4 đáp án lồng nhau.
- **Lỗi của Next.js được ném tiếp ở cả hai chỗ:** `toActionFailure` và `errorResponse`. Template chỉ làm ở `toActionFailure`, nên `redirect()` và `notFound()` trong Route Handler sẽ thành lỗi 500.
- **`core/http/errors.ts` được import Prisma** để nhận ra lỗi `P2002`, `P2025`, `P2003`, không để truy vấn. Đây là ngoại lệ của `architecture.md`.

## Verification

- Unit test:
  - mỗi `code` ra đúng HTTP status; mã Prisma ra đúng lớp lỗi;
  - giới hạn trong schema ra đúng `params`; lỗi ở trường lồng nhau có đúng đường dẫn;
  - lỗi lạ không lộ nội dung gốc trong response và có ghi log;
  - `redirect()` và `notFound()` không bị nuốt;
  - mỗi `reason` và `key` đều có câu dịch ở cả ba ngôn ngữ.
- Trong dev container: `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` với `DATABASE_URL` trỏ tới địa chỉ không có DB; dưới 15 file, không tính các file tiến trình nêu trong roadmap.
