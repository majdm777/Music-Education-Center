import { TEACHER_STATUS_FILTERS, type TeacherInput, type TeacherStatusFilter } from '@mec/shared';
import {
  blankToNull,
  hasListFilters,
  listHref,
  parseListFilters,
  type ListFilters,
  type ListSearchParams,
} from './list-filters';

export type TeacherFilters = ListFilters<TeacherStatusFilter>;

export type TeacherSearchParams = ListSearchParams;

export function parseTeacherFilters(params: TeacherSearchParams): TeacherFilters {
  return parseListFilters(params, TEACHER_STATUS_FILTERS, 'active');
}

export function hasTeacherFilters(filters: TeacherFilters): boolean {
  return hasListFilters(filters);
}

export function teachersHref(filters: TeacherFilters, page: number = filters.page): string {
  return listHref('/teachers', filters, { page });
}

export interface TeacherFormValues {
  fullName: string;
  phone: string;
  payNotes: string;
  isActive: boolean;
}

/**
 * Converts form strings to the API payload. Blank optional fields become null
 * so editing a record can clear a value by emptying its input.
 */
export function teacherInputFromForm(values: TeacherFormValues): TeacherInput {
  return {
    fullName: values.fullName.trim(),
    phone: blankToNull(values.phone),
    payNotes: blankToNull(values.payNotes),
    isActive: values.isActive,
  };
}
