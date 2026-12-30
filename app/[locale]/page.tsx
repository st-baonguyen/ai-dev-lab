import { useTranslations } from 'next-intl';
import { PageContainer } from '@/shared/components/ui/PageContainer';

export default function HomePage() {
  const t = useTranslations('Home');

  return (
    <PageContainer className="gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
      <p className="max-w-prose text-lg text-zinc-600 dark:text-zinc-400">
        {t('intro')}
      </p>
    </PageContainer>
  );
}
