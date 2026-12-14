import { ListFilters } from '@/components/admin/list-filters';
import { hasSubjectFilters, subjectsHref, type SubjectFilters } from '@/lib/subjects';

export interface SubjectsFiltersLabels {
  search: string;
  searchPlaceholder: string;
  type: string;
  typeAll: string;
  typeMusic: string;
  typeEducation: string;
  filter: string;
  clear: string;
}

export function SubjectsFilters({
  filters,
  labels,
}: {
  filters: SubjectFilters;
  labels: SubjectsFiltersLabels;
}) {
  return (
    <ListFilters
      action="/subjects"
      idPrefix="subject"
      search={filters.search}
      status={filters.status}
      statusName="type"
      statusOptions={[
        { value: 'all', label: labels.typeAll },
        { value: 'MUSIC', label: labels.typeMusic },
        { value: 'EDUCATION', label: labels.typeEducation },
      ]}
      clearHref={subjectsHref({ search: '', status: 'all', page: 1 })}
      showClear={hasSubjectFilters(filters)}
      labels={{
        search: labels.search,
        searchPlaceholder: labels.searchPlaceholder,
        status: labels.type,
        filter: labels.filter,
        clear: labels.clear,
      }}
    />
  );
}
