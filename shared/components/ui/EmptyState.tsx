import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
};

export function EmptyState({
  title,
  description,
  action,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-black/15 px-6 py-12 text-center dark:border-white/15">
      <div className="text-black/40 dark:text-white/40" aria-hidden="true">
        {icon ?? (
          <svg
            className="size-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              d="M3 13h4l2 3h6l2-3h4M5 5h14l2 8v6H3v-6l2-8Z"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="max-w-sm text-sm text-black/60 dark:text-white/60">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
