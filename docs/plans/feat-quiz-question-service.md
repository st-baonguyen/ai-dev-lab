# PR 6a, 6b, 6c: kho câu hỏi

- **Trạng thái:** đã duyệt. Tier 0 (PR còn lại của `FEAT-01`): chỉ cần plan, không có spec.
- **Duyệt plan này là đồng ý cho cả ba PR**, gồm việc commit, push và mở PR sau khi agent review sạch. PR sau chỉ bắt đầu khi PR trước đã merge.

## Context

PR 5 đã xong: admin thêm, sửa, xoá được chủ đề, nhưng chưa có câu hỏi nào. Phần này làm tính năng 4 của spec, trừ nhập JSON (PR 7). Bảng `Question` và `QuestionOption` đã có từ 5a, nên không có migration.

## Chia PR

| PR  | Branch                       | Nội dung                                                                                                         | Số file |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------- |
| 6a  | `feat/quiz-question-service` | Service, kiểu, validator, mã lỗi. Chưa có giao diện                                                              | ~14     |
| 6b  | `feat/quiz-question-list`    | Trang câu hỏi của một chủ đề (lọc, phân trang) và trang thêm câu hỏi; số câu trong bảng chủ đề thành link tới đó | ~27     |
| 6c  | `feat/quiz-question-edit`    | Trang sửa câu hỏi (khoá đáp án khi đã có người làm) và nút "Ngừng dùng"                                          | ~15     |

6b và 6c có file plan ngắn riêng kèm khối `scope`, như 5d-3.

## Tôi giả định, bạn sửa nếu sai

1. **Khoá đáp án:** câu đã có người làm (kể cả lượt đang dở) thì khoá cả chữ của 4 đáp án lẫn lựa chọn đáp án đúng; chỉ sửa được câu hỏi và giải thích. Spec chỉ ghi "câu chữ và giải thích". Tôi chọn khoá chặt, vì đổi chữ của đáp án cũng làm đổi đáp án và làm sai lịch sử.
2. **Ngừng dùng là một chiều**, có hộp xác nhận nói rõ điều đó. Spec không nói tới việc dùng lại. Bấm nhầm thì phải nhập lại câu.
3. **Bốn đáp án của một câu phải khác nhau.** Hai câu giống hệt nhau trong một chủ đề thì vẫn cho, vì đề quiz hay lặp lại câu dẫn.
4. **Không chuyển câu sang chủ đề khác** và không xoá hẳn câu hỏi.
5. **Độ dài tối đa:** câu hỏi 1000 ký tự, mỗi đáp án 300, giải thích 2000. Cả ba đều bắt buộc.

## 6a: service

