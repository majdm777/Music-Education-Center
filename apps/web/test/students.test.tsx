// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { StudentSummary } from '@mec/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const refresh = vi.fn();
const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh, replace }),
  usePathname: () => '/students',
}));

import { StudentActions } from '@/components/admin/student-actions';
import { StudentForm } from '@/components/admin/student-form';
import { StudentsFilters } from '@/components/admin/students-filters';
import { StudentsTable } from '@/components/admin/students-table';
import {
  hasStudentFilters,
  parseStudentFilters,
  studentInputFromForm,
  studentsHref,
  totalPages,
} from '@/lib/students';

afterEach(cleanup);

const STUDENT: StudentSummary = {
  id: 'student_1',
  fullName: 'Layla Haddad',
  birthDate: '2012-04-05',
  phone: '+961 70 111 222',
  parentName: 'Rana Haddad',
  parentPhone: '+961 71 333 444',
  school: 'Saint Joseph',
  notes: 'Prefers Saturday mornings.',
  isArchived: false,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-02T09:30:00.000Z',
};

const filterLabels = {
  search: 'Search',
  searchPlaceholder: 'Name or phone',
  status: 'Status',
  statusActive: 'Active',
  statusArchived: 'Archived',
  statusAll: 'All',
  filter: 'Filter',
  clear: 'Clear',
};

const tableLabels = {
  caption: 'Students',
  student: 'Student',
  contact: 'Phone',
  parent: 'Parent',
  school: 'School',
  status: 'Status',
  active: 'Active',
  archived: 'Archived',
  notProvided: 'Not provided',
  emptyTitle: 'No students yet',
  emptyBody: 'Add the first student.',
  emptyFilteredTitle: 'No students match',
  emptyFilteredBody: 'Try another search.',
};

const formLabels = {
  fullName: 'Full name',
  birthDate: 'Birth date',
  birthDateHint: 'Optional.',
  phone: 'Phone',
  parentName: 'Parent name',
  parentPhone: 'Parent phone',
  school: 'School',
  notes: 'Notes',
  save: 'Save student',
  saving: 'Saving…',
  cancel: 'Cancel',
  invalid: 'Some details are not valid.',
  error: 'Could not save the student.',
  network: 'Could not reach the server.',
};

