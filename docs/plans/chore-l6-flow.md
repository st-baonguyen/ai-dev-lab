# Sửa flow cho L6–L8 (`chore/l6-flow`)

- **Trạng thái:** đã duyệt, kể cả việc commit plan và test ở local. Sau báo cáo đầu, bạn chốt thêm: chặng cuối theo đúng hình của playbook, agent review xong thì mở PR, CI xanh rồi bạn mới review.

## Context

Playbook vẽ flow L6–L8 là: issue → chọn tầng spec → spec được duyệt → agent viết test → test đỏ trước → agent implement (hook chặn sửa sai chỗ) → review → CI → người duyệt. Flow của repo (`driven-flow`) mới có plan → code và test cùng lúc → review. PR này sửa flow phía agent cho L6 và sửa phần mô tả flow L6–L8 trong docs. Phần cần cài công cụ hoặc cần L4 thì để PR sau (mục "Không làm").

## Flow mới

```
Tier 0 (không đổi hành vi, và các PR còn lại của FEAT-01): như hiện nay, trừ chặng cuối (mục 6)
  plan -> BẠN DUYỆT -> implement -> verify -> review -> commit, push, PR
       -> CI (đỏ: quay lại implement) -> báo cáo -> BẠN REVIEW, MERGE

Có spec (quick hoặc full):
  spec -> BẠN DUYỆT -> plan -> BẠN DUYỆT -> commit plan
       -> test-writer viết test -> cổng "đỏ đúng lý do" -> commit test
       -> implement (hook khoá test) -> verify -> review -> commit code, push, PR
       -> CI (đỏ: quay lại implement) -> báo cáo -> BẠN REVIEW, MERGE
```

1. **Ba tầng** (playbook chỉ nêu tên, định nghĩa dưới đây là của repo):
   - Tier 0: không đổi hành vi mà người dùng hay client của API thấy được (refactor, công cụ, docs). Chỉ cần plan.
   - Quick: một hành vi, tối đa 3 tiêu chí, không đổi schema hay quyền. Spec duyệt trong chat cùng plan, là commit đầu của PR.
   - Full: còn lại, tối đa 7 tiêu chí, quá thì tách. Spec có PR riêng; merge PR đó là duyệt và là mốc tính lead time.
2. **Spec** ở `docs/specs/FEAT-NN-<slug>.md`: yêu cầu dạng EARS có mã `FEAT-NN-ACn`, hành vi giữ nguyên có mã `FEAT-NN-UBn`, mục ngoài phạm vi. `docs/features/FEAT-01-quiz.md` giữ nguyên.
3. **Test trước:** agent mới `test-writer` chỉ đọc spec và mục interface của plan, chỉ ghi được vào `tests/` và `e2e/`. Tên test bắt đầu bằng mã tiêu chí. Test của `AC` phải đỏ, test của `UB` phải xanh, trước khi có code.
4. **Khoá test:** khi plan có spec, session chính không sửa được `tests/` và `e2e/`. Test sai thì trả về `test-writer`; spec sai là gap, hỏi bạn.
5. **Commit:** theo thứ tự plan (kèm quick spec) → test → code. Plan và test được commit ở local trước khi có code.
6. **Chặng cuối, theo hình "From issue to merge" của playbook, cho mọi thay đổi kể cả Tier 0:**
   - Review của agent xong và không còn lỗi phải sửa thì agent tự commit, push và mở PR. Duyệt plan là đủ cho việc này, không hỏi lại.
   - Agent dừng trước khi push trong ba trường hợp: còn gap, còn lỗi phải sửa chưa sửa được, hoặc không chạy được review. Khi đó nó báo cáo và chờ bạn. Trong dev container agent cũng không push: nó báo cáo, và bạn push, mở PR từ máy như trước.
   - CI đỏ thì việc quay về agent: code sai thì session chính sửa, test sai thì `test-writer` sửa, spec sai là gap. Sửa hai lần mà cùng một check vẫn đỏ cũng là gap.
   - CI xanh thì agent mới báo cáo. Bạn review PR rồi merge; agent không merge.

