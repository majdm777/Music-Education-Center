// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { TeacherSummary } from '@mec/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const refresh = vi.fn();
const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh, replace }),
  usePathname: () => '/teachers',
}));

import { TeacherForm } from '@/components/admin/teacher-form';
import { TeachersFilters } from '@/components/admin/teachers-filters';
import { TeachersTable } from '@/components/admin/teachers-table';
import {
  hasTeacherFilters,
  parseTeacherFilters,
  teacherInputFromForm,
  teachersHref,
} from '@/lib/teachers';

const TEACHER: TeacherSummary = {
  id: 'teacher_1',
  fullName: 'Nadia Khoury',
  phone: '+961 70 555 444',
  payNotes: '50% of each one-on-one lesson.',
  isActive: true,
  createdAt: '2026-12-14T08:00:00.000Z',
  updatedAt: '2026-12-14T09:30:00.000Z',
};

const filterLabels = {
  search: 'Search',
  searchPlaceholder: 'Name, phone, or pay notes',
  status: 'Status',
  statusActive: 'Active',
  statusInactive: 'Inactive',
  statusAll: 'All',
  filter: 'Filter',
  clear: 'Clear',
};

const tableLabels = {
  caption: 'Teachers',
  teacher: 'Teacher',
  contact: 'Phone',
  payNotes: 'Pay notes',
  status: 'Status',
  active: 'Active',
  inactive: 'Inactive',
  notProvided: 'Not provided',
  edit: 'Edit',
  emptyTitle: 'No teachers yet',
  emptyBody: 'Add the first teacher.',
  emptyFilteredTitle: 'No teachers match',
  emptyFilteredBody: 'Try another search.',
};

