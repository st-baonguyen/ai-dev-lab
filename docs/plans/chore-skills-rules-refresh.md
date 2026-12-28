# Cập nhật skill và rule cho khớp code (`chore/skills-rules-refresh`)

- **Trạng thái:** đã duyệt, có chạy thử so sánh skill cũ và mới.

## Context

Code đã đổi sau các PR i18n, lớp lỗi, form và `tests/`, nhưng vài skill và rule còn ghi theo cách cũ. PR 4 (đăng nhập, khu `/admin`) sẽ chép theo các mẫu này, nên sửa trước.

Đã thử: tách code mẫu trong skill ra một bản sao của repo rồi chạy `tsc`. Kết quả lỗi `Cannot find module '../actions'`; chuyển `actions.ts` vào `app/[locale]/` thì `tsc` và ESLint đều qua.

## Phần 1: sửa chỗ sai

| Vấn đề                                                                                                                                                                               | Sửa ở                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Lệnh kiểm tra `DATABASE_URL` bằng `grep … .env` bị chính guard của repo chặn. Đổi sang đọc dòng `Datasource … at "<host>"` của `prisma migrate status`; không chạy được thì hỏi user | skill `database`, rule `prisma`                                                                               |
| Đường dẫn route thiếu `[locale]`; `LayoutProps<"/">` và `PageProps<"/posts/[id]">` không qua `tsc`                                                                                   | rule `architecture`, `app-router`; skill `api-design`, `components`, `typescript`; `CLAUDE.md`                |
| Skill `typescript` cho phép `eslint-disable` / `@ts-expect-error` kèm lý do, trong khi ESLint cấm hẳn                                                                                | skill và rule `typescript`                                                                                    |
| "message để user đọc" là cách cũ: `message` là tiếng Anh cho log, user đọc bản dịch theo `reason`. Mẫu `BusinessRuleError` thiếu `reason` nên user chỉ thấy câu chung chung          | rule `services`; skill `errors`, `database` (service mẫu)                                                     |
| Mẫu màn admin chỉ lấy bài đã publish (tạo nháp xong không thấy đâu) và không kiểm tra quyền                                                                                          | skill `components`, `api-design`, `database`: thêm use case `listAllPosts(query, actor)`, trang kiểm tra user |
| `create-pr` bảo dùng `git commit -m`, `CLAUDE.md` bảo `git commit -F <file>`                                                                                                         | skill `create-pr`                                                                                             |
| Lệnh kiểm tra khác CI: thiếu `next typegen`, `--max-warnings 0`, `pnpm test`                                                                                                         | mọi "Done checklist": `pnpm typecheck`, `pnpm lint --max-warnings 0`, `pnpm test`                             |
| Dòng `$queryRaw` hỏng markdown                                                                                                                                                       | skill `database`                                                                                              |

## Phần 2: thêm chỗ thiếu

- **i18n:** rule `components` và skill `components` chưa nói chữ phải là key dịch ở cả ba file, `Link` / `useRouter` lấy từ `@/core/i18n/navigation`, action phải nhận `locale` khi cần dịch.
- **Test:** checklist của `database`, `api-design`, `errors` nhắc viết test cho Part 2 trong `tests/core/services/`.
- **Mô tả PR:** ghi vào `create-pr` điều bạn đã yêu cầu: ngắn, không link hay đường dẫn file. Bỏ câu "PR description links the plan" trong `CLAUDE.md` và dòng `Plan:` trong PR template; dòng "Files to change" ở đó (và câu mô tả nó trong `README.md`) thành "Areas changed". File plan vẫn commit cùng PR.

- **Thêm sau khi chạy thử:** `paginationSchema` trong `api-design` giới hạn `page`, vì cả hai lượt thử màn admin đều phải tự thêm; thiếu nó thì `?page=` quá lớn đi thẳng xuống DB.

## Phần 3: gọn lại

- Bỏ code của `shared/utils/pagination.ts` trong `api-design/references/templates.md`: file đã có, nội dung giống hệt.

**Interface:** không đổi route, schema, env, package hay code của app.

**Không làm:** sửa ba skill `prisma-*` (của Prisma, chỉ thêm một dòng trong `database` về cách đọc chúng ở repo này); đổi mẫu `Post` sang `Topic` (sau PR 5); ngoại lệ `core/auth.ts` dùng Prisma (thuộc PR 4); sửa hook, `settings.json`, `driven-flow`.

## Verification

1. Tách lại code mẫu vào bản sao repo: `tsc`, ESLint và `next build` khi DB tắt đều qua.
2. `git grep` không còn: `LayoutProps<"/">`, `app/admin/`, `grep … .env`, `tsc --noEmit` trong rule và skill của repo.
3. Đưa câu lệnh mới của skill `database` qua `guard-bash.sh`: không bị chặn.
4. Chạy thử ba yêu cầu, mỗi yêu cầu một lần với skill cũ và một lần với skill mới, rồi so kết quả: thêm màn admin có xoá; thêm model kèm service; thêm lỗi nghiệp vụ có câu báo riêng.
5. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`.
