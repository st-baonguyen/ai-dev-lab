# FEAT-01 Webapp quiz: chia tính năng và PR

- **Trạng thái:** đã duyệt. Cập nhật sau đó: PR 3 tách thành phần chuẩn bị, 3a, 3b, 3c; PR 4 tách thành 4a, 4b, rồi 4a tách tiếp thành 4a-1, 4a-2 và 4b thành 4b-1, 4b-2; PR 5 tách thành 5a, 5b, 5c, 5d, rồi 5d tách tiếp thành 5d-1, 5d-2, 5d-3; PR 6 tách thành 6a, 6b, 6c; PR 8 tách thành 8a, 8b, 8c, PR 9 thành 9a, 9b, PR 10 thành 10a, 10b, PR 11 thành 11a, 11b; quyền lưu ở cột `role` trong DB, bỏ `SUPER_ADMIN_EMAILS`; làm tuần tự hoàn toàn, L4 dùng từ PR 7, thêm bước đối chiếu checklist AI level; các PR đến 6c đã merge; worktree chạy trên máy và có database riêng, thay cho container và schema (plan của 1b); bỏ ô "`FEAT-01` giao xong" khỏi checklist L3. Spec: [`docs/features/FEAT-01-quiz.md`](../features/FEAT-01-quiz.md).
- **Plan của PR 1** (`chore/l3-plan-first`) là chính file này. Từ PR 2, mỗi PR có plan riêng ở `docs/plans/<branch>.md` (dấu `/` đổi thành `-`).
- Đổi hướng thì sửa file này (và spec) trước, rồi mới sửa code.

## Context

Spec `docs/features/FEAT-01-quiz.md` có 12 tính năng, còn repo mới là starter: chưa có auth, i18n, `core/errors.ts`, UI primitive hay `zod`. Làm một PR thì không review nổi, nên chia thành 31 PR nhỏ, cộng một PR công cụ cho L4 (1b). Mỗi PR chạy được độc lập và merge lần lượt vào `main`. FEAT-01 cũng là bài chứng minh L3 (plan → duyệt → code → PR kèm plan), nên PR 1 dựng quy trình đó.

## Phạm vi AI level

App này chỉ áp dụng **L2–L5**. **Bỏ L6, L7, L8** (bạn đã chốt).

| Level | Áp dụng thế nào                                                                                          | Từ PR |
| ----- | -------------------------------------------------------------------------------------------------------- | ----- |
| L2    | Mỗi PR một session; tra tài liệu qua Context7; đọc DB local qua Postgres MCP (chạy được trong container) | 1     |
| L3    | Plan ngắn cho từng PR → bạn duyệt → code → PR kèm plan                                                   | 1     |
| L4    | Khi 1b đã merge: mỗi PR có worktree, branch, port và database riêng, vẫn làm lần lượt                    | 7     |
| L5    | Git hook, CI và agent guard đang có sẵn                                                                  | 1     |

Vì bỏ L6–L8 nên không có: spec EARS và mã `FEAT-xx-ACn`, quy trình test đỏ trước, Playwright, Stryker, đo lead time, issue `agent-ready`, workflow tự động. Vẫn viết unit test Vitest. Checklist L6–L8 trong README để trống, không xoá.

## Môi trường chạy: dev container, worktree từ PR 7

- Từ PR 7, mỗi PR một worktree trong `.claude/worktrees/`, tạo bằng `scripts/worktree-setup.sh <branch>`. Worktree, app và các lệnh kiểm tra của nó chạy trên máy, không chạy trong container: `node_modules` cài trong container là bản Linux, nên git hook sẽ hỏng khi push từ máy. Các PR trước đó dùng branch thường ở thư mục gốc.
- Dev container vẫn dùng được cho việc ở thư mục gốc, bật bằng `docker compose`, không cần extension của VS Code.
- Mỗi worktree có branch, port, database và `node_modules` riêng. Các worktree dùng chung pnpm store và service `db`. `docker compose` luôn chạy ở thư mục gốc: chạy trong worktree sẽ bật một Postgres thứ hai.
- Không đưa tài khoản git vào container. Ai commit và tạo PR tuỳ chỗ Claude Code chạy:
  - Trên máy, ở thư mục gốc hay trong worktree: Claude commit, push và tạo PR sau khi review của agent không còn lỗi phải sửa (bước 4 của "Cách làm mỗi PR").
  - Trong container (chỉ có việc ở thư mục gốc): user commit, push và tạo PR từ máy. PR tạo tay không được tự gắn nhãn, nên phải chạy `.claude/hooks/label-pr.sh <số PR>`.