const formLabels = {
  fullName: 'Full name',
  phone: 'Phone',
  payNotes: 'Pay notes',
  payNotesHint: 'Optional.',
  active: 'Active teacher',
  activeHint: 'Hidden from the active list when off.',
  save: 'Save teacher',
  saving: 'Saving…',
  cancel: 'Cancel',
  invalid: 'Some details are not valid.',
  error: 'Could not save the teacher.',
  network: 'Could not reach the server.',
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

afterEach(cleanup);

describe('teacher filter helpers', () => {
  it('defaults to active teachers on the first page', () => {
    expect(parseTeacherFilters({})).toEqual({ search: '', status: 'active', page: 1 });
  });

  it('reads the first value, normalizes the search, and rejects bad values', () => {
    expect(
      parseTeacherFilters({
        search: '  Nadia  ',
        status: ['inactive', 'all'],
        page: '2',
      }),
    ).toEqual({ search: 'Nadia', status: 'inactive', page: 2 });

    expect(parseTeacherFilters({ status: 'deleted', page: '0' })).toEqual({
      search: '',
      status: 'active',
      page: 1,
    });
    expect(parseTeacherFilters({ page: 'abc' }).page).toBe(1);
  });

  it('caps the search length', () => {
    expect(parseTeacherFilters({ search: 'x'.repeat(200) }).search).toHaveLength(120);
  });

  it('detects a filter that differs from the defaults', () => {
    expect(hasTeacherFilters({ search: '', status: 'active', page: 1 })).toBe(false);
    expect(hasTeacherFilters({ search: 'Nadia', status: 'active', page: 1 })).toBe(true);
    expect(hasTeacherFilters({ search: '', status: 'inactive', page: 1 })).toBe(true);
  });

  it('builds URLs that keep the current filters', () => {
    expect(teachersHref({ search: '', status: 'active', page: 1 })).toBe('/teachers');
    expect(teachersHref({ search: 'Nadia Khoury', status: 'active', page: 1 })).toBe(
      '/teachers?search=Nadia+Khoury',
    );
    expect(teachersHref({ search: '', status: 'inactive', page: 1 }, 2)).toBe(
      '/teachers?status=inactive&page=2',
    );
    expect(teachersHref({ search: 'Nadia', status: 'all', page: 2 })).toBe(
      '/teachers?search=Nadia&status=all&page=2',
    );
  });

  it('converts form strings to an API payload and blanks optional values', () => {
    expect(
      teacherInputFromForm({
        fullName: '  Nadia Khoury ',
        phone: '   ',
        payNotes: ' Monthly salary ',
        isActive: false,
      }),
    ).toEqual({
      fullName: 'Nadia Khoury',
      phone: null,
      payNotes: 'Monthly salary',
      isActive: false,
    });
  });
});

describe('teachers filters', () => {
  it('renders a GET form with the current values and no clear link by default', () => {
    const { container } = render(
      <TeachersFilters filters={{ search: '', status: 'active', page: 1 }} labels={filterLabels} />,
    );
    const form = container.querySelector('form');

    expect(form?.getAttribute('action')).toBe('/teachers');
    expect(form?.getAttribute('method')).toBe('get');
    expect(form?.querySelector('input[name="search"]')).toBeTruthy();
    expect(form?.querySelector('select[name="status"]')).toBeTruthy();
    expect(screen.getByRole('option', { name: filterLabels.statusInactive })).toBeDefined();
    expect(screen.queryByRole('link', { name: filterLabels.clear })).toBeNull();
  });

  it('shows a clear link when a filter is active', () => {
    render(
      <TeachersFilters
        filters={{ search: 'Nadia', status: 'inactive', page: 1 }}
        labels={filterLabels}
      />,
    );

    const clear = screen.getByRole('link', { name: filterLabels.clear });
    expect(clear.getAttribute('href')).toBe('/teachers');
    expect(screen.getByDisplayValue('Nadia')).toBeDefined();
  });
});

describe('teachers table', () => {
  it('shows the empty state with the add action only when unfiltered', () => {
    const { rerender } = render(
      <TeachersTable
        teachers={[]}
        labels={tableLabels}
        filtered={false}
        emptyAction={<a>Add</a>}
      />,
    );

    expect(screen.getByText(tableLabels.emptyTitle)).toBeDefined();
    expect(screen.getByText('Add')).toBeDefined();

    rerender(
      <TeachersTable teachers={[]} labels={tableLabels} filtered emptyAction={<a>Add</a>} />,
    );

    expect(screen.getByText(tableLabels.emptyFilteredTitle)).toBeDefined();
    expect(screen.queryByText('Add')).toBeNull();
  });

  it('renders each teacher with contact details, pay notes and status', () => {
    const inactive: TeacherSummary = {
      ...TEACHER,
      id: 'teacher_2',
      fullName: 'Jad Rizk',
      phone: null,
      payNotes: null,
      isActive: false,
    };

    render(<TeachersTable teachers={[TEACHER, inactive]} labels={tableLabels} filtered={false} />);

    expect(screen.getByRole('link', { name: 'Nadia Khoury' }).getAttribute('href')).toBe(
      '/teachers/teacher_1/edit',
    );
    expect(screen.getByText('+961 70 555 444')).toBeDefined();
    expect(screen.getByText(TEACHER.payNotes!)).toBeDefined();
    // Two row links plus the visually hidden column heading.
    expect(screen.getAllByText(tableLabels.edit)).toHaveLength(3);
    expect(screen.getByText(tableLabels.active)).toBeDefined();
    expect(screen.getByText(tableLabels.inactive)).toBeDefined();
    expect(screen.getAllByText(tableLabels.notProvided)).toHaveLength(2);
  });
});

describe('teacher form', () => {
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

  it('renders an empty create form with the required name and active checked', () => {
    const { container } = render(<TeacherForm mode="create" labels={formLabels} />);

    const name = container.querySelector('input[name="fullName"]');
    expect(name?.hasAttribute('required')).toBe(true);
    expect(container.querySelector('input[name="phone"]')?.getAttribute('dir')).toBe('ltr');
    expect(container.querySelector('textarea[name="payNotes"]')).toBeTruthy();
    expect(container.querySelector('input[name="isActive"]')?.hasAttribute('checked')).toBe(true);
    expect(screen.getByRole('button', { name: formLabels.save })).toBeDefined();
  });

  it('fills the edit form from the teacher record', () => {
    render(<TeacherForm mode="edit" teacher={TEACHER} labels={formLabels} />);

    expect(screen.getByLabelText(/full name/i)).toHaveProperty('value', 'Nadia Khoury');
    expect(screen.getByDisplayValue('+961 70 555 444')).toBeDefined();
    expect(screen.getByDisplayValue(TEACHER.payNotes ?? '')).toBeDefined();
  });

  it('posts a trimmed payload and returns to the list', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ teacher: TEACHER }, 201));

    render(<TeacherForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: '  Omar Karam  ' },
    });
    fireEvent.change(screen.getByLabelText(formLabels.phone), {
      target: { value: ' 123 ' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/teachers'));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/teachers',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({
      fullName: 'Omar Karam',
      phone: '123',
      payNotes: null,
      isActive: true,
    });
    expect(refresh).toHaveBeenCalled();
  });

  it('sends an inactive teacher when the checkbox is cleared', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ teacher: TEACHER }));

    const { container } = render(<TeacherForm mode="edit" teacher={TEACHER} labels={formLabels} />);
    fireEvent.click(container.querySelector('input[name="isActive"]')!);
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/teachers'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/teachers/teacher_1',
      expect.objectContaining({ method: 'PATCH' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({ isActive: false });
  });

  it('explains an invalid form and stays on the page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 400));

    render(<TeacherForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Omar' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.invalid);
    expect(push).not.toHaveBeenCalled();
  });

  it('returns to login when the session has expired', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401));

    render(<TeacherForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Omar' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    render(<TeacherForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Omar' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.network);
  });
});
