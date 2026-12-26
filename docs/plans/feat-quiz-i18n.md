# PR 2: ba ngôn ngữ giao diện (`feat/quiz-i18n`)

- **Trạng thái:** đã duyệt 2026-12-25. Roadmap: `docs/plans/FEAT-01-roadmap.md` (PR 2). Spec: `docs/features/FEAT-01-quiz.md`, tính năng 2.

## Context

App vẫn là trang starter tiếng Anh. Mọi màn hình từ PR 3 trở đi cần URL có mã ngôn ngữ, chuỗi dịch và header chung, nên phần này làm trước. Xong PR này: `/vi`, `/en`, `/ko` chạy được, có header và nút đổi ngôn ngữ, font hiện đúng chữ Việt và chữ Hàn.

## Đã chốt

- `/` vào `/vi` ở lần đầu, bất kể ngôn ngữ trình duyệt. Ai đã đổi ngôn ngữ thì lần sau vào lại ngôn ngữ đó (cookie 1 năm).
- URL luôn có mã ngôn ngữ. Đổi ngôn ngữ thì giữ nguyên trang và query đang xem.
- Tôi tự chọn, bạn sửa nếu cần: tên app là "Quiz tiếng Hàn" / "Korean Quiz" / "한국어 퀴즈"; trang chủ tạm chỉ có tiêu đề và một câu giới thiệu.

## File thay đổi

