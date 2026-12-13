import { STUDENT_STATUS_FILTERS, type StudentInput, type StudentStatusFilter } from '@mec/shared';

export interface StudentFilters {
  search: string;
  status: StudentStatusFilter;
  page: number;
}

export type StudentSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isStatus(value: string | undefined): value is StudentStatusFilter {
  return STUDENT_STATUS_FILTERS.includes(value as StudentStatusFilter);
}

/**
 * Normalizes query parameters from the URL. Unknown values fall back to the
 * defaults so a hand-edited URL cannot break the list, and the page number is
 * always a positive integer.
 */
export function parseStudentFilters(params: StudentSearchParams): StudentFilters {
  const search = (firstValue(params.search) ?? '').trim().slice(0, 120);
  const statusValue = firstValue(params.status);
  const status = isStatus(statusValue) ? statusValue : 'active';
  const parsedPage = Number.parseInt(firstValue(params.page) ?? '', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return { search, status, page };
}

export function hasStudentFilters(filters: StudentFilters): boolean {
  return filters.search.length > 0 || filters.status !== 'active';
}

/** Builds a list URL that keeps the current filters when moving between pages. */
export function studentsHref(filters: StudentFilters, page: number = filters.page): string {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set('search', filters.search);
  }
  if (filters.status !== 'active') {
    params.set('status', filters.status);
  }
  if (page > 1) {
    params.set('page', String(page));
  }

  const query = params.toString();
  return query ? `/students?${query}` : '/students';
}

export function totalPages(total: number, pageSize: number): number {
  if (!Number.isFinite(total) || !Number.isFinite(pageSize) || pageSize <= 0 || total <= 0) {
    return 1;
  }
  return Math.ceil(total / pageSize);
}

function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface StudentFormValues {
  fullName: string;
  birthDate: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  school: string;
  notes: string;
}

/**
 * Converts form strings to the API payload. Blank optional fields become null
 * so editing a record can clear a value by emptying its input.
 */
export function studentInputFromForm(values: StudentFormValues): StudentInput {
  return {
    fullName: values.fullName.trim(),
    birthDate: blankToNull(values.birthDate),
    phone: blankToNull(values.phone),
    parentName: blankToNull(values.parentName),
    parentPhone: blankToNull(values.parentPhone),
    school: blankToNull(values.school),
    notes: blankToNull(values.notes),
  };
}
