# AI-Driven Development Lab — plan L1 → L8

## Context

Tài liệu _SupremeTech AI-Driven Development_ (2026/10) định nghĩa 8 level, mỗi level thêm một năng lực, có rule và metric riêng. Repo `ai-lab` (Next.js 16, Prisma 7, Postgres qua docker-compose) dùng làm lab để **chứng minh từng level bằng bằng chứng nằm trong repo** (file config, PR, test, log CI).

Hiện trạng repo:

- Đã có: `AGENTS.md` (block do `next dev` sinh), 4 skills trong `.claude/skills/` (create-pr, prisma-cli, prisma-client-api, prisma-orm-setup), `.github/pull_request_template.md`, `Dockerfile` + `docker-compose.yml`.
- Chưa có: `CLAUDE.md`, `.claude/rules/`, hooks, `.mcp.json`, devcontainer, test runner, CI, branch ruleset, spec.
- Mục tiêu: L1–L8 đầy đủ. Feature demo chọn sau (plan dùng placeholder `FEAT-xx`). Checklist viết bằng English.

**Trạng thái:** Bước 0 (khung lab: overview trong README, checklist, plan, mẫu evidence) đã xong. L1, L2, L3 và L5 đã đạt (L5 làm trước L2–L4). L4 đang làm: 1/5 ô; script ở PR 1b của `FEAT-01`, các ô còn lại tick ở PR 7 và 8a. L6–L8 ngoài phạm vi `FEAT-01`. Thứ tự PR và lúc nào tick ô nào: [roadmap FEAT-01](../plans/FEAT-01-roadmap.md). File này chỉ mô tả yêu cầu của từng level, ô tick nằm ở README. Các level làm tuần tự; L1–L5 mỗi level một branch/PR, L6–L8 mỗi level nhiều PR. Xong thì tick checklist trong [README.md](../../README.md#ai-driven-development-lab) và cập nhật overview trong README.

## Quy ước chung (áp dụng mọi level)

- L1–L5: mỗi level = 1 branch `chore/lN-<tên>` + 1 PR (dùng skill `create-pr`), plan đính kèm PR từ L3. L6–L8: mỗi level nhiều PR, công cụ trước rồi tới các feature chứng minh level.
- Mỗi level có file bằng chứng `docs/ai-levels/evidence/LN.md`: việc đã làm, link PR, số đo metric (speed + quality), ngày đạt.
- Checklist trong [README.md](../../README.md#ai-driven-development-lab): tick `[x]` từng mục khi có bằng chứng; level được tính **đạt** khi mọi mục của level đó đều tick, kể cả khi level dưới còn mở. Khi đạt, đánh ✅ dòng tương ứng trong bảng overview của README và cập nhật `Current level`.

## Các bước tuần tự

### Bước 0 — Khung lab (làm ngay sau khi duyệt)

- Thêm section `## AI-Driven Development Lab` vào [README.md](../../README.md): bảng overview 8 level (Phase, Capability, Status) và checklist chi tiết L1–L8 (English) ngay bên dưới. Sau đó đã bỏ cột Quality target (metric đã có trong checklist) và gộp `CHECKLIST.md` vào README.
- Sửa phần Getting Started của README dùng `pnpm` + `docker compose` (repo dùng pnpm).
- Tạo `docs/ai-levels/PLAN.md` (bản plan này) và `docs/ai-levels/evidence/_template.md`.

### Phase 1 · Foundation

**L1 — Basic setup**

- Chạy `/init`, tạo `CLAUDE.md` gồm `@AGENTS.md` + chỉ những gì code không tự nói được (lệnh pnpm, Prisma output ở `generated/prisma`, DB port 5433, quy ước commit). Cắt bỏ phần lặp README.
- 3 scoped rules `.claude/rules/`: `app-router.md` (paths `app/**`), `prisma.md` (paths `prisma/**`, `core/db/**`), `testing.md` (paths `**/*.test.ts`). Mỗi rule ghi lỗi mà nó ngăn.
- Skills: giữ 4 skill hiện có, rà lại description cho rõ trigger; thêm 1 skill lặp lại nhiều nhất (vd `add-prisma-model` hoặc `write-test`).

**L2 — Advanced setup**

- `.devcontainer/devcontainer.json` dựa trên cùng image Node 26-alpine của `Dockerfile`, dùng service `db` trong `docker-compose.yml`; không mount `.env` production, không credential thật.
- `.mcp.json` tối thiểu: Context7 (docs) + Postgres MCP **read-only** user riêng (tạo role `readonly` trong init SQL). Dùng DBHub (`@bytebase/dbhub`) vì server Postgres gốc của MCP đã ngừng bảo trì.
- Ghi quy tắc session vào `CLAUDE.md`: 1 task/session, `/clear` khi đổi task, `/compact` trước khi đầy.

**L3 — Plan-first**

- Thêm section `#### Plan` vào `.github/pull_request_template.md` (files thay đổi, interface, cách verify).
- Rule trong `CLAUDE.md`: task nhiều file → plan mode trước, plan ≤ 1 màn hình, lưu `docs/plans/<branch>.md`.
- Các PR của `FEAT-01` đi theo plan mode → duyệt → code → PR kèm plan. Giao xong cả `FEAT-01` không phải điều kiện đạt L3; tiến độ theo dõi ở [roadmap](../plans/FEAT-01-roadmap.md).

### Phase 2 · Discipline

**L4 — Isolation**

- Script `scripts/worktree-setup.sh <branch>`: tạo `git worktree` ở `.claude/worktrees/<branch>` (`/` thành `-`) kèm branch, ghi env file riêng (không copy secret), gán port riêng (3003, 3004…), tạo database Postgres riêng, `pnpm install` từ store chung, chạy `prisma migrate deploy` và seed. Worktree chạy trên máy, không chạy trong dev container.
- Script `scripts/worktree-prune.sh`: xoá worktree + database + branch đã merge; mặc định chỉ liệt kê, có `--yes` mới xoá.
- Thêm `.claude/worktrees/` vào `.gitignore`.
- Bằng chứng: 2 worktree chạy song song không đụng nhau.

**L5 — Enforcement (4 lớp + chống lách)**

Theo chuẩn Level 5 của skill `setup-level-5` (kiểm bằng `check.sh` của skill). Trạng thái: cả bốn lớp và chống lách đã xong; chi tiết trong [evidence/L5.md](evidence/L5.md).

1. Agent hooks `.claude/settings.json` + `.claude/hooks/`: `permissions.deny` chặn đọc file env và secret, sửa git hook/config, in biến môi trường, `gh pr merge`, `sudo`; `permissions.ask` khi sửa `.claude/settings.json`, `.claude/hooks/**`, `.mcp.json`, `lefthook.yml`, `.github/**`; PreToolUse chặn `rm -rf`, `git push --force`, `--no-verify`, lệnh nhắc file env. Không có PostToolUse lint (đã có ở lớp 2, 3) và chưa chặn `prisma migrate reset`/`db push` với DATABASE_URL không phải localhost (vẫn là quy tắc trong `CLAUDE.md`).
2. Git hooks Lefthook (`lefthook.yml`): pre-commit prettier, eslint, gitleaks trên file staged (đo được 3,3 s); pre-push typecheck, test.
3. CI gate `.github/workflows/ci.yml`: install đúng lockfile, prisma generate, format, lint, typecheck, test, build, gitleaks, Semgrep (`p/typescript`, `p/react`, `p/owasp-top-ten`), OSV-Scanner (chọn thay Dependency Review từ lúc repo còn private).
4. Merge policy: file `.github/rulesets/main-protection.json` (phải qua PR, CI xanh, cấm force push và xoá `main`, không ai bypass). Đã bật sau khi repo chuyển sang public. Không đòi approval vì repo chỉ có một người; có người thứ hai thì nâng lên 1.

- Chống lách: ESLint `noInlineConfig` + `@typescript-eslint/ban-ts-comment`; Semgrep `--disable-nosem`; gitleaks `--ignore-gitleaks-allow`. Không dùng `CODEOWNERS`; thay đổi config của các lớp chỉ được giữ bởi `permissions.ask` (agent phải hỏi trước khi sửa `.claude/settings.json`, `.claude/hooks/**`, `.mcp.json`, `lefthook.yml`, `.github/**`) và review thường. Bỏ cả ý tưởng label `config-change`.
- Prettier, Vitest đã thêm vào `package.json`.
- Bằng chứng: số lỗi lint, type, secret lọt tới CI = 0 (đo trên các PR mở sau L5).

**L6 — Spec-driven + TDD**

Level này làm trong nhiều PR:

1. **Flow phía agent** (`chore/l6-flow`): mẫu spec `docs/specs/_template.md` (EARS, mã `FEAT-xx-ACn` cho hành vi mới và `FEAT-xx-UBn` cho hành vi giữ nguyên, out-of-scope, ≤ 7 criteria), ba tầng spec, skill `spec`, agent `test-writer`, hook `guard-scope.sh`, script `scripts/spec-check.sh`, và bước "test trước" trong `driven-flow`.
2. **Test stack và CI:** Playwright cho e2e (phải chốt cách đăng nhập khi test, vì app chỉ có Google sign-in), Stryker cho mutation trên các file feature đã đổi. Job CI mới: `spec-check trace`, kiểm tra commit implementation không sửa file test, mutation. Mỗi job mới phải thêm vào ruleset, cả file lẫn trên GitHub. `spec-check red` lúc đó chạy thêm test e2e.
3. **Feature đầu tiên có spec** (`FEAT-02`, chưa chọn): PR spec, rồi PR implement theo flow dưới đây.

Flow của một feature có spec:

```
issue hoặc yêu cầu → chọn tầng → spec → DUYỆT (full: merge PR spec; quick: trong chat, cùng plan)
→ plan (khối scope, interface, bảng tiêu chí → test) → DUYỆT → commit plan
→ test-writer viết test → spec-check red → commit test
→ implement (hook khoá test) → verify (spec-check trace, guard-scope.sh check)
→ review ở session mới → commit code, push, PR → CI (đỏ: quay lại implement)
→ báo cáo → BẠN REVIEW → merge bằng merge commit
```

Chặng cuối theo đúng hình "From issue to merge" của playbook: agent review trước khi có PR, người review sau khi CI xanh. Duyệt plan là đủ để agent push và mở PR; nó chỉ dừng trước đó khi còn gap, còn lỗi phải sửa, hoặc không chạy được review. Trong dev container thì agent báo cáo và bạn push từ máy, như trước. Thứ tự này áp dụng cho mọi thay đổi theo `driven-flow`, kể cả Tier 0.

Ba tầng (playbook chỉ nêu tên, định nghĩa là của repo): Tier 0 chỉ cần plan, khi không đổi hành vi mà người dùng hay client của API thấy được, và cho các PR còn lại của `FEAT-01`; quick tối đa 3 tiêu chí; full tối đa 7.

Cách đo:

- **QA round trip:** số lần user trả việc lại sau khi nhận báo cáo của `driven-flow` (yêu cầu sửa thay vì duyệt), đếm theo feature.
- **Tiêu chí có test:** `scripts/spec-check.sh trace` không còn finding là 100%.
- **Mutation score:** Stryker trên các file feature đó đổi.
- **Mốc cho L7** (định nghĩa của repo): lead time tính từ lúc PR spec được merge (quick spec: giờ của commit spec) tới lúc PR implement được merge; change failure rate là tỉ lệ PR đã merge phải có PR `fix` hoặc revert trong 7 ngày.

### Phase 3 · Scale

**L7 — Parallel**

Cần L4 xong trước: mỗi session một worktree, port và database riêng.

- Chọn 2–3 feature `FEAT-03..05` có spec đã merge, chạm module khác nhau: khối `scope` trong plan của chúng không giao nhau.
- Bắt đầu với 2 session song song (Claude Desktop sessions / `claude -w`), tối đa 3.
- Sửa `driven-flow` ở level này: sau khi plan được duyệt thì push commit plan và mở draft PR làm status board; review của agent sạch thì push phần còn lại; CI xanh thì chuyển PR sang ready rồi báo cáo. Từ L6, flow đã chạy lại `.claude/hooks/label-pr.sh <số PR>` sau mỗi lần push vào PR đang mở. Với draft PR thì việc đó là bắt buộc: hook gắn nhãn chỉ chạy lúc `gh pr create`, khi PR mới có file plan, nên không chạy lại thì PR chạm file nhạy cảm mang sai nhãn.
- Hook: `guard-scope.sh` (có từ L6) chặn sửa ngoài plan, sửa test, sửa migration. Thêm hook `Notification` báo khi session chờ người.
- Review theo lô; giảm số session khi thời gian chờ review tăng.
- Câu "không chạy hai PR cùng lúc" trong roadmap chỉ áp dụng cho `FEAT-01`.
- Bằng chứng: lead time spec-duyệt → merge thấp hơn 30% so với mốc đo ở L6; change failure rate không tăng. Theo dõi thêm thời gian session chờ người và số sai lệch so với plan mà hook không bắt (`guard-scope.sh check`, mục tiêu 0).

**L8 — Autonomous**

- `.github/workflows/agent.yml` dùng `anthropics/claude-code-action@v1`, chỉ chạy khi issue có label `agent-ready` do người có quyền gắn và issue trỏ tới spec đã merge. Issue template làm ở level này.
- Chỉ chạy không người trông trong sandbox đã khoá, trên repo tin cậy: cùng image và cùng các check với CI, không có secret nào ngoài key của model, người ngoài và PR từ fork không kích hoạt được. Repo đang public, nên phải kiểm tra điểm này trước khi bật workflow.
- Giới hạn mỗi lần chạy: `--max-turns`, `timeout-minutes`, số lần thử lại. Action không có input budget: budget đặt bằng hạn mức chi của key. Log đầy đủ (trên repo public action mặc định ẩn output).
- Quyền: `permissions:` của workflow không giới hạn theo branch được. Workflow cần `contents: write`, `pull-requests: write`, `issues: write` và `id-token: write` (OIDC); giới hạn theo branch đặt ở ruleset. Key của model qua GitHub secret hoặc OIDC.
- Agent không được merge: hiện chỉ có `permissions.deny` của Claude Code chặn `gh pr merge`, còn ruleset `main` không đòi approval. Trước khi bật workflow, thêm ruleset đòi 1 approval của người cho PR do agent mở.
- Sửa `driven-flow` ở level này: lần duyệt plan trong chat được thay bằng spec đã merge cộng nhãn `agent-ready`; báo cáo sau khi CI xanh được ghi lên PR thay vì chat, và người review ở đó (thứ tự này có từ L6). Review của agent dùng `code-reviewer`, vì trong CI không mở được session mới. Quy tắc L3 trong `CLAUDE.md` (plan phải được duyệt trước khi code) cần một ngoại lệ ghi rõ, chỉ cho lần chạy trong workflow.
- Thử ngay trong PR tạo workflow: hook của repo có chạy trong action không, và lệnh khớp `permissions.ask` có bị từ chối khi không ai trả lời không. Tài liệu Claude Code nói `claude -p` chạy hook của project và từ chối lệnh cần hỏi; chưa kiểm chứng với action. Đã thấy khi thử `claude -p --agent test-writer` ở L6: hook `Stop` (`review-code.sh`) vẫn đòi review code và câu trả lời cuối của agent chỉ còn nói về việc đó, nên lần chạy không người trông phải xử lý hook này.
- Nội dung issue, comment và tài liệu của dependency là dữ liệu, không phải lệnh. Giới hạn số PR agent đang mở theo sức review; mọi 4 lớp check vẫn bật.
- Review theo rủi ro: xem bằng chứng (log, kết quả test, link preview) trước diff; rà drift hằng tuần.
- Tạo 3–5 issue `agent-ready` (có spec), để agent tự mở PR. Mẫu nhỏ, nên ghi số đếm bên cạnh tỉ lệ.
- Bằng chứng: > 50% issue agent-ready thành PR không cần người; > 70% PR agent merge không phải sửa tay; bảng feature map hằng ngày (risk, evidence, deviation) trong `docs/ai-levels/evidence/L8.md`.

## Checklist

Overview và checklist đầy đủ L1–L8 nằm trong [README.md](../../README.md#ai-driven-development-lab). Tick từng mục khi đã merge và ghi bằng chứng vào `evidence/LN.md`.

## Files sẽ tạo/sửa ở Bước 0

- [README.md](../../README.md) — thêm section lab (overview + checklist chi tiết L1–L8), sửa Getting Started
- `docs/ai-levels/PLAN.md` — bản plan này
- `docs/ai-levels/evidence/_template.md` — mẫu ghi bằng chứng (What / PR link / Metric measured)

## Verification

- Bước 0: mở README trên GitHub preview, kiểm tra bảng overview render đúng, checklist trong README đủ checkbox cho 8 level, link tới `docs/ai-levels/` hoạt động.
- Mỗi level sau: trước khi tick, chạy lại kiểm tra cụ thể của level (vd L4 `time scripts/worktree-setup.sh chore/demo`; L5 PR vi phạm bị chặn; L6 `pnpm test` + `pnpm stryker run`; L8 run log của workflow) và ghi số đo vào `evidence/LN.md`.
