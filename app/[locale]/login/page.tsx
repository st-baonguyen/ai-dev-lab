import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { LoginForm } from './_components/LoginForm';

type LoginPageProps = PageProps<'/[locale]/login'>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Login');
  return { title: t('title') };
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  const t = useTranslations('Login');

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-black/60 dark:text-white/60">{t('description')}</p>
      </div>
      <Suspense fallback={null}>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <LoginForm />
    </main>
  );
}

async function LoginError({
  searchParams,
}: Pick<LoginPageProps, 'searchParams'>) {
  const { error } = await searchParams;
  if (error === undefined) return null;
  const t = await getTranslations('Login');

  return (
    <p
      role="alert"
      className="rounded-md border border-red-600 px-4 py-3 text-sm text-red-600 dark:text-red-400"
    >
      {error === 'access_denied' ? t('cancelled') : t('failed')}
    </p>
  );
}
