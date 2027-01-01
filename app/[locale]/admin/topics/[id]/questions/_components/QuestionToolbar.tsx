import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import type { Topic } from '@/shared/types/topic';
import { topicName } from '@/shared/utils/topic-name';
import type { ListQuestionsQuery } from '@/shared/validators/question';

type QuestionToolbarProps = {
  topic: Topic;
  status: ListQuestionsQuery['status'];
};

export function QuestionToolbar({ topic, status }: QuestionToolbarProps) {
  const t = useTranslations('AdminQuestions');
  const locale = useLocale();
  const listHref = `/admin/topics/${topic.id}/questions`;
  const filters = [
    { value: 'active', label: t('statusActive'), href: listHref },
    {
      value: 'retired',
      label: t('statusRetired'),
      href: `${listHref}?status=retired`,
    },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-medium break-words">
          {t('topic', { name: topicName(topic, locale) })}
        </h2>
        <Link href={`${listHref}/new`} className={buttonClasses('primary')}>
          {t('new')}
        </Link>
      </div>
      <nav aria-label={t('filterLabel')}>
        <ul className="flex gap-1 text-sm">
          {filters.map(({ value, label, href }) => (
            <li key={value}>
              <Link
                href={href}
                aria-current={value === status ? 'page' : undefined}
                className={buttonClasses(
                  'ghost',
                  'aria-[current=page]:bg-black/10 dark:aria-[current=page]:bg-white/15',
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
