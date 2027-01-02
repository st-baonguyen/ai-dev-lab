# PR 1b: mỗi task một worktree (`chore/l4-isolation`)

- **Trạng thái:** đã duyệt, kèm việc ghi cách tách PR 8–11 vào roadmap. Tier 0 (công cụ), không có spec. Duyệt plan là đồng ý cả việc commit, push và mở PR sau khi agent review sạch.
- **Mục tiêu:** làm xong phần script cho bốn ô còn lại của L4. Ba ô tick ở PR 7, ô của script dọn tick ở PR 8a, sau khi đã xoá thật worktree của PR 7. Từ PR 7, mỗi PR làm trong worktree riêng, không đụng thư mục gốc.

## Đã thử trước khi viết plan

- **Git hook qua được:** worktree tạo và cài trên máy có `node_modules` bản macOS. Trên một bản clone tạm, pre-commit và pre-push (typecheck, 480 test) chạy đủ từ worktree, không phải tắt gì.
- **App chạy được** trong worktree lồng trong repo, Next.js nhận đúng thư mục gốc. Cài từ pnpm store chung mất khoảng 6 giây.
- **`?schema=` trong URL không có tác dụng lúc app chạy.** Prisma CLI đọc nó, nhưng `@prisma/adapter-pg` chỉ nhận schema qua tham số riêng. App sẽ lặng lẽ đọc ghi bảng của thư mục gốc. Điều này đọc từ mã nguồn, chưa chạy thử với DB.

## Hai điểm khác roadmap, đã đồng ý

1. **Worktree chạy trên máy, không chạy trong container.** PR 5 và 6 đã làm trên máy. Cách cũ cần commit trong container, rồi push từ máy với `node_modules` bản Linux, và hook hỏng ở đó. Chạy trong container thì script dừng và nói lý do.
2. **Mỗi worktree một database, thay cho một schema.** Tên database nằm ngay trong URL nên app, seed, Prisma CLI và `psql` đều theo, không sửa code app. Dùng schema thì phải sửa `core/db/prisma.ts` và `prisma/seed.ts`, thêm `search_path` cho câu SQL viết tay ở `question.service.ts`, và quên một chỗ là ghi nhầm vào dữ liệu gốc.

## Files

| File                                                             | Việc                                                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/worktree-setup.sh <branch>` (mới)                       | Từ `origin/main` mới nhất, tạo `.claude/worktrees/<branch>` (`/` thành `-`) kèm branch. Chọn port trống từ 3001, tạo database `ailab_wt_<branch>`, ghi env riêng, cài package, chạy migration và seed. Cuối cùng in lệnh chạy app. Chạy lại thì làm tiếp phần còn thiếu |
| `scripts/worktree-prune.sh [--yes]` (mới)                        | Mặc định chỉ liệt kê sẽ xoá gì, giữ gì và vì sao. Có `--yes` mới xoá database, branch rồi worktree                                                                                                                                                                      |
| `scripts/worktree-common.sh` (mới)                               | Phần hai script phải giống nhau: tên thư mục, tên database, cách nhận ra worktree do script tạo                                                                                                                                                                         |
| `scripts/test-worktree.sh` (mới)                                 | Test hai script trên repo tạm, `docker` và `pnpm` giả                                                                                                                                                                                                                   |
| `README.md`, `docs/ai-levels/PLAN.md`                            | Câu chữ mới ở dưới; L7 đổi "schema" thành "database"                                                                                                                                                                                                                    |
| `CLAUDE.md`                                                      | Hai lệnh mới; `docker compose` luôn chạy ở thư mục gốc, vì chạy trong worktree sẽ bật một Postgres thứ hai                                                                                                                                                              |
| `docs/plans/FEAT-01-roadmap.md`, `docs/ai-levels/evidence/L4.md` | 6c đã merge (#53); sửa phần môi trường theo hai điểm trên; tách PR 8 thành 8a–8c, 9 thành 9a–9b, 10 thành 10a–10b, 11 thành 11a–11b; ghi số đo                                                                                                                          |
| `next.config.ts`                                                 | Bỏ `experimental.agentFeedback` (thêm sau khi chạy thử, user đã đồng ý): tuỳ chọn này làm `pnpm dev` do agent chạy sửa `AGENTS.md`, nên script dọn giữ lại mọi worktree                                                                                                 |

**Câu chữ mới trong README** (ô chỉ tick sau khi PR này merge, ở commit đầu của PR 7; `PLAN.md` sửa theo cùng ý):

- `scripts/worktree-setup.sh <branch>` creates one worktree + one branch per task, writes it an env file of its own (**no secrets copied**), installs from the shared pnpm store
- Each worktree gets its own port (3001, 3002, …) and its own Postgres **database**
- `scripts/worktree-prune.sh` removes merged worktrees, branches and **databases**

## Chỗ dễ sai

- **DB:** script không đọc env file thật. Nó hỏi `docker compose` cổng của service `db` và tự ghép URL, nên không thể trỏ tới DB hosted. Chỉ xoá database có tên bắt đầu bằng `ailab_wt_`.
- **Prune chỉ xoá khi đủ cả bốn:** do script này tạo, branch đã merge vào `origin/main`, không còn file chưa commit, app không đang chạy ở port của nó. Branch mới chưa có commit thì giữ. Không dùng `--force` hay `git branch -D`. Branch trên GitHub không bị xoá.
- **Port:** bỏ qua port đang có người nghe, kể cả 3001–3002 khi dev container bật. Next.js không đọc `PORT` từ env file, nên lệnh chạy là `pnpm dev -p <port>`.
- **Đăng nhập:** worktree không có khoá Google. Dùng `DEV_ACTOR_ID`: Alice là `USER`; Bob được đặt `SUPER_ADMIN`, chỉ trong database của worktree, để thử trang admin.
- **`--relative-paths`** để git trong container cũng đọc được worktree. Git tự ghi thêm thiết lập này vào cấu hình repo, và bản git cũ hơn 2.48 sẽ không mở được repo nữa. Ba bản đang dùng (2.48.1, 2.50.1, 2.56.1) đều đủ mới.

**Không làm:** chạy worktree trong container, quyền đọc database của worktree cho Postgres MCP, dọn bốn worktree cũ (không do script tạo).

## Verification

1. `bash scripts/test-worktree.sh`: tên branch sai bị từ chối, port bận bị bỏ qua, chạy trong container thì dừng; prune giữ worktree chưa merge, còn file chưa commit, chưa có commit, đang chạy app, không do script tạo; không có `--yes` thì không xoá gì.
2. Chạy thật ngay trong repo, với Postgres local (đổi từ bản clone tạm, user đã đồng ý): `time scripts/worktree-setup.sh` cho hai branch thử, chạy hai app cùng lúc. Bob thêm chủ đề ở bên A; bên B và database gốc không có. `worktree-prune.sh` chỉ liệt kê và giữ cả hai, vì chưa merge. Xong thì xoá tay worktree, branch và database thử. Phần `--yes` xoá thật chờ worktree của PR 7.
3. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `.claude/hooks/guard-scope.sh check`.
4. Với cấu hình mới, Next.js không thêm đoạn phản hồi vào `AGENTS.md` khi agent chạy app, và gỡ đoạn đã có.

```scope
scripts/worktree-setup.sh
scripts/worktree-prune.sh
scripts/worktree-common.sh
scripts/test-worktree.sh
README.md
CLAUDE.md
docs/ai-levels/PLAN.md
docs/ai-levels/evidence/L4.md
docs/plans/FEAT-01-roadmap.md
next.config.ts
```
