# PR 3b: UI primitive và trang lỗi (`feat/quiz-ui-primitives`)

- **Trạng thái:** chờ duyệt. Tách ngày 2026-12-27 từ plan chung của PR 3, nội dung giữ nguyên. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md). Cần PR 3a ([plan](feat-quiz-foundation.md)) merge trước.

## Context

Từ PR 4, màn hình nào cũng cần nút, hộp xác nhận, trạng thái rỗng và trang lỗi. PR này dựng các phần đó theo template của skill `components` và `errors`. Template viết cứng chữ tiếng Anh, còn app có ba ngôn ngữ, nên phần chữ phải sửa lại.

## File thay đổi (13 file)

| File                                                            | Số  | Việc                                                                                   |
| --------------------------------------------------------------- | --- | -------------------------------------------------------------------------------------- |
| `shared/components/ui/`                                         | 6   | `Button`, `SubmitButton`, `ConfirmDialog`, `EmptyState`, `Skeleton`, `Field`           |
| `app/[locale]/error.tsx`, `not-found.tsx`, `[...rest]/page.tsx` | 3   | Trang lỗi có nút thử lại (`retry`); trang 404 đã dịch, gồm cả URL không khớp route nào |
| `app/global-error.tsx`                                          | 1   | Dùng khi root layout hỏng: có `<html>` riêng, một câu ngắn bằng cả ba thứ tiếng        |
| `core/i18n/messages/{vi,en,ko}.json`                            | 3   | Khoá `Common`, `ErrorPage`, `NotFound`                                                 |

**Interface:** thêm route catch-all `/[locale]/[...rest]`, luôn trả 404. Không đổi schema, env; không có API hay Server Action.

**Không làm:** toast và hook cho form (PR 3c), thư viện test component.

## Chỗ dễ sai

- **Trang 404 làm đầy đĩa:** PR 2a từng gặp lỗi Next lưu 404 của từng URL lạ. Route catch-all có thể làm lỗi này quay lại với `/vi/<bất kỳ>`. **Chưa kiểm chứng**, nên đây là bước đầu tiên của PR. Nếu bị lưu thì bỏ catch-all, thử `global-not-found.tsx` (Next đang để experimental), cập nhật plan rồi hỏi lại bạn.
- **Mã 404 thật:** gọi `notFound()` sau khi đã stream thì status thành 200. Catch-all không được nằm dưới `loading.tsx` hay `<Suspense>`.
- **Chữ cứng trong template:** "Cancel", "Loading…", "Type … to confirm" đều phải chuyển sang file dịch.
- **`error.tsx` không bắt lỗi của layout cùng cấp**, nên vẫn cần `global-error.tsx`. File đó nằm ngoài provider, không dùng được `useTranslations`.
- **`Field` nhận câu lỗi đã dịch**, không tự dịch mã lỗi của PR 3a.

## Verification

- `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi DB tắt; dưới 15 file, không tính các file tiến trình nêu trong roadmap.
- Trên bản build: gọi `/vi/khong-co`, `/en/a/b`, `/fr` hai lần, theo chuyển hướng: đều kết thúc ở 404, đúng ngôn ngữ, không có file mới trong `.next/server/route-cache`. `/vi`, `/en`, `/ko` vẫn trả 200.
- Trên trình duyệt, dùng một trang demo tạm, xoá trước khi commit, ở cả ba ngôn ngữ, màn hình hẹp và dark mode: hộp xác nhận dùng được Esc, Enter và gõ tên; trang ném lỗi hiện nút thử lại.
