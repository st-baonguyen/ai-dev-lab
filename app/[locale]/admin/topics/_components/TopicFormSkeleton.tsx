import { useTranslations } from 'next-intl';
import { Skeleton } from '@/shared/components/ui/Skeleton';

export function TopicFormSkeleton() {
  const t = useTranslations('Common');

  return (
    <div role="status" className="flex flex-col gap-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex flex-col gap-1">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <span className="sr-only">{t('loading')}</span>
    </div>
  );
}
