# PR 4a: đăng nhập Google (`feat/quiz-google-login`)

- **Trạng thái:** nội dung đã duyệt, code xong; chia thành 2 PR. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md). Đã chốt: tách PR 4 thành 4a và 4b; compose truyền đúng 5 biến vào container; phiên 30 ngày; id UUID v7; giữ `DEV_ACTOR_ID` và ghi chú để user sửa sau.

## Context

Từ PR 5, mọi màn hình quản lý và làm quiz đều cần biết ai đang dùng, còn repo chưa có đăng nhập. 4a thêm đăng nhập, đăng xuất Google và `getCurrentUser()`. 4b (plan riêng, làm ngay sau) thêm quyền SUPER_ADMIN và khu `/admin`.

## Chia thành 2 PR

Một PR 32 file quá lớn để review. Chia theo lớp, merge lần lượt, mỗi file chỉ nằm ở một PR. Plan này đi cùng PR đầu và dùng chung cho cả hai.

| PR   | Branch                   | Gồm                                                                                                                                                                   |
| ---- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4a-1 | `feat/quiz-auth-core`    | Schema, migration, seed, role `readonly`; `better-auth`, `core/auth.ts`, `user.service.ts` và test, route callback, biến env trong compose; mọi file tài liệu và rule |
| 4a-2 | `feat/quiz-google-login` | Trang đăng nhập, `UserMenu`, `SignOutButton`, header, chuỗi dịch                                                                                                      |

Sau 4a-1 app vẫn chạy như cũ, chưa có nút đăng nhập. Phần thử bằng Google thật thuộc 4a-2. Mở 4a-2 với base là nhánh của 4a-1, để diff chỉ có phần giao diện.

## File thay đổi (23 file khi duyệt, vượt giới hạn 15; thêm `SignOutButton.tsx` khi code vì nút cần chạy ở client, thành 24)

