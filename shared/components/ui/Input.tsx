import type { ComponentProps } from 'react';

export function Input({ className = '', ...rest }: ComponentProps<'input'>) {
  return (
    <input
      className={`h-10 rounded-md border border-black/20 bg-transparent px-3 aria-invalid:border-red-600 dark:border-white/20 ${className}`}
      {...rest}
    />
  );
}
