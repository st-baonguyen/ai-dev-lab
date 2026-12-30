import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { TableSkeleton } from '@/shared/components/ui/Skeleton';
import { TopicList } from './_components/TopicList';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminTopics');
  return { title: t('title') };
}

export default function AdminTopicsPage() {
  const t = useTranslations('AdminTopics');

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
      <Suspense fallback={<TableSkeleton rows={3} columns={4} />}>
        <TopicList />
      </Suspense>
    </main>
  );
}
