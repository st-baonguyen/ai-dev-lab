# Bật ruleset cho `main` và cập nhật tài liệu AI level (`chore/l5-main-ruleset`)

- **Trạng thái:** đã duyệt.

## Context

Repo nay là public, nên lý do bỏ Layer 4 của L5 (GitHub Free không cho ruleset ở repo private) không còn. `main` đang không được bảo vệ. Lần review checklist cũng thấy vài ô đủ bằng chứng mà chưa tick, và vài tài liệu nói khác với cấu hình thật.

## Ruleset

Sửa `.github/rulesets/main-protection.json`: `required_approving_review_count` 1 → 0, `require_last_push_approval` true → false (repo chỉ có một người, không ai duyệt hộ được). Giữ nguyên: phải qua PR, đủ 7 check CI, cấm force push và xoá `main`, không ai được bỏ qua.

Sau đó tạo ruleset trên GitHub bằng `gh api -X POST …/rulesets --input` file này. Làm ngay khi code, trước khi mở PR, để chính PR này là lần thử đầu tiên.

## File thay đổi

| File                                                      | Việc                                                                                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/rulesets/main-protection.json`                   | Như trên                                                                                                                                                 |
| `.github/workflows/ci.yml`                                | Chỉ sửa hai comment còn nói repo private                                                                                                                 |
| `README.md`                                               | L5: thêm lại ô Layer 4 và tick; ô Layer 1 ghi đúng phần config phải hỏi. Tick L3 ô 3, L4 ô 4. Thêm `driven-flow` vào danh sách skill. Sửa dòng tổng quan |
| `docs/ai-levels/evidence/L5.md`                           | Bằng chứng Layer 4; metric tới #31; chỉ còn một reviewer agent; phạm vi `permissions.ask`                                                                |
| `docs/ai-levels/evidence/L3.md`                           | PR 3c đã merge; thêm #29–#31 vào bảng plan; ô 3 đủ điều kiện, ô 4 còn thiếu gì                                                                           |
| `docs/ai-levels/evidence/L4.md` (mới)                     | Chỉ ghi ô 4: worktree được git-ignore, container mount gốc repo                                                                                          |
| `docs/ai-levels/evidence/L1.md`, `L2.md`                  | L1: 10 skill, link PR #7, PR đầu tiên có agent là #1. L2: `main` đã có ruleset                                                                           |
| `docs/ai-levels/PLAN.md`, `docs/plans/FEAT-01-roadmap.md` | Trạng thái level và Layer 4; 3c đã merge; điều kiện tick của L3, L4                                                                                      |
| `CLAUDE.md`                                               | Dòng ruleset; dòng nói sửa `.claude/**` phải hỏi, thực tế chỉ `settings.json` và `hooks/**`                                                              |

**Interface:** không đổi route, schema, env, package hay code của app. Trên GitHub: thêm một ruleset.

**Không làm:** mở rộng `permissions.ask` (chỉ sửa tài liệu cho khớp); thêm lại các ô khác đã xoá khỏi checklist; sửa plan cũ.

## Quyết định

- **L3 ô 4 để trống**, trừ khi user xác nhận đã duyệt plan 3b, 3c và các phần thêm của 3a, 3b trước khi code. Git không chứng minh được việc này.
- **Current level vẫn là L2.** L5 thành 6/6 ô nhưng chưa đạt, vì L3 và L4 chưa xong.
- **Hệ quả:** không push thẳng lên `main` được nữa. Khi GitHub Actions hỏng thì không merge được, trừ khi user tắt ruleset trong Settings.

## Verification

1. `gh api repos/{owner}/{repo}/rules/branches/main` trả về đủ bốn rule: `deletion`, `non_fast_forward`, `pull_request` (0 approval), `required_status_checks` (7 check).
2. Tên 7 check trong ruleset trùng với check thật của PR #31.
3. Ngay sau khi mở PR: `gh pr view --json mergeStateStatus` là `BLOCKED` lúc CI đang chạy, và hết bị chặn khi CI xanh mà không cần approval.
4. `git grep -niE 'private repo|repo private|repo is private|GitHub Free'` chỉ còn ở plan này và chỗ L5.md kể lại lịch sử.
5. Link trong `README.md` và `docs/ai-levels/` không hỏng; số PR và số lần chạy CI trong L5.md khớp với GitHub.
6. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test` đều pass.
