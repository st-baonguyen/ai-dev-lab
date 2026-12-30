'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { Button, type ButtonProps } from './Button';

type SubmitButtonProps = Omit<ButtonProps, 'type'> & {
  pendingLabel?: ReactNode;
};

export function SubmitButton({
  pending,
  pendingLabel,
  children,
  ...rest
}: SubmitButtonProps) {
  const status = useFormStatus();
  const isPending = pending ?? status.pending;
  return (
    <Button type="submit" pending={isPending} {...rest}>
      {isPending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
