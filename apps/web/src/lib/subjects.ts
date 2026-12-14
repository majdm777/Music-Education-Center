import {
  SUBJECT_TYPE_FILTERS,
  type SubjectInput,
  type SubjectType,
  type SubjectTypeFilter,
} from '@mec/shared';
import {
  hasListFilters,
  listHref,
  parseListFilters,
  type ListFilters,
  type ListSearchParams,
} from './list-filters';

export type SubjectFilters = ListFilters<SubjectTypeFilter>;
export type SubjectSearchParams = ListSearchParams;

export function parseSubjectFilters(params: SubjectSearchParams): SubjectFilters {
  return parseListFilters(params, SUBJECT_TYPE_FILTERS, 'all', 'type');
}

export function hasSubjectFilters(filters: SubjectFilters): boolean {
  return hasListFilters(filters, 'all');
}

export function subjectsHref(filters: SubjectFilters, page: number = filters.page): string {
  return listHref('/subjects', filters, { page, defaultStatus: 'all', statusParam: 'type' });
}

export interface SubjectFormValues {
  name: string;
  type: SubjectType;
  groupPrice: string;
  oneOnOnePrice: string;
  monthlySessions: string;
  groupMinutes: string;
  oneOnOneMinutes: string;
  isActive: boolean;
}

function optionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/** A required numeric input; the browser already blocks non-numeric text. */
function requiredNumber(value: string): number {
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Converts form strings to the API payload. Prices become numbers and blank
 * optional numbers become null; the session allowance is only sent for music.
 */
export function subjectInputFromForm(values: SubjectFormValues): SubjectInput {
  return {
    name: values.name.trim(),
    type: values.type,
    groupPrice: requiredNumber(values.groupPrice),
    oneOnOnePrice: requiredNumber(values.oneOnOnePrice),
    monthlySessions: values.type === 'MUSIC' ? optionalNumber(values.monthlySessions) : null,
    groupMinutes: optionalNumber(values.groupMinutes),
    oneOnOneMinutes: optionalNumber(values.oneOnOneMinutes),
    isActive: values.isActive,
  };
}
