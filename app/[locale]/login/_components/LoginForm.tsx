'use client';

import { useLocale, useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { type FormEvent, useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { SubmitButton } from '@/shared/components/ui/SubmitButton';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import { signIn } from '../actions';

export function LoginForm() {
  const t = useTranslations('Login');
  const tToast = useTranslations('Toast');
  const locale = useLocale();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await signIn(locale);
        if (!result.ok) toast.error(errorMessage(result.error));
      } catch (err) {
        unstable_rethrow(err);
        toast.error(tToast('connectionError'));
      }
    });
  }

  return (
    <form onSubmit={submit}>
      <SubmitButton pending={pending} className="w-full">
        {t('google')}
      </SubmitButton>
    </form>
  );
}
