# Cập nhật tiến trình và quy trình FEAT-01 (`docs/feat-01-progress`)

- **Trạng thái:** phần quy trình đã duyệt 2026-12-27. Phần ghi tiến trình và xoá tài liệu frontend gốc làm trước đó, không có plan riêng.

## Context

Roadmap còn cho chạy song song hai cặp PR, chưa có bước đối chiếu checklist AI level, và PR 3a–3c dùng chung một plan dài. Đã chốt: làm tuần tự hoàn toàn, L4 dùng từ PR 7, ô tick vẫn ở `README.md`.

## File thay đổi

| File                                                                           | Việc                                                                                              |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `docs/plans/FEAT-01-roadmap.md`                                                | Làm tuần tự, vòng lặp cho mỗi PR, điều kiện tick từng ô còn mở, việc sửa seed ở PR 4              |
| `docs/plans/feat-quiz-{foundation,ui-primitives,form-toast}.md`                | Mỗi PR 3a, 3b, 3c một plan                                                                        |
| `docs/ai-levels/PLAN.md`, `README.md`, `docs/ai-levels/evidence/{L3,L5}.md`    | Trạng thái level đúng với bằng chứng                                                              |
| `CLAUDE.md`, `.claude/rules/`, `.claude/skills/`, `docs/frontend-skill/` (xoá) | Bỏ tài liệu frontend gốc và chỗ nhắc tới nó; `CLAUDE.md` gộp với thay đổi `driven-flow` từ `main` |

**Interface:** không đổi route, schema, env hay code của app.

## Verification

- `pnpm format:check`; mọi link tương đối trong các file docs đã sửa đều mở được.
- Nội dung 3b, 3c sau khi tách không mất mục nào.
- Roadmap không còn chỗ nào nói chạy song song hai PR.
- Số ô tick trong `README.md` khớp với `docs/ai-levels/evidence/`.
