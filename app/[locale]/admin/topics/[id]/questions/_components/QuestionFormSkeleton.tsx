import { useTranslations } from 'next-intl';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { OPTION_COUNT } from '@/shared/validators/question';

export function QuestionFormSkeleton() {
  const t = useTranslations('Common');

  return (
    <div role="status" className="flex flex-col gap-4">
      <Skeleton className="h-28 w-full" />
      {Array.from({ length: OPTION_COUNT }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
      <Skeleton className="h-28 w-full" />
      <span className="sr-only">{t('loading')}</span>
    </div>
  );
}
