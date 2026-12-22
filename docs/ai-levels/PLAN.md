# AI-Driven Development Lab — plan L1 → L8

## Context

Tài liệu _SupremeTech AI-Driven Development_ (2026/10) định nghĩa 8 level, mỗi level thêm một năng lực, có rule và metric riêng. Repo `ai-lab` (Next.js 16, Prisma 7, Postgres qua docker-compose) dùng làm lab để **chứng minh từng level bằng bằng chứng nằm trong repo** (file config, PR, test, log CI).

Hiện trạng repo:

- Đã có: `AGENTS.md` (block do `next dev` sinh), 4 skills trong `.claude/skills/` (create-pr, prisma-cli, prisma-client-api, prisma-orm-setup), `.github/pull_request_template.md`, `Dockerfile` + `docker-compose.yml`.
- Chưa có: `CLAUDE.md`, `.claude/rules/`, hooks, `.mcp.json`, devcontainer, test runner, CI, branch ruleset, spec.
- Mục tiêu: L1–L8 đầy đủ. Feature demo chọn sau (plan dùng placeholder `FEAT-xx`). Checklist viết bằng English.

**Trạng thái:** Bước 0 (khung lab: overview trong README, checklist, plan, mẫu evidence) đã xong ngày 2026-12-17. L1 đạt ngày 2026-12-21. L5 đang làm (2026-12-21, làm trước L2–L4; lớp 4 tạm bỏ qua). L2 đang làm (bắt đầu 2026-12-21). Các level làm tuần tự, mỗi level một branch/PR, xong thì tick checklist trong [README.md](../../README.md#ai-driven-development-lab) và cập nhật overview trong README.

## Quy ước chung (áp dụng mọi level)

- Mỗi level = 1 branch `chore/lN-<tên>` + 1 PR (dùng skill `create-pr`), plan hoặc spec đính kèm PR từ L3.
- Mỗi level có file bằng chứng `docs/ai-levels/evidence/LN.md`: việc đã làm, link PR, số đo metric (speed + quality), ngày đạt.
- Checklist trong [README.md](../../README.md#ai-driven-development-lab): tick `[x]` từng mục khi có bằng chứng; level chỉ được tính **đạt** khi mọi mục của level đó và các level dưới đều tick. Khi đạt, đánh ✅ dòng tương ứng trong bảng overview của README và cập nhật `Current level`.

## Các bước tuần tự

### Bước 0 — Khung lab (làm ngay sau khi duyệt)

- Thêm section `## AI-Driven Development Lab` vào [README.md](../../README.md): bảng overview 8 level (Phase, Capability, Status) và checklist chi tiết L1–L8 (English) ngay bên dưới. Ngày 2026-12-21: bỏ cột Quality target (metric đã có trong checklist) và gộp `CHECKLIST.md` vào README.
- Sửa phần Getting Started của README dùng `pnpm` + `docker compose` (repo dùng pnpm).
- Tạo `docs/ai-levels/PLAN.md` (bản plan này) và `docs/ai-levels/evidence/_template.md`.

### Phase 1 · Foundation

**L1 — Basic setup**

- Chạy `/init`, tạo `CLAUDE.md` gồm `@AGENTS.md` + chỉ những gì code không tự nói được (lệnh pnpm, Prisma output ở `generated/prisma`, DB port 5433, quy ước commit). Cắt bỏ phần lặp README.
- 3 scoped rules `.claude/rules/`: `app-router.md` (paths `app/**`), `prisma.md` (paths `prisma/**`, `core/db/**`), `testing.md` (paths `**/*.test.ts`). Mỗi rule ghi lỗi mà nó ngăn.
- Skills: giữ 4 skill hiện có, rà lại description cho rõ trigger; thêm 1 skill lặp lại nhiều nhất (vd `add-prisma-model` hoặc `write-test`).
- Bằng chứng: PR agent-assisted đầu tiên merge trong 1 ngày. (2026-12-21: bỏ metric "< 1 review comment về convention/PR" khỏi L1.)

**L2 — Advanced setup**

- `.devcontainer/devcontainer.json` dựa trên cùng image Node 26-alpine của `Dockerfile`, dùng service `db` trong `docker-compose.yml`; không mount `.env` production, không credential thật.
- `.mcp.json` tối thiểu: Context7 (docs) + Postgres MCP **read-only** user riêng (tạo role `readonly` trong init SQL). Dùng DBHub (`@bytebase/dbhub`) vì server Postgres gốc của MCP đã ngừng bảo trì.
- Ghi quy tắc session vào `CLAUDE.md`: 1 task/session, `/clear` khi đổi task, `/compact` trước khi đầy.
- (2026-12-21: bỏ `mistakes-log.md` và hai metric "clone → build xanh < 1h", "0 lỗi lặp lại" khỏi L2.)

**L3 — Plan-first**

- Thêm section `#### Plan` vào `.github/pull_request_template.md` (files thay đổi, interface, cách verify).
- Rule trong `CLAUDE.md`: task nhiều file → plan mode trước, plan ≤ 1 màn hình, lưu `docs/plans/<branch>.md`.
- Làm feature `FEAT-01` (chọn sau) qua plan mode → duyệt → code → PR kèm plan.
- (2026-12-21: bỏ hai metric "< 10% PR thiết kế lại", "100% PR nhiều file có plan" khỏi L3.)

### Phase 2 · Discipline

**L4 — Isolation**

- Script `scripts/worktree-setup.sh <task>`: tạo `git worktree` ở `.claude/worktrees/<task>` (hoặc `claude -w`), copy `.env`, gán `PORT` riêng (3001, 3002…), tạo schema Postgres riêng (`?schema=<task>`), `pnpm install` từ store chung, chạy `prisma migrate deploy`.
- Script `scripts/worktree-prune.sh`: xoá worktree + schema + branch đã merge.
- Thêm `.claude/worktrees/` vào `.gitignore`.
- Bằng chứng: 2 worktree chạy song song không đụng nhau. (2026-12-21: bỏ hai metric "setup worktree < 2 phút", "0 sự cố do state chung" khỏi L4.)

**L5 — Enforcement (4 lớp + chống lách)**

Theo chuẩn Level 5 của skill `setup-level-5` (kiểm bằng `check.sh` của skill). Trạng thái 2026-12-21: lớp 1–3 và chống lách đã xong, lớp 4 tạm bỏ qua; chi tiết trong [evidence/L5.md](evidence/L5.md).

1. Agent hooks `.claude/settings.json` + `.claude/hooks/`: `permissions.deny` chặn đọc file env và secret, sửa git hook/config, in biến môi trường, `gh pr merge`, `sudo`; `permissions.ask` khi sửa `.claude/**`, `lefthook.yml`, `.github/**`; PreToolUse chặn `rm -rf`, `git push --force`, `--no-verify`, lệnh nhắc file env. Không có PostToolUse lint (đã có ở lớp 2, 3) và chưa chặn `prisma migrate reset`/`db push` với DATABASE_URL không phải localhost (vẫn là quy tắc trong `CLAUDE.md`).
2. Git hooks Lefthook (`lefthook.yml`): pre-commit prettier, eslint, gitleaks trên file staged (đo được 3,3 s); pre-push typecheck, test.
3. CI gate `.github/workflows/ci.yml`: install đúng lockfile, prisma generate, format, lint, typecheck, test, build, gitleaks, Semgrep (`p/typescript`, `p/react`, `p/owasp-top-ten`), OSV-Scanner (repo private nên không dùng được Dependency Review).
4. Merge policy: file `.github/rulesets/main-protection.json` (CI xanh, 1 review, cấm force push, không ai bypass). **Tạm bỏ qua:** repo private gói Free không bật được ruleset; bật khi nâng GitHub Pro hoặc chuyển public.

- Chống lách: ESLint `noInlineConfig` + `@typescript-eslint/ban-ts-comment`; Semgrep `--disable-nosem`; gitleaks `--ignore-gitleaks-allow`. Không dùng `CODEOWNERS` (2026-12-21: repo chỉ có một người, quyết định bỏ); thay đổi config của các lớp chỉ được giữ bởi `permissions.ask` (agent phải hỏi trước khi sửa `.claude/**`, `lefthook.yml`, `.github/**`) và review thường. Bỏ cả ý tưởng label `config-change`.
- Prettier, Vitest đã thêm vào `package.json`.
- Bằng chứng: số lỗi lint, type, secret lọt tới CI = 0 (đo trên các PR mở sau L5). (2026-12-21: bỏ khỏi L5 lớp 4 merge policy, reviewer agent read-only, bài test thay đổi cố tình vi phạm ở cả 4 lớp, metric "0 comment máy móc"; lớp 1–3 đã merge.)

**L6 — Spec-driven + TDD**

- Template spec `docs/specs/_template.md`: requirement dạng EARS, ID `FEAT-xx-ACn`, out-of-scope, unchanged behavior, ≤ 7 criteria.
- Vitest + Playwright cho e2e; Stryker cho mutation testing.
- Quy trình: spec PR (duyệt) → commit test (đỏ, cite AC ID) → commit implementation (CI script kiểm tra commit implementation không sửa file test).
- Làm `FEAT-02` theo đúng quy trình.
- Bằng chứng: 100% AC có test; mutation score > 70%; QA round trip ≤ 1.

### Phase 3 · Scale

**L7 — Parallel**

- Chọn 2–3 feature `FEAT-03..05` có spec đã duyệt, chạm module khác nhau.
- Chạy song song tối đa 3 session (Claude Desktop sessions / `claude -w`), mỗi session một worktree (L4).
- Hook Notification/Stop báo khi session cần người; hook chặn sửa ngoài file trong plan, sửa test, migration.
- Mở draft PR ngay từ đầu làm status board; review theo lô.
- Bằng chứng: lead time spec-duyệt → merge thấp hơn 30% so với FEAT-02 (L6); change failure rate không tăng.

**L8 — Autonomous**

- `.github/workflows/agent.yml` dùng `anthropics/claude-code-action@v1`, chỉ chạy khi issue có label `agent-ready` do người có quyền gắn; `max-turns`, timeout, budget; log đầy đủ.
- Token tối thiểu quyền (`permissions:` chỉ `contents: write`, `pull-requests: write` trên branch agent), API key qua GitHub secret / OIDC; agent không được merge (ruleset L5).
- Giới hạn số PR agent đang mở; mọi 4 lớp check vẫn bật.
- Tạo 3–5 issue `agent-ready` (có spec), để agent tự mở PR.
- Bằng chứng: > 50% issue agent-ready thành PR không cần người; > 70% PR agent merge không phải sửa tay; bảng feature map hằng ngày (risk, evidence, deviation) trong `docs/ai-levels/evidence/L8.md`.

## Checklist

Overview và checklist đầy đủ L1–L8 nằm trong [README.md](../../README.md#ai-driven-development-lab). Tick từng mục khi đã merge và ghi bằng chứng vào `evidence/LN.md`.

## Files sẽ tạo/sửa ở Bước 0

- [README.md](../../README.md) — thêm section lab (overview + checklist chi tiết L1–L8), sửa Getting Started
- `docs/ai-levels/PLAN.md` — bản plan này
- `docs/ai-levels/evidence/_template.md` — mẫu ghi bằng chứng (What / PR link / Metric measured / Date)

## Verification

- Bước 0: mở README trên GitHub preview, kiểm tra bảng overview render đúng, checklist trong README đủ checkbox cho 8 level, link tới `docs/ai-levels/` hoạt động.
- Mỗi level sau: trước khi tick, chạy lại kiểm tra cụ thể của level (vd L4 `time scripts/worktree-setup.sh demo`; L5 PR vi phạm bị chặn; L6 `pnpm test` + `pnpm stryker run`; L8 run log của workflow) và ghi số đo vào `evidence/LN.md`.
