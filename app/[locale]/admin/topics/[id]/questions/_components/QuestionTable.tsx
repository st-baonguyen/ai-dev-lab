import { useTranslations } from 'next-intl';
import { Link } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import type { Question } from '@/shared/types/question';
import type { ListQuestionsQuery } from '@/shared/validators/question';

type QuestionTableProps = {
  questions: readonly Question[];
  topicId: string;
  status: ListQuestionsQuery['status'];
};

export function QuestionTable({
  questions,
  topicId,
  status,
}: QuestionTableProps) {
  const t = useTranslations('AdminQuestions');
  const listHref = `/admin/topics/${topicId}/questions`;

  if (questions.length === 0) {
    return status === 'retired' ? (
      <EmptyState
        title={t('emptyRetiredTitle')}
        description={t('emptyRetiredDescription')}
        action={
          <Link href={listHref} className={buttonClasses('secondary')}>
            {t('showActive')}
          </Link>
        }
      />
    ) : (
      <EmptyState
        title={t('emptyActiveTitle')}
        description={t('emptyActiveDescription')}
        action={
          <Link href={`${listHref}/new`} className={buttonClasses('primary')}>
            {t('new')}
          </Link>
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-black/10 dark:border-white/10">
            <th className="py-2 pr-4">{t('columnText')}</th>
            <th className="py-2 pr-4">{t('columnCorrect')}</th>
            <th className="py-2 whitespace-nowrap">{t('columnStatus')}</th>
          </tr>
        </thead>
        <tbody>
          {questions.map(({ id, text, options, isRetired }) => (
            <tr
              key={id}
              className="border-b border-black/5 align-top dark:border-white/5"
            >
              <td className="py-3 pr-4 font-medium wrap-anywhere whitespace-pre-line">
                {text}
              </td>
              <td className="py-3 pr-4 wrap-anywhere">
                {options.find(({ isCorrect }) => isCorrect)?.text}
              </td>
              <td className="py-3 whitespace-nowrap">
                {isRetired ? t('statusRetired') : t('statusActive')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
