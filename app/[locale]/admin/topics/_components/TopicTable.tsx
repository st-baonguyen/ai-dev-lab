'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Link } from '@/core/i18n/navigation';
import { Button, buttonClasses } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import type { Topic } from '@/shared/types/topic';
import { otherTopicNames, topicName } from '@/shared/utils/topic-name';
import { deleteTopicAction } from '../actions';

export function TopicTable({ topics }: { topics: readonly Topic[] }) {
  const t = useTranslations('AdminTopics');
  const tToast = useTranslations('Toast');
  const format = useFormatter();
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const toast = useToast();
  const [toDelete, setToDelete] = useState<Topic | null>(null);
  const [pending, startTransition] = useTransition();

  if (topics.length === 0) {
    return (
      <EmptyState
        title={t('emptyTitle')}
        description={t('emptyDescription')}
        action={
          <Link href="/admin/topics/new" className={buttonClasses('primary')}>
            {t('new')}
          </Link>
        }
      />
    );
  }

  function confirmDelete(topic: Topic) {
    startTransition(async () => {
      try {
        const result = await deleteTopicAction(topic.id);
        setToDelete(null);
        if (result.ok)
          toast.success(t('deleted', { name: topicName(topic, locale) }));
        else toast.error(errorMessage(result.error));
      } catch (err) {
        unstable_rethrow(err);
        setToDelete(null);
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
              <th className="py-2 pr-4">{t('columnName')}</th>
              <th className="py-2 pr-4 text-right">{t('columnMaxPerSet')}</th>
              <th className="py-2 pr-4 text-right">{t('columnQuestions')}</th>
              <th className="py-2 text-right">{t('columnActions')}</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((topic) => {
              const name = topicName(topic, locale);
              return (
                <tr
                  key={topic.id}
                  className="border-b border-black/5 dark:border-white/5"
                >
                  <td className="py-3 pr-4">
                    <div className="font-medium break-words">{name}</div>
                    <div className="break-words text-black/60 dark:text-white/60">
                      {otherTopicNames(topic, locale).join(' · ')}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {format.number(topic.maxPerSet)}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {topic.isAll ? (
                      '–'
                    ) : (
                      <Link
                        href={`/admin/topics/${topic.id}/questions`}
                        aria-label={t('questionsLabel', {
                          name,
                          count: topic.questionCount,
                        })}
                        className="inline-flex h-10 items-center px-2 underline"
                      >
                        {format.number(topic.questionCount)}
                      </Link>
                    )}
                  </td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1 whitespace-nowrap">
                      <Link
                        href={`/admin/topics/${topic.id}/edit`}
                        aria-label={t('editLabel', { name })}
                        className={buttonClasses('ghost', 'max-sm:px-2')}
                      >
                        {t('editAction')}
                      </Link>
                      {!topic.isAll && (
                        <Button
                          variant="ghost"
                          aria-label={t('deleteLabel', { name })}
                          className="text-red-600 max-sm:px-2"
                          onClick={() => setToDelete(topic)}
                        >
                          {t('delete')}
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

      {toDelete && (
        <ConfirmDialog
          title={t('deleteTitle')}
          description={t('deleteDescription', {
            name: topicName(toDelete, locale),
          })}
          confirmLabel={t('deleteConfirm')}
          destructive
          pending={pending}
          onConfirm={() => confirmDelete(toDelete)}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
