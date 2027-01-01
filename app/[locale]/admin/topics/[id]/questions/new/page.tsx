import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { NewQuestion } from '../_components/NewQuestion';
import { QuestionFormSkeleton } from '../_components/QuestionFormSkeleton';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminQuestions');
  return { title: t('new') };
}

export default function NewQuestionPage({
  params,
}: PageProps<'/[locale]/admin/topics/[id]/questions/new'>) {
  const t = useTranslations('AdminQuestions');

  return (
    <PageContainer width="2xl" className="gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t('new')}</h1>
      <Suspense fallback={<QuestionFormSkeleton />}>
        <NewQuestion params={params} />
      </Suspense>
    </PageContainer>
  );
}