const actionLabels = {
  archive: 'Archive student',
  archiving: 'Archiving…',
  restore: 'Restore student',
  restoring: 'Restoring…',
  archiveTitle: 'Archive this student?',
  archiveBody: 'The record is kept.',
  confirmArchive: 'Archive',
  cancel: 'Cancel',
  error: 'Could not update this student.',
  network: 'Could not reach the server.',
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('student filter helpers', () => {
  it('defaults to active students on the first page', () => {
    expect(parseStudentFilters({})).toEqual({ search: '', status: 'active', page: 1 });
  });

  it('reads the first value, normalizes the search, and rejects bad values', () => {
    expect(
      parseStudentFilters({
        search: '  Layla  ',
        status: ['archived', 'all'],
        page: '3',
      }),
    ).toEqual({ search: 'Layla', status: 'archived', page: 3 });

    expect(parseStudentFilters({ status: 'deleted', page: '0' })).toEqual({
      search: '',
      status: 'active',
      page: 1,
    });
    expect(parseStudentFilters({ page: 'abc' }).page).toBe(1);
  });

  it('caps the search length', () => {
    expect(parseStudentFilters({ search: 'x'.repeat(200) }).search).toHaveLength(120);
  });

  it('detects a filter that differs from the defaults', () => {
    expect(hasStudentFilters({ search: '', status: 'active', page: 1 })).toBe(false);
    expect(hasStudentFilters({ search: 'Layla', status: 'active', page: 1 })).toBe(true);
    expect(hasStudentFilters({ search: '', status: 'archived', page: 1 })).toBe(true);
  });

  it('builds URLs that keep the current filters', () => {
    expect(studentsHref({ search: '', status: 'active', page: 1 })).toBe('/students');
    expect(studentsHref({ search: 'Layla Haddad', status: 'active', page: 1 })).toBe(
      '/students?search=Layla+Haddad',
    );
    expect(studentsHref({ search: '', status: 'archived', page: 1 }, 2)).toBe(
      '/students?status=archived&page=2',
    );
    expect(studentsHref({ search: 'Layla', status: 'all', page: 2 })).toBe(
      '/students?search=Layla&status=all&page=2',
    );
  });

  it('never reports fewer than one page', () => {
    expect(totalPages(0, 20)).toBe(1);
    expect(totalPages(20, 20)).toBe(1);
    expect(totalPages(21, 20)).toBe(2);
    expect(totalPages(100, 0)).toBe(1);
  });

  it('converts form strings to an API payload and blanks optional values', () => {
    expect(
      studentInputFromForm({
        fullName: '  Layla Haddad ',
        birthDate: '2012-04-05',
        phone: '   ',
        parentName: 'Rana',
        parentPhone: '',
        school: ' Saint Joseph ',
        notes: '',
      }),
    ).toEqual({
      fullName: 'Layla Haddad',
      birthDate: '2012-04-05',
      phone: null,
      parentName: 'Rana',
      parentPhone: null,
      school: 'Saint Joseph',
      notes: null,
    });
  });
});

describe('students filters', () => {
  it('renders a GET form with the current values and no clear link by default', () => {
    const { container } = render(
      <StudentsFilters filters={{ search: '', status: 'active', page: 1 }} labels={filterLabels} />,
    );
    const form = container.querySelector('form');

    expect(form?.getAttribute('action')).toBe('/students');
    expect(form?.getAttribute('method')).toBe('get');
    expect(form?.querySelector('input[name="search"]')).toBeTruthy();
    expect(form?.querySelector('select[name="status"]')).toBeTruthy();
    expect(screen.getByRole('option', { name: filterLabels.statusActive })).toBeDefined();
    expect(screen.queryByRole('link', { name: filterLabels.clear })).toBeNull();
  });

  it('shows a clear link when a filter is active', () => {
    render(
      <StudentsFilters
        filters={{ search: 'Layla', status: 'archived', page: 1 }}
        labels={filterLabels}
      />,
    );

    const clear = screen.getByRole('link', { name: filterLabels.clear });
    expect(clear.getAttribute('href')).toBe('/students');
    expect(screen.getByDisplayValue('Layla')).toBeDefined();
  });
});

describe('students table', () => {
  it('shows the empty state with the add action only when unfiltered', () => {
    const { rerender } = render(
      <StudentsTable
        students={[]}
        labels={tableLabels}
        filtered={false}
        emptyAction={<a>Add</a>}
      />,
    );

    expect(screen.getByText(tableLabels.emptyTitle)).toBeDefined();
    expect(screen.getByText('Add')).toBeDefined();

    rerender(
      <StudentsTable students={[]} labels={tableLabels} filtered emptyAction={<a>Add</a>} />,
    );

    expect(screen.getByText(tableLabels.emptyFilteredTitle)).toBeDefined();
    expect(screen.queryByText('Add')).toBeNull();
  });

  it('renders each student with their contact details and status', () => {
    const archived: StudentSummary = {
      ...STUDENT,
      id: 'student_2',
      fullName: 'Ziad Nassar',
      phone: null,
      parentName: null,
      parentPhone: null,
      school: null,
      isArchived: true,
    };

    render(<StudentsTable students={[STUDENT, archived]} labels={tableLabels} filtered={false} />);

    expect(screen.getByRole('link', { name: 'Layla Haddad' }).getAttribute('href')).toBe(
      '/students/student_1',
    );
    expect(screen.getByText('+961 70 111 222')).toBeDefined();
    expect(screen.getByText('Rana Haddad')).toBeDefined();
    expect(screen.getByText('Saint Joseph')).toBeDefined();
    expect(screen.getByText(tableLabels.active)).toBeDefined();
    expect(screen.getByText(tableLabels.archived)).toBeDefined();
    expect(screen.getAllByText(tableLabels.notProvided)).toHaveLength(3);
  });
});

describe('student form', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    push.mockReset();
    refresh.mockReset();
    replace.mockReset();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders an empty create form with the required name and LTR contact fields', () => {
    const { container } = render(<StudentForm mode="create" labels={formLabels} />);

    const name = container.querySelector('input[name="fullName"]');
    expect(name?.hasAttribute('required')).toBe(true);
    expect(container.querySelector('input[name="birthDate"]')?.getAttribute('type')).toBe('date');
    expect(container.querySelector('input[name="phone"]')?.getAttribute('dir')).toBe('ltr');
    expect(container.querySelector('input[name="parentPhone"]')?.getAttribute('dir')).toBe('ltr');
    expect(container.querySelector('textarea[name="notes"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: formLabels.save })).toBeDefined();
  });

  it('fills the edit form from the student record', () => {
    render(<StudentForm mode="edit" student={STUDENT} labels={formLabels} />);

    expect(screen.getByLabelText(/full name/i)).toHaveProperty('value', 'Layla Haddad');
    expect(screen.getByDisplayValue('2012-04-05')).toBeDefined();
    expect(screen.getByDisplayValue('+961 71 333 444')).toBeDefined();
    expect(screen.getByDisplayValue(STUDENT.notes ?? '')).toBeDefined();
  });

  it('posts a trimmed payload and opens the new profile', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ student: { id: 'student_9' } }, 201));

    render(<StudentForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: '  Omar Karam  ' },
    });
    fireEvent.change(screen.getByLabelText(formLabels.phone), {
      target: { value: ' 123 ' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/students/student_9'));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/students',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({ fullName: 'Omar Karam', phone: '123', parentName: null });
    expect(refresh).toHaveBeenCalled();
  });

  it('patches an existing student', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ student: STUDENT }));

    render(<StudentForm mode="edit" student={STUDENT} labels={formLabels} />);
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/students/student_1'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/students/student_1',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('explains an invalid form and stays on the page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 400));

    render(<StudentForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Omar' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.invalid);
    expect(push).not.toHaveBeenCalled();
  });

  it('returns to login when the session has expired', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401));

    render(<StudentForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Omar' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    render(<StudentForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Omar' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.network);
  });
});

