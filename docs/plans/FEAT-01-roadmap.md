# FEAT-01 Webapp quiz: chia tính năng và PR

- **Trạng thái:** đã duyệt 2026-12-25. Cập nhật 2026-12-26: PR 3 tách thành phần chuẩn bị, 3a, 3b, 3c (3a–3c chờ duyệt cùng plan của PR 3). Spec: [`docs/features/FEAT-01-quiz.md`](../features/FEAT-01-quiz.md).
- **Plan của PR 1** (`chore/l3-plan-first`) là chính file này. Từ PR 2, mỗi PR có plan riêng ở `docs/plans/<branch>.md` (dấu `/` đổi thành `-`).
- Đổi hướng thì sửa file này (và spec) trước, rồi mới sửa code.

## Context

Spec `docs/features/FEAT-01-quiz.md` có 12 tính năng, còn repo mới là starter: chưa có auth, i18n, `core/errors.ts`, UI primitive hay `zod`. Làm một PR thì không review nổi, nên chia thành 16 PR nhỏ, cộng một PR công cụ cho L4 (1b). Mỗi PR chạy được độc lập và merge lần lượt vào `main`. FEAT-01 cũng là bài chứng minh L3 (plan → duyệt → code → PR kèm plan), nên PR 1 dựng quy trình đó.

## Phạm vi AI level

App này chỉ áp dụng **L2–L5**. **Bỏ L6, L7, L8** (bạn chốt 24/12).

| Level | Áp dụng thế nào                                                                                          | Từ PR |
| ----- | -------------------------------------------------------------------------------------------------------- | ----- |
| L2    | Mỗi PR một session; tra tài liệu qua Context7; đọc DB local qua Postgres MCP (chạy được trong container) | 1     |
| L3    | Plan ngắn cho từng PR → bạn duyệt → code → PR kèm plan                                                   | 1     |
| L4    | Worktree, branch, port và schema Postgres riêng cho các PR chạy song song: 7, 8, 11, 12                  | 7     |
| L5    | Git hook, CI và agent guard đang có sẵn                                                                  | 1     |

Vì bỏ L6–L8 nên không có: spec EARS và mã `FEAT-xx-ACn`, quy trình test đỏ trước, Playwright, Stryker, đo lead time, issue `agent-ready`, workflow tự động. Vẫn viết unit test Vitest. Checklist L6–L8 trong README để trống, không xoá.

## Môi trường chạy: dev container, worktree khi chạy song song

- Claude Code chạy trong dev container, bật bằng `docker compose`, không cần extension của VS Code. PR 7, 8, 11, 12 mỗi PR một worktree trong `.claude/worktrees/<task>`; các PR còn lại dùng branch thường ở thư mục gốc.
- Mỗi worktree có branch, port, schema Postgres và `node_modules` riêng. Các worktree dùng chung container, pnpm store và service `db`.
- Không đưa tài khoản git vào container. PR ở thư mục gốc: user commit, push và tạo PR từ máy. PR trong worktree: commit trong container (cần tên và email git, user tự đặt), user push và tạo PR từ máy.
- PR 1 thêm: mở port của container ra máy (3000 cho thư mục gốc, 3001–3002 cho worktree) và ghi cách chạy không cần extension vào `CLAUDE.md`.

## Điểm đã chốt, khác hoặc bổ sung spec (PR 1 ghi vào spec)

- **Thời gian Test:** SUPER_ADMIN đặt một giới hạn chung cho mọi set; để trống là không giới hạn.
- **Set cuối thiếu câu:** lấy ngẫu nhiên câu từ set khác **cùng chủ đề** cho đủ. Việc lấy bù diễn ra một lần lúc chia set, nên ai làm cũng gặp cùng đề. Quy tắc "mỗi câu chỉ nằm trong một set" thành "mỗi câu thuộc chính một set, có thể làm câu bù ở set khác". Ví dụ Set 5 = 5 câu riêng + 5 câu bù.
- **Điểm:** mỗi lượt lưu cứng điểm % (làm tròn số nguyên). Sửa hay ngừng dùng câu hỏi không làm đổi điểm.
- **Xếp hạng:** tổng % ở lượt Test đầu tiên của từng set cố định; bằng nhau thì tổng thời gian ít hơn xếp trên. SUPER_ADMIN không xuất hiện trong bảng.
- **Lưu trữ set:** điểm chỉ còn ở lịch sử, thôi tính hạng; câu hỏi quay về kho để chia lại.
- **Câu hỏi:** mỗi câu có đúng 4 đáp án, trong đó một đáp án đúng; chỉ có chữ, không ảnh hay audio. Form thêm/sửa và file JSON đều kiểm tra theo quy tắc này.

