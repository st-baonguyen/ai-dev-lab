# PR 4b: quyền SUPER_ADMIN và khu `/admin` (`feat/quiz-admin-access`)

- **Trạng thái:** đã duyệt. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md). User đã chốt: lưu quyền ở cột `role` trong DB; không dùng `SUPER_ADMIN_EMAILS`, admin được đặt thẳng trong DB, còn lại là `USER`.

## Context

Đăng nhập Google đã có, nhưng bảng `User` không có quyền và `getCurrentUser()` chỉ trả `{ id, name }`, nên app chưa phân biệt được ai là quản trị. Từ PR 5, mọi màn hình quản lý cần điều này.

## Chia thành 2 PR

Gộp lại là 23 file nên tách đôi. Merge lần lượt, cả hai trước PR 5, dùng chung plan này:

1. **4b-1** `feat/quiz-admin-access`: cột `role`, đọc quyền từ DB, hàm chặn trang, bỏ `SUPER_ADMIN_EMAILS` (12 file). Giao diện chưa đổi.
2. **4b-2** `feat/quiz-admin-page`: trang `/admin`, link trên header, code mẫu trong skill (17 file).

## File thay đổi

| PR   | File                                                                          | Số  | Việc                                                                                                                                                   |
| ---- | ----------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 4b-1 | `prisma/schema.prisma`, 1 migration                                           | 2   | Enum `UserRole` (`USER`, `SUPER_ADMIN`); cột `User.role`, bắt buộc, mặc định `USER`                                                                    |
| 4b-1 | `shared/types/user.ts`, `core/services/user.service.ts`                       | 2   | `CurrentUser` thêm `role`; `getUser` đọc cả `role`                                                                                                     |
| 4b-1 | `core/auth.ts`                                                                | 1   | Khai báo `role` với Better Auth (`input: false`); `getCurrentUser()` trả `role`; `requireSuperAdmin()`                                                 |
| 4b-1 | Test của `core/auth`, `UserMenu`                                              | 2   | Các trường hợp ở "Verification"; `UserMenu` chỉ sửa dữ liệu giả cho đúng kiểu                                                                          |
| 4b-1 | `docker-compose.yml`, `.devcontainer/docker-compose.yml`                      | 2   | Bỏ biến `SUPER_ADMIN_EMAILS`, không còn ai đọc                                                                                                         |
| 4b-1 | `CLAUDE.md`, `.claude/rules/architecture.md`, `docs/features/FEAT-01-quiz.md` | 3   | Đã có quyền; `core/auth.ts` được dùng `next/navigation` và `core/i18n`; spec ghi cách đặt quyền                                                        |
| 4b-2 | `app/[locale]/admin/page.tsx`, `_components/AdminOverview.tsx`                | 2   | Tiêu đề và một câu mô tả, sau `requireSuperAdmin()` trong `<Suspense>`; phần có chặn nằm ở component riêng để test được; PR 5 thêm link đầu tiên       |
| 4b-2 | `UserMenu.tsx`, `core/i18n/messages/{vi,en,ko}.json`                          | 4   | SUPER_ADMIN thấy thêm link "Quản lý"; khoá `Admin` và `UserMenu.admin`                                                                                 |
| 4b-2 | Test của trang `/admin`, `AdminOverview` và `UserMenu`                        | 3   | Các trường hợp ở "Verification"                                                                                                                        |
| 4b-2 | Skill `api-design` (3 file), `components` (2), `database` (1)                 | 6   | Bỏ "The repo has no auth yet" và `DEV_ACTOR_ROLE`; `Actor` thành `CurrentUser` (`id` chuỗi, quyền `SUPER_ADMIN`); trang mẫu dùng `requireSuperAdmin()` |
| 4b-2 | `.claude/rules/architecture.md`                                               | 1   | Phần của 4b-1 chưa vào `main`: `requireSuperAdmin()`, `core/auth.ts` được dùng `next/navigation` và `core/i18n`                                        |
| 4b-2 | `CLAUDE.md`                                                                   | 1   | App đã có trang quản lý; không giới hạn số file mỗi PR (user yêu cầu, sửa cả trong roadmap)                                                            |

