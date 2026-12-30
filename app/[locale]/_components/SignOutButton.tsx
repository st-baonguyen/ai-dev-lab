'use client';

import { useLocale, useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Button } from '@/shared/components/ui/Button';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import { signOut } from '../login/actions';

export function SignOutButton() {
  const t = useTranslations('UserMenu');
  const tToast = useTranslations('Toast');
  const locale = useLocale();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [pending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      try {
        const result = await signOut(locale);
        if (!result.ok) toast.error(errorMessage(result.error));
      } catch (err) {
        unstable_rethrow(err);
        toast.error(tToast('connectionError'));
      }
    });
  }

  return (
    <Button variant="ghost" pending={pending} onClick={submit}>
      {t('signOut')}
    </Button>
  );
}
