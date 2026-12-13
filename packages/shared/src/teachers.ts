/**
 * Teacher master data shared by the API and the admin web app.
 *
 * A teacher has no archive: deactivating keeps the record and hides them from
 * the active list, while everyone can still be listed under the inactive or
 * all filter. Timestamps cross the wire as ISO strings.
 */

export type TeacherStatusFilter = 'active' | 'inactive' | 'all';

export const TEACHER_STATUS_FILTERS: readonly TeacherStatusFilter[] = ['active', 'inactive', 'all'];

/** Public teacher fields returned by the API. */
export interface TeacherSummary {
  id: string;
  fullName: string;
  phone: string | null;
  /** Agreed pay terms, free text. */
  payNotes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Editable teacher fields. Omitted values are left unchanged on update. */
export interface TeacherInput {
  fullName: string;
  phone?: string | null;
  payNotes?: string | null;
  isActive?: boolean;
}

export interface TeacherListResponse {
  teachers: TeacherSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TeacherDetailResponse {
  teacher: TeacherSummary;
}

/** Longest accepted value per field. Mirrored by the API DTOs and form inputs. */
export const TEACHER_FIELD_LIMITS = {
  fullName: 120,
  phone: 30,
  payNotes: 2000,
} as const;

export const TEACHER_DEFAULT_PAGE_SIZE = 20;
export const TEACHER_MAX_PAGE_SIZE = 100;

/** The API also accepts a default page size; clients may request any size up to the cap. */
export const TEACHER_PAGE_SIZES = [10, 20, 50] as const;
