# PR 5d-2 và 5d-3: trang thêm và sửa chủ đề

- **Trạng thái:** đã duyệt. Tier 0 (PR còn lại của `FEAT-01`): chỉ cần plan, không có spec. Thay phần 5d-2 trong `docs/plans/feat-quiz-topics.md`.
- **Duyệt plan này là đồng ý cho cả hai PR**, gồm việc commit, push và mở PR sau khi agent review sạch. Bạn review trên PR khi CI xanh, rồi merge.

## Context

5d-1 (#46) đã có danh sách và nút xoá, nên admin xoá được chủ đề nhưng chưa thêm lại được trên giao diện. Phần này thêm hai trang còn thiếu và đóng PR 5. Service `createTopic`, `updateTopic`, `getTopic` đã có trên `main` từ 5c; code form và test đã viết sẵn: bản đầu trên branch cũ `feat/quiz-topics`, bản mới hơn (đã khoá ô khi lưu, đã theo format mới) trong patch lưu ở máy lúc tách 5d.

Plan cũ cần sửa vì từ lúc duyệt đã có ba thay đổi: khung trang chuyển sang `PageContainer` (#47), repo đổi format sang nháy đơn (#44, #45), và flow mới bỏ bước "bạn duyệt báo cáo rồi mới commit" (#48).

## Chia PR

Chia theo tính năng, mỗi PR dùng được ngay sau khi merge. 5d-3 chỉ bắt đầu khi 5d-2 đã merge.

| PR   | Branch                 | Nội dung                                                                                         | Số file |
| ---- | ---------------------- | ------------------------------------------------------------------------------------------------ | ------- |
| 5d-2 | `feat/quiz-topic-form` | **Thêm chủ đề:** trang `/admin/topics/new`, form, nút "Thêm chủ đề", khung trang `2xl`           | 23      |
| 5d-3 | `feat/quiz-topic-edit` | **Sửa chủ đề:** trang `/admin/topics/[id]/edit`, form nhận dữ liệu có sẵn, link "Sửa" ở mỗi dòng | 15      |

Tổng lớn hơn 27 file của bản một PR, vì form, action, bảng, chuỗi dịch và test của chúng được sửa ở cả hai PR.

## 5d-2: thêm chủ đề

| Nhóm               | File                                                                                                                | Việc                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Mới                | `app/[locale]/admin/topics/new/page.tsx`, `_components/{NewTopic,TopicForm,TopicFormSkeleton}.tsx`                  | Lấy từ patch, bỏ phần sửa; trang dùng `<PageContainer width="2xl" className="gap-6">`; khoá cả 4 ô trong lúc lưu |
| Sửa                | `actions.ts`, `page.tsx`, `_components/TopicTable.tsx`                                                              | `createTopicAction(values)`; nút "Thêm chủ đề" cạnh tiêu đề và trong trạng thái trống                            |
| UI chung           | `shared/components/ui/PageContainer.tsx`                                                                            | Thêm `width` `2xl` = `max-w-2xl sm:px-8` (#47 để dành cho PR này)                                                |
| Chuỗi dịch         | `core/i18n/messages/{vi,en,ko}.json`                                                                                | 7 khoá: `new`, 4 nhãn ô, `maxPerSetHint`, `created`                                                              |
| Test               | 3 file mới (trang, `NewTopic`, `TopicForm`); sửa 4 file (`actions`, `TopicTable`, trang danh sách, `PageContainer`) | Xem "Verification"                                                                                               |
| Skill `components` | `SKILL.md`, `references/example-admin-posts.md`                                                                     | Thêm `2xl` vào danh sách `width`; trang form mẫu dùng `2xl`                                                      |
| Tài liệu           | plan này (`docs/plans/feat-quiz-topic-form.md`), `FEAT-01-roadmap.md`, `feat-quiz-topics.md`                        | Roadmap: 5d-1 đã merge (#46), thêm dòng 5d-3, PR 6 cần 5d-3, tổng 24 PR. Plan cũ trỏ sang file này               |

```scope
app/[locale]/admin/topics/**
shared/components/ui/PageContainer.tsx
core/i18n/messages/*.json
tests/app/[locale]/admin/topics/**
tests/shared/components/ui/PageContainer.test.tsx
.claude/skills/components/SKILL.md
.claude/skills/components/references/example-admin-posts.md
docs/plans/FEAT-01-roadmap.md
docs/plans/feat-quiz-topics.md
```

## 5d-3: sửa chủ đề

| Nhóm       | File                                                                               | Việc                                                                                                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mới        | `app/[locale]/admin/topics/[id]/edit/page.tsx`, `_components/EditTopic.tsx`        | Lấy từ patch, đổi sang `PageContainer`                                                                                                                                                                                             |
| Sửa        | `TopicForm.tsx`, `actions.ts`, `TopicTable.tsx`                                    | Form nhận `topic` qua `values` của `useZodForm`; `updateTopicAction(id, values)`; link "Sửa" ở mỗi dòng, kể cả All                                                                                                                 |
| Chuỗi dịch | `core/i18n/messages/{vi,en,ko}.json`                                               | 6 khoá: `edit`, `editAction`, `editLabel`, `maxPerSetHintAll`, `updated`, và `maxPerSetHintEdit` nói thêm rằng các set đã chia giữ nguyên (trang thêm chỉ ghi khoảng số, vì chủ đề mới chưa có set nào được chia; góp ý từ review) |
| Test       | 2 file mới (trang, `EditTopic`); sửa 3 file (`TopicForm`, `actions`, `TopicTable`) | Xem "Verification"                                                                                                                                                                                                                 |
| Tài liệu   | `docs/plans/feat-quiz-topic-edit.md`, `FEAT-01-roadmap.md`                         | File plan ngắn trỏ về đây, có khối `scope` riêng cho branch này; 5d-2 đã merge                                                                                                                                                     |

**Interface của cả hai:** 2 route, 2 Server Action trả `ActionResult`. Không đổi service, schema, env, quyền hay package.

**Dùng lại:** `requireSuperAdmin`, `getCurrentUser`, `toActionFailure`, `topicSchema`, `idSchema`, `useZodForm`, `useUnsavedChanges`, `useErrorMessage`, `useToast`, `parseNumberInput`, `Field`, `Input`, `SubmitButton`, `buttonClasses`.

**Không làm:** trang chủ đề công khai, chia set (PR 8), câu hỏi (PR 6), xoá branch cũ.

## Chỗ dễ sai

- **Không merge branch cũ hay áp cả patch:** chúng có trước `PageContainer`. Chỉ lấy file mới, còn file đã có trên `main` thì sửa tay.
- **Gõ tiếp trong lúc lưu:** các ô là `readOnly` khi `isSubmitting || isNavigating`, giống ô thời gian Test ở 5b.
- **Reset sau khi lưu:** gọi `form.reset()`, không phải `form.reset(values)`, vì form rời trang (quy ước trong skill `components`).
- **Quyền:** trang gọi `requireSuperAdmin()`, service kiểm tra lại ở mỗi lần ghi. Action không dựa vào trang.
- **Build không có DB:** đọc `params` và DB nằm trong `<Suspense>`.
- **Giữa hai PR:** admin thêm và xoá được chủ đề, chưa sửa được. 5d-2 không có link "Sửa", để không dẫn tới trang chưa có.

## Verification (mỗi PR chạy phần của mình)

1. `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, và `pnpm build` với `DATABASE_URL` trỏ tới DB không tồn tại. `.claude/hooks/guard-scope.sh check` không báo file nào.
2. Unit test:
   - 5d-2: thêm gửi đúng dữ liệu rồi về danh sách; thiếu tên thì không gửi; trùng tên báo đúng ô và giữ chữ đã gõ; mất mạng thì báo lỗi; 4 ô bị khoá khi đang lưu và mở lại khi lưu lỗi; `2xl` ra đúng class.
   - 5d-3: form hiện dữ liệu đã lưu và gửi đúng thay đổi; không ghi đè thay đổi được lưu ở nơi khác; id sai hoặc không tồn tại ra 404.
   - Cả hai: action từ chối khách, dữ liệu sai và người không có quyền.
3. Sau 5d-3: 6 file code mới so với patch chỉ khác ở `PageContainer`.
4. App thật, DB local (kiểm tra địa chỉ bằng `prisma migrate status` trước khi ghi):
   - Khách bị đưa về trang đăng nhập; Alice (`USER`) nhận 404 ở trang mới, gọi thẳng action nhận `FORBIDDEN` và DB không đổi.
   - `SUPER_ADMIN`, ở cả ba ngôn ngữ: 5d-2 thử thêm (có sẵn một set random), trùng tên, bấm Huỷ khi đang gõ dở; 5d-3 thử sửa và đổi tên All. Xong thì xoá chủ đề thử và trả lại tên cũ.
   - Màn hình 375px và 1280px: trang form không tràn ngang.
   - Đọc DB bằng `psql` với role `readonly`, vì Postgres MCP đang lỗi trên máy.

## Chạy app thật cho bước 4

- Next chỉ cho một `next dev` mỗi thư mục, và cổng 3000 thường đang có `pnpm dev` của bạn. Chạy server thử từ một bản sao tạm của code, ngoài repo, ở cổng khác, với `DEV_ACTOR_ID` là Alice hoặc tài khoản admin. Biến env truyền trên dòng lệnh, không sao chép file env. Bạn không cần tắt gì.
- **Session Claude Code trong container** đang mở trên cùng thư mục: đừng cho nó sửa file trong lúc tôi làm. Branch đổi thì app ở đó cũng đổi theo.

## Thứ tự làm

1. **5d-2:** tạo branch từ `main` mới nhất → lưu plan này thành `docs/plans/feat-quiz-topic-form.md` → code và test → verify → review ở session Opus mới (tối đa 3 vòng) → commit, push, mở PR `[Feature] Add topics from the admin area` → CI xanh → báo cáo → **bạn review, merge**.
2. **5d-3:** khi bạn báo 5d-2 đã merge, làm lại đúng các bước trên với PR `[Feature] Edit topics in the admin area`.
