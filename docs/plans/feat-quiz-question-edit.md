# PR 6c: sửa và ngừng dùng câu hỏi (`feat/quiz-question-edit`)

- **Trạng thái:** đã duyệt cùng 6a và 6b. Nội dung, chỗ dễ sai và cách kiểm tra nằm ở mục "6b và 6c" và các mục chung của [`feat-quiz-question-service.md`](feat-quiz-question-service.md). File này chỉ giữ khối `scope` cho branch và những gì chốt thêm sau khi 6b merge (#52).
- Tier 0, không có spec.

## Phần của 6c

- Route `/admin/topics/[id]/questions/[questionId]/edit`. Câu không tồn tại, id sai, hoặc câu thuộc chủ đề khác với chủ đề trong địa chỉ thì ra 404.
- `updateQuestionAction(id, values)` và `retireQuestionAction(id)`, trả `ActionResult`. Không đổi service, schema, env, quyền hay package.
- `QuestionForm` nhận thêm câu hỏi có sẵn. Câu đã có người làm thì 4 đáp án và nút chọn đáp án đúng bị khoá, kèm một câu nói lý do; câu hỏi và giải thích vẫn sửa được.
- Bảng có thêm cột "Thao tác": link "Sửa" và nút "Ngừng dùng". Hộp xác nhận nói rõ là không dùng lại được.

## Thêm so với plan chung

- Câu đã ngừng vẫn có link "Sửa", vì nó còn hiện trong lịch sử làm bài; không còn nút "Ngừng dùng". Lưu hoặc Huỷ xong thì về bộ lọc "Đã ngừng".
- Màn hình dưới 640px ẩn cột "Trạng thái" và xếp hai thao tác thành hai dòng, để chữ câu hỏi còn đủ chỗ. Bộ lọc ngay phía trên đã cho biết trạng thái của mọi dòng.
- Cột "Đáp án đúng" rộng cố định một phần tư bảng. Trước đó một câu hỏi dài ép cột này hẹp tới mức đáp án bị ngắt từng chữ.
- Nút tròn theo nền tối của app. Trước đó, khi bị khoá, nút của đáp án đúng trông gần giống ba nút còn lại.
- Form mở lại khi câu vừa có người làm (Next.js giữ trang đã rời đi) thì tạo lại từ dữ liệu đã lưu, nếu không đáp án sửa dở bị khoá trên màn hình mà không lưu được.

## Giới hạn đã biết

- Sửa xong thì về trang 1 của danh sách, kể cả khi mở câu từ trang 2 trở đi.
- Bấm Back của trình duyệt thì Next.js dùng lại trang cũ, nên câu vừa có người làm vẫn hiện như chưa khoá. Server vẫn từ chối đổi đáp án và nói lý do.
- Hai admin cùng mở một câu thì bản lưu sau thắng, như ở chủ đề (5d-3).

```scope
app/[locale]/admin/topics/[id]/questions/**
core/i18n/messages/*.json
tests/app/[locale]/admin/topics/[id]/questions/**
docs/plans/FEAT-01-roadmap.md
```
