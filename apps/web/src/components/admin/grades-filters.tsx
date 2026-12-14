import { ListFilters } from '@/components/admin/list-filters';
import { gradesHref, hasGradeFilters, type GradeFilters } from '@/lib/grades';

export interface GradesFiltersLabels {
  search: string;
  searchPlaceholder: string;
  status: string;
  statusActive: string;
  statusInactive: string;
  statusAll: string;
  filter: string;
  clear: string;
}

export function GradesFilters({
  filters,
  labels,
}: {
  filters: GradeFilters;
  labels: GradesFiltersLabels;
}) {
  return (
    <ListFilters
      action="/subjects/grades"
      idPrefix="grade"
      search={filters.search}
      status={filters.status}
      statusOptions={[
        { value: 'active', label: labels.statusActive },
        { value: 'inactive', label: labels.statusInactive },
        { value: 'all', label: labels.statusAll },
      ]}
      clearHref={gradesHref({ search: '', status: 'active', page: 1 })}
      showClear={hasGradeFilters(filters)}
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
