// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GradeSummary } from '@mec/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const refresh = vi.fn();
const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh, replace }),
  usePathname: () => '/subjects/grades',
}));

import { GradeForm } from '@/components/admin/grade-form';
import { GradesFilters } from '@/components/admin/grades-filters';
import { GradesTable } from '@/components/admin/grades-table';
import { gradeInputFromForm, gradesHref, hasGradeFilters, parseGradeFilters } from '@/lib/grades';

const GRADE: GradeSummary = {
  id: 'grade_1',
  name: 'Grade 3',
  rate: 1.2,
  sortOrder: 6,
  isActive: true,
  createdAt: '2026-12-16T08:00:00.000Z',
  updatedAt: '2026-12-16T09:30:00.000Z',
};

const filterLabels = {
  search: 'Search',
  searchPlaceholder: 'Grade name',
  status: 'Status',
  statusActive: 'Active',
  statusInactive: 'Inactive',
  statusAll: 'All',
  filter: 'Filter',
  clear: 'Clear',
};

const tableLabels = {
  caption: 'Grade levels',
  grade: 'Grade',
  rate: 'Rate',
  order: 'Order',
  status: 'Status',
  active: 'Active',
  inactive: 'Inactive',
  edit: 'Edit',
  emptyTitle: 'No grade levels yet',
  emptyBody: 'Add the first grade.',
  emptyFilteredTitle: 'No grade levels match',
  emptyFilteredBody: 'Try another search.',
};

