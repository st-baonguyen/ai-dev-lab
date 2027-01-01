import type { ComponentProps } from 'react';

export function Textarea({
  className = '',
  ...rest
}: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={`rounded-md border border-black/20 bg-transparent px-3 py-2 aria-invalid:border-red-600 dark:border-white/20 ${className}`}
      {...rest}
    />
  );
}
