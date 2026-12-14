import { ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { GradesFilters } from '@/components/admin/grades-filters';
import { GradesTable } from '@/components/admin/grades-table';
import { Pagination } from '@/components/admin/pagination';
import { Alert, PageHeader, buttonVariants } from '@/components/ui';
import { totalPages } from '@/lib/pagination';
import { gradesHref, hasGradeFilters, parseGradeFilters } from '@/lib/grades';
import { listGrades } from './data';

export const dynamic = 'force-dynamic';

export default async function GradesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations('admin.grades');
  const locale = await getLocale();
  const filters = parseGradeFilters(await searchParams);
  const data = await listGrades(filters);
  const filtered = hasGradeFilters(filters);
  const pages = data ? totalPages(data.total, data.pageSize) : 1;

  const addAction = (
    <Link href="/subjects/grades/new" className={buttonVariants()}>
      <Plus aria-hidden="true" className="size-4" />
      {t('add')}
    </Link>
  );
  const backAction = (
    <Link href="/subjects" className={buttonVariants({ variant: 'outline' })}>
      <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
      {t('back')}
    </Link>
  );

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          <>
            {backAction}
            {addAction}
          </>
        }
      />

      <GradesFilters
        filters={filters}
        labels={{
          search: t('search'),
          searchPlaceholder: t('searchPlaceholder'),
          status: t('status'),
          statusActive: t('statusActive'),
          statusInactive: t('statusInactive'),
          statusAll: t('statusAll'),
          filter: t('filter'),
          clear: t('clear'),
        }}
      />

      {data ? (
        <>
          <p className="text-sm text-ink-muted">{t('count', { total: data.total })}</p>

          <GradesTable
            grades={data.grades}
            locale={locale}
            filtered={filtered}
            emptyAction={addAction}
            labels={{
              caption: t('table.caption'),
              grade: t('table.grade'),
              rate: t('table.rate'),
              order: t('table.order'),
              status: t('table.status'),
              active: t('table.active'),
              inactive: t('table.inactive'),
              edit: t('table.edit'),
              emptyTitle: t('table.emptyTitle'),
              emptyBody: t('table.emptyBody'),
              emptyFilteredTitle: t('table.emptyFilteredTitle'),
              emptyFilteredBody: t('table.emptyFilteredBody'),
            }}
          />

          <Pagination
            page={data.page}
            pages={pages}
            label={t('pageOf', { page: data.page, pages })}
            previous={t('previous')}
            next={t('next')}
            hrefForPage={(page) => gradesHref(filters, page)}
          />
        </>
      ) : (
        <Alert tone="danger">{t('loadError')}</Alert>
      )}
    </>
  );
}
