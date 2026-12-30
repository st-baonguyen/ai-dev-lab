# Dùng nháy đơn (`chore/prettier-single-quote`)

- **Trạng thái:** đã duyệt.

## Context

Team chọn nháy đơn cho chuỗi trong code. Đổi khi repo còn ít file. Nhánh này tách từ `chore/prettier-setup` (PR 44): PR vào `main` mở trước, nhưng chỉ merge sau PR 44.

## File thay đổi

| File                          | Việc                                                                                                                          |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `.prettierrc.json`            | Thêm `"singleQuote": true`                                                                                                    |
| Khoảng 146 file trong cả repo | Kết quả của `pnpm format`, không sửa tay: 98 file code, 43 file Markdown (code mẫu trong rules và skills), 4 file YAML, 1 CSS |
| `.git-blame-ignore-revs`      | Mã của commit format, để `git blame` bỏ qua commit đó. Chỉ thêm được sau khi đã có commit format                              |

**Commit:** ba commit theo đúng thứ tự trên. PR phải merge bằng merge commit, không squash, để mã commit format không đổi.

**Interface:** không đổi route, schema, env, package hay hành vi của app.

**Không làm:** đổi `semi`, `printWidth`, `jsxSingleQuote` (thuộc tính JSX vẫn dùng nháy kép).

## Verification

1. `pnpm format:check` pass; chạy `pnpm format` lần nữa không đổi thêm file nào.
2. Format ngược từng file đã đổi về `singleQuote: false` thì ra đúng nội dung cũ, tức là chỉ có dấu nháy thay đổi. File nào không khớp thì xem bằng mắt.
3. `docker compose config` và `lefthook validate` pass.
4. `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build` pass.
