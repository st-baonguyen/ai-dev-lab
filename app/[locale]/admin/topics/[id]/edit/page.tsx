import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { EditTopic } from '../../_components/EditTopic';
import { TopicFormSkeleton } from '../../_components/TopicFormSkeleton';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminTopics');
  return { title: t('edit') };
}

export default function EditTopicPage({
  params,
}: PageProps<'/[locale]/admin/topics/[id]/edit'>) {
  const t = useTranslations('AdminTopics');

  return (
    <PageContainer width="2xl" className="gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t('edit')}</h1>
      <Suspense fallback={<TopicFormSkeleton />}>
        <EditTopic params={params} />
      </Suspense>
    </PageContainer>
  );
}
