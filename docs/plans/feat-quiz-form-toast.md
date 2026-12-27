# PR 3c: toast và hook cho form (`feat/quiz-form-toast`)

- **Trạng thái:** chờ duyệt. Tách ngày 2026-12-27 từ plan chung của PR 3, nội dung giữ nguyên. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md). Cần PR 3b ([plan](feat-quiz-ui-primitives.md)) merge trước.

## Context

Từ PR 4, màn hình nào cũng cần form và thông báo kết quả. PR này gắn toast, TanStack Query và các hook cho form, theo template của skill `components`, với chữ lấy từ file dịch của cả ba ngôn ngữ.

## File thay đổi (14 file)

| File                                                  | Số  | Việc                                                                                                                        |
| ----------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------------- |
| `core/contexts/ToastContext.tsx`, `QueryProvider.tsx` | 2   | `ToastProvider`, `useToast`; `QueryClientProvider` của TanStack Query                                                       |
| `shared/hooks/`                                       | 3   | `useZodForm` (bọc React Hook Form và `zodResolver`), `useUnsavedChanges`, `useErrorMessage` (dịch `ApiError` theo `reason`) |
| `app/[locale]/layout.tsx`                             | 1   | Gắn `QueryProvider` và `ToastProvider` bên trong `NextIntlClientProvider`                                                   |
| `core/i18n/messages/{vi,en,ko}.json`                  | 3   | Chữ của toast và câu hỏi khi rời trang                                                                                      |
| `.claude/skills/errors/`, `components/`               | 5   | Sửa ví dụ và template cho khớp code thật, ví dụ chỗ hiện thẳng `error.message` (sẽ hỏi bạn trước khi sửa)                   |

**Interface:** không có route, schema, env, API hay Server Action mới.

**Không làm:** `core/api-client`, schema Zod của quiz, thư viện test component.

## Quyết định

- **Form dùng React Hook Form**, thay cho `useZodForm` tự viết trong template. `useZodForm(schema)` đặt sẵn `mode: "onTouched"` (báo lỗi khi rời ô, sau đó kiểm tra mỗi lần gõ), câu lỗi đã dịch và hàm đưa `fieldErrors` của server vào đúng ô bằng `setError`. Form dùng cùng hàm đổi mã lỗi của PR 3a. Server vẫn kiểm tra lại bằng cùng schema.
- **TanStack Query chỉ dùng khi client phải tự đọc dữ liệu** qua REST (tìm kiếm khi gõ, tự làm mới). Trang vẫn đọc dữ liệu ở Server Component, ghi dữ liệu vẫn qua Server Action. PR này chỉ gắn provider, chưa có truy vấn nào.

## Chỗ dễ sai

- **Chữ cứng trong template:** "Dismiss" và câu hỏi khi rời trang phải chuyển sang file dịch.
- **Lộ dữ liệu giữa các user:** `QueryClient` phải tạo mới cho mỗi request ở server, chỉ dùng lại ở trình duyệt.

## Verification

- `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi DB tắt; dưới 15 file, không tính các file tiến trình nêu trong roadmap.
- Trên trình duyệt, dùng một trang demo tạm, xoá trước khi commit, ở cả ba ngôn ngữ, màn hình hẹp và dark mode: toast thành công tự tắt, toast lỗi ở lại; form báo lỗi kèm con số khi rời ô; nút gửi khoá khi đang chạy.
