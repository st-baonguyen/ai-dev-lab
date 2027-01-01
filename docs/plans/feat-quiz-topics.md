# PR 5a–5d-2: bảng quiz, chủ đề và thời gian Test

- **Trạng thái:** đã duyệt, gồm cả việc tách thành 4 PR sau khi code xong, rồi tách 5d thành 5d-1 và 5d-2. Phần 5d-2 đã chuyển sang [`feat-quiz-topic-form.md`](feat-quiz-topic-form.md) (tách thêm 5d-3); chỗ nào ở đây nói khác thì theo file đó. Roadmap: [`FEAT-01-roadmap.md`](FEAT-01-roadmap.md).

## Context

PR 4b-2 (#40) đã merge, nên theo roadmap việc tiếp theo là **PR 5** (nay là 5a–5d-2). App đã có đăng nhập và trang `/admin`, nhưng chưa có bảng quiz nào và trang quản lý còn trống. Phần này tạo toàn bộ bảng quiz (để PR 6–12 không phải thêm migration) và màn hình quản lý đầu tiên: chủ đề, cùng ô thời gian Test chung.

## Chia PR

Làm lần lượt, PR sau mở khi PR trước đã merge. Test đi cùng code của nó. File này được commit ở 5a và dùng cho cả năm PR.

| PR   | Branch                      | Nội dung                                                                                                                                               |
| ---- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 5a   | `feat/quiz-tables`          | Schema, migration, skill `database`, spec, tiến trình; `effort: high` cho agent `code-reviewer` (commit riêng)                                         |
| 5b   | `feat/quiz-test-time-limit` | Service và form thời gian Test trên `/admin`, `Input`, `useZodForm`, `number-input`, skill `components`                                                |
| 5c   | `feat/quiz-topic-service`   | Service chủ đề, kiểu, validator, `topic-name`, mã lỗi, skill `api-design`; chưa có giao diện                                                           |
| 5d-1 | `feat/quiz-topic-pages`     | `/admin/topics` với danh sách và xoá (`deleteTopicAction`), link trên `/admin`, `CLAUDE.md`                                                            |
| 5d-2 | `feat/quiz-topic-form`      | `/admin/topics/new`, `/admin/topics/[id]/edit`, `TopicForm`, `createTopicAction`, `updateTopicAction`; nút "Thêm chủ đề" và link "Sửa" trong danh sách |

Mỗi branch phải tự qua bước 1 của "Verification"; code của 5d-1 và 5d-2 gộp lại phải giống bản trước khi tách, chỉ khác kiểu format mới của repo và việc khoá ô nhập trong lúc lưu (xem "Chỗ dễ sai"). Hai PR này làm trên branch mới tạo từ `main`, thay cho `feat/quiz-topics`.

Danh sách đi trước, vì form lưu xong thì chuyển về đó. Ở 5d-1 chưa có nút "Thêm chủ đề" và link "Sửa", để không dẫn tới trang chưa có; giữa hai PR, admin xoá được chủ đề nhưng chưa thêm lại được trên giao diện.

## File thay đổi

| Nhóm            | File                                                                                                                                                    | Việc                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Dữ liệu         | `prisma/schema.prisma`, 1 migration `add_quiz_tables`                                                                                                   | Các bảng ở mục dưới; bật preview `partialIndexes`; chèn chủ đề All, Học đường, set random của chúng và dòng cài đặt                   |
| Kiểu, kiểm tra  | `shared/types/{topic,api}.ts`, `shared/validators/{common,topic,settings}.ts`, `shared/utils/{topic-name,number-input}.ts`                              | Kiểu `Topic`; `idSchema` (UUID); schema form; chọn tên theo ngôn ngữ; đọc ô nhập số; thêm lý do `TOPIC_NOT_EMPTY` và mã lỗi ô `taken` |
| Service         | `core/services/{topic,settings}.service.ts`                                                                                                             | `listTopics`, `getTopic`, `createTopic`, `updateTopic`, `deleteTopic`; `getTestTimeLimit`, `updateTestTimeLimit`                      |
| `/admin`        | `_components/AdminOverview.tsx` (sửa), `_components/TestTimeLimitForm.tsx`, `actions.ts`                                                                | Link "Chủ đề" và form thời gian Test                                                                                                  |
| `/admin/topics` | `page.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`, `actions.ts`, `_components/{TopicList,TopicTable,NewTopic,EditTopic,TopicForm,TopicFormSkeleton}.tsx` | Danh sách, thêm, sửa, xoá                                                                                                             |
| UI chung        | `shared/components/ui/Input.tsx`, `shared/hooks/useZodForm.ts` (sửa), `core/i18n/messages/{vi,en,ko}.json`                                              | Ô nhập dùng chung cho hai form; chuỗi dịch                                                                                            |
| Test            | `tests/` theo cùng đường dẫn, `tests/core/http/errors.test.ts`                                                                                          | Xem "Verification"                                                                                                                    |
| Tài liệu        | Spec, `CLAUDE.md`, skill `database`, `api-design`, `components`                                                                                         | Ghi giới hạn mới vào spec; app đã có gì; code mẫu đổi id số sang UUID, thêm cách viết partial index                                   |
| Tiến trình      | Roadmap, `evidence/L3.md`                                                                                                                               | 4b-2 đã merge; thêm dòng #39, #40; chốt kiểu id                                                                                       |

**Interface:** 3 route `/[locale]/admin/topics`, `…/new`, `…/[id]/edit`; 4 Server Action (`createTopicAction`, `updateTopicAction`, `deleteTopicAction`, `updateTestTimeLimitAction`); 8 bảng, 3 enum. Không thêm package, env hay REST API.

**Dùng lại:** `requireSuperAdmin`, `getCurrentUser` (`core/auth.ts`), `toActionFailure`, `useZodForm`, `useUnsavedChanges`, `useErrorMessage`, `useToast`, `ConfirmDialog`, `Field`, `SubmitButton`, `TableSkeleton`, `EmptyState`. Lỗi tải trang dùng `app/[locale]/error.tsx` sẵn có, không copy thêm.

**Không làm:** trang chủ đề công khai và chia set (PR 8), câu hỏi (PR 6), phân trang danh sách chủ đề (số lượng ít, các PR sau cần đủ danh sách).

## Bảng

- `Topic`: `nameVi`, `nameEn`, `nameKo` (mỗi cột unique), `maxPerSet`, `isAll`. `AppSetting`: một dòng, `testTimeLimitMinutes` có thể trống.
- `Question` (`text`, `explanation`, `retiredAt`) → `QuestionOption` (`text`, `isCorrect`, `position`).
- `QuizSet` (`kind`, `number`, `archivedAt`) → `QuizSetQuestion` (`position`, `isFiller`).
- `Attempt` (`mode`, `status`, `deadlineAt`, `submittedAt`, `correctCount`, `totalCount`, `scorePercent`, `durationMs`, `isRanked`) → `AttemptQuestion` (`position`, `optionOrder`, `selectedOptionId`, `answeredAt`).
- **Partial unique index:** một chủ đề All; một set random mỗi chủ đề; số set không trùng giữa các set chưa lưu trữ; một lượt dở mỗi user + set + chế độ; một lượt `isRanked` mỗi user + set; tối đa một đáp án đúng mỗi câu.
- **Xoá:** chủ đề kéo theo set của nó, nhưng bị DB chặn khi còn câu hỏi. Câu hỏi và set đã có người làm cũng bị chặn.

## Quyết định và giả định (sửa nếu sai)

1. **Id là UUID v7**, giống `User`. Các dòng chèn trong migration dùng UUID cố định.
2. **All** đổi được tên và số câu (là số câu rút cho set random của All), không xoá được.
3. **Tên chủ đề** bắt buộc đủ 3 ngôn ngữ, tối đa 100 ký tự, không trùng trong từng ngôn ngữ.
4. **Số câu tối đa** từ 1 đến 100, hai chủ đề đầu là 10. **Thời gian Test** từ 1 đến 300 phút, để trống là không giới hạn, chỉ áp dụng cho lượt bắt đầu sau khi lưu.
5. **Câu đã ngừng dùng vẫn tính là câu hỏi**, nên chủ đề có câu như vậy không xoá được.
6. Tên ban đầu: "Tất cả / All / 전체" và "Học đường / School life / 학교생활".
7. Ô thời gian Test nằm ngay trên `/admin`, không có trang cài đặt riêng.

## Chỗ dễ sai

- **Quyền:** service tự kiểm tra `SUPER_ADMIN` ở mọi thao tác ghi, không dựa vào trang. Đọc chủ đề là công khai theo spec.
- **Tạo chủ đề phải kèm set random** trong cùng một lệnh ghi, nếu không PR 8 gặp chủ đề thiếu set.
- **Trùng tên:** không kiểm tra trước rồi mới ghi. Bắt `P2002`, rồi đọc lại xem tên nào trùng để báo lỗi ở đúng ô.
- **Xoá đúng lúc có câu hỏi mới:** DB chặn, đổi `P2003` thành `TOPIC_NOT_EMPTY`.
- **Next giữ lại trang đã ẩn:** form chủ đề gọi `form.reset()` sau khi lưu, vì nó rời trang; ô thời gian Test ở lại trang nên gọi `form.reset(values)` (sửa sau review vòng 2). Form sửa và ô thời gian Test nhận dữ liệu server qua `values` của `useZodForm`, để trang được giữ lại không hiện giá trị cũ rồi ghi đè giá trị mới (thêm sau review vòng 1).
- **Gõ tiếp trong lúc đang lưu:** form reset sau khi lưu nên chữ gõ thêm sẽ mất. Các ô của form chủ đề là `readOnly` cho tới khi lưu và chuyển trang xong, giống ô thời gian Test ở 5b.
- **Build không có DB:** mọi chỗ đọc DB và `params` nằm trong `<Suspense>`.
- **Migration:** `prisma migrate status` phải ra `db:5432`, khác thì dừng và hỏi. SQL viết tay không ghi cứng `public`.

## Verification

1. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, và `pnpm build` với `DATABASE_URL` trỏ tới DB không tồn tại.
2. Migration chạy trên DB local đang có dữ liệu: số user và quyền không đổi, có đúng 2 chủ đề, 2 set random, 1 dòng cài đặt (đọc qua Postgres MCP). `prisma migrate diff` không báo lệch schema.
3. Script tạm ngoài repo, chạy trên DB local trong transaction rồi rollback: mỗi partial index chặn dòng thứ hai; xoá chủ đề còn câu hỏi bị chặn; xoá chủ đề trống thì mất cả set random.
4. Unit test service: `USER` bị từ chối ở mọi thao tác ghi; trùng tên báo đúng ô; không xoá được All và chủ đề còn câu hỏi; id không tồn tại ra `NOT_FOUND`. Test form, bảng, trang và action theo mẫu có sẵn.
5. `pnpm dev`: khách và Alice (`USER`) không vào được 3 trang mới; Alice gọi thẳng cả 4 Server Action đều nhận `FORBIDDEN`, DB không đổi. 5d-1 chỉ có trang danh sách và `deleteTopicAction`, phần còn lại thử ở 5d-2.
6. Với tài khoản `SUPER_ADMIN`, ở cả ba ngôn ngữ: thêm (chủ đề mới có sẵn set random), sửa, xoá chủ đề; trùng tên; lưu và xoá trống thời gian Test. Phần cần trình duyệt thật (phím Esc, màn hình hẹp, dark mode) mà tôi không chạy được sẽ ghi "chưa chạy" để bạn thử.

Sau đó theo `driven-flow`: review bằng agent `code-reviewer`, báo cáo, bạn duyệt rồi mới commit. PR 5a có migration nên sẽ mang nhãn `t6-need-human-review`. Phiên này chạy trong container, nên bạn commit, push và tạo PR từ máy, rồi chạy `.claude/hooks/label-pr.sh <số PR>`.
