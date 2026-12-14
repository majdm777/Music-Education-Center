/**
 * Grade-level master data shared by the API and the admin web app.
 *
 * A grade carries the multiplier applied to education subject prices and the
 * order it appears in lists and enrollment pickers. Grades have no archive:
 * deactivating keeps the record and hides it from new enrollments. Timestamps
 * cross the wire as ISO strings.
 */

export type GradeStatusFilter = 'active' | 'inactive' | 'all';

export const GRADE_STATUS_FILTERS: readonly GradeStatusFilter[] = ['active', 'inactive', 'all'];

/** Public grade fields returned by the API. */
export interface GradeSummary {
  id: string;
  name: string;
  /** Multiplier applied to an education subject's monthly price. */
  rate: number;
  /** Lower values come first; KG1 is before Grade 1. */
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Editable grade fields. Omitted values are left unchanged on update. */
export interface GradeInput {
  name: string;
  rate: number;
  sortOrder?: number;
  isActive?: boolean;
}

export interface GradeListResponse {
  grades: GradeSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface GradeDetailResponse {
  grade: GradeSummary;
}

/** Bounds mirrored by the API DTOs and the form inputs. */
export const GRADE_FIELD_LIMITS = {
  name: 60,
  rateMin: 0.001,
  rateMax: 100,
  sortOrderMin: 0,
  sortOrderMax: 1000,
} as const;

export const GRADE_DEFAULT_PAGE_SIZE = 20;
export const GRADE_MAX_PAGE_SIZE = 100;
