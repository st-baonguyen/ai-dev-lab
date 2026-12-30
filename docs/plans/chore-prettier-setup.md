# Chỉnh Prettier theo docs chính thức (`chore/prettier-setup`)

- **Trạng thái:** đã duyệt.

## Context

Config Prettier của repo đúng, nhưng lệch docs ở hai điểm: pre-commit chạy ESLint sau Prettier, và version chưa ghim chính xác. Thêm plugin sắp xếp class Tailwind ngay bây giờ, khi repo còn ít file.

## File thay đổi

| File                             | Việc                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `lefthook.yml`                   | Đổi thứ tự pre-commit: `eslint --fix` trước, `prettier --write` sau. Lệnh của từng job giữ nguyên       |
| `package.json`, `pnpm-lock.yaml` | `prettier` ghim `3.10.3` (bỏ `^`, vẫn là bản đang cài); thêm `prettier-plugin-tailwindcss` ghim `0.8.1` |
| `.prettierrc.json`               | Thêm `plugins` và `tailwindStylesheet: "./app/globals.css"` (bắt buộc với Tailwind v4)                  |
| Các file `.tsx` có `className`   | Kết quả của `pnpm format`: chỉ đổi thứ tự class, không sửa tay. Thực tế: 0 file, class đã đúng thứ tự   |
| `CLAUDE.md`                      | Dòng mô tả Git hooks: đúng thứ tự mới, và Prettier sắp xếp class Tailwind                               |

**Interface:** không đổi route, schema, env hay hành vi của app. Thêm một dev dependency.

**Không làm:** đổi style (`singleQuote`, `semi`, `printWidth`), thêm `eslint-config-prettier` (ESLint chưa bật rule format nào), sửa evidence và plan cũ.

## Verification

1. `pnpm install --frozen-lockfile` pass.
2. `pnpm format:check` pass; chạy `pnpm format` lần nữa không đổi thêm file nào.
3. Plugin thật sự chạy: `echo '<div className="text-white p-4 flex bg-background" />' | pnpm exec prettier --stdin-filepath app/x.tsx` in ra class đã sắp lại. Nếu `pnpm format` đổi file `.tsx` nào thì chỉ đổi thứ tự class.
4. Pre-commit chạy theo thứ tự eslint, prettier, gitleaks; một file `.tsx` có class sai thứ tự được sắp lại.
5. `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build` pass.