**Tôi tự giả định, bạn sửa nếu sai:**

1. Mỗi user có tối đa một lượt dở cho mỗi cặp set + chế độ; bấm lại là làm tiếp. Không có nút bỏ lượt.
2. Đồng hồ Test chạy theo giờ thật, kể cả khi đóng tab. Hết giờ thì nộp các câu đã chọn, câu trống tính sai.
3. Câu ngừng dùng bị bỏ khỏi lượt mới của set đã có người làm, không thay câu khác; % tính trên số câu còn lại.
4. Đang Test dở một set thì cũng tạm khoá phần xem lại đáp án của set đó trong lịch sử.
5. URL có ngôn ngữ (`/vi`, `/en`, `/ko`), mặc định `vi`.

## Danh sách PR

| PR           | Branch                      | Nội dung                                                                                                                           | Tính năng | Cần PR       | Trạng thái                                                           |
| ------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------ | -------------------------------------------------------------------- |
| 1            | `chore/l3-plan-first`       | Cập nhật spec, lưu roadmap này, thêm mục Plan vào PR template và rule plan-first vào `CLAUDE.md`                                   | L3        | –            | Đã merge ([#18](https://github.com/st-baonguyen/ai-dev-lab/pull/18)) |
| 2a           | `feat/quiz-i18n`            | `next-intl`, chuỗi dịch, chuyển route vào `app/[locale]/`, `proxy.ts`                                                              | 2         | 1            | Đã merge ([#19](https://github.com/st-baonguyen/ai-dev-lab/pull/19)) |
| 2b           | `feat/quiz-i18n-header`     | Header, nút đổi ngôn ngữ, font có chữ Hàn và Việt, dọn file starter                                                                | 2         | 2a           | Đã merge ([#20](https://github.com/st-baonguyen/ai-dev-lab/pull/20)) |
| 3 (chuẩn bị) | `chore/form-query-packages` | Cài `zod`, React Hook Form, TanStack Query; quy ước và code mẫu cho form                                                           | nền       | 2b           | Đã merge ([#22](https://github.com/st-baonguyen/ai-dev-lab/pull/22)) |
| 3a           | `feat/quiz-foundation`      | Lớp lỗi, mapping, mã lỗi dịch được                                                                                                 | nền       | 3 (chuẩn bị) | Chờ duyệt [plan](feat-quiz-foundation.md)                            |
| 3b           | `feat/quiz-ui-primitives`   | UI primitive, `error.tsx` / `not-found.tsx` / `global-error.tsx`                                                                   | nền       | 3a           | Chờ duyệt [plan](feat-quiz-foundation.md)                            |
| 3c           | `feat/quiz-form-toast`      | Toast, `QueryProvider`, `useZodForm` và các hook cho form                                                                          | nền       | 3b           | Chờ duyệt [plan](feat-quiz-foundation.md)                            |
| 4            | `feat/quiz-google-login`    | Better Auth + Google, bảng auth, `getCurrentUser`, quyền theo `SUPER_ADMIN_EMAILS`, chặn khu `/admin`; bỏ bảng mẫu `Post`          | 1         | 3c           | Chưa làm                                                             |
| 5            | `feat/quiz-topics`          | Migration cho toàn bộ bảng quiz, chủ đề (xem, thêm, đổi tên, số câu tối đa, xoá khi trống), ô thời gian Test chung                 | 3         | 4            | Chưa làm                                                             |
| 6            | `feat/quiz-question-bank`   | Danh sách, thêm, sửa, ngừng dùng câu hỏi; khoá đáp án khi câu đã có người làm                                                      | 4         | 5            | Chưa làm                                                             |
| 1b           | `chore/l4-isolation`        | `scripts/worktree-setup.sh` và `worktree-prune.sh`: worktree, branch, port, schema riêng cho mỗi task; git-ignore thư mục worktree | L4        | 6            | Chưa làm                                                             |
| 7            | `feat/quiz-question-import` | Nhập JSON: kiểm tra cả file, báo lỗi theo từng câu, sai một câu thì không ghi câu nào                                              | 4         | 1b           | Chưa làm                                                             |
| 8            | `feat/quiz-set-split`       | Xem trước và xác nhận chia set, câu bù, lưu trữ set, set random; trang chủ đề công khai hiện các set                               | 5, 6      | 1b           | Chưa làm                                                             |
| 9            | `feat/quiz-practice`        | Phần lõi lượt làm (bắt đầu, xáo đáp án, lưu ngay, làm tiếp, làm lại) và chế độ Practice                                            | 7, 8, 11  | 8            | Chưa làm                                                             |
| 10           | `feat/quiz-test-mode`       | Test: đổi đáp án, đồng hồ, tự nộp, điểm %, bảng tổng hợp, khoá Practice khi đang Test dở                                           | 9         | 9            | Chưa làm                                                             |
| 11           | `feat/quiz-history`         | Lịch sử của mình (lọc theo chế độ, xem lại); SUPER_ADMIN xem kết quả mọi người                                                     | 10        | 10           | Chưa làm                                                             |
| 12           | `feat/quiz-leaderboard`     | Bảng xếp hạng theo chủ đề và All                                                                                                   | 12        | 10           | Chưa làm                                                             |

PR 1b làm ngay trước PR 7. Hai cặp chạy song song bằng worktree: **7 với 8**, **11 với 12**; các PR khác làm lần lượt. Đây chỉ là cách làm nhanh hơn, không phải L7. Bản dùng thử được sớm nhất là sau PR 9.

## Thiết kế chung

**Bảng (PR 5 tạo hết, để các PR sau không đụng migration):**

- `Topic` (tên vi/en/ko, `maxPerSet`, `isAll`), `AppSetting` (một dòng, giới hạn phút)
- `Question` (`retiredAt`) → `QuestionOption` (`isCorrect`)
- `QuizSet` (`FIXED`/`RANDOM`, `number`, `archivedAt`) → `QuizSetQuestion` (`isFiller`)
- `Attempt` (`mode`, `status`, `deadlineAt`, `correctCount`, `totalCount`, `scorePercent`, `durationMs`, `isRanked`) → `AttemptQuestion` (vị trí, thứ tự đáp án, đáp án đã chọn)
- Ràng buộc ở DB bằng partial unique index: một lượt dở mỗi user + set + chế độ, một lượt `isRanked` mỗi user + set, một set random mỗi chủ đề. Prisma 7 cần bật preview `partialIndexes`.
- Hai chủ đề ban đầu và set random của chúng được chèn trong migration, vì Docker chỉ chạy migration, không chạy seed.

**Code:** theo `.claude/rules/architecture.md` và template trong các skill `errors`, `components`, `database`, `api-design`. Service ở `core/services/{topic,question,quiz-set,attempt,leaderboard,settings}.service.ts`; UI ghi dữ liệu qua Server Action. Dùng lại `shared/types/api.ts`, `shared/utils/pagination.ts`, `core/db/prisma.ts`.

**Chỗ dễ sai:**

- **Lộ đáp án:** DTO của lượt Test đang làm không chứa `isCorrect` và giải thích; có test cho việc này.
- **Hết giờ khi đóng tab:** không cần cron. Server chốt lượt quá hạn khi đọc lượt làm, lịch sử hoặc xếp hạng, với thời điểm nộp là `deadlineAt`. Đáp án gửi sau hạn bị từ chối.
- **Xem trước khác kết quả thật:** bước xác nhận gửi lại seed ngẫu nhiên và dấu vân tay dữ liệu; dữ liệu đã đổi thì báo xem trước lại.
- **Thông báo lỗi ba thứ tiếng:** `AppError` mang thêm mã `reason`, client dịch theo mã. Server Action không đọc được `next/root-params`.
- **Auth:** Better Auth dùng id số (`generateId: "serial"`) để giữ kiểu `User.id`. `core/auth.ts` được import Prisma, ghi ngoại lệ này vào `architecture.md`. Build không có DB và secret vẫn phải qua.
- **Schema riêng cho mỗi worktree (PR 1b):** app nối DB qua `@prisma/adapter-pg`, nên phải kiểm tra `?schema=` trong URL có tác dụng ở runtime hay phải truyền schema cho adapter. SQL viết tay trong migration không ghi cứng `public`. Script phải dừng nếu DB không phải local, và không xoá worktree còn thay đổi chưa commit.
- **Worktree trong container (PR 1b):**
  - Tạo bằng `git worktree add --relative-paths` (git 2.48 trở lên, kiểm tra bản trong container), để git trên máy cũng đọc được.
  - Container đặt sẵn `DATABASE_URL`, giá trị này thắng file env của worktree, nên script phải đặt biến riêng cho từng worktree.
  - Không copy file env thật vào worktree: container chỉ che file env ở gốc repo.
  - `node_modules` của worktree là bản Linux, nên git hook chạy trên máy từ worktree có thể lỗi. Commit trong container; chạy typecheck và test trong container trước khi push.
- **Secret của PR 4 trong container:** container che file env ở gốc repo, nên app chạy trong đó không đọc được Google client và `BETTER_AUTH_SECRET`. Plan của PR 4 phải chọn cách đưa riêng các giá trị dev này vào, không bỏ lớp che.
- **Phiên bản (luật 7 ngày, tính đến 23/12):** `better-auth` 1.7.30, `next-intl` 4.17.3, `zod` 4.6.7. Thêm ở PR chuẩn bị (26/12): `react-hook-form` 7.94.0, `@hookform/resolvers` 7.0.22, `@tanstack/react-query` 5.108.9.

## Cách làm mỗi PR

1. Mở session mới, tạo branch từ `main` (PR 7, 8, 11, 12 tạo worktree bằng script của PR 1b), viết plan ngắn `docs/plans/<branch>.md` (dấu `/` đổi thành `-`), chờ bạn duyệt.
2. Code kèm unit test Vitest cho các quy tắc ở Part 2 của service. Không cài Playwright hay Stryker.
3. Tạo PR bằng skill `create-pr`; bạn review và merge rồi mới sang PR phụ thuộc. Merge xong thì dọn worktree nếu có.

**PR 1** gồm: sửa `docs/features/FEAT-01-quiz.md`, `.github/pull_request_template.md`, `CLAUDE.md`, `.devcontainer/docker-compose.yml` (mở port), checklist L3 trong `README.md`; tạo `docs/plans/FEAT-01-roadmap.md` và `docs/ai-levels/evidence/L3.md`. Kèm theo là đóng nốt L2: tìm nguyên nhân Postgres MCP lỗi, chạy một truy vấn đọc, cập nhật `evidence/L2.md`.

**Cần bạn chuẩn bị trước PR 4:** tạo Google OAuth client với redirect `http://localhost:3000/api/auth/callback/google` (thêm cả port 3001 và 3002 cho worktree), rồi tự điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SUPER_ADMIN_EMAILS` vào `.env`.

## Verification

- **Mọi PR:** `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi DB tắt; CI xanh. PR có UI thì chạy thử trên trình duyệt ở cả ba ngôn ngữ.
- **PR 1b:** hai worktree chạy app cùng lúc ở hai port, ghi dữ liệu bên này không thấy ở bên kia; prune chỉ xoá worktree đã merge.
- **PR 4:** đăng nhập Google thật; user thường vào `/admin` bị chặn; gọi thẳng Server Action của admin cũng bị chặn.
- **PR 8:** 45 câu, tối đa 10 → 5 set đủ 10 câu (Set 5 có 5 câu bù) và một set random. Thêm 5 câu khi Set 1 đã có người làm → Set 1 giữ nguyên, phần còn lại chia lại.
- **PR 9–10:** tải lại trang và mở trình duyệt khác vẫn làm tiếp đúng chỗ; đóng tab quá giờ thì bài tự nộp; response của Test không có đáp án đúng.
- **PR 12:** Test lại, Practice, set random, set lưu trữ và SUPER_ADMIN đều không làm đổi bảng; không có email trong response.
