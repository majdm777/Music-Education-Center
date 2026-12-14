import { GRADE_STATUS_FILTERS, type GradeInput, type GradeStatusFilter } from '@mec/shared';
import {
  hasListFilters,
  listHref,
  parseListFilters,
  type ListFilters,
  type ListSearchParams,
} from './list-filters';

export type GradeFilters = ListFilters<GradeStatusFilter>;

export type GradeSearchParams = ListSearchParams;

export function parseGradeFilters(params: GradeSearchParams): GradeFilters {
  return parseListFilters(params, GRADE_STATUS_FILTERS, 'active');
}

export function hasGradeFilters(filters: GradeFilters): boolean {
  return hasListFilters(filters);
}

export function gradesHref(filters: GradeFilters, page: number = filters.page): string {
  return listHref('/subjects/grades', filters, { page });
}

export interface GradeFormValues {
  name: string;
  rate: string;
  sortOrder: string;
  isActive: boolean;
}

/** Reads a numeric input; a blank or invalid value falls back to the default. */
function numberFromInput(value: string, fallback: number): number {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return fallback;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Converts form strings to the API payload. The rate keeps its three decimals,
 * and a blank order falls back to zero, which the API also treats as the start
 * of the list.
 */
export function gradeInputFromForm(values: GradeFormValues): GradeInput {
  return {
    name: values.name.trim(),
    rate: numberFromInput(values.rate, 0),
    sortOrder: numberFromInput(values.sortOrder, 0),
    isActive: values.isActive,
  };
}
