import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-foreground text-background hover:opacity-90 focus-visible:outline-foreground',
  secondary:
    'border border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10 focus-visible:outline-foreground',
  destructive:
    'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
  ghost:
    'hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-foreground',
};

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  className = '',
): string {
  return [
    'inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
    VARIANTS[variant],
    className,
  ].join(' ');
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`size-4 animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className="opacity-25"
      />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  pending?: boolean;
};

export function Button({
  variant = 'primary',
  pending = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClasses(variant, className)}
      {...rest}
    >
      {pending && <Spinner />}
      {children}
    </button>
  );
}
