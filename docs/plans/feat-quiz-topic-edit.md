# PR 5d-3: trang sửa chủ đề (`feat/quiz-topic-edit`)

- **Trạng thái:** đã duyệt cùng 5d-2. Nội dung, chỗ dễ sai và cách kiểm tra nằm ở mục "5d-3" và các mục chung của [`feat-quiz-topic-form.md`](feat-quiz-topic-form.md). File này chỉ giữ khối `scope` cho branch và những gì thêm sau khi 5d-2 merge (#49).
- Tier 0, không có spec.

## Thêm so với plan chung

- Chuỗi `maxPerSetHintEdit`: trang sửa nói rõ các set đã chia giữ nguyên; trang thêm chỉ ghi khoảng số.
- Ô "Thao tác" của bảng chủ đề không xuống dòng. Ở 375px, chữ nút xoá tiếng Hàn đang bị ngắt làm hai dòng, và PR này thêm link "Sửa" vào đúng ô đó. Dưới 640px, hai nút trong ô có lề hẹp hơn (`max-sm:px-2`), nếu không bảng tiếng Anh rộng hơn màn hình 375px và nút "Delete" bị che.

## Giới hạn đã biết

- Hai admin cùng mở một chủ đề thì bản lưu sau thắng, kể cả ở ô mà người lưu sau không sửa, vì form gửi cả 4 ô. Chặn việc này cần service so `updatedAt`, nằm ngoài PR này.

```scope
app/[locale]/admin/topics/**
core/i18n/messages/*.json
tests/app/[locale]/admin/topics/**
docs/plans/FEAT-01-roadmap.md
```
