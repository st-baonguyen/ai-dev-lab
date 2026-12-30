'use client';

import { useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useId } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Field } from '@/shared/components/ui/Field';
import { Input } from '@/shared/components/ui/Input';
import { SubmitButton } from '@/shared/components/ui/SubmitButton';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import { useUnsavedChanges } from '@/shared/hooks/useUnsavedChanges';
import { useZodForm } from '@/shared/hooks/useZodForm';
import type { ActionResult } from '@/shared/types/api';
import { parseNumberInput } from '@/shared/utils/number-input';
import {
  TEST_TIME_LIMIT_MINUTES,
  testTimeLimitSchema,
  type TestTimeLimitInput,
} from '@/shared/validators/settings';
import { updateTestTimeLimitAction } from '../actions';

export function TestTimeLimitForm({
  testTimeLimitMinutes,
}: TestTimeLimitInput) {
  const t = useTranslations('Admin');
  const tCommon = useTranslations('Common');
  const tToast = useTranslations('Toast');
  const errorMessage = useErrorMessage();
  const toast = useToast();
  const id = useId();
  const form = useZodForm(testTimeLimitSchema, {
    defaultValues: { testTimeLimitMinutes },
    values: { testTimeLimitMinutes },
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty, form.reset);
  const error = errors.testTimeLimitMinutes?.message;

  async function submit(values: TestTimeLimitInput) {
    let result: ActionResult;
    try {
      result = await updateTestTimeLimitAction(form.getValues());
    } catch (err) {
      unstable_rethrow(err);
      toast.error(tToast('connectionError'));
      return;
    }
    if (result.ok) {
      form.reset(values);
      toast.success(t('testTimeLimitSaved'));
    } else {
      form.setServerErrors(result.error.fieldErrors);
      toast.error(errorMessage(result.error));
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      noValidate
      className="flex max-w-prose flex-col items-start gap-3"
    >
      <Field
        id={id}
        label={t('testTimeLimit')}
        error={error}
        hint={t('testTimeLimitHint', {
          min: TEST_TIME_LIMIT_MINUTES.min,
          max: TEST_TIME_LIMIT_MINUTES.max,
        })}
      >
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          readOnly={isSubmitting}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          className="w-32"
          {...form.register('testTimeLimitMinutes', {
            setValueAs: parseNumberInput,
          })}
        />
      </Field>
      <SubmitButton pending={isSubmitting} pendingLabel={tCommon('saving')}>
        {tCommon('save')}
      </SubmitButton>
    </form>
  );
}
