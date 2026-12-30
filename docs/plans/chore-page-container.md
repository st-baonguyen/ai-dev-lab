# Gom `<main>` và khung trang về một nơi (`chore/page-container`)

- **Trạng thái:** đã duyệt. Làm sau PR 5d-1 (#46, đã merge) và trước PR 5d-2.

## Context

Mỗi trang đang tự khai báo `<main>` và chép lại cùng một chuỗi class (6 trang, 3 kiểu). Trang mới dễ quên `<main>` hoặc lệch khung. Header đã nằm ngoài, nên `<main>` thuộc về layout gốc. Giao diện không đổi.

## File thay đổi

| File                                                                                             | Việc                                                                                                               |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `app/[locale]/layout.tsx`                                                                        | Bọc `{children}` trong `<main className="flex flex-1 flex-col">`, sau `AppHeader`                                  |
| `shared/components/ui/PageContainer.tsx` (mới)                                                   | `<div>` khung trang: căn giữa, padding, độ rộng `width` là `sm`, `md` hoặc `4xl` (mặc định); nhận thêm `className` |
| `app/[locale]/`: `page`, `error`, `not-found`, `login/page`, `admin/page`, `admin/topics/page`   | Thay `<main …>` bằng `<PageContainer>`; khoảng cách và căn giữa riêng của trang truyền qua `className`             |
| Skill `components` (`SKILL.md`, `references/example-admin-posts.md`, `references/primitives.md`) | Code mẫu dùng `PageContainer`; thêm nó vào bảng primitive; ghi rõ trang không tự khai báo `<main>`                 |
| `tests/shared/components/ui/PageContainer.test.tsx` (mới)                                        | Xem "Verification"                                                                                                 |

**Interface:** không đổi route, action, schema, env hay package.

**Không làm:** `app/global-error.tsx`, vì nó thay cả layout gốc và có bố cục riêng, nên vẫn không có `<main>`. Độ rộng `2xl` cho trang form: 5d-2 thêm khi dùng tới.

## Chỗ dễ sai

- **Padding khác nhau:** chỉ khung `4xl` có `sm:px-8`. Padding đi theo `width`, nếu không trang đăng nhập và trang lỗi sẽ bị hẹp lại.
- **Class đè nhau:** repo không có `tailwind-merge`, nên `PageContainer` không đặt sẵn `gap` hay căn giữa; trang tự truyền vào.
- **Căn giữa theo chiều dọc** (đăng nhập, lỗi, 404) cần cả `<main>` và khung đều có `flex-1`.
- **5d-2:** hai trang form trong patch đã lưu phải đổi sang `PageContainer` trước khi commit. Khi thêm `2xl`, sửa luôn trang form trong code mẫu và danh sách `width` của skill `components` (góp ý từ review).

## Verification

1. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build`.
2. Unit test `PageContainer`: mỗi `width` ra đúng class, `className` được thêm vào. Layout gốc không render được trong unit test, nên kiểm tra nó bằng HTML app trả về ở trang chủ, đăng nhập, 404, `/admin`, `/admin/topics`: có đúng một `<main>`, nằm sau header và chứa nội dung trang.
3. Tìm trong `app/`: `<main` chỉ còn ở layout gốc.
4. Trên trình duyệt, trước và sau khi sửa, ở 375px và 1280px: vị trí và kích thước của tiêu đề và khung giống hệt nhau ở trang chủ, đăng nhập, 404. Trang admin cần tài khoản `SUPER_ADMIN` nên bạn xem giúp.

Sau đó theo `driven-flow`: review trong session Opus mới, báo cáo, bạn duyệt rồi mới commit.
