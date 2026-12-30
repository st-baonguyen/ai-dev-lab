'use client';

import { type Locale, useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname } from '@/core/i18n/navigation';
import { routing } from '@/core/i18n/routing';

// Each language is named in itself, so people find theirs whatever the current one is.
const LOCALE_NAMES: Record<Locale, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  ko: '한국어',
};

export function LocaleSwitcher() {
  const t = useTranslations('Header');
  const activeLocale = useLocale();
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const href = query ? `${pathname}?${query}` : pathname;

  return (
    <nav aria-label={t('language')}>
      <ul className="flex gap-1 text-sm">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              href={href}
              locale={locale}
              lang={locale}
              aria-current={locale === activeLocale ? 'true' : undefined}
              className="flex h-9 items-center rounded-md px-2 text-zinc-600 hover:bg-zinc-100 aria-[current=true]:font-semibold aria-[current=true]:text-foreground dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              {LOCALE_NAMES[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
