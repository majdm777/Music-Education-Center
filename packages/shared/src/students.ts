/**
 * Student master data shared by the API and the admin web app.
 *
 * Dates cross the wire as ISO strings: `birthDate` is a calendar date
 * (`YYYY-MM-DD`) because it has no time of day, while `createdAt` and
 * `updatedAt` are full instants.
 */

export type StudentStatusFilter = 'active' | 'archived' | 'all';

export const STUDENT_STATUS_FILTERS: readonly StudentStatusFilter[] = ['active', 'archived', 'all'];

/** Public student fields returned by the API. */
export interface StudentSummary {
  id: string;
  fullName: string;
  /** Calendar date in `YYYY-MM-DD`, or null when it was not recorded. */
  birthDate: string | null;
  phone: string | null;
  parentName: string | null;
  parentPhone: string | null;
  school: string | null;
  notes: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Editable student fields. Omitted values are left unchanged on update. */
export interface StudentInput {
  fullName: string;
  birthDate?: string | null;
  phone?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
  school?: string | null;
  notes?: string | null;
}

export interface StudentListResponse {
  students: StudentSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StudentDetailResponse {
  student: StudentSummary;
}

/** Longest accepted value per field. Mirrored by the API DTOs and form inputs. */
export const STUDENT_FIELD_LIMITS = {
  fullName: 120,
  phone: 30,
  parentName: 120,
  parentPhone: 30,
  school: 120,
  notes: 2000,
} as const;

export const STUDENT_DEFAULT_PAGE_SIZE = 20;
export const STUDENT_MAX_PAGE_SIZE = 100;

/** The API also accepts a default page size; clients may request any size up to the cap. */
export const STUDENT_PAGE_SIZES = [10, 20, 50] as const;
