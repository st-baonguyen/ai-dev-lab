# PR 3: nền tảng lỗi và UI (chuẩn bị, 3a, 3b, 3c)

- **Trạng thái:** PR chuẩn bị đã merge 2026-12-26 (#22); 3a, 3b, 3c chờ duyệt. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md) (PR 3). Bắt đầu từ `origin/main` (đã có PR 2a, 2b).

## Context

Từ PR 4, màn hình nào cũng cần báo lỗi, form, toast và hộp xác nhận. PR này dựng sẵn các phần đó theo template của skill `errors` và `components`. Template viết cứng chữ tiếng Anh, còn app có ba ngôn ngữ, nên phần chữ phải sửa lại.

Mỗi PR phải dưới 15 file, nên chia làm ba, sau một PR chuẩn bị; merge lần lượt. File plan này dùng chung cho cả bốn PR; nó được commit sau khi PR chuẩn bị đã merge, trước khi code 3a.

## PR chuẩn bị, `chore/form-query-packages`: gói mới và tài liệu (13 file, đã merge)

| File                                             | Số  | Việc                                                                                                      |
| ------------------------------------------------ | --- | --------------------------------------------------------------------------------------------------------- |
| `package.json`, `pnpm-lock.yaml`                 | 2   | Thêm `zod` 4.6.7, `react-hook-form` 7.94.0, `@hookform/resolvers` 7.0.22, `@tanstack/react-query` 5.108.9 |
| `eslint.config.mjs`, `vitest.config.mts`         | 2   | Bỏ qua `.claude/worktrees/`; trước đó lint và test quét cả bản sao repo trong đó                          |
| `README.md`, `CLAUDE.md`                         | 2   | Bảng các gói chính; quy ước dùng form và TanStack Query                                                   |
| `.claude/rules/architecture.md`, `components.md` | 2   | Chỗ đặt hook truy vấn và `QueryProvider`; form phải dùng `useZodForm`                                     |
| `.claude/skills/components/`, `api-design/`      | 5   | Code mẫu dùng React Hook Form và TanStack Query; Server Action nhận giá trị của form thay cho `FormData`  |

## PR 3a, `feat/quiz-foundation`: lớp lỗi (10 file)

| File                                   | Số  | Việc                                                                                  |
| -------------------------------------- | --- | ------------------------------------------------------------------------------------- |
| `shared/types/api.ts`                  | 1   | Thêm `ErrorReason`, `FieldError`; `ApiError` có thêm `reason`                         |
| `core/errors.ts`                       | 1   | `AppError` và các lớp con; `reason` mặc định bằng `code`                              |
| `shared/utils/field-errors.ts` và test | 2   | Đổi `ZodError` thành `FieldErrors` kèm con số giới hạn; dùng chung cho server và form |
| `core/http/errors.ts` và test          | 2   | `toAppError`, `errorResponse`, `toActionFailure`                                      |
| `core/i18n/messages/{vi,en,ko}.json`   | 3   | Khoá `Errors` và `Validation`                                                         |
| `.claude/rules/architecture.md`        | 1   | Ghi ngoại lệ import Prisma (sẽ hỏi bạn trước khi sửa)                                 |

## PR 3b, `feat/quiz-ui-primitives`: UI và trang lỗi (13 file)

| File                                                            | Số  | Việc                                                                                   |
| --------------------------------------------------------------- | --- | -------------------------------------------------------------------------------------- |
| `shared/components/ui/`                                         | 6   | `Button`, `SubmitButton`, `ConfirmDialog`, `EmptyState`, `Skeleton`, `Field`           |
| `app/[locale]/error.tsx`, `not-found.tsx`, `[...rest]/page.tsx` | 3   | Trang lỗi có nút thử lại (`retry`); trang 404 đã dịch, gồm cả URL không khớp route nào |
| `app/global-error.tsx`                                          | 1   | Dùng khi root layout hỏng: có `<html>` riêng, một câu ngắn bằng cả ba thứ tiếng        |
| `core/i18n/messages/{vi,en,ko}.json`                            | 3   | Khoá `Common`, `ErrorPage`, `NotFound`                                                 |

Nếu phải đổi cách làm trang 404 (xem "Chỗ dễ sai") thì thêm file plan này, thành 14.

## PR 3c, `feat/quiz-form-toast`: toast và hook cho form (14 file)

| File                                                  | Số  | Việc                                                                                                                        |
| ----------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------------- |
| `core/contexts/ToastContext.tsx`, `QueryProvider.tsx` | 2   | `ToastProvider`, `useToast`; `QueryClientProvider` của TanStack Query                                                       |
| `shared/hooks/`                                       | 3   | `useZodForm` (bọc React Hook Form và `zodResolver`), `useUnsavedChanges`, `useErrorMessage` (dịch `ApiError` theo `reason`) |
| `app/[locale]/layout.tsx`                             | 1   | Gắn `QueryProvider` và `ToastProvider` bên trong `NextIntlClientProvider`                                                   |
| `core/i18n/messages/{vi,en,ko}.json`                  | 3   | Chữ của toast và câu hỏi khi rời trang                                                                                      |
| `.claude/skills/errors/`, `components/`               | 5   | Sửa ví dụ và template cho khớp code thật, ví dụ chỗ hiện thẳng `error.message` (sẽ hỏi bạn trước khi sửa)                   |

**Interface:** 3b thêm route catch-all `/[locale]/[...rest]`, luôn trả 404. Không đổi schema, env; chưa có API hay Server Action nào.

## Quyết định

- **Dịch lỗi ở client.** Server trả mã `reason`, client hiện `Errors.<reason>`. `message` giữ tiếng Anh, chỉ cho log và REST, không đưa lên màn hình. PR sau có quy tắc riêng thì thêm một `reason`.
- **Lỗi ô nhập nói rõ giới hạn**, ví dụ "Tối đa 200 ký tự" hay "Nhập số từ 1 trở lên". Con số lấy từ chính schema Zod, nên đổi giới hạn trong schema thì câu lỗi đổi theo (đã thử với `zodResolver`). Server trả mã và tham số, ví dụ `{ key: "tooLong", params: { max: 200 } }`; form dùng cùng hàm đổi mã đó rồi dịch, và `Field` nhận câu đã dịch. Lỗi không nhận ra thành `invalid`.
- **Form dùng React Hook Form**, thay cho `useZodForm` tự viết trong template. `useZodForm(schema)` đặt sẵn `mode: "onTouched"` (báo lỗi khi rời ô, sau đó kiểm tra mỗi lần gõ), câu lỗi đã dịch và hàm đưa `fieldErrors` của server vào đúng ô bằng `setError`. Server vẫn kiểm tra lại bằng cùng schema.
- **TanStack Query chỉ dùng khi client phải tự đọc dữ liệu** qua REST (tìm kiếm khi gõ, tự làm mới). Trang vẫn đọc dữ liệu ở Server Component, ghi dữ liệu vẫn qua Server Action. PR 3 chỉ gắn provider, chưa có truy vấn nào.
- **`core/http/errors.ts` được import Prisma** để nhận ra lỗi `P2002`, `P2025`, `P2003`, không để truy vấn. Đây là ngoại lệ của `architecture.md`.

## Chỗ dễ sai

- **Trang 404 làm đầy đĩa:** PR 2a từng gặp lỗi Next lưu 404 của từng URL lạ. Route catch-all có thể làm lỗi này quay lại với `/vi/<bất kỳ>`. **Chưa kiểm chứng**, nên đây là bước đầu tiên của PR 3b. Nếu bị lưu thì bỏ catch-all, thử `global-not-found.tsx` (Next đang để experimental), cập nhật plan rồi hỏi lại bạn.
- **Mã 404 thật:** gọi `notFound()` sau khi đã stream thì status thành 200. Catch-all không được nằm dưới `loading.tsx` hay `<Suspense>`.
- **Chữ cứng trong template:** "Cancel", "Dismiss", "Loading…", "Type … to confirm" và câu hỏi khi rời trang đều phải chuyển sang file dịch.
- **`error.tsx` không bắt lỗi của layout cùng cấp**, nên vẫn cần `global-error.tsx`. File đó nằm ngoài provider, không dùng được `useTranslations`.
- **Lộ dữ liệu giữa các user:** `QueryClient` phải tạo mới cho mỗi request ở server, chỉ dùng lại ở trình duyệt.

**Không làm:** `core/api-client`, `core/auth.ts`, schema Zod của quiz, thư viện test component.

## Verification

- **Mọi PR:** `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi DB tắt; `git diff --stat origin/main` dưới 15 file.
- **3a, unit test:** mã lỗi → HTTP status; giới hạn trong schema ra đúng `params`; lỗi lạ không lộ nội dung gốc; `redirect()` / `notFound()` không bị nuốt.
- **3b, trên bản build:** gọi `/vi/khong-co`, `/en/a/b`, `/fr` hai lần, theo chuyển hướng: đều kết thúc ở 404, đúng ngôn ngữ, không có file mới trong `.next/server/route-cache`. `/vi`, `/en`, `/ko` vẫn trả 200.
- **3b và 3c, trên trình duyệt:** dùng một trang demo tạm, xoá trước khi commit, ở cả ba ngôn ngữ, màn hình hẹp và dark mode:
  - 3b: hộp xác nhận dùng được Esc, Enter và gõ tên; trang ném lỗi hiện nút thử lại;
  - 3c: toast thành công tự tắt, toast lỗi ở lại; form báo lỗi kèm con số khi rời ô; nút gửi khoá khi đang chạy.
