# Bớt số vòng review (`chore/fewer-review-rounds`)

- **Trạng thái:** đã duyệt 2026-12-27.

## Context

Cả hai PR đã dùng `driven-flow` (#23, #24) đều tới vòng 3 và mang nhãn `t6-need-human-review`, nên nhãn mất ý nghĩa. Mục tiêu: thay đổi bình thường chỉ cần một hoặc hai vòng.

## Quy tắc mới

1. **"must fix" có định nghĩa:** bug, lỗ hổng bảo mật, sai quy tắc của repo hoặc thiếu mục trong plan, **và** gây hại ngay khi merge thay đổi này. Câu chữ chưa rõ trong docs, hay rắc rối chỉ PR sau mới gặp, là "consider".
2. **Vòng 2 và 3 chỉ xem phần sửa:** reviewer nhận các must fix đã xác nhận của những vòng trước và diff từ vòng trước tới giờ. Chỉ kiểm tra lỗi đã sửa đúng chưa và phần vừa đổi có làm hỏng gì không. Thấy vấn đề ngoài phạm vi thì ghi một dòng riêng, không tính là must fix; báo cáo chuyển cho bạn.
3. **"consider" chỉ sửa khi** sửa nhỏ và rõ ràng nằm trong plan. Còn lại liệt kê trong báo cáo.
4. **Chỉ đổi docs thì một vòng:** sửa xong tự kiểm tra, báo cáo ghi "not reviewed again". "Chỉ docs" nghĩa là diff code của hook rỗng (chỉ có `docs/` và `*.md`).

Giữ nguyên: tối đa 3 vòng, nhãn `t6-need-human-review` cho vòng 3, bạn duyệt rồi mới commit.

## File thay đổi

| File                                  | Việc                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `.claude/agents/code-reviewer.md`     | Định nghĩa "must fix" / "consider" (chỉ ghi ở đây, skill trỏ tới); cách review từ vòng 2                            |
| `.claude/skills/driven-flow/SKILL.md` | Sơ đồ, bước 4 (brief cho vòng 2 và 3), bước 5 (sửa gì, khi nào review lại, docs một vòng), bước 6 (consider để lại) |
| `.claude/hooks/review-code.sh`        | `handoff` và `diff` in thêm dòng thứ hai từ vòng 2: đường dẫn diff so với vòng trước, có cả docs                    |
| `.claude/hooks/test-review-hooks.sh`  | Test cho dòng thứ hai                                                                                               |
| `CLAUDE.md`                           | Câu về review trong "Plan first"                                                                                    |

**Interface:** không đổi route, schema, env hay code của app.

## Vì sao phải sửa hook

Diff hiện tại luôn so với `main` và bỏ qua docs. Giữa các vòng lại chưa commit gì, nên không có mốc để so.

- Mỗi lần `handoff` hoặc `diff`, hook chụp toàn bộ file (trừ file git bỏ qua) thành một git tree, lưu mã vào `.claude/review/code-<branch>.tree-<vòng>`. Số vòng lấy từ file `.rounds` có sẵn. Không đụng index thật, không tạo commit.
- Từ vòng 2, hook so với bản chụp của vòng trước và ghi `code-<branch>.since.diff`.
- Gọi lại trong cùng vòng (review lỗi, phải chạy lại) vẫn so với đúng vòng trước.
- Hook `Stop` giữ nguyên hành vi.

## Giới hạn

- Thiếu bản chụp của vòng trước (nhánh đang dở từ trước PR này) thì hook chỉ in một dòng và vòng đó review toàn bộ như cũ.
- Merge `main` vào nhánh giữa hai vòng thì diff có cả phần của `main`.
- Skill và agent là `*.md` nên cũng tính là docs: PR chỉ sửa chúng chỉ có một vòng.
- `pr-reviewer` không đổi, vẫn có thể tự gắn `t6-need-human-review`.

## Verification

- `bash .claude/hooks/test-review-hooks.sh`, thêm các ca: vòng 1 chỉ in một dòng; vòng 2 in hai dòng, diff có phần sửa code, file mới và docs, không có phần đã đổi trước vòng 1; gọi lại trong vòng 2 vẫn ra diff đó; thiếu bản chụp thì chỉ in một dòng; index thật không đổi.
- `bash .claude/hooks/test-guards.sh`, `pnpm format:check`.
- Đọc đối chiếu skill, agent và `CLAUDE.md`: cùng định nghĩa, cùng điều kiện review lại, cùng giới hạn 3 vòng.
- Review chính thay đổi này theo quy tắc mới.
