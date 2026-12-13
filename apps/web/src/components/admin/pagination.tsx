import Link from 'next/link';
import { buttonVariants } from '@/components/ui';

/** Previous/next paging for a list; renders nothing for a single page. */
export function Pagination({
  page,
  pages,
  label,
  previous,
  next,
  hrefForPage,
}: {
  page: number;
  pages: number;
  /** Already-formatted "Page X of Y" text, used for the nav label too. */
  label: string;
  previous: string;
  next: string;
  hrefForPage: (page: number) => string;
}) {
  if (pages <= 1) {
    return null;
  }

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link
          href={hrefForPage(page - 1)}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          {previous}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-ink-muted">{label}</span>
      {page < pages ? (
        <Link
          href={hrefForPage(page + 1)}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          {next}
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