## File thay đổi

```scope
docs/plans/chore-l6-flow.md
docs/specs/_template.md
docs/ai-levels/PLAN.md
docs/ai-levels/evidence/L6.md
README.md
CLAUDE.md
.claude/agents/test-writer.md
.claude/agents/code-reviewer.md
.claude/skills/spec/SKILL.md
.claude/skills/driven-flow/SKILL.md
.claude/skills/create-pr/SKILL.md
docs/plans/FEAT-01-roadmap.md
.claude/rules/testing.md
.claude/rules/architecture.md
.claude/hooks/guard-scope.sh
.claude/hooks/test-guards.sh
.claude/settings.json
scripts/spec-check.sh
scripts/test-spec-check.sh
```

| File                                                                                           | Việc                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/specs/_template.md` (mới)                                                                | Mẫu spec: tầng, EARS, mã `AC` và `UB`, ngoài phạm vi                                                                                                                                                                                                             |
| `.claude/skills/spec/SKILL.md` (mới)                                                           | Cách chọn tầng, viết EARS đo được, tránh từ mơ hồ, đường duyệt                                                                                                                                                                                                   |
| `.claude/agents/test-writer.md` (mới)                                                          | Agent viết test từ spec, tự chạy cổng đỏ, báo từng tiêu chí                                                                                                                                                                                                      |
| `.claude/agents/code-reviewer.md`                                                              | Đọc thêm spec; mỗi `AC` có test thật sự assert tiêu chí; nêu file sửa ngoài plan                                                                                                                                                                                 |
| `.claude/hooks/guard-scope.sh` (mới)                                                           | Hook `PreToolUse` cho `Edit`, `Write`, `NotebookEdit`, xem luật bên dưới; lệnh `check` liệt kê file đã đổi ngoài plan                                                                                                                                            |
| `.claude/settings.json`                                                                        | Gắn hook trên                                                                                                                                                                                                                                                    |
| `.claude/hooks/test-guards.sh`                                                                 | Ca test cho hook mới                                                                                                                                                                                                                                             |
| `scripts/spec-check.sh` (mới), `test-spec-check.sh`                                            | `lint` (mục bắt buộc, mã liên tục, số tiêu chí, từ mơ hồ), `trace` (mỗi `AC` có test nêu mã), `red` (`AC` đỏ, `UB` xanh, không đỏ vì lỗi cú pháp); kèm test                                                                                                      |
| `.claude/skills/driven-flow/SKILL.md`                                                          | Sơ đồ; bước plan (tầng, spec, khối `scope`, bảng `AC` → test); bước test trước; implement không sửa test; verify thêm `trace` và `check`; brief review thêm spec; quy tắc commit                                                                                 |
| `.claude/skills/create-pr/SKILL.md`                                                            | Khi đã có commit plan và test ở local                                                                                                                                                                                                                            |
| `CLAUDE.md`, `.claude/rules/testing.md`                                                        | Mục "Spec first (L6)"; hook mới; lệnh `spec-check`; quy tắc mã tiêu chí trong tên test                                                                                                                                                                           |
| `.claude/rules/architecture.md`                                                                | Thêm `scripts/` vào danh sách thư mục công cụ                                                                                                                                                                                                                    |
| `README.md`, `docs/ai-levels/PLAN.md`, `L6.md` (mới)                                           | Sửa mô tả flow L6–L8 và các chỗ sai đã nêu: L6–L8 không phải "một PR mỗi level"; L7 cần L4 và bắt đầu với 2 session; L8 không thể giới hạn `permissions:` theo branch và ruleset hiện không chặn merge; thêm quy tắc sandbox của playbook; cách đo các chỉ số L6 |
| `driven-flow`, `create-pr`, `CLAUDE.md`, `docs/plans/FEAT-01-roadmap.md` (đổi sau báo cáo đầu) | Chặng cuối theo playbook (mục 6 ở trên): bước mở PR, bước CI, bước báo cáo; bỏ luật "duyệt báo cáo rồi mới push"                                                                                                                                                 |

**Interface:** không đổi route, schema, env, package hay code của app. Không sửa `.github/`.

## Luật của `guard-scope.sh`

- Luôn bật: không sửa migration đã có trên `main`.
- Agent `test-writer`: chỉ ghi được `tests/**` và `e2e/**`.
- Plan của branch có khối `scope`: file ngoài danh sách bị chặn. File nhỏ phải sửa kèm thì thêm vào khối này và nêu trong báo cáo là sai lệch; còn lại là gap.
- Khối `scope` có dòng `spec:`: chỉ `test-writer` sửa được `tests/**` và `e2e/**`. Spec chưa có trên `main` (quick spec) là một phần của thay đổi, không cần dòng riêng. Spec đã có trên `main` thì bị chặn, trừ khi khối `scope` liệt kê nó sau khi bạn duyệt việc sửa spec.
- File trạng thái trong `.claude/review/` luôn sửa được.
- Plan không có khối `scope` (các plan cũ, Tier 0 không khai): hook không chặn gì thêm.

Hook không thấy file ghi bằng lệnh Bash. Lệnh `check` bù chỗ đó: chạy ở bước verify và đưa kết quả cho reviewer.

## Không làm trong PR này

- Playwright, Stryker, job CI (đối chiếu mã, thứ tự commit, mutation) và cập nhật ruleset: PR công cụ L6 kế tiếp, vì phải cài package và sửa `.github/`.
- Issue template: làm cùng L8.
- Phần L7 (draft PR, gắn lại nhãn khi ready, hook Notification) và L8 (chạy không người duyệt) của `driven-flow`: chỉ ghi vào `PLAN.md`, làm cùng level đó vì chưa có worktree và workflow để thử.
- Mục "Hiện trạng repo" đã cũ trong `PLAN.md`.

## Verification

- `bash .claude/hooks/test-guards.sh`, thêm ca: không có plan → cho qua; trong `scope` → cho qua; ngoài `scope` → chặn; file plan → cho qua; đường dẫn có `[locale]` khớp đúng; có `spec:` thì session chính sửa test → chặn, `test-writer` sửa test → cho qua, `test-writer` sửa `core/` → chặn; migration có trên `main` → chặn, migration mới → cho qua; file ngoài repo → cho qua; `check` in đúng file ngoài `scope`.
- `bash scripts/test-spec-check.sh`: `lint` bắt thiếu mục, mã trùng hoặc nhảy số, 8 tiêu chí, từ mơ hồ; `trace` bắt `AC` chưa có test và mã không có trong spec; `red` bắt test `AC` đang xanh, test `UB` đang đỏ, file hỏng cú pháp, và chấp nhận file đỏ vì thiếu module mới.
- `bash .claude/hooks/test-review-hooks.sh`, `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm test`.
- Thử thật trong session này: sửa một file ngoài khối `scope` ở trên phải bị chặn; gọi `test-writer` với một spec mẫu trong thư mục tạm của repo, nó viết được test đỏ và không ghi được ngoài `tests/`; xoá file mẫu sau khi thử.
- Đọc đối chiếu `CLAUDE.md`, hai skill, hai agent và rule test: cùng định nghĩa tầng, cùng thứ tự commit.
- Đọc đối chiếu sau khi đổi chặng cuối: `driven-flow`, `create-pr`, `CLAUDE.md`, `docs/ai-levels/PLAN.md` và roadmap của `FEAT-01` cùng nói một thứ tự: agent review → PR → CI → báo cáo → bạn review.

## Cần bạn chốt

1. Đã chốt: cho commit plan và test ở local trước khi có code.
2. Feature nào chạy flow L6 đầu tiên. Chưa cần cho PR này; docs tạm ghi `FEAT-02`, chưa chọn.
3. Đã chốt sau báo cáo đầu: chặng cuối theo playbook (mục 6 của "Flow mới").
