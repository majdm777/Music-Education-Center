import { ListFilters } from '@/components/admin/list-filters';
import { hasTeacherFilters, teachersHref, type TeacherFilters } from '@/lib/teachers';

export interface TeachersFiltersLabels {
  search: string;
  searchPlaceholder: string;
  status: string;
  statusActive: string;
  statusInactive: string;
  statusAll: string;
  filter: string;
  clear: string;
}

export function TeachersFilters({
  filters,
  labels,
}: {
  filters: TeacherFilters;
  labels: TeachersFiltersLabels;
}) {
  return (
    <ListFilters
      action="/teachers"
      idPrefix="teacher"
      search={filters.search}
      status={filters.status}
      statusOptions={[
        { value: 'active', label: labels.statusActive },
        { value: 'inactive', label: labels.statusInactive },
        { value: 'all', label: labels.statusAll },
      ]}
      clearHref={teachersHref({ search: '', status: 'active', page: 1 })}
      showClear={hasTeacherFilters(filters)}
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