| File                                                                                                  | Số  | Việc                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json` (và lockfile)                                                                          | 1   | `better-auth` ghim `1.7.30`, như roadmap                                                                                                                                                                                |
| `prisma/schema.prisma`, 1 migration, `prisma/seed.ts`                                                 | 3   | `User`: `id` sang UUID, thêm `emailVerified`, `image`, `createdAt`, `updatedAt`, `name` bắt buộc; thêm `Session`, `Account`, `Verification`; **xoá bảng `Post`**; seed `upsert` 2 user, id cố định, email `example.com` |
| `core/auth.ts`                                                                                        | 1   | `getAuth()` (cấu hình Better Auth, chỉ tạo khi gọi) và `getCurrentUser()` trả `{ id, name }` hoặc `null`                                                                                                                |
| `core/services/user.service.ts` và test, `shared/types/user.ts`                                       | 3   | Đọc user theo id; quy tắc `DEV_ACTOR_ID`; kiểu `CurrentUser`                                                                                                                                                            |
| `app/api/auth/callback/google/route.ts`                                                               | 1   | Chỉ `GET`, nơi Google trả user về                                                                                                                                                                                       |
| `app/[locale]/login/`: `page.tsx`, `actions.ts`, `_components/LoginForm.tsx`                          | 3   | Nút đăng nhập, câu lỗi đã dịch; action `signIn`, `signOut`                                                                                                                                                              |
| `app/[locale]/_components/`: `UserMenu.tsx`, `SignOutButton.tsx`, `AppHeader.tsx`                     | 3   | Khách thấy "Đăng nhập"; user thấy tên và "Đăng xuất"                                                                                                                                                                    |
| `core/i18n/messages/{vi,en,ko}.json`                                                                  | 3   | Khoá `Login`, `UserMenu`                                                                                                                                                                                                |
| `docker-compose.yml`, `.devcontainer/docker-compose.yml`, `docker/postgres/init/01-readonly-role.sql` | 3   | Truyền 5 biến; chặn role `readonly` đọc bảng auth                                                                                                                                                                       |
| `CLAUDE.md`, `.claude/rules/architecture.md`, `.claude/rules/prisma.md`                               | 3   | Auth đã có thật; ngoại lệ `core/auth.ts` dùng Prisma; seed đã chạy lại được                                                                                                                                             |

**Interface:** route `/[locale]/login` và `GET /api/auth/callback/google`; 2 Server Action; env `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SUPER_ADMIN_EMAILS` (4b mới dùng), `DEV_ACTOR_ID`.

**File tiến trình (không tính vào 23):** roadmap (tách 4a/4b, "id số" thành UUID, mục "Cần sửa sau" cho `DEV_ACTOR_ID`, chuyển kiểm tra "gọi thẳng Server Action của admin" sang PR 5 vì PR 4 chưa có action admin nào); `L3.md`, `L5.md` (thêm #32); `L2.md` (container nay có secret dev); `README.md` (cách điền env).

**Không làm:** quyền, `/admin`, quay lại trang đang xem sau khi đăng nhập (xong thì về trang chủ), ảnh đại diện, sửa skill, tick ô L3 về duyệt plan (chờ user xác nhận riêng).

## Quyết định

- **Id:** 4 bảng dùng `String @id @default(uuid(7)) @db.Uuid`, Prisma Client sinh id lúc ghi, không thêm package và không đặt mặc định ở DB; Better Auth không tự sinh (`generateId: false`). User cũ được nhận ra theo mã tài khoản Google, có unique `(providerId, accountId)`. Token phiên trong cookie là chuỗi ngẫu nhiên riêng, không phải id. Kiểu id của bảng quiz chốt ở PR 5.
- **Phiên 30 ngày kể từ lúc đăng nhập, không tự gia hạn:** Server Component không ghi được cookie, gia hạn thì hạn trong DB và cookie lệch nhau.
- **Không mở `/api/auth/[...all]`:** route đó cho user tự đổi tên, ảnh sẽ hiện ở bảng xếp hạng. Đăng nhập, đăng xuất đi qua Server Action nên HTTP chỉ cần route callback.
- **`DEV_ACTOR_ID` là tạm:** có đặt thì thắng phiên thật, chỉ khi `NODE_ENV` khác `production`. Chỉ nằm ở một hàm trong `user.service.ts` và một nhánh trong `getCurrentUser()`. Bỏ `DEV_ACTOR_ROLE`.

## Chỗ dễ sai và cách xử lý

| Rủi ro                                                            | Xử lý                                                                                                                                                 | Kiểm tra bằng                                                            |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Repo public:** lộ secret, email admin                           | 5 biến chỉ nằm trong `.env`. Compose không đặt sẵn giá trị cho secret: ai cũng đọc được thì giả được phiên. Tài liệu chỉ dùng ví dụ `example.com`     | gitleaks; đọc diff tìm email, secret                                     |
| Role `readonly` của Postgres MCP đọc được mọi bảng mới, gồm token | `REVOKE` 3 bảng auth trong migration (nếu role tồn tại, không ghi cứng `public`) và trong file SQL tạo role. Xoá token Google trước khi ghi `Account` | MCP đọc `Session`, `Account` bị từ chối; đếm token Google khác rỗng ra 0 |
| Thiếu secret thì Better Auth lỗi ngay lúc khởi tạo, hỏng build    | `getAuth()` chỉ tạo khi có người gọi; thiếu biến thì báo tên biến, không in giá trị                                                                   | `pnpm build` không có biến auth, không có DB                             |
| Lỗi ở header làm hỏng cả trang                                    | `UserMenu` nằm trong `<Suspense>`, tự bắt lỗi, ghi log và ẩn đi; gọi `unstable_rethrow` trước. Không có cookie phiên thì không đụng DB                | `DATABASE_URL` sai, có cookie phiên: trang chủ vẫn hiện                  |
| `error` trên URL do người ngoài đặt                               | Chỉ dịch mã đã biết, mã lạ hiện câu chung; mất `state` thì về `/login`                                                                                | Gọi callback thiếu `state`; `/vi/login?error=<chữ lạ>` không hiện chữ đó |
| Server Action không đọc được ngôn ngữ của URL                     | Form gửi `locale`, server chỉ nhận `vi`, `en`, `ko`                                                                                                   | Đăng xuất ở `/ko` thì về `/ko`                                           |
| `DEV_ACTOR_ID` thành cửa sau ở production                         | Kiểm tra `NODE_ENV` đầu tiên; không phải UUID thì bỏ qua                                                                                              | Unit test; bản production có đặt biến vẫn là khách                       |
| Migration chạy nhầm vào DB thật                                   | `prisma migrate status` phải ra `db:5432`, khác thì dừng và hỏi. Bảng `User` đã có dữ liệu thì migration tự lỗi                                       | Đọc dòng `Datasource` và SQL trước khi chạy                              |

## Verification

- `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, và mọi mục ở cột "Kiểm tra bằng". Tra OSV cho các package mới trong lockfile, vì ruleset chặn merge khi một trong 7 check CI đỏ.
- Chạy seed hai lần đều qua, vẫn 2 user. `DEV_ACTOR_ID=<id> pnpm dev`: header có tên ở cả ba ngôn ngữ. `/api/auth/get-session`, `/api/auth/update-user` trả 404.
- **User thử bằng Google thật:** đăng nhập thấy tên; đăng nhập lại không tạo user thứ hai; phiên hết hạn sau 30 ngày; huỷ ở Google thì thấy câu lỗi; đăng xuất rồi bấm Back không còn tên; xem cả màn hình hẹp và dark mode. Trước đó: tạo Google OAuth client (redirect `http://localhost:3000/api/auth/callback/google`, thêm port 3001 và 3002), điền `.env` trên máy, chạy lại `docker compose … up -d workspace db`. Lệnh này tạo lại container, nên mở lại Claude Code bằng `claude --resume`.
