# PR 3c: toast và hook cho form (`feat/quiz-form-toast`)

- **Trạng thái:** đã duyệt. Tách từ plan chung của PR 3. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md). PR 3b ([plan](feat-quiz-ui-primitives.md)) đã merge ([#27](https://github.com/st-baonguyen/ai-dev-lab/pull/27)). Bổ sung trước khi duyệt: toast lỗi khi hộp xác nhận đang mở, kiểu `FieldError` trong `useZodForm`.

## Context

Từ PR 4, màn hình nào cũng cần form và thông báo kết quả. PR này gắn toast, TanStack Query và các hook cho form, theo template của skill `components`, với chữ lấy từ file dịch của cả ba ngôn ngữ.

## File thay đổi (17 file)

| File                                                  | Số  | Việc                                                                                                                                                                              |
| ----------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/contexts/ToastContext.tsx`, `QueryProvider.tsx` | 2   | `ToastProvider`, `useToast`; `QueryClientProvider` của TanStack Query                                                                                                             |
| `shared/hooks/`                                       | 3   | `useZodForm` (bọc React Hook Form và `zodResolver`), `useUnsavedChanges`, `useErrorMessage` (dịch `ApiError` theo `reason`)                                                       |
| `app/[locale]/layout.tsx`                             | 1   | Gắn `QueryProvider` và `ToastProvider` bên trong `NextIntlClientProvider`                                                                                                         |
| `core/i18n/messages/{vi,en,ko}.json`                  | 3   | Chữ của toast và câu hỏi khi rời trang                                                                                                                                            |
| `.claude/skills/errors/`, `components/`               | 5   | Sửa ví dụ và template cho khớp code thật, ví dụ chỗ hiện thẳng `error.message`; template của file đã có trong repo thì thay bằng đường dẫn tới file đó (sẽ hỏi bạn trước khi sửa) |
| `CLAUDE.md`, `.claude/skills/api-design/`             | 3   | Các câu còn chỉ tới template đã bỏ thì trỏ sang file thật. Thêm sau review vòng 1, user đã duyệt việc vượt 15 file                                                                |

**Interface:** không có route, schema, env, API hay Server Action mới.

**Không làm:** `core/api-client`, schema Zod của quiz, thư viện test component.

## Quyết định

- **Form dùng React Hook Form**, thay cho `useZodForm` tự viết trong template. `useZodForm(schema)` đặt sẵn `mode: "onTouched"` (báo lỗi khi rời ô, sau đó kiểm tra mỗi lần gõ), câu lỗi đã dịch và hàm đưa `fieldErrors` của server vào đúng ô bằng `setError`. Form dùng cùng hàm đổi mã lỗi của PR 3a. Server vẫn kiểm tra lại bằng cùng schema.
- **TanStack Query chỉ dùng khi client phải tự đọc dữ liệu** qua REST (tìm kiếm khi gõ, tự làm mới). Trang vẫn đọc dữ liệu ở Server Component, ghi dữ liệu vẫn qua Server Action. PR này chỉ gắn provider, chưa có truy vấn nào.

## Chỗ dễ sai

- **Chữ cứng trong template:** "Dismiss" và câu hỏi khi rời trang phải chuyển sang file dịch.
- **Toast lỗi bị hộp xác nhận che:** `ConfirmDialog` dùng `showModal()`, nên toast nằm dưới lớp nền mờ và không bấm đóng được. Ví dụ xoá trong skill `components` lại giữ hộp mở khi lỗi. Chọn: lỗi thì cũng đóng hộp rồi mới hiện toast, sửa ví dụ trong skill theo; không đổi `ConfirmDialog`.
- **Template `useZodForm` cũ hơn PR 3a:** nó coi lỗi của server là chuỗi (`message: messages[0]`), còn `FieldErrors` nay chứa mã và tham số. Hook phải dịch cả lỗi của Zod lẫn lỗi của server bằng nhóm `Validation`, và không còn nhận `errorMessage` từ ngoài.
- **Next ẩn trang chứ không gỡ (`cacheComponents`):** form đã gửi hoặc đã bỏ vẫn còn dữ liệu cũ khi quay lại. Form tạo mới gọi `form.reset()` sau khi lưu; `useUnsavedChanges` nhận `form.reset` để xoá bản nháp khi user đồng ý rời trang. Link dùng `onNavigate`, vì `onClick` chạy cả khi Ctrl/Cmd+click.
- **Lộ dữ liệu giữa các user:** `QueryClient` phải tạo mới cho mỗi request ở server, chỉ dùng lại ở trình duyệt.

## Verification

- `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi DB tắt; 17 file (vượt giới hạn 15, đã duyệt), không tính các file tiến trình nêu trong roadmap.
- Trên trình duyệt, dùng một trang demo tạm, xoá trước khi commit, ở cả ba ngôn ngữ, màn hình hẹp và dark mode: toast thành công tự tắt, toast lỗi ở lại; form báo lỗi kèm con số khi rời ô; nút gửi khoá khi đang chạy; lỗi server hiện đúng ô, đã dịch; xoá bị lỗi từ hộp xác nhận thì toast hiện rõ và đóng được.