| Nhóm       | File                                                                                                                                  | Việc                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Service    | `core/services/question.service.ts`                                                                                                   | Năm use case ở dưới, đều chỉ cho `SUPER_ADMIN`, kể cả đọc, vì dữ liệu có đáp án đúng          |
| Kiểu, rule | `shared/types/question.ts`, `shared/validators/question.ts`                                                                           | `questionSchema`, `listQuestionsQuerySchema` (trang, trạng thái; 20 câu mỗi trang)            |
| Lỗi        | `shared/types/api.ts`, `shared/utils/field-errors.ts`, `core/i18n/messages/{vi,en,ko}.json`                                           | Mã `QUESTION_ANSWERS_LOCKED`; lỗi ô `duplicate` cho đáp án trùng                              |
| Test       | `tests/core/services/question.service.test.ts`, `tests/shared/validators/question.test.ts`, `tests/shared/utils/field-errors.test.ts` | Xem "Verification"                                                                            |
| Tài liệu   | `.claude/skills/components/SKILL.md`, plan này, `FEAT-01-roadmap.md`                                                                  | Cách một `.refine()` báo lỗi `duplicate`; roadmap: 5d-3 đã merge (#50), tách PR 6, tổng 26 PR |

**Use case:**

- `listQuestions(topicId, query, actor)` → `Page<Question>`; `getQuestion(id, actor)` → `QuestionDetail | null`. Chỉ `QuestionDetail` cho biết câu đã có người làm: ở danh sách, Prisma sẽ tải mọi lượt làm của mọi câu trên trang
- `createQuestion(topicId, input, actor)`: chủ đề không tồn tại → `NOT_FOUND`; chủ đề All → `BUSINESS_RULE`
- `updateQuestion(id, input, actor)`: đổi đáp án của câu đã có người làm → `BUSINESS_RULE`, lý do `QUESTION_ANSWERS_LOCKED`
- `retireQuestion(id, actor)`: câu đã ngừng thì giữ nguyên ngày cũ
- Dữ liệu vào: `{ text, explanation, options: { text }[4], correctOption: 0–3 }`. PR 7 dùng lại đúng schema này cho file JSON.
- Thêm khi code: `paginationSchema` trong `shared/validators/common.ts`, đúng mẫu của skill `api-design` (mẫu ở đó đổi thành "đã có"); mã lỗi mới vào `tests/core/http/errors.test.ts`, vì test này bắt buộc có đủ mã.

```scope
core/services/question.service.ts
shared/types/question.ts
shared/types/api.ts
shared/validators/question.ts
shared/validators/common.ts
shared/utils/field-errors.ts
core/i18n/messages/*.json
tests/core/services/question.service.test.ts
tests/shared/validators/question.test.ts
tests/shared/utils/field-errors.test.ts
tests/core/http/errors.test.ts
.claude/skills/components/SKILL.md
.claude/skills/api-design/references/templates.md
docs/plans/FEAT-01-roadmap.md
```

## 6b và 6c: giao diện

- **Route:** `/admin/topics/[id]/questions`, `…/questions/new`, `…/questions/[questionId]/edit`. Chủ đề All hoặc id sai ra 404. Ba Server Action: thêm, sửa, ngừng dùng.
- **Danh sách:** câu hỏi, đáp án đúng, trạng thái, thao tác; lọc "Đang dùng" (mặc định) và "Đã ngừng".
- **Form:** câu hỏi, 4 đáp án kèm nút chọn đáp án đúng (không chọn sẵn), giải thích. Chưa chọn đáp án đúng thì hiện câu riêng "Chọn đáp án đúng", vì mã lỗi của schema lúc đó là "Nhập một số"; có test cho việc này. Gợi ý ở ô giải thích: thứ tự đáp án bị xáo khi làm bài, nên đừng viết "đáp án 1".
- **UI chung mới:** `Textarea` và `Pagination` (PR 11 dùng lại), thêm vào bảng trong skill `components`.

**Không làm:** nhập JSON (PR 7), chia set (PR 8), tìm kiếm câu hỏi, ảnh và audio.

## Chỗ dễ sai

- **Đổi đáp án đúng:** DB chỉ cho một đáp án đúng mỗi câu và kiểm tra ngay từng lệnh, nên phải bỏ đáp án cũ trước rồi mới đặt đáp án mới, trong một transaction.
- **Giữ id của đáp án khi sửa:** cập nhật theo vị trí, không xoá rồi tạo lại, vì lượt làm trỏ tới id đó.
- **Có người bắt đầu làm đúng lúc admin lưu:** khoá dòng câu hỏi (`FOR UPDATE`) rồi mới kiểm tra đã có người làm chưa, trong cùng transaction.
- **Ngừng dùng câu cuối của trang cuối:** số trang giảm, nên trang vượt quá thì lùi về trang cuối, không hiện "chưa có câu hỏi".
- **Build không có DB:** đọc `params`, `searchParams` và DB nằm trong `<Suspense>`.

## Verification (mỗi PR chạy phần của mình)

1. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build` với DB không tồn tại, `.claude/hooks/guard-scope.sh check`.
2. Unit test 6a: `USER` bị từ chối ở cả năm use case; 3 hoặc 5 đáp án, đáp án trùng, thiếu giải thích, chưa chọn đáp án đúng đều báo đúng ô; câu đã có người làm vẫn sửa được câu hỏi và giải thích, đổi đáp án thì bị từ chối.
3. 6a trên DB local (kiểm tra địa chỉ bằng `prisma migrate status` trước): script tạm ngoài repo gọi service thật. Thêm, đổi đáp án đúng (id đáp án giữ nguyên), ngừng dùng, khoá khi có lượt làm, hai thao tác cùng lúc. Xong thì xoá dữ liệu thử và đếm lại.
4. 6b, 6c trên app thật, ba ngôn ngữ, 375px và 1280px: thêm, lọc, chuyển trang, sửa, ngừng dùng; khách về trang đăng nhập; Alice (`USER`) nhận 404 và `FORBIDDEN` khi gọi thẳng action. App chạy từ bản sao tạm, bạn không phải tắt `pnpm dev`.
