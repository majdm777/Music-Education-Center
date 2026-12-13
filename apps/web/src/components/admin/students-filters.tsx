import Link from 'next/link';
import { Button, FormField, Input, Select } from '@/components/ui';
import { hasStudentFilters, studentsHref, type StudentFilters } from '@/lib/students';

export interface StudentsFiltersLabels {
  search: string;
  searchPlaceholder: string;
  status: string;
  statusActive: string;
  statusArchived: string;
  statusAll: string;
  filter: string;
  clear: string;
}

/**
 * A plain GET form, so filtering works before hydration and the browser keeps
 * the result in the URL for bookmarking and the back button.
 */
export function StudentsFilters({
  filters,
  labels,
}: {
  filters: StudentFilters;
  labels: StudentsFiltersLabels;
}) {
  return (
    <form
      action="/students"
      method="get"
      className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end"
    >
      <FormField id="student-search" label={labels.search}>
        <Input
          name="search"
          type="search"
          defaultValue={filters.search}
          placeholder={labels.searchPlaceholder}
          autoComplete="off"
        />
      </FormField>

      <FormField id="student-status" label={labels.status}>
        <Select name="status" defaultValue={filters.status}>
          <option value="active">{labels.statusActive}</option>
          <option value="archived">{labels.statusArchived}</option>
          <option value="all">{labels.statusAll}</option>
        </Select>
      </FormField>

      <div className="flex items-center gap-2 pb-0.5">
        <Button type="submit">{labels.filter}</Button>
        {hasStudentFilters(filters) ? (
          <Link
            href={studentsHref({ search: '', status: 'active', page: 1 })}
            className="inline-flex h-10 items-center rounded-md px-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            {labels.clear}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