describe('student actions', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    refresh.mockReset();
    replace.mockReset();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('asks for confirmation before archiving and then refreshes', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ student: { ...STUDENT, isArchived: true } }));

    render(<StudentActions id="student_1" archived={false} labels={actionLabels} />);
    expect(screen.queryByText(actionLabels.archiveTitle)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: actionLabels.archive }));
    expect(screen.getByText(actionLabels.archiveTitle)).toBeDefined();
    expect(screen.getByText(actionLabels.archiveBody)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: actionLabels.confirmArchive }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/students/student_1/archive', { method: 'POST' });
    expect(screen.queryByText(actionLabels.archiveTitle)).toBeNull();
  });

  it('lets the admin cancel the confirmation', () => {
    render(<StudentActions id="student_1" archived={false} labels={actionLabels} />);

    fireEvent.click(screen.getByRole('button', { name: actionLabels.archive }));
    fireEvent.click(screen.getByRole('button', { name: actionLabels.cancel }));

    expect(screen.queryByText(actionLabels.archiveTitle)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('restores an archived student without a confirmation', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ student: STUDENT }));

    render(<StudentActions id="student_2" archived labels={actionLabels} />);
    fireEvent.click(screen.getByRole('button', { name: actionLabels.restore }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/students/student_2/restore', { method: 'POST' });
  });

  it('reports a failed action', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Nope' }, 500));

    render(<StudentActions id="student_1" archived={false} labels={actionLabels} />);
    fireEvent.click(screen.getByRole('button', { name: actionLabels.archive }));
    fireEvent.click(screen.getByRole('button', { name: actionLabels.confirmArchive }));

    expect((await screen.findByRole('alert')).textContent).toContain(actionLabels.error);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('reports a network failure and returns to login on 401', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    render(<StudentActions id="student_2" archived labels={actionLabels} />);
    fireEvent.click(screen.getByRole('button', { name: actionLabels.restore }));

    expect((await screen.findByRole('alert')).textContent).toContain(actionLabels.network);

    cleanup();
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401));

    render(<StudentActions id="student_2" archived labels={actionLabels} />);
    fireEvent.click(screen.getByRole('button', { name: actionLabels.restore }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });
});
