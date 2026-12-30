import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { requireSuperAdmin } from '@/core/auth';
import { Link } from '@/core/i18n/navigation';
import { getTestTimeLimit } from '@/core/services/settings.service';
import { buttonClasses } from '@/shared/components/ui/Button';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { TestTimeLimitForm } from './TestTimeLimitForm';

export async function AdminOverview() {
  await requireSuperAdmin();
  const t = await getTranslations('Admin');
  const testTimeLimitMinutes = await getTestTimeLimit();

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
      <p className="max-w-prose text-lg text-zinc-600 dark:text-zinc-400">
        {t('description')}
      </p>
      <div>
        <Link href="/admin/topics" className={buttonClasses('secondary')}>
          {t('topics')}
        </Link>
      </div>
      <section className="mt-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <TestTimeLimitForm testTimeLimitMinutes={testTimeLimitMinutes} />
      </section>
    </>
  );
}

export function AdminOverviewSkeleton() {
  const t = useTranslations('Common');

  return (
    <div role="status" className="flex flex-col gap-4">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-7 w-full max-w-prose" />
      <Skeleton className="h-10 w-28" />
      <Skeleton className="mt-10 h-10 w-32" />
      <span className="sr-only">{t('loading')}</span>
    </div>
  );
}
