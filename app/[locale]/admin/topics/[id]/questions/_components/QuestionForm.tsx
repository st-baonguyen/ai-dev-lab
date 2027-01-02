'use client';

import { useLocale, useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useId, useTransition } from 'react';
import { useController } from 'react-hook-form';
import { useToast } from '@/core/contexts/ToastContext';
import { Link, useRouter } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import { Field } from '@/shared/components/ui/Field';
import { Input } from '@/shared/components/ui/Input';
import { SubmitButton } from '@/shared/components/ui/SubmitButton';
import { Textarea } from '@/shared/components/ui/Textarea';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import { useUnsavedChanges } from '@/shared/hooks/useUnsavedChanges';
import { useZodForm } from '@/shared/hooks/useZodForm';
import type { ActionResult } from '@/shared/types/api';
import type { Question, QuestionDetail } from '@/shared/types/question';
import type { Topic } from '@/shared/types/topic';
import { topicName } from '@/shared/utils/topic-name';
import {
  OPTION_COUNT,
  questionSchema,
  type QuestionInput,
} from '@/shared/validators/question';
import { createQuestionAction, updateQuestionAction } from '../actions';

const OPTION_INDEXES = Array.from({ length: OPTION_COUNT }, (_, i) => i);

const EMPTY_QUESTION = {
  text: '',
  options: OPTION_INDEXES.map(() => ({ text: '' })),
  correctOption: undefined,
  explanation: '',
};

function toInput({ text, options, explanation }: Question): QuestionInput {
  return {
    text,
    options: options.map((option) => ({ text: option.text })),
    correctOption: options.findIndex(({ isCorrect }) => isCorrect),
    explanation,
  };
}

const optionName = (index: number) => `options.${index}.text` as const;

type QuestionFormProps = { topic: Topic; question?: QuestionDetail };

export function QuestionForm({ topic, question }: QuestionFormProps) {
  const t = useTranslations('AdminQuestions');
  const tCommon = useTranslations('Common');
  const tToast = useTranslations('Toast');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const listHref = `/admin/topics/${topic.id}/questions${question?.isRetired ? '?status=retired' : ''}`;
  const answersLocked = question?.hasAttempts ?? false;
  const form = useZodForm(questionSchema, {
    defaultValues: EMPTY_QUESTION,
    values: question && toInput(question),
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  const { confirmLeave } = useUnsavedChanges(isDirty, form.reset);
  // Registered first, because a failed save focuses the first invalid field in this order.
  const textField = form.register('text');
  // Not `register`: React Hook Form would read the value of a radio button as text.
  const { field: correctOption } = useController({
    control: form.control,
    name: 'correctOption',
  });
  const [isNavigating, startNavigation] = useTransition();
  const pending = isSubmitting || isNavigating;

  async function submit() {
    let result: ActionResult;
    try {
      result = question
        ? await updateQuestionAction(question.id, form.getValues())
        : await createQuestionAction(topic.id, form.getValues());
    } catch (err) {
      unstable_rethrow(err);
      toast.error(tToast('connectionError'));
      return;
    }
    if (result.ok) {
      form.reset();
      toast.success(t(question ? 'updated' : 'created'));
      startNavigation(() => router.push(listHref));
    } else {
      form.setServerErrors(result.error.fieldErrors);
      toast.error(errorMessage(result.error));
    }
  }

  // A repeated option shows its error at one of the two fields, and the other one may be the one
  // that gets corrected.
  function recheckOtherOptions(changed: number) {
    const touched = OPTION_INDEXES.filter((index) => index !== changed)
      .map(optionName)
      .filter((name) => form.getFieldState(name).isTouched);
    if (touched.length > 0) void form.trigger(touched);
  }

  function answersNote() {
    if (errors.correctOption) return t('correctRequired');
    return answersLocked ? t('answersLocked') : t('optionsHint');
  }

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-6"
    >
      <p className="break-words text-black/60 dark:text-white/60">
        {t('topic', { name: topicName(topic, locale) })}
      </p>
      <Field
        id={`${id}-text`}
        label={t('fieldText')}
        error={errors.text?.message}
      >
        <Textarea
          id={`${id}-text`}
          rows={3}
          autoFocus
          readOnly={pending}
          aria-invalid={!!errors.text}
          aria-describedby={errors.text && `${id}-text-error`}
          {...textField}
        />
      </Field>
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">{t('optionsLegend')}</legend>
        <p
          id={`${id}-correctOption-note`}
          className={`text-sm ${errors.correctOption ? 'text-red-600' : 'text-black/60 dark:text-white/60'}`}
        >
          {answersNote()}
        </p>
        {OPTION_INDEXES.map((index) => {
          const fieldId = `${id}-option-${index}`;
          const number = index + 1;
          const error = errors.options?.[index]?.text?.message;
          return (
            <div key={index} className="flex items-start gap-3">
              <input
                type="radio"
                name={`${id}-correctOption`}
                ref={index === 0 ? correctOption.ref : undefined}
                checked={correctOption.value === index}
                onChange={() => correctOption.onChange(index)}
                disabled={pending || answersLocked}
                aria-label={t('markCorrect', { number })}
                aria-describedby={`${id}-correctOption-note`}
                className="mt-9 size-4 shrink-0 scheme-light-dark"
              />
              <div className="min-w-0 flex-1">
                <Field
                  id={fieldId}
                  label={t('fieldOption', { number })}
                  error={error}
                >
                  <Input
                    id={fieldId}
                    autoComplete="off"
                    readOnly={pending || answersLocked}
                    aria-invalid={!!error}
                    aria-describedby={error && `${fieldId}-error`}
                    className={
                      answersLocked
                        ? 'border-dashed text-black/60 dark:text-white/60'
                        : ''
                    }
                    {...form.register(optionName(index), {
                      onChange: () => recheckOtherOptions(index),
                    })}
                  />
                </Field>
              </div>
            </div>
          );
        })}
      </fieldset>
      <Field
        id={`${id}-explanation`}
        label={t('fieldExplanation')}
        error={errors.explanation?.message}
        hint={t('explanationHint')}
      >
        <Textarea
          id={`${id}-explanation`}
          rows={4}
          readOnly={pending}
          aria-invalid={!!errors.explanation}
          aria-describedby={`${id}-explanation-${errors.explanation ? 'error' : 'hint'}`}
          {...form.register('explanation')}
        />
      </Field>
      <div className="flex justify-end gap-3">
        <Link
          href={listHref}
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
