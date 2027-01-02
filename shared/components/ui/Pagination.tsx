import { useTranslations } from 'next-intl';
import { Link } from '@/core/i18n/navigation';
import { buttonClasses } from './Button';

type PaginationProps = {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
};

export function Pagination({ page, totalPages, hrefFor }: PaginationProps) {
  const t = useTranslations('Pagination');
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label={t('label')}
      className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm"
    >
      {page > 1 && (
        <Link
          href={hrefFor(page - 1)}
          className={buttonClasses(
            'secondary',
            'justify-self-start whitespace-nowrap max-sm:px-2',
          )}
        >
          {t('previous')}
        </Link>
      )}
      <span className="col-start-2 text-center tabular-nums">
        {t('position', { page, totalPages })}
      </span>
      {page < totalPages && (
        <Link
          href={hrefFor(page + 1)}
          className={buttonClasses(
            'secondary',
            'justify-self-end whitespace-nowrap max-sm:px-2',
          )}
        >
          {t('next')}
        </Link>
      )}
    </nav>
  );
}
