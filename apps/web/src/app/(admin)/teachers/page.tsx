import { Plus } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Pagination } from '@/components/admin/pagination';
import { TeachersFilters } from '@/components/admin/teachers-filters';
import { TeachersTable } from '@/components/admin/teachers-table';
import { Alert, PageHeader, buttonVariants } from '@/components/ui';
import { totalPages } from '@/lib/pagination';
import { hasTeacherFilters, parseTeacherFilters, teachersHref } from '@/lib/teachers';
import { listTeachers } from './data';

export const dynamic = 'force-dynamic';

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations('admin.teachers');
  const filters = parseTeacherFilters(await searchParams);
  const data = await listTeachers(filters);
  const filtered = hasTeacherFilters(filters);
  const pages = data ? totalPages(data.total, data.pageSize) : 1;

  const addAction = (
    <Link href="/teachers/new" className={buttonVariants()}>
      <Plus aria-hidden="true" className="size-4" />
      {t('add')}
    </Link>
  );

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={addAction}
      />

      <TeachersFilters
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

          <TeachersTable
            teachers={data.teachers}
            filtered={filtered}
            emptyAction={addAction}
            labels={{
              caption: t('table.caption'),
              teacher: t('table.teacher'),
              contact: t('table.contact'),
              payNotes: t('table.payNotes'),
              status: t('table.status'),
              active: t('table.active'),
              inactive: t('table.inactive'),
              notProvided: t('notProvided'),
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
            hrefForPage={(page) => teachersHref(filters, page)}
          />
        </>
      ) : (
        <Alert tone="danger">{t('loadError')}</Alert>
      )}
    </>
  );
}