| File                                                             | Việc                                                                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`          | Thêm `next-intl` 4.17.3 (đủ 7 ngày); đưa `@swc/core`, `@parcel/watcher` vào `ignoredBuiltDependencies`      |
| `core/i18n/routing.ts`, `navigation.ts`                          | Khai báo 3 ngôn ngữ, mặc định `vi`, cookie; `Link`, `usePathname`, … có ngôn ngữ                            |
| `core/i18n/request.ts`                                           | Đọc ngôn ngữ từ `next/root-params`, nạp chuỗi dịch; mã lạ thì `notFound()`                                  |
| `core/i18n/messages/{vi,en,ko}.json`, `core/i18n/next-intl.d.ts` | Chuỗi dịch; gõ sai khoá thì `typecheck` báo lỗi                                                             |
| `core/i18n/messages.test.ts`                                     | Ba file phải cùng bộ khoá, cùng biến, không có chuỗi rỗng                                                   |
| `proxy.ts` (mới)                                                 | Chuyển hướng theo ngôn ngữ; bỏ qua `api`, `_next` và file tĩnh                                              |
| `next.config.ts`                                                 | Bọc bằng plugin `next-intl`, trỏ tới `core/i18n/request.ts`                                                 |
| `app/layout.tsx`, `app/page.tsx` → `app/[locale]/`               | Root layout có `lang` đúng, `generateStaticParams`, metadata đã dịch, provider, header; bỏ nội dung starter |
| `app/[locale]/_components/AppHeader.tsx`, `LocaleSwitcher.tsx`   | Header (Server Component); nút đổi ngôn ngữ là 3 link (Client Component), đánh dấu ngôn ngữ đang chọn       |
| `app/globals.css`                                                | Dùng font mới; bỏ `Arial` đang ghi đè font ở `body`                                                         |
| `public/*.svg`                                                   | Xoá 5 ảnh starter không còn dùng                                                                            |
| `CLAUDE.md`, `.claude/rules/architecture.md`                     | Ghi chỗ đặt i18n (`core/i18n/`) và cách thêm chuỗi dịch. Sửa `.claude/**` sẽ hỏi bạn trước                  |

**Interface:** route `/` thành `/[locale]`; thêm `proxy.ts`. Không đổi schema, env, API, Server Action.

## Chỗ dễ sai

- **Vị trí code:** `next-intl` mặc định dùng thư mục `i18n/` ở gốc, nhưng `architecture.md` cấm thêm thư mục code ở gốc, nên đặt trong `core/i18n/`.
- **Bỏ qua ngôn ngữ trình duyệt mà vẫn nhớ cookie:** tắt `localeDetection` thì cookie cũng bị bỏ. Vì vậy giữ nó bật, và `proxy.ts` đặt `Accept-Language` thành `vi` trước khi gọi `next-intl`.
- **`cacheComponents`:** `LocaleSwitcher` đọc pathname và query nên phải nằm trong `<Suspense>` có skeleton, nếu không các route động ở PR sau sẽ lỗi build. Dùng `next/root-params` nên không cần `setRequestLocale`.
- **Font:** `Noto Sans KR` có đủ chữ Latin, Việt và Hàn, thay cho Geist. `next/font` không có subset `korean` để khai báo; chỉ preload `latin` và `vietnamese`, chữ Hàn tải theo từng phần khi cần.
- **Mã ngôn ngữ lạ:** `/fr` thành `/vi/fr` rồi 404. Đường dẫn có dấu chấm (`/abc.png`) không qua proxy, phải kiểm tra là 404 chứ không phải 500.

**Không làm ở PR này:** trang 404 và trang lỗi đã dịch, UI primitive, toast (PR 3); đăng nhập trên header (PR 4).

## Các bước

1. `git switch -c feat/quiz-i18n` từ `main`, lưu plan này vào `docs/plans/feat-quiz-i18n.md`.
2. Cài `next-intl`, viết `core/i18n/`, `proxy.ts`, cấu hình và test.
3. Chuyển route vào `app/[locale]/`, làm header, nút đổi ngôn ngữ và font.
4. Cập nhật tài liệu, chạy phần kiểm tra. Không commit, không push.

`docs/ai-levels/PLAN.md` đang có sửa đổi chưa commit của bạn. Tôi không đụng tới; file này sẽ đi theo sang branch mới, nên đừng gộp vào PR này.

## Bổ sung sau code review (đã duyệt 2026-12-25)

**Vấn đề:** URL lạ không qua proxy sẽ vào `app/[locale]` như một mã ngôn ngữ. Next lưu trang 404 của từng URL xuống đĩa, hạn cache 1 năm, nên bot có thể làm đầy đĩa. Đã thử trên bản build: `/zz1.php`, `/apizz2` và `/_nextzz3` đều bị lưu (matcher hiện bỏ qua cả đường dẫn chỉ _bắt đầu_ bằng `api` hoặc `_next`).

| File                  | Việc                                                                                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `proxy.ts`            | Matcher chỉ bỏ qua `api/` và `_next/`. Đường dẫn có dấu chấm: cho qua nếu là file có trong danh sách (hiện chỉ có `/favicon.ico`) hoặc nằm dưới `/vi`, `/en`, `/ko`; còn lại trả 404 với `Cache-Control: no-store` |
| `proxy.test.ts` (mới) | Kiểm tra các trường hợp trên; báo lỗi nếu `public/` có file chưa nằm trong danh sách                                                                                                                               |

**Đánh đổi:** thêm file vào `public/` hoặc file metadata (`robots.txt`, `sitemap.xml`) thì phải thêm vào danh sách trong `proxy.ts`.

**Kiểm tra:** build lại, gọi mỗi URL lạ hai lần: không có file mới trong `.next/server/route-cache`, `/favicon.ico` và ba trang ngôn ngữ vẫn trả 200.

## Tách thành 2 PR (đã duyệt 2026-12-26)

Một PR gồm khoảng 30 file là quá nhiều để review. Nội dung giữ nguyên, chỉ chia lại; PR 2b xếp chồng lên PR 2a.

**PR 2a, `feat/quiz-i18n` (khoảng 20 file): URL và chuỗi dịch.** `/vi`, `/en`, `/ko` chạy được, chưa có header.

- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `next.config.ts`, `vitest.config.mts`
- `core/i18n/`: `routing.ts`, `request.ts`, `next-intl.d.ts`, ba file chuỗi dịch (chưa có khoá `Header`), `messages.test.ts`, `request.test.ts` (mới: `locale` truyền vào, `locale` từ URL, mã lạ thì 404)
- `proxy.ts`, `proxy.test.ts` (chưa có test đối chiếu `public/`, vì ảnh starter còn ở đó)
- `app/layout.tsx`, `app/page.tsx` → `app/[locale]/` (giữ font Geist)
- Plan này và `FEAT-01-roadmap.md` (tách dòng PR 2 thành 2a, 2b)

**PR 2b, `feat/quiz-i18n-header` (khoảng 18 file): giao diện và dọn starter.**

- `AppHeader.tsx`, `LocaleSwitcher.tsx`, `core/i18n/navigation.ts`, khoá `Header` trong ba file chuỗi dịch
- Font Noto Sans KR: `app/[locale]/layout.tsx`, `app/globals.css`
- Xoá 5 ảnh starter, thêm `public/.gitkeep` và test đối chiếu `public/`
- `CLAUDE.md`, `.claude/rules/architecture.md`
- Plan riêng `docs/plans/feat-quiz-i18n-header.md`

Mỗi PR phải tự qua format, lint, typecheck, test và build. `docs/ai-levels/PLAN.md` không nằm trong PR nào.

## Verification

- `pnpm format:check`, `pnpm lint --max-warnings 0`, `pnpm typecheck`, `pnpm test`, `pnpm build` với `DATABASE_URL` trỏ tới địa chỉ không có DB.
- `curl` trên bản build:
  - `/` với `Accept-Language: en` → `/vi`; thêm cookie `NEXT_LOCALE=ko` → `/ko`.
  - `/vi`, `/en`, `/ko` trả 200, đúng `<html lang>` và `<title>`.
  - `/fr`, `/vi/khong-co`, `/abc.png` kết thúc ở 404.
- Trình duyệt, cả ba ngôn ngữ: đổi ngôn ngữ giữ nguyên query, mở lại `/` vào đúng ngôn ngữ đã chọn, dấu tiếng Việt và chữ Hàn cùng một font, dùng được bằng bàn phím, xem được ở màn hình hẹp và dark mode. Nếu container không có trình duyệt, tôi báo lại để bạn kiểm tra ở `http://localhost:3000`.