- PR 1 thêm: mở port của container ra máy (3000–3002) và ghi cách chạy không cần extension vào `CLAUDE.md`. Khi container bật, worktree lấy port từ 3003.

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

| PR           | Branch                       | Nội dung                                                                                                                                                                                                            | Tính năng | Cần PR       | Trạng thái                                                           |
| ------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------ | -------------------------------------------------------------------- |
| 1            | `chore/l3-plan-first`        | Cập nhật spec, lưu roadmap này, thêm mục Plan vào PR template và rule plan-first vào `CLAUDE.md`                                                                                                                    | L3        | –            | Đã merge ([#18](https://github.com/st-baonguyen/ai-dev-lab/pull/18)) |
| 2a           | `feat/quiz-i18n`             | `next-intl`, chuỗi dịch, chuyển route vào `app/[locale]/`, `proxy.ts`                                                                                                                                               | 2         | 1            | Đã merge ([#19](https://github.com/st-baonguyen/ai-dev-lab/pull/19)) |
| 2b           | `feat/quiz-i18n-header`      | Header, nút đổi ngôn ngữ, font có chữ Hàn và Việt, dọn file starter                                                                                                                                                 | 2         | 2a           | Đã merge ([#20](https://github.com/st-baonguyen/ai-dev-lab/pull/20)) |
| 3 (chuẩn bị) | `chore/form-query-packages`  | Cài `zod`, React Hook Form, TanStack Query; quy ước và code mẫu cho form                                                                                                                                            | nền       | 2b           | Đã merge ([#22](https://github.com/st-baonguyen/ai-dev-lab/pull/22)) |
| 3a           | `feat/quiz-foundation`       | Lớp lỗi, mapping, mã lỗi dịch được                                                                                                                                                                                  | nền       | 3 (chuẩn bị) | Đã merge ([#25](https://github.com/st-baonguyen/ai-dev-lab/pull/25)) |
| 3b           | `feat/quiz-ui-primitives`    | UI primitive, `error.tsx` / `not-found.tsx` / `global-error.tsx`                                                                                                                                                    | nền       | 3a           | Đã merge ([#27](https://github.com/st-baonguyen/ai-dev-lab/pull/27)) |
| 3c           | `feat/quiz-form-toast`       | Toast, `QueryProvider`, `useZodForm` và các hook cho form                                                                                                                                                           | nền       | 3b           | Đã merge ([#29](https://github.com/st-baonguyen/ai-dev-lab/pull/29)) |
| 4a-1         | `feat/quiz-auth-core`        | Bảng auth, id của user sang UUID, bỏ bảng mẫu `Post`, seed chuyển sang `upsert`, chặn role `readonly` đọc bảng auth; Better Auth + Google, route callback, `getCurrentUser`, `DEV_ACTOR_ID`, biến env trong compose | 1         | 3c           | Đã merge ([#33](https://github.com/st-baonguyen/ai-dev-lab/pull/33)) |
| 4a-2         | `feat/quiz-google-login`     | Trang đăng nhập, tên và nút đăng xuất ở header                                                                                                                                                                      | 1         | 4a-1         | Đã merge ([#34](https://github.com/st-baonguyen/ai-dev-lab/pull/34)) |
| 4b-1         | `feat/quiz-admin-access`     | Cột `User.role`, `getCurrentUser()` trả `role`, `requireSuperAdmin()`; bỏ `SUPER_ADMIN_EMAILS`, admin được đặt trong DB                                                                                             | 1         | 4a-2         | Đã merge ([#37](https://github.com/st-baonguyen/ai-dev-lab/pull/37)) |
| 4b-2         | `feat/quiz-admin-page`       | Trang `/admin` có chặn, link trên header, cập nhật code mẫu về auth trong các skill                                                                                                                                 | 1         | 4b-1         | Đã merge ([#40](https://github.com/st-baonguyen/ai-dev-lab/pull/40)) |
| 5a           | `feat/quiz-tables`           | Migration cho toàn bộ bảng quiz, hai chủ đề ban đầu, quy ước id và partial index trong skill `database`                                                                                                             | 3         | 4b-2         | Đã merge ([#41](https://github.com/st-baonguyen/ai-dev-lab/pull/41)) |
| 5b           | `feat/quiz-test-time-limit`  | Ô thời gian Test chung trên `/admin`, `Input`, `useZodForm` nhận dữ liệu server qua `values`                                                                                                                        | 3         | 5a           | Đã merge ([#42](https://github.com/st-baonguyen/ai-dev-lab/pull/42)) |
| 5c           | `feat/quiz-topic-service`    | Service chủ đề (xem, thêm, đổi tên, số câu tối đa, xoá khi trống), kiểu, validator, mã lỗi; chưa có giao diện                                                                                                       | 3         | 5b           | Đã merge ([#43](https://github.com/st-baonguyen/ai-dev-lab/pull/43)) |
| 5d-1         | `feat/quiz-topic-pages`      | Trang danh sách chủ đề, xoá chủ đề, link trên `/admin`                                                                                                                                                              | 3         | 5c           | Đã merge ([#46](https://github.com/st-baonguyen/ai-dev-lab/pull/46)) |
| 5d-2         | `feat/quiz-topic-form`       | Trang thêm chủ đề, nút "Thêm chủ đề" trong danh sách                                                                                                                                                                | 3         | 5d-1         | Đã merge ([#49](https://github.com/st-baonguyen/ai-dev-lab/pull/49)) |
| 5d-3         | `feat/quiz-topic-edit`       | Trang sửa chủ đề, link "Sửa" trong danh sách                                                                                                                                                                        | 3         | 5d-2         | Đã merge ([#50](https://github.com/st-baonguyen/ai-dev-lab/pull/50)) |
| 6a           | `feat/quiz-question-service` | Service câu hỏi (danh sách có trang, thêm, sửa, ngừng dùng), kiểu, validator dùng chung với file JSON, mã lỗi; khoá đáp án khi câu đã có người làm; chưa có giao diện                                               | 4         | 5d-3         | Đã merge ([#51](https://github.com/st-baonguyen/ai-dev-lab/pull/51)) |
| 6b           | `feat/quiz-question-list`    | Trang câu hỏi của một chủ đề (lọc, phân trang), trang thêm câu hỏi                                                                                                                                                  | 4         | 6a           | Đã merge ([#52](https://github.com/st-baonguyen/ai-dev-lab/pull/52)) |
| 6c           | `feat/quiz-question-edit`    | Trang sửa câu hỏi, nút ngừng dùng                                                                                                                                                                                   | 4         | 6b           | Đã merge ([#53](https://github.com/st-baonguyen/ai-dev-lab/pull/53)) |
| 1b           | `chore/l4-isolation`         | `scripts/worktree-setup.sh` và `worktree-prune.sh`: worktree, branch, port, database riêng cho mỗi task; chạy thử hai worktree cạnh nhau làm bằng chứng L4                                                          | L4        | 6c           | Chưa làm                                                             |
| 7            | `feat/quiz-question-import`  | Nhập JSON: kiểm tra cả file, báo lỗi theo từng câu, sai một câu thì không ghi câu nào; phải tự phân biệt thiếu giá trị với sai kiểu, vì `toFieldErrors` báo cả hai là `required`                                    | 4         | 1b           | Chưa làm                                                             |
| 8a           | `feat/quiz-set-service`      | Service chia set (xem trước, xác nhận, câu bù, chia lại phần chưa ai làm, lưu trữ set), kiểu, validator, mã lỗi; chưa có giao diện                                                                                  | 5         | 1b           | Chưa làm                                                             |
| 8b           | `feat/quiz-set-split`        | Trang admin xem trước và xác nhận chia set, lưu trữ set                                                                                                                                                             | 5         | 8a           | Chưa làm                                                             |
| 8c           | `feat/quiz-set-list`         | Set random (số câu, kho câu được rút); trang chủ đề công khai hiện các set                                                                                                                                          | 6         | 8b           | Chưa làm                                                             |
| 9a           | `feat/quiz-attempt-service`  | Service lượt làm: bắt đầu, xáo đáp án, lưu ngay, làm tiếp, làm lại; chưa có giao diện                                                                                                                               | 7, 11     | 8c           | Chưa làm                                                             |
| 9b           | `feat/quiz-practice`         | Giao diện làm quiz và chế độ Practice                                                                                                                                                                               | 7, 8      | 9a           | Chưa làm                                                             |
| 10a          | `feat/quiz-test-service`     | Service Test: đổi đáp án, đồng hồ, chốt lượt quá hạn, điểm %, lượt tính hạng, khoá Practice khi đang Test dở; chưa có giao diện                                                                                     | 9         | 9b           | Chưa làm                                                             |
| 10b          | `feat/quiz-test-mode`        | Giao diện Test: đồng hồ, tự nộp, bảng tổng hợp                                                                                                                                                                      | 9         | 10a          | Chưa làm                                                             |
| 11a          | `feat/quiz-history`          | Lịch sử của mình: lọc theo chế độ, xem lại đáp án                                                                                                                                                                   | 10        | 10b          | Chưa làm                                                             |
| 11b          | `feat/quiz-admin-results`    | SUPER_ADMIN xem kết quả mọi người                                                                                                                                                                                   | 10        | 11a          | Chưa làm                                                             |
| 12           | `feat/quiz-leaderboard`      | Bảng xếp hạng theo chủ đề và All                                                                                                                                                                                    | 12        | 10b          | Chưa làm                                                             |

Làm lần lượt theo thứ tự trong bảng: PR sau chỉ bắt đầu khi PR trước đã merge, không chạy hai PR cùng lúc. PR 1b làm ngay trước PR 7. Bản dùng thử được sớm nhất là sau PR 9b.

## Thiết kế chung

**Bảng (PR 5a tạo hết, để các PR sau không đụng migration):**

- `Topic` (tên vi/en/ko, `maxPerSet`, `isAll`), `AppSetting` (một dòng, giới hạn phút)
- `Question` (`retiredAt`) → `QuestionOption` (`isCorrect`)
- `QuizSet` (`FIXED`/`RANDOM`, `number`, `archivedAt`) → `QuizSetQuestion` (`isFiller`)
- `Attempt` (`mode`, `status`, `deadlineAt`, `correctCount`, `totalCount`, `scorePercent`, `durationMs`, `isRanked`) → `AttemptQuestion` (vị trí, thứ tự đáp án, đáp án đã chọn)
- Ràng buộc ở DB bằng partial unique index: một lượt dở mỗi user + set + chế độ, một lượt `isRanked` mỗi user + set, một set random mỗi chủ đề, một chủ đề All, số set không trùng giữa các set chưa lưu trữ, tối đa một đáp án đúng mỗi câu. Prisma 7 cần bật preview `partialIndexes`.
- DB không chặn được "mỗi câu thuộc chính một set", vì set đã lưu trữ vẫn giữ câu của nó: PR 8a phải kiểm tra trong code. Câu hỏi không được gắn vào chủ đề All: PR 6a kiểm tra.
- Đáp án nhập từ JSON không được có xuống dòng (PR 7). Trang sửa dùng ô một dòng nên trình duyệt bỏ ký tự đó, và câu đã có người làm sẽ không lưu được nữa vì bị coi là đổi đáp án.
- Hai chủ đề ban đầu và set random của chúng được chèn trong migration, vì Docker chỉ chạy migration, không chạy seed.

**Code:** theo `.claude/rules/architecture.md` và template trong các skill `errors`, `components`, `database`, `api-design`. Service ở `core/services/{topic,question,quiz-set,attempt,leaderboard,settings}.service.ts`; UI ghi dữ liệu qua Server Action. Dùng lại `shared/types/api.ts`, `shared/utils/pagination.ts`, `core/db/prisma.ts`.

**Chỗ dễ sai:**

- **Lộ đáp án:** DTO của lượt Test đang làm không chứa `isCorrect` và giải thích; có test cho việc này.
- **Hết giờ khi đóng tab:** không cần cron. Server chốt lượt quá hạn khi đọc lượt làm, lịch sử hoặc xếp hạng, với thời điểm nộp là `deadlineAt`. Đáp án gửi sau hạn bị từ chối.
- **Lượt Test không giới hạn kéo dài (PR 10a):** `durationMs` là `Int`, tràn sau khoảng 24,8 ngày. Khi nộp phải chặn giá trị ở 2147483647, nếu không lệnh ghi lỗi và lượt dở kẹt mãi, khoá luôn Practice của set đó; có test cho việc này.
- **Xem trước khác kết quả thật:** bước xác nhận gửi lại seed ngẫu nhiên và dấu vân tay dữ liệu; dữ liệu đã đổi thì báo xem trước lại.
- **Thông báo lỗi ba thứ tiếng:** `AppError` mang thêm mã `reason`, client dịch theo mã. Server Action không đọc được `next/root-params`.
- **Auth:** `User`, `Session`, `Account`, `Verification` dùng UUID v7 do Prisma Client sinh (`generateId: false` ở Better Auth); bảng quiz cũng dùng UUID v7, trừ `AppSetting` chỉ có một dòng (chốt ở PR 5a). `core/auth.ts` được import Prisma, ngoại lệ này ghi trong `architecture.md`. Build không có DB và secret vẫn phải qua.
- **Database riêng cho mỗi worktree (PR 1b):** `?schema=` trong URL không có tác dụng lúc app chạy, vì `@prisma/adapter-pg` chỉ nhận schema qua tham số riêng. Tên database thì nằm ngay trong URL, nên app, seed, Prisma CLI và `psql` đều theo. Script tự ghép URL từ cổng của service `db`, nên không trỏ tới DB hosted được.
- **Env của worktree (PR 1b):** script ghi env file riêng, không copy env file thật, nên worktree không có khoá Google. Đóng vai bằng `DEV_ACTOR_ID`: Alice là `USER`, Bob là `SUPER_ADMIN` (chỉ trong database của worktree). Next.js không đọc `PORT` từ env file, nên chạy `pnpm dev -p <port>`.
- **Secret của PR 4a trong container:** container vẫn che file env ở gốc repo; compose truyền vào đúng 4 biến theo tên, không có giá trị mặc định cho secret.
- **Phiên bản (theo luật 7 ngày):** `better-auth` 1.7.30, `next-intl` 4.17.3, `zod` 4.6.7. Thêm ở PR chuẩn bị: `react-hook-form` 7.94.0, `@hookform/resolvers` 7.0.22, `@tanstack/react-query` 5.108.9.

## Cách làm mỗi PR

1. **Plan (L3):** mở session mới, tạo branch từ `main` mới nhất (từ PR 7: `scripts/worktree-setup.sh <branch>` tạo worktree kèm branch, rồi làm mọi bước trong worktree đó), viết plan chi tiết `docs/plans/<branch>.md` (dấu `/` đổi thành `-`), mục tiêu dưới 60 dòng. Bạn duyệt rồi mới code; ghi "đã duyệt" vào dòng Trạng thái của plan.
2. **Môi trường (L2), mọi PR:** tra tài liệu thư viện bằng Context7; ở thư mục gốc thì chạy app và kiểm tra trong dev container hoặc trên máy, trong worktree thì trên máy. Postgres MCP chỉ chạy được trong container (trên máy, server này đang lỗi kết nối, xem [`L2.md`](../ai-levels/evidence/L2.md)) và chỉ đọc database gốc, không đọc database của worktree. PR 4a chọn chạy Claude Code trong container và review bằng agent `code-reviewer`.
3. **Cô lập (L4), khi đủ điều kiện:** điều kiện là PR 1b đã merge, tức là từ PR 7. Worktree được tạo ngay ở bước 1; PR merge xong thì dọn bằng `scripts/worktree-prune.sh --yes`.
4. **Code, kiểm tra, review, báo cáo:** theo skill `driven-flow`. Viết unit test Vitest cho các quy tắc ở Part 2 của service. Không cài Playwright hay Stryker. Review của agent không còn lỗi phải sửa thì agent commit và tạo PR bằng skill `create-pr`; CI xanh thì báo cáo, bạn review rồi merge.
5. **Đối chiếu checklist AI level:** đọc yêu cầu của level trong [`PLAN.md`](../ai-levels/PLAN.md), so với các ô trong `README.md`. Ô đã tick thì bỏ qua. Ô chưa tick mà đủ bằng chứng thì ghi vào `docs/ai-levels/evidence/LN.md` rồi tick.

Chỉ được tick khi PR đã merge, nên bước 5 của PR vừa merge nằm trong commit đầu của PR kế tiếp, cùng với cột Trạng thái ở trên. Sau PR 12 không còn PR kế tiếp, nên bước 5 của nó là một PR docs riêng.

Không giới hạn số file mỗi PR. File tiến trình là: file này, plan của PR, `README.md` và `docs/ai-levels/`.

**Khi nào tick các ô còn mở:**

| Ô                                                              | Điều kiện                                                                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| L3: plan gọn và nằm trong PR                                   | Đã tick: 3a, 3b, 3c đã merge, diff của mỗi PR có file plan riêng, dưới 60 dòng                                                              |
| L3: duyệt plan trước khi code                                  | Đã tick: user xác nhận đã duyệt trước khi code với plan 3b, 3c và các phần thêm vào plan 3a, 3b, xem [`L3.md`](../ai-levels/evidence/L3.md) |
| L4: thư mục worktree được git-ignore, container mount gốc repo | Đã tick, xem [`L4.md`](../ai-levels/evidence/L4.md)                                                                                         |
| L4: script tạo, port và database riêng, hai task cạnh nhau     | Đã đo với hai worktree thử, xem [`L4.md`](../ai-levels/evidence/L4.md); tick ở commit đầu của PR 7, khi 1b đã merge                         |
| L4: script dọn                                                 | Chưa đủ: cần xoá thật một worktree đã merge, đầu tiên là của PR 7; tick ở commit đầu của PR 8a                                              |

Câu chữ của ba ô L4 trong `README.md` và mục L4 trong `PLAN.md` đã sửa theo plan của 1b: không copy env file thật, và database thay cho schema.

L3 và L5 đã đạt; L5 đủ ô, kể cả Layer 4 (ruleset trên `main`), và không cần chờ L4. L4 đạt ở PR 8a, khi ô cuối (script dọn) được tick.

**PR 1** gồm: sửa `docs/features/FEAT-01-quiz.md`, `.github/pull_request_template.md`, `CLAUDE.md`, `.devcontainer/docker-compose.yml` (mở port), checklist L3 trong `README.md`; tạo `docs/plans/FEAT-01-roadmap.md` và `docs/ai-levels/evidence/L3.md`. Kèm theo là đóng nốt L2: tìm nguyên nhân Postgres MCP lỗi, chạy một truy vấn đọc, cập nhật `evidence/L2.md`.

**Cần bạn chuẩn bị để thử PR 4a:** tạo Google OAuth client với redirect `http://localhost:3000/api/auth/callback/google`, rồi tự điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` vào `.env`.

## Cần sửa sau

- **`DEV_ACTOR_ID`** (từ PR 4a): biến tạm để đóng vai một user có sẵn khi chạy ngoài production, có đặt thì thắng phiên thật. Muốn đổi hoặc bỏ thì sửa hàm `resolveDevActorId` trong `core/services/user.service.ts` và nhánh gọi hàm đó trong `getCurrentUser()` ở `core/auth.ts`.

## Verification

- **Mọi PR:** `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi DB tắt; CI xanh. PR có UI thì chạy thử trên trình duyệt ở cả ba ngôn ngữ.
- **PR 1b:** thử một lần với hai worktree tạm chạy app cùng lúc ở hai port, ghi dữ liệu bên này không thấy ở bên kia; prune chỉ xoá worktree đã merge.
- **PR 4a:** đăng nhập và đăng xuất bằng Google thật; lỗi ở phần đăng nhập không làm hỏng trang chủ.
- **PR 4b-1:** user mới là User; đặt SUPER_ADMIN trong DB rồi đăng nhập lại, quyền vẫn giữ nguyên.
- **PR 4b-2:** user thường vào `/admin` bị chặn.
- **PR 5b, 5d-1, 5d-2, 5d-3, 6b, 6c:** user thường gọi thẳng Server Action của admin cũng bị chặn (PR 5b mới có action admin đầu tiên).
- **PR 8a–8c:** 45 câu, tối đa 10 → 5 set đủ 10 câu (Set 5 có 5 câu bù) và một set random. Thêm 5 câu khi Set 1 đã có người làm → Set 1 giữ nguyên, phần còn lại chia lại.
- **PR 9a–10b:** tải lại trang và mở trình duyệt khác vẫn làm tiếp đúng chỗ; đóng tab quá giờ thì bài tự nộp; response của Test không có đáp án đúng.
- **PR 12:** Test lại, Practice, set random, set lưu trữ và SUPER_ADMIN đều không làm đổi bảng; không có email trong response.
