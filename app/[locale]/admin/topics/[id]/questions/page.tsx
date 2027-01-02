import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Link } from '@/core/i18n/navigation';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { TableSkeleton } from '@/shared/components/ui/Skeleton';
import { QuestionList } from './_components/QuestionList';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminQuestions');
  return { title: t('title') };
}

export default function AdminQuestionsPage({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/topics/[id]/questions'>) {
  const t = useTranslations('AdminQuestions');

  return (
    <PageContainer className="gap-6">
      <div className="flex flex-col items-start gap-2">
        <Link href="/admin/topics" className="text-sm underline">
          {t('backToTopics')}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
      </div>
      <Suspense fallback={<TableSkeleton rows={5} columns={3} />}>
        <QuestionList params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
