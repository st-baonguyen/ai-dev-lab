import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { EditQuestion } from '../../_components/EditQuestion';
import { QuestionFormSkeleton } from '../../_components/QuestionFormSkeleton';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminQuestions');
  return { title: t('edit') };
}

export default function EditQuestionPage({
  params,
}: PageProps<'/[locale]/admin/topics/[id]/questions/[questionId]/edit'>) {
  const t = useTranslations('AdminQuestions');

  return (
    <PageContainer width="2xl" className="gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t('edit')}</h1>
      <Suspense fallback={<QuestionFormSkeleton />}>
        <EditQuestion params={params} />
      </Suspense>
    </PageContainer>
  );
}
