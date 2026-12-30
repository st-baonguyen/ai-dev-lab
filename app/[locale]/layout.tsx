import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { Noto_Sans_KR } from 'next/font/google';
import { QueryProvider } from '@/core/contexts/QueryProvider';
import { ToastProvider } from '@/core/contexts/ToastContext';
import { routing } from '@/core/i18n/routing';
import { AppHeader } from './_components/AppHeader';
import '../globals.css';

// One font for all three languages. `subsets` only picks what is preloaded; the Korean
// glyphs are split into many small files that the browser downloads when a page needs them.
const notoSansKr = Noto_Sans_KR({
  variable: '--font-noto-sans-kr',
  subsets: ['latin', 'vietnamese'],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('App');
  return {
    title: { default: t('name'), template: `%s | ${t('name')}` },
    description: t('description'),
  };
}

export default async function RootLayout({
  children,
}: LayoutProps<'/[locale]'>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${notoSansKr.variable} h-full font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <QueryProvider>
            <ToastProvider>
              <AppHeader />
              <main className="flex flex-1 flex-col">{children}</main>
            </ToastProvider>
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
