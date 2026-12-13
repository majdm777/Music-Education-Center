/**
 * Subject price-book data shared by the API and the admin web app.
 *
 * A subject is either a music instrument or a school subject (agenda
 * included). Prices are monthly USD amounts with at most two decimals; the
 * one-on-one price is never lower than the group price. Subjects have no
 * archive: deactivating keeps the record and hides it from new enrollments.
 * Timestamps cross the wire as ISO strings.
 */

export type SubjectType = 'MUSIC' | 'EDUCATION';

export const SUBJECT_TYPES: readonly SubjectType[] = ['MUSIC', 'EDUCATION'];

/** The list can show one type or everything. */
export type SubjectTypeFilter = SubjectType | 'all';

export const SUBJECT_TYPE_FILTERS: readonly SubjectTypeFilter[] = ['all', 'MUSIC', 'EDUCATION'];

/** Public subject fields returned by the API. */
export interface SubjectSummary {
  id: string;
  name: string;
  type: SubjectType;
  /** Monthly group price in USD. */
  groupPrice: number;
  /** Monthly one-on-one price in USD; never below the group price. */
  oneOnOnePrice: number;
  /** Default music sessions per month; always null for education subjects. */
  monthlySessions: number | null;
  /** Default group lesson length; null falls back to the center setting. */
  groupMinutes: number | null;
  /** Default one-on-one lesson length; null falls back to the center setting. */
  oneOnOneMinutes: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Editable subject fields. Omitted values are left unchanged on update. */
export interface SubjectInput {
  name: string;
  type: SubjectType;
  groupPrice: number;
  oneOnOnePrice: number;
  monthlySessions?: number | null;
  groupMinutes?: number | null;
  oneOnOneMinutes?: number | null;
  isActive?: boolean;
}

export interface SubjectListResponse {
  subjects: SubjectSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubjectDetailResponse {
  subject: SubjectSummary;
}

/** Bounds mirrored by the API DTOs and the form inputs. */
export const SUBJECT_FIELD_LIMITS = {
  name: 120,
  /** Decimal(12, 2) allows more, but a six-figure monthly price is a typo. */
  price: 1_000_000,
  monthlySessions: 60,
  lessonMinutes: 600,
} as const;

export const SUBJECT_DEFAULT_PAGE_SIZE = 20;
export const SUBJECT_MAX_PAGE_SIZE = 100;
