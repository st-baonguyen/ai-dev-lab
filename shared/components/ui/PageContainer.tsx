import type { ReactNode } from 'react';

type PageWidth = 'sm' | 'md' | '2xl' | '4xl';

const WIDTHS: Record<PageWidth, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  '2xl': 'max-w-2xl sm:px-8',
  '4xl': 'max-w-4xl sm:px-8',
};

type PageContainerProps = {
  width?: PageWidth;
  className?: string;
  children: ReactNode;
};

export function PageContainer({
  width = '4xl',
  className = '',
  children,
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto flex w-full flex-1 flex-col px-4 py-12 ${WIDTHS[width]} ${className}`}
    >
      {children}
    </div>
  );
}
