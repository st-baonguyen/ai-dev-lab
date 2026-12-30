'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect } from 'react';

export function useUnsavedChanges(isDirty: boolean, onDiscard: () => void) {
  const t = useTranslations('UnsavedChanges');

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const confirmLeave = useCallback(
    (event: { preventDefault: () => void }) => {
      if (!isDirty) return;
      if (window.confirm(t('confirm'))) onDiscard();
      else event.preventDefault();
    },
    [isDirty, onDiscard, t],
  );

  return { confirmLeave };
}
