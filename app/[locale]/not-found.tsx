import { useTranslations } from 'next-intl';
import { Link } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import { PageContainer } from '@/shared/components/ui/PageContainer';

export default function NotFoundPage() {
  const t = useTranslations('NotFound');

  return (
    <PageContainer
      width="md"
      className="items-center justify-center gap-4 text-center"
    >
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <p className="text-black/60 dark:text-white/60">{t('description')}</p>
      <Link href="/" className={buttonClasses('primary')}>
        {t('home')}
      </Link>
    </PageContainer>
  );
}
