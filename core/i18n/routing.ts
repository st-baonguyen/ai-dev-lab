import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['vi', 'en', 'ko'],
  defaultLocale: 'vi',
  localePrefix: 'always',
  // Remembers the last language used; read by `proxy.ts` when the URL has none.
  localeCookie: { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365 },
});
