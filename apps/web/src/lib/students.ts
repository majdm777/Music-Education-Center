import { STUDENT_STATUS_FILTERS, type StudentInput, type StudentStatusFilter } from '@mec/shared';
import {
  blankToNull,
  hasListFilters,
  listHref,
  parseListFilters,
  type ListFilters,
  type ListSearchParams,
} from './list-filters';

export type StudentFilters = ListFilters<StudentStatusFilter>;

export type StudentSearchParams = ListSearchParams;

export function parseStudentFilters(params: StudentSearchParams): StudentFilters {
  return parseListFilters(params, STUDENT_STATUS_FILTERS, 'active');
}

export function hasStudentFilters(filters: StudentFilters): boolean {
  return hasListFilters(filters);
}

export function studentsHref(filters: StudentFilters, page: number = filters.page): string {
  return listHref('/students', filters, { page });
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

export { totalPages } from './pagination';
