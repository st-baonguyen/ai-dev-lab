# PR 6b: danh sách và thêm câu hỏi (`feat/quiz-question-list`)

- **Trạng thái:** đã duyệt cùng 6a và 6c. Nội dung, chỗ dễ sai và cách kiểm tra nằm ở mục "6b và 6c" và các mục chung của [`feat-quiz-question-service.md`](feat-quiz-question-service.md). File này chỉ giữ khối `scope` cho branch và những gì chốt thêm sau khi 6a merge (#51).
- Tier 0, không có spec.

## Chia với 6c

- 6b có hai route (`/admin/topics/[id]/questions` và `…/new`), Server Action thêm câu hỏi, `Textarea` và `Pagination`. Bảng có ba cột: câu hỏi, đáp án đúng, trạng thái.
- Cột "Thao tác" để 6c thêm cùng trang sửa và nút ngừng dùng, để không có link dẫn tới trang chưa có.

## Thêm so với plan chung

- Trang danh sách có link quay lại danh sách chủ đề.
- Nút chọn đáp án đúng dùng `useController`, vì React Hook Form bỏ qua `setValueAs` ở nút tròn và sẽ gửi chữ `"2"` thay cho số `2`. Ghi vào skill `components`.
- Sửa một đáp án thì kiểm tra lại các đáp án khác đã chạm tới, nếu không lỗi "bị trùng" còn nằm lại ở ô kia.
- Câu mô tả app ở đầu `CLAUDE.md` nhắc thêm câu hỏi, như 5d-1 đã làm với chủ đề.

## Giới hạn đã biết

- Số câu trong bảng chủ đề tính cả câu đã ngừng, vì số này cũng quyết định chủ đề có xoá được không. Trang câu hỏi mặc định chỉ hiện câu đang dùng, nên hai số có thể lệch nhau từ khi 6c có nút ngừng dùng.

```scope
app/[locale]/admin/topics/**
shared/components/ui/Textarea.tsx
shared/components/ui/Pagination.tsx
core/i18n/messages/*.json
tests/app/[locale]/admin/topics/**
tests/shared/components/ui/Pagination.test.tsx
.claude/skills/components/SKILL.md
.claude/skills/components/references/primitives.md
docs/plans/FEAT-01-roadmap.md
CLAUDE.md
```
