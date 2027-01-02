'use client';

import { useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Link } from '@/core/i18n/navigation';
import { Button, buttonClasses } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import type { Question } from '@/shared/types/question';
import type { ListQuestionsQuery } from '@/shared/validators/question';
import { retireQuestionAction } from '../actions';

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
  const tToast = useTranslations('Toast');
  const errorMessage = useErrorMessage();
  const toast = useToast();
  const [toRetire, setToRetire] = useState<Question | null>(null);
  const [pending, startTransition] = useTransition();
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

  function confirmRetire(question: Question) {
    startTransition(async () => {
      try {
        const result = await retireQuestionAction(question.id);
        setToRetire(null);
        if (result.ok) toast.success(t('retired'));
        else toast.error(errorMessage(result.error));
      } catch (err) {
        unstable_rethrow(err);
        setToRetire(null);
        toast.error(tToast('connectionError'));
      }
    });
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 dark:border-white/10">
              <th className="py-2 pr-4">{t('columnText')}</th>
              {/* A set width, or one long question squeezes the answers to a letter per line. */}
              <th className="w-1/4 py-2 pr-4">{t('columnCorrect')}</th>
              {/* On a small screen the filter above already says it for every row. */}
              <th className="py-2 pr-4 whitespace-nowrap max-sm:hidden">
                {t('columnStatus')}
              </th>
              <th className="py-2 text-right whitespace-nowrap">
                {t('columnActions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {questions.map((question) => {
              const { id, text, options, isRetired } = question;
              return (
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
                  <td className="py-3 pr-4 whitespace-nowrap max-sm:hidden">
                    {isRetired ? t('statusRetired') : t('statusActive')}
                  </td>
                  <td className="py-0.5">
                    <div className="flex justify-end gap-1 whitespace-nowrap max-sm:flex-col max-sm:items-end">
                      <Link
                        href={`${listHref}/${id}/edit`}
                        aria-label={t('editLabel', { text })}
                        className={buttonClasses('ghost', 'max-sm:px-2')}
                      >
                        {t('editAction')}
                      </Link>
                      {!isRetired && (
                        <Button
                          variant="ghost"
                          aria-label={t('retireLabel', { text })}
                          className="text-red-600 max-sm:px-2"
                          onClick={() => setToRetire(question)}
                        >
                          {t('retire')}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {toRetire && (
        <ConfirmDialog
          title={t('retireTitle')}
          description={
            <>
              <p className="line-clamp-3 font-medium wrap-anywhere">
                {toRetire.text}
              </p>
              <p className="mt-2">{t('retireDescription')}</p>
            </>
          }
          confirmLabel={t('retireConfirm')}
          destructive
          pending={pending}
          onConfirm={() => confirmRetire(toRetire)}
          onCancel={() => setToRetire(null)}
        />
      )}
    </>
  );
}
