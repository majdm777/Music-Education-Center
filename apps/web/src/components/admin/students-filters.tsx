import { ListFilters } from '@/components/admin/list-filters';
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

export function StudentsFilters({
  filters,
  labels,
}: {
  filters: StudentFilters;
  labels: StudentsFiltersLabels;
}) {
  return (
    <ListFilters
      action="/students"
      idPrefix="student"
      search={filters.search}
      status={filters.status}
      statusOptions={[
        { value: 'active', label: labels.statusActive },
        { value: 'archived', label: labels.statusArchived },
        { value: 'all', label: labels.statusAll },
      ]}
      clearHref={studentsHref({ search: '', status: 'active', page: 1 })}
      showClear={hasStudentFilters(filters)}
      labels={{
        search: labels.search,
        searchPlaceholder: labels.searchPlaceholder,
        status: labels.status,
        filter: labels.filter,
        clear: labels.clear,
      }}
    />
  );
}