**Interface:** cột mới `User.role`; `CurrentUser` thêm `role`; bỏ env `SUPER_ADMIN_EMAILS`; route mới `/[locale]/admin` (4b-2). Không thêm package hay Server Action.

**File tiến trình (4b-1):** roadmap (4a-1, 4a-2 đã merge, tách 4b); `L3.md` (thêm #33–#36, sửa số dòng roadmap); `L2.md` và `README.md` (bỏ `SUPER_ADMIN_EMAILS`, cách đặt admin).

**Không làm:** use case quản lý (PR 5, nơi service kiểm tra quyền lần hai); màn hình nâng quyền trong app; quay lại trang đang xem sau khi đăng nhập.

## Quyết định

- **Tên quyền chỉ khai báo ở enum `UserRole` trong schema.** Code và test dùng `UserRole.SUPER_ADMIN`, `UserRole.USER` do Prisma sinh ra, không viết chuỗi.
- **DB là nơi duy nhất quyết định quyền,** đọc lại ở mỗi request, nên đổi `role` trong DB có tác dụng ngay. Đăng nhập không bao giờ đổi `role`; user mới là `USER`.
- **Đặt admin bằng một câu SQL,** ghi trong `README.md`. Không đưa email vào migration hay seed, vì repo public.
- **Seed không đổi:** Alice và Bob là `USER`. Đóng vai admin khi dev thì đặt `DEV_ACTOR_ID` là id tài khoản Google của mình.
- **Khách vào `/admin` thì về trang đăng nhập; user thường thấy trang 404.**
- **Chặn trong từng trang,** không ở layout (không chạy lại khi chuyển trang) hay `proxy.ts` (chỉ thấy cookie, sẽ chặn nhầm `DEV_ACTOR_ID`).

## Chỗ dễ sai

- **User tự nâng quyền:** `input: false` để Better Auth bỏ qua `role` gửi từ ngoài, có test gọi API đổi thông tin user của Better Auth.
- **HTTP status của `/admin` là 200, không phải 404 hay 307,** vì trang bắt đầu stream trước khi biết ai đang xem. Phải kiểm tra nội dung response.
- **Lộ email:** `CurrentUser` không có email. Repo public nên tài liệu chỉ dùng `example.com`.
- **Migration:** `prisma migrate status` phải ra `db:5432` trước khi chạy; khác thì dừng và hỏi.

## Verification

1. Cả hai PR: `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, và `pnpm build` khi DB tắt.
2. Unit test đăng nhập: user mới là `USER`; `role` sửa trong DB có tác dụng ngay và còn nguyên sau lần đăng nhập kế tiếp.
3. Thử trọn luồng đăng nhập trên Postgres thật với Google giả lập và user tạm.
4. Unit test `requireSuperAdmin()`: khách về `/vi/login`, user thường nhận 404, admin nhận về user. `getCurrentUser()` chỉ trả `id`, `name`, `role`.
5. Migration chạy trên DB local đang có dữ liệu: số user không đổi, tất cả là `USER`. Chạy seed hai lần đều qua.
6. 4b-2: `pnpm dev` ở cả ba ngôn ngữ với khách, Alice (`USER`) và tài khoản `SUPER_ADMIN`: đúng trang, đúng link; phần giao diện trong response cho khách và Alice không có câu mô tả của trang quản lý. Không tìm chuỗi thô trong cả response: `NextIntlClientProvider` gửi toàn bộ file dịch xuống trình duyệt, nên câu này luôn có trong dữ liệu dịch.
7. **User thử bằng Google thật:** đặt `role` của mình thành `SUPER_ADMIN` trong DB, đăng xuất rồi đăng nhập lại, `role` vẫn là `SUPER_ADMIN`.