const formLabels = {
  name: 'Grade name',
  rate: 'Rate multiplier',
  rateHint: 'Multiplies an education subject price.',
  sortOrder: 'Display order',
  sortOrderHint: 'Lower numbers come first.',
  active: 'Active grade',
  activeHint: 'Hidden from new enrollments when off.',
  save: 'Save grade',
  saving: 'Saving…',
  cancel: 'Cancel',
  invalid: 'Some details are not valid.',
  conflict: 'A grade with this name already exists.',
  error: 'Could not save the grade.',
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

describe('grade filter helpers', () => {
  it('defaults to active grades on the first page', () => {
    expect(parseGradeFilters({})).toEqual({ search: '', status: 'active', page: 1 });
  });

  it('reads the first value, normalizes the search, and rejects bad values', () => {
    expect(
      parseGradeFilters({ search: '  Grade 3  ', status: ['inactive', 'all'], page: '2' }),
    ).toEqual({ search: 'Grade 3', status: 'inactive', page: 2 });

    expect(parseGradeFilters({ status: 'deleted', page: '0' })).toEqual({
      search: '',
      status: 'active',
      page: 1,
    });
    expect(parseGradeFilters({ page: 'abc' }).page).toBe(1);
  });

  it('caps the search length', () => {
    expect(parseGradeFilters({ search: 'x'.repeat(200) }).search).toHaveLength(120);
  });

  it('detects a filter that differs from the defaults', () => {
    expect(hasGradeFilters({ search: '', status: 'active', page: 1 })).toBe(false);
    expect(hasGradeFilters({ search: 'Grade', status: 'active', page: 1 })).toBe(true);
    expect(hasGradeFilters({ search: '', status: 'inactive', page: 1 })).toBe(true);
  });

  it('builds URLs under the subjects section that keep the current filters', () => {
    expect(gradesHref({ search: '', status: 'active', page: 1 })).toBe('/subjects/grades');
    expect(gradesHref({ search: 'Grade 3', status: 'active', page: 1 })).toBe(
      '/subjects/grades?search=Grade+3',
    );
    expect(gradesHref({ search: '', status: 'inactive', page: 1 }, 2)).toBe(
      '/subjects/grades?status=inactive&page=2',
    );
  });

  it('converts form strings to an API payload', () => {
    expect(
      gradeInputFromForm({
        name: '  Grade 4 ',
        rate: '1.250',
        sortOrder: '7',
        isActive: false,
      }),
    ).toEqual({
      name: 'Grade 4',
      rate: 1.25,
      sortOrder: 7,
      isActive: false,
    });
    expect(gradeInputFromForm({ name: 'KG1', rate: '', sortOrder: '', isActive: true })).toEqual({
      name: 'KG1',
      rate: 0,
      sortOrder: 0,
      isActive: true,
    });
  });
});

describe('grades filters', () => {
  it('renders a GET form with the current values and no clear link by default', () => {
    const { container } = render(
      <GradesFilters filters={{ search: '', status: 'active', page: 1 }} labels={filterLabels} />,
    );
    const form = container.querySelector('form');

    expect(form?.getAttribute('action')).toBe('/subjects/grades');
    expect(form?.getAttribute('method')).toBe('get');
    expect(form?.querySelector('input[name="search"]')).toBeTruthy();
    expect(form?.querySelector('select[name="status"]')).toBeTruthy();
    expect(screen.getByRole('option', { name: filterLabels.statusInactive })).toBeDefined();
    expect(screen.queryByRole('link', { name: filterLabels.clear })).toBeNull();
  });

  it('shows a clear link when a filter is active', () => {
    render(
      <GradesFilters
        filters={{ search: 'Grade', status: 'inactive', page: 1 }}
        labels={filterLabels}
      />,
    );

    const clear = screen.getByRole('link', { name: filterLabels.clear });
    expect(clear.getAttribute('href')).toBe('/subjects/grades');
    expect(screen.getByDisplayValue('Grade')).toBeDefined();
  });
});

describe('grades table', () => {
  it('shows the empty state with the add action only when unfiltered', () => {
    const { rerender } = render(
      <GradesTable
        grades={[]}
        labels={tableLabels}
        locale="en"
        filtered={false}
        emptyAction={<a>Add</a>}
      />,
    );

    expect(screen.getByText(tableLabels.emptyTitle)).toBeDefined();
    expect(screen.getByText('Add')).toBeDefined();

    rerender(
      <GradesTable
        grades={[]}
        labels={tableLabels}
        locale="en"
        filtered
        emptyAction={<a>Add</a>}
      />,
    );

    expect(screen.getByText(tableLabels.emptyFilteredTitle)).toBeDefined();
    expect(screen.queryByText('Add')).toBeNull();
  });

  it('renders each grade with its rate, order and status', () => {
    const inactive: GradeSummary = {
      ...GRADE,
      id: 'grade_2',
      name: 'KG1',
      rate: 1,
      sortOrder: 1,
      isActive: false,
    };

    const { container } = render(
      <GradesTable grades={[GRADE, inactive]} labels={tableLabels} locale="en" filtered={false} />,
    );

    expect(screen.getByRole('link', { name: 'Grade 3' }).getAttribute('href')).toBe(
      '/subjects/grades/grade_1/edit',
    );
    expect(container.textContent).toContain('×1.200');
    expect(container.textContent).toContain('×1.000');
    expect(screen.getByText('6')).toBeDefined();
    // Two row links plus the visually hidden column heading.
    expect(screen.getAllByText(tableLabels.edit)).toHaveLength(3);
    expect(screen.getByText(tableLabels.active)).toBeDefined();
    expect(screen.getByText(tableLabels.inactive)).toBeDefined();
  });
});

describe('grade form', () => {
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

  it('renders an empty create form with a required name, rate and order zero', () => {
    const { container } = render(<GradeForm mode="create" labels={formLabels} />);

    expect(container.querySelector('input[name="name"]')?.hasAttribute('required')).toBe(true);
    expect(container.querySelector('input[name="rate"]')?.hasAttribute('required')).toBe(true);
    expect(container.querySelector('input[name="rate"]')?.getAttribute('dir')).toBe('ltr');
    expect(screen.getByLabelText(/display order/i)).toHaveProperty('value', '0');
    expect(container.querySelector('input[name="isActive"]')?.hasAttribute('checked')).toBe(true);
    expect(screen.getByRole('button', { name: formLabels.save })).toBeDefined();
  });

  it('fills the edit form from the grade record', () => {
    render(<GradeForm mode="edit" grade={GRADE} labels={formLabels} />);

    expect(screen.getByLabelText(/grade name/i)).toHaveProperty('value', 'Grade 3');
    expect(screen.getByLabelText(/rate multiplier/i)).toHaveProperty('value', '1.2');
    expect(screen.getByLabelText(/display order/i)).toHaveProperty('value', '6');
  });

  it('posts the payload and returns to the grade list', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ grade: GRADE }, 201));

    render(<GradeForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/grade name/i), {
      target: { value: '  Grade 4  ' },
    });
    fireEvent.change(screen.getByLabelText(/rate multiplier/i), { target: { value: '1.250' } });
    fireEvent.change(screen.getByLabelText(/display order/i), { target: { value: '7' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/subjects/grades'));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/grades',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({
      name: 'Grade 4',
      rate: 1.25,
      sortOrder: 7,
      isActive: true,
    });
    expect(refresh).toHaveBeenCalled();
  });

  it('sends an inactive grade when the checkbox is cleared', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ grade: GRADE }));

    const { container } = render(<GradeForm mode="edit" grade={GRADE} labels={formLabels} />);
    fireEvent.click(container.querySelector('input[name="isActive"]')!);
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/subjects/grades'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/grades/grade_1',
      expect.objectContaining({ method: 'PATCH' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({ isActive: false });
  });

  it('explains a duplicate name and stays on the page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Conflict' }, 409));

    render(<GradeForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/grade name/i), { target: { value: 'Grade 3' } });
    fireEvent.change(screen.getByLabelText(/rate multiplier/i), { target: { value: '1.2' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.conflict);
    expect(push).not.toHaveBeenCalled();
  });

  it('explains an invalid form and stays on the page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 400));

    render(<GradeForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/grade name/i), { target: { value: 'Grade 3' } });
    fireEvent.change(screen.getByLabelText(/rate multiplier/i), { target: { value: '0' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.invalid);
    expect(push).not.toHaveBeenCalled();
  });

  it('returns to login when the session has expired', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401));

    render(<GradeForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/grade name/i), { target: { value: 'Grade 3' } });
    fireEvent.change(screen.getByLabelText(/rate multiplier/i), { target: { value: '1.2' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    render(<GradeForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/grade name/i), { target: { value: 'Grade 3' } });
    fireEvent.change(screen.getByLabelText(/rate multiplier/i), { target: { value: '1.2' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.network);
    expect(push).not.toHaveBeenCalled();
  });
});
