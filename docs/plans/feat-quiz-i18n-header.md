# PR 2b: header, nút đổi ngôn ngữ và font (`feat/quiz-i18n-header`)

- **Trạng thái:** đã duyệt 2026-12-26. Tách từ [`feat-quiz-i18n.md`](feat-quiz-i18n.md) (PR 2a), nơi ghi bối cảnh và các quyết định chung. Xếp chồng lên PR 2a, merge sau PR 2a.

## File thay đổi

| File                                                            | Việc                                                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `app/[locale]/_components/AppHeader.tsx`, `LocaleSwitcher.tsx`  | Header (Server Component); nút đổi ngôn ngữ là 3 link (Client Component), đánh dấu ngôn ngữ đang chọn |
| `core/i18n/navigation.ts`, `core/i18n/messages/{vi,en,ko}.json` | `Link`, `usePathname`, … có ngôn ngữ; thêm khoá `Header`                                              |
| `app/[locale]/layout.tsx`, `app/globals.css`                    | Gắn header; Noto Sans KR thay Geist; bỏ `Arial` đang ghi đè font ở `body`                             |
| `public/`, `proxy.test.ts`                                      | Xoá 5 ảnh starter; test báo lỗi nếu `public/` có file chưa nằm trong danh sách của `proxy.ts`         |
| `CLAUDE.md`, `.claude/rules/architecture.md`                    | Ghi chỗ đặt i18n và cách thêm chuỗi dịch                                                              |

**Interface:** không đổi route, schema, env, API hay Server Action.

## Chỗ dễ sai

- `LocaleSwitcher` đọc pathname và query nên phải nằm trong `<Suspense>` có skeleton, vì `cacheComponents` đang bật.
- `next/font` không có subset `korean` để khai báo: chỉ preload `latin` và `vietnamese`, chữ Hàn tải khi cần.

## Verification

- `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` khi không có DB.
- Trình duyệt, cả ba ngôn ngữ: đổi ngôn ngữ giữ nguyên trang và query; mở lại `/` vào đúng ngôn ngữ đã chọn; dấu tiếng Việt và chữ Hàn cùng một font; dùng được bằng bàn phím; xem được ở màn hình hẹp và dark mode.
