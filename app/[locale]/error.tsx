'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/shared/components/ui/Button';
import { PageContainer } from '@/shared/components/ui/PageContainer';

type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const t = useTranslations('ErrorPage');

  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && 'digest' in error
      ? String(error.digest)
      : undefined;

  return (
    <PageContainer
      width="md"
      className="items-center justify-center gap-4 text-center"
    >
      <div role="alert" className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-black/60 dark:text-white/60">{t('description')}</p>
        {digest && (
          <p className="text-sm text-black/60 dark:text-white/60">
            {t.rich('code', {
              digest,
              code: (chunks) => <code>{chunks}</code>,
            })}
          </p>
        )}
      </div>
      <Button onClick={() => retry()}>{t('retry')}</Button>
    </PageContainer>
  );
}
