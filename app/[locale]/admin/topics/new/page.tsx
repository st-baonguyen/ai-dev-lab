import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { NewTopic } from '../_components/NewTopic';
import { TopicFormSkeleton } from '../_components/TopicFormSkeleton';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminTopics');
  return { title: t('new') };
}

export default function NewTopicPage() {
  const t = useTranslations('AdminTopics');

  return (
    <PageContainer width="2xl" className="gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t('new')}</h1>
      <Suspense fallback={<TopicFormSkeleton />}>
        <NewTopic />
      </Suspense>
    </PageContainer>
  );
}
