'use client';

import { useLocale, useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useId, useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Link, useRouter } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import { Field } from '@/shared/components/ui/Field';
import { Input } from '@/shared/components/ui/Input';
import { SubmitButton } from '@/shared/components/ui/SubmitButton';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import { useUnsavedChanges } from '@/shared/hooks/useUnsavedChanges';
import { useZodForm } from '@/shared/hooks/useZodForm';
import type { ActionResult } from '@/shared/types/api';
import type { Topic } from '@/shared/types/topic';
import { parseNumberInput } from '@/shared/utils/number-input';
import { topicName } from '@/shared/utils/topic-name';
import {
  MAX_PER_SET,
  topicSchema,
  type TopicInput,
} from '@/shared/validators/topic';
import { createTopicAction, updateTopicAction } from '../actions';

const NAME_FIELDS = [
  { name: 'nameVi', label: 'fieldNameVi' },
  { name: 'nameEn', label: 'fieldNameEn' },
  { name: 'nameKo', label: 'fieldNameKo' },
] as const;

const EMPTY_TOPIC: TopicInput = {
  nameVi: '',
  nameEn: '',
  nameKo: '',
  maxPerSet: MAX_PER_SET.default,
};

function toInput({ nameVi, nameEn, nameKo, maxPerSet }: Topic): TopicInput {
  return { nameVi, nameEn, nameKo, maxPerSet };
}

function maxPerSetHint(topic?: Topic) {
  if (!topic) return 'maxPerSetHint';
  return topic.isAll ? 'maxPerSetHintAll' : 'maxPerSetHintEdit';
}

export function TopicForm({ topic }: { topic?: Topic }) {
  const t = useTranslations('AdminTopics');
  const tCommon = useTranslations('Common');
  const tToast = useTranslations('Toast');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const form = useZodForm(topicSchema, {
    defaultValues: EMPTY_TOPIC,
    values: topic && toInput(topic),
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  const { confirmLeave } = useUnsavedChanges(isDirty, form.reset);
  const [isNavigating, startNavigation] = useTransition();
  const pending = isSubmitting || isNavigating;

  async function submit(values: TopicInput) {
    let result: ActionResult;
    try {
      result = topic
        ? await updateTopicAction(topic.id, form.getValues())
        : await createTopicAction(form.getValues());
    } catch (err) {
      unstable_rethrow(err);
      toast.error(tToast('connectionError'));
      return;
    }
    if (result.ok) {
      form.reset();
      const name = topicName(values, locale);
      toast.success(topic ? t('updated', { name }) : t('created', { name }));
      startNavigation(() => router.push('/admin/topics'));
    } else {
      form.setServerErrors(result.error.fieldErrors);
      toast.error(errorMessage(result.error));
    }
  }

  const describedBy = (name: string, hasError: boolean, hasHint = false) => {
    if (hasError) return `${id}-${name}-error`;
    return hasHint ? `${id}-${name}-hint` : undefined;
  };

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-4"
    >
      {NAME_FIELDS.map(({ name, label }, index) => (
        <Field
          key={name}
          id={`${id}-${name}`}
          label={t(label)}
          error={errors[name]?.message}
        >
          <Input
            id={`${id}-${name}`}
            autoFocus={index === 0}
            autoComplete="off"
            readOnly={pending}
            aria-invalid={!!errors[name]}
            aria-describedby={describedBy(name, !!errors[name])}
            {...form.register(name)}
          />
        </Field>
      ))}
      <Field
        id={`${id}-maxPerSet`}
        label={t('fieldMaxPerSet')}
        error={errors.maxPerSet?.message}
        hint={t(maxPerSetHint(topic), {
          min: MAX_PER_SET.min,
          max: MAX_PER_SET.max,
        })}
      >
        <Input
          id={`${id}-maxPerSet`}
          inputMode="numeric"
          autoComplete="off"
          readOnly={pending}
          aria-invalid={!!errors.maxPerSet}
          aria-describedby={describedBy('maxPerSet', !!errors.maxPerSet, true)}
          className="w-32"
          {...form.register('maxPerSet', { setValueAs: parseNumberInput })}
        />
      </Field>
      <div className="flex justify-end gap-3">
        <Link
          href="/admin/topics"
          onNavigate={confirmLeave}
          className={buttonClasses('secondary')}
        >
          {tCommon('cancel')}
        </Link>
        <SubmitButton pending={pending} pendingLabel={tCommon('saving')}>
          {tCommon('save')}
        </SubmitButton>
      </div>
    </form>
  );
}
