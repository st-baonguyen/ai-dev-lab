import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import {
  AdminOverview,
  AdminOverviewSkeleton,
} from './_components/AdminOverview';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Admin');
  return { title: t('title') };
}

export default function AdminPage() {
  return (
    <PageContainer className="gap-4">
      <Suspense fallback={<AdminOverviewSkeleton />}>
        <AdminOverview />
      </Suspense>
    </PageContainer>
  );
}
