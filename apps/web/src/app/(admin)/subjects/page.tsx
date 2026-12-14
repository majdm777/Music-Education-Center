import { GraduationCap, Plus } from 'lucide-react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Pagination } from '@/components/admin/pagination';
import { SubjectsFilters } from '@/components/admin/subjects-filters';
import { SubjectsTable } from '@/components/admin/subjects-table';
import { Alert, PageHeader, buttonVariants } from '@/components/ui';
import { totalPages } from '@/lib/pagination';
import { hasSubjectFilters, parseSubjectFilters, subjectsHref } from '@/lib/subjects';
import { listSubjects } from './data';

export const dynamic = 'force-dynamic';

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations('admin.subjects');
  const locale = await getLocale();
  const filters = parseSubjectFilters(await searchParams);
  const data = await listSubjects(filters);
  const filtered = hasSubjectFilters(filters);
  const pages = data ? totalPages(data.total, data.pageSize) : 1;

  const addAction = (
    <Link href="/subjects/new" className={buttonVariants()}>
      <Plus aria-hidden="true" className="size-4" />
      {t('add')}
    </Link>
  );
  const gradesAction = (
    <Link href="/subjects/grades" className={buttonVariants({ variant: 'outline' })}>
      <GraduationCap aria-hidden="true" className="size-4" />
      {t('gradesLink')}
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
            {gradesAction}
            {addAction}
          </>
        }
      />

      <SubjectsFilters
        filters={filters}
        labels={{
          search: t('search'),
          searchPlaceholder: t('searchPlaceholder'),
          type: t('type'),
          typeAll: t('typeAll'),
          typeMusic: t('types.MUSIC'),
          typeEducation: t('types.EDUCATION'),
          filter: t('filter'),
          clear: t('clear'),
        }}
      />

      {data ? (
        <>
          <p className="text-sm text-ink-muted">{t('count', { total: data.total })}</p>

          <SubjectsTable
            subjects={data.subjects}
            locale={locale}
            filtered={filtered}
            emptyAction={addAction}
            labels={{
              caption: t('table.caption'),
              subject: t('table.subject'),
              type: t('table.type'),
              groupPrice: t('table.groupPrice'),
              oneOnOnePrice: t('table.oneOnOnePrice'),
              defaults: t('table.defaults'),
              status: t('table.status'),
              active: t('table.active'),
              inactive: t('table.inactive'),
              notProvided: t('notProvided'),
              edit: t('table.edit'),
              typeLabels: {
                MUSIC: t('types.MUSIC'),
                EDUCATION: t('types.EDUCATION'),
              },
              sessionsText: (count) => t('table.sessionsCount', { count }),
              minutesText: (groupMinutes, oneOnOneMinutes) =>
                t('table.minutes', {
                  group: groupMinutes ?? '—',
                  oneOnOne: oneOnOneMinutes ?? '—',
                }),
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
            hrefForPage={(page) => subjectsHref(filters, page)}
          />
        </>
      ) : (
        <Alert tone="danger">{t('loadError')}</Alert>
      )}
    </>
  );
}
