import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Link } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { TableSkeleton } from '@/shared/components/ui/Skeleton';
import { TopicList } from './_components/TopicList';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminTopics');
  return { title: t('title') };
}

export default function AdminTopicsPage() {
  const t = useTranslations('AdminTopics');

  return (
    <PageContainer className="gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
        <Link href="/admin/topics/new" className={buttonClasses('primary')}>
          {t('new')}
        </Link>
      </div>
      <Suspense fallback={<TableSkeleton rows={3} columns={4} />}>
        <TopicList />
      </Suspense>
    </PageContainer>
  );
}
