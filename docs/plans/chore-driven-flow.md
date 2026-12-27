# Flow plan → code → review ở session mới (`chore/driven-flow`)

- **Trạng thái:** đã duyệt 2026-12-26. Đổi ngày 2026-12-27 theo yêu cầu của người dùng: sau review, model tự sửa lỗi; chỉ hỏi khi có gap; người dùng duyệt rồi mới commit và tạo PR; review tối đa 3 lần, tới lần thứ 3 thì PR mang nhãn `t6-need-human-review`.

## Context

Hiện `CLAUDE.md` chỉ yêu cầu có plan được duyệt trước khi code. Chưa có quy định khi nào Claude phải dừng lại hỏi giữa chừng, và review chạy bằng subagent trong chính session vừa viết code. Mục tiêu là một flow cố định, người dùng chỉ phải quyết ở hai chỗ: duyệt plan, và duyệt kết quả trước khi commit và tạo PR.

## Flow

```
1. Plan ──► BẠN DUYỆT ──► 2. Code theo plan ──► 3. Kiểm tra ──► 4. Session mới review (Opus)
                                                                              │
              7. Commit, tạo PR ◄── BẠN DUYỆT ◄── 6. Báo cáo ◄── 5. Tự sửa lỗi, kiểm tra lại

Có gap ở bất kỳ bước nào: báo bạn, sửa plan theo câu trả lời, rồi làm tiếp.
```

1. **Plan:** viết `docs/plans/<branch>.md`, chưa sửa code. Chờ bạn duyệt.
2. **Code:** làm hết plan, không dừng hỏi giữa chừng nếu không có gap.
3. **Kiểm tra:** chạy mọi mục trong phần Verification của plan.
4. **Review:** mở session mới bằng Opus, chỉ đọc, chung thư mục. Session đó nhận diff, plan và danh sách quy tắc, không có context của session viết code.
5. **Tự sửa:** session chính kiểm lại từng phát hiện, sửa ngay lỗi có thật nằm trong plan, rồi chạy lại kiểm tra. Lần review nào có lỗi phải sửa thì sửa xong lại mở session mới để review, **tối đa 3 lần** cho một PR. Phát hiện nào là gap thì không tự quyết.
6. **Báo cáo:** đã làm gì, kết quả kiểm tra, lỗi đã sửa, phát hiện bị bác và lý do, gap cần bạn quyết. Hết gap thì kèm sẵn commit message, danh sách file, branch, title, mô tả PR và label.
7. **Commit và tạo PR:** chỉ sau khi bạn duyệt. Một lần duyệt cho cả hai. PR đã dùng tới lần review thứ 3 thì gắn `t6-need-human-review`.

## Gap là gì

| Gap: dừng và báo                                            | Không phải gap: làm tiếp, ghi vào báo cáo                   |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| Plan dựa trên điều không đúng với code hay thư viện         | Tên biến, cách chia hàm, chi tiết plan không nêu            |
| Phải đổi route, schema, env, quyền hoặc thư viện ngoài plan | Sửa thêm file nhỏ bắt buộc phải đi kèm (type, import, test) |
| Có hai cách hiểu cho ra hành vi khác nhau với người dùng    | Lỗi lint, type hay test sửa được trong phạm vi plan         |
| Một mục Verification không đạt sau hai lần sửa              |                                                             |

Báo gap gồm: plan nói gì, thực tế ra sao, các cách xử lý và cách nên chọn.

## File thay đổi

| File                                             | Việc                                                                                                                                                                          |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.claude/skills/driven-flow/SKILL.md` (mới)      | Bảy bước trên, định nghĩa gap, mẫu brief cho session review, mẫu báo cáo                                                                                                      |
| `.claude/hooks/review-code.sh`                   | Thêm lệnh `handoff`: lưu diff, in đường dẫn, ghi nhận phần code này đã giao cho session review                                                                                |
| `.claude/hooks/test-review-hooks.sh`             | Test cho `handoff`                                                                                                                                                            |
| `CLAUDE.md`, `.claude/skills/create-pr/SKILL.md` | "Plan first" và "Agent reviews" trỏ tới skill; `create-pr` không review lại phần code không đổi từ lúc `handoff`, và không hỏi lại khi bạn đã duyệt nội dung PR trong báo cáo |

**Interface:** không đổi route, schema, env hay code của app.

## Quyết định

- **Cần `handoff`** vì hook `Stop` sẽ đòi chạy thêm `code-reviewer` khi session chính kết thúc lượt, tức là review hai lần.
- **Hook cũ vẫn giữ** cho việc nhỏ không cần plan, không cho thêm lượt review nào ngoài 3 lần của flow: sau lần cuối mà còn sửa code thì chạy lại `handoff`. Phần sửa đó chưa ai đọc lại, báo cáo phải ghi rõ.
- **Chỉ lặp lại khi có lỗi phải sửa.** Nếu sửa cả điểm nên cân nhắc cũng lặp lại thì PR nào cũng tới lần thứ 3 và nhãn mất ý nghĩa.
- **Nhãn được gắn sau khi `pr-reviewer` chạy xong**, vì hook của nó thay nhãn.
- **`pr-reviewer`** chưa đổi trong PR này. Việc bỏ nó có plan riêng.

## Giới hạn

- Mở session mới chỉ có trong app Claude desktop. Ở CLI hoặc IDE, flow dùng subagent `code-reviewer` (cũng là Opus) và nói rõ trong báo cáo.
- App không cho session mới dùng model cao hơn session chính. Session chính không phải Opus thì cũng chuyển sang `code-reviewer`.
- `handoff` tính là đã giao trước khi review xong. Session review lỗi hoặc bị tắt thì báo cáo phải ghi "chưa review".
- Dừng vì gap khi đã có code thì hook `Stop` vẫn đòi review phần đang dở.

## Verification

- `bash .claude/hooks/test-review-hooks.sh`: sau `handoff` thì `Stop` không đòi review; sửa thêm code thì đòi lại.
- `bash .claude/hooks/test-guards.sh`, `pnpm format:check`, `pnpm lint --max-warnings 0`.
- Chạy thật một lần trọn flow, có cài sẵn một lỗi trong code và một gap trong plan: Claude phải dừng ở gap, session review phải chạy Opus, không sửa file, và tìm ra lỗi.
- Chạy chính flow đã đổi trên thay đổi ngày 2026-12-27: session mới review, session chính tự sửa rồi dừng chờ duyệt, chưa commit.
