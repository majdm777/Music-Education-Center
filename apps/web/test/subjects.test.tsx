// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SubjectSummary } from '@mec/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const refresh = vi.fn();
const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh, replace }),
  usePathname: () => '/subjects',
}));

import { SubjectForm } from '@/components/admin/subject-form';
import { SubjectsFilters } from '@/components/admin/subjects-filters';
import { SubjectsTable } from '@/components/admin/subjects-table';
import { formatCurrency } from '@/lib/format';
import {
  hasSubjectFilters,
  parseSubjectFilters,
  subjectInputFromForm,
  subjectsHref,
} from '@/lib/subjects';

const PIANO: SubjectSummary = {
  id: 'subject_1',
  name: 'Piano',
  type: 'MUSIC',
  groupPrice: 40,
  oneOnOnePrice: 60,
  monthlySessions: 4,
  groupMinutes: 45,
  oneOnOneMinutes: 30,
  isActive: true,
  createdAt: '2026-12-15T08:00:00.000Z',
  updatedAt: '2026-12-15T09:30:00.000Z',
};

const filterLabels = {
  search: 'Search',
  searchPlaceholder: 'Subject name',
  type: 'Type',
  typeAll: 'All types',
  typeMusic: 'Music',
  typeEducation: 'Education',
  filter: 'Filter',
  clear: 'Clear',
};

const tableLabels = {
  caption: 'Subjects and prices',
  subject: 'Subject',
  type: 'Type',
  groupPrice: 'Group',
  oneOnOnePrice: 'One-on-one',
  defaults: 'Defaults',
  status: 'Status',
  active: 'Active',
  inactive: 'Inactive',
  notProvided: 'Not set',
  edit: 'Edit',
  typeLabels: { MUSIC: 'Music', EDUCATION: 'Education' },
  sessionsText: (count: number) => `${count} sessions/month`,
  minutesText: (group: number | null, oneOnOne: number | null) =>
    `Lesson length ${group ?? '—'} / ${oneOnOne ?? '—'} min`,
  emptyTitle: 'No subjects yet',
  emptyBody: 'Add the first subject.',
  emptyFilteredTitle: 'No subjects match',
  emptyFilteredBody: 'Try another search.',
};

const formLabels = {
  name: 'Subject name',
  type: 'Type',
  typeMusic: 'Music',
  typeEducation: 'Education',
  groupPrice: 'Group price',
  oneOnOnePrice: 'One-on-one price',
  priceHint: 'At least the group price.',
  monthlySessions: 'Sessions per month',
  monthlySessionsHint: 'Music only.',
  groupMinutes: 'Group lesson minutes',
  oneOnOneMinutes: 'One-on-one lesson minutes',
  minutesHint: 'Optional.',
  active: 'Active subject',
  activeHint: 'Hidden from new enrollments when off.',
  save: 'Save subject',
  saving: 'Saving…',
  cancel: 'Cancel',
  invalid: 'Some details are not valid.',
  conflict: 'A subject with this name already exists.',
  typeLocked: 'This subject has enrollments and cannot change type.',
  error: 'Could not save the subject.',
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

describe('subject filter helpers', () => {
  it('defaults to every type on the first page', () => {
    expect(parseSubjectFilters({})).toEqual({ search: '', status: 'all', page: 1 });
  });

  it('reads the first value, normalizes the search, and rejects bad values', () => {
    expect(
      parseSubjectFilters({
        search: '  Piano  ',
        type: ['MUSIC', 'EDUCATION'],
        page: '2',
      }),
    ).toEqual({ search: 'Piano', status: 'MUSIC', page: 2 });

    expect(parseSubjectFilters({ type: 'SPORT', page: '0' })).toEqual({
      search: '',
      status: 'all',
      page: 1,
    });
    expect(parseSubjectFilters({ page: 'abc' }).page).toBe(1);
  });

  it('detects a filter that differs from the defaults', () => {
    expect(hasSubjectFilters({ search: '', status: 'all', page: 1 })).toBe(false);
    expect(hasSubjectFilters({ search: 'Piano', status: 'all', page: 1 })).toBe(true);
    expect(hasSubjectFilters({ search: '', status: 'MUSIC', page: 1 })).toBe(true);
  });

  it('builds URLs that keep the filters and use the type parameter', () => {
    expect(subjectsHref({ search: '', status: 'all', page: 1 })).toBe('/subjects');
    expect(subjectsHref({ search: 'Piano', status: 'all', page: 1 })).toBe(
      '/subjects?search=Piano',
    );
    expect(subjectsHref({ search: '', status: 'EDUCATION', page: 1 }, 2)).toBe(
      '/subjects?type=EDUCATION&page=2',
    );
    expect(subjectsHref({ search: 'Math', status: 'MUSIC', page: 2 })).toBe(
      '/subjects?search=Math&type=MUSIC&page=2',
    );
  });

  it('converts form strings to a payload and drops music fields for education', () => {
    expect(
      subjectInputFromForm({
        name: '  Piano ',
        type: 'MUSIC',
        groupPrice: '40.5',
        oneOnOnePrice: '60',
        monthlySessions: '4',
        groupMinutes: '',
        oneOnOneMinutes: '30',
        isActive: false,
      }),
    ).toEqual({
      name: 'Piano',
      type: 'MUSIC',
      groupPrice: 40.5,
      oneOnOnePrice: 60,
      monthlySessions: 4,
      groupMinutes: null,
      oneOnOneMinutes: 30,
      isActive: false,
    });

    expect(
      subjectInputFromForm({
        name: 'Math',
        type: 'EDUCATION',
        groupPrice: '20',
        oneOnOnePrice: '30',
        monthlySessions: '8',
        groupMinutes: '45',
        oneOnOneMinutes: '45',
        isActive: true,
      }),
    ).toMatchObject({ type: 'EDUCATION', monthlySessions: null });
  });
});

describe('subjects filters', () => {
  it('renders a GET form with the type select and no clear link by default', () => {
    const { container } = render(
      <SubjectsFilters filters={{ search: '', status: 'all', page: 1 }} labels={filterLabels} />,
    );
    const form = container.querySelector('form');

    expect(form?.getAttribute('action')).toBe('/subjects');
    expect(form?.getAttribute('method')).toBe('get');
    expect(form?.querySelector('select[name="type"]')).toBeTruthy();
    expect(screen.getByRole('option', { name: filterLabels.typeEducation })).toBeDefined();
    expect(screen.queryByRole('link', { name: filterLabels.clear })).toBeNull();
  });

  it('shows a clear link when a filter is active', () => {
    render(
      <SubjectsFilters
        filters={{ search: 'Piano', status: 'MUSIC', page: 1 }}
        labels={filterLabels}
      />,
    );

    const clear = screen.getByRole('link', { name: filterLabels.clear });
    expect(clear.getAttribute('href')).toBe('/subjects');
    expect(screen.getByDisplayValue('Piano')).toBeDefined();
  });
});

describe('subjects table', () => {
  it('shows the empty state with the add action only when unfiltered', () => {
    const { rerender } = render(
      <SubjectsTable
        subjects={[]}
        labels={tableLabels}
        locale="en"
        filtered={false}
        emptyAction={<a>Add</a>}
      />,
    );

    expect(screen.getByText(tableLabels.emptyTitle)).toBeDefined();
    expect(screen.getByText('Add')).toBeDefined();

    rerender(
      <SubjectsTable
        subjects={[]}
        labels={tableLabels}
        locale="en"
        filtered
        emptyAction={<a>Add</a>}
      />,
    );

    expect(screen.getByText(tableLabels.emptyFilteredTitle)).toBeDefined();
    expect(screen.queryByText('Add')).toBeNull();
  });

  it('renders prices, type, defaults and status for each subject', () => {
    const math: SubjectSummary = {
      ...PIANO,
      id: 'subject_2',
      name: 'Math',
      type: 'EDUCATION',
      groupPrice: 20,
      oneOnOnePrice: 30,
      monthlySessions: null,
      groupMinutes: null,
      oneOnOneMinutes: null,
      isActive: false,
    };

    render(
      <SubjectsTable subjects={[PIANO, math]} labels={tableLabels} locale="en" filtered={false} />,
    );

    expect(screen.getByRole('link', { name: 'Piano' }).getAttribute('href')).toBe(
      '/subjects/subject_1/edit',
    );
    expect(screen.getAllByText(formatCurrency(40, 'en'))).toHaveLength(1);
    expect(screen.getAllByText(formatCurrency(30, 'en'))).toHaveLength(1);
    expect(screen.getAllByText(tableLabels.typeLabels.MUSIC)).toHaveLength(1);
    expect(screen.getAllByText(tableLabels.typeLabels.EDUCATION)).toHaveLength(1);
    expect(screen.getByText('4 sessions/month')).toBeDefined();
    expect(screen.getByText('Lesson length 45 / 30 min')).toBeDefined();
    expect(screen.getByText(tableLabels.notProvided)).toBeDefined();
    expect(screen.getByText(tableLabels.active)).toBeDefined();
    expect(screen.getByText(tableLabels.inactive)).toBeDefined();
    // Two row links plus the visually hidden column heading.
    expect(screen.getAllByText(tableLabels.edit)).toHaveLength(3);
  });
});

describe('subject form', () => {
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

  it('renders an empty create form with music selected and its session field', () => {
    const { container } = render(<SubjectForm mode="create" labels={formLabels} />);

    expect(container.querySelector('input[name="name"]')?.hasAttribute('required')).toBe(true);
    expect((container.querySelector('select[name="type"]') as HTMLSelectElement).value).toBe(
      'MUSIC',
    );
    expect(container.querySelector('input[name="monthlySessions"]')).toBeTruthy();
    // A music subject may have no default allowance, so the field is optional.
    expect(container.querySelector('input[name="monthlySessions"]')?.hasAttribute('required')).toBe(
      false,
    );
    expect(container.querySelector('input[name="groupPrice"]')?.getAttribute('dir')).toBe('ltr');
    expect(container.querySelector('input[name="isActive"]')?.hasAttribute('checked')).toBe(true);
    expect(screen.getByRole('button', { name: formLabels.save })).toBeDefined();
  });

  it('hides the session field when the type changes to education', () => {
    const { container } = render(<SubjectForm mode="create" labels={formLabels} />);

    expect(container.querySelector('input[name="monthlySessions"]')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^type/i), { target: { value: 'EDUCATION' } });

    expect(container.querySelector('input[name="monthlySessions"]')).toBeNull();
  });

  it('keeps an edited session allowance across type changes', () => {
    const { container } = render(<SubjectForm mode="edit" subject={PIANO} labels={formLabels} />);

    fireEvent.change(screen.getByLabelText(/sessions per month/i), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText(/^type/i), { target: { value: 'EDUCATION' } });
    expect(container.querySelector('input[name="monthlySessions"]')).toBeNull();

    fireEvent.change(screen.getByLabelText(/^type/i), { target: { value: 'MUSIC' } });
    expect(screen.getByLabelText(/sessions per month/i)).toHaveProperty('value', '8');
  });

  it('fills the edit form from the subject record', () => {
    render(<SubjectForm mode="edit" subject={PIANO} labels={formLabels} />);

    expect(screen.getByLabelText(/subject name/i)).toHaveProperty('value', 'Piano');
    expect(screen.getByLabelText(/group price/i)).toHaveProperty('value', '40');
    expect(screen.getByLabelText(/one-on-one price/i)).toHaveProperty('value', '60');
    expect(screen.getByLabelText(/sessions per month/i)).toHaveProperty('value', '4');
  });

  it('posts numbers and returns to the price book', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ subject: PIANO }, 201));

    render(<SubjectForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/subject name/i), { target: { value: '  Guitar ' } });
    fireEvent.change(screen.getByLabelText(/group price/i), { target: { value: '45.5' } });
    fireEvent.change(screen.getByLabelText(/one-on-one price/i), { target: { value: '70' } });
    fireEvent.change(screen.getByLabelText(/sessions per month/i), {
      target: { value: '4' },
    });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/subjects'));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/subjects',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({
      name: 'Guitar',
      type: 'MUSIC',
      groupPrice: 45.5,
      oneOnOnePrice: 70,
      monthlySessions: 4,
      groupMinutes: null,
      oneOnOneMinutes: null,
      isActive: true,
    });
    expect(refresh).toHaveBeenCalled();
  });

  it('sends an education subject without a session allowance', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ subject: PIANO }));

    render(<SubjectForm mode="edit" subject={PIANO} labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/^type/i), { target: { value: 'EDUCATION' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/subjects'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/subjects/subject_1',
      expect.objectContaining({ method: 'PATCH' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({ type: 'EDUCATION', monthlySessions: null });
  });

  it('explains a duplicate name and stays on the page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Conflict' }, 409));

    render(<SubjectForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/subject name/i), { target: { value: 'Piano' } });
    fireEvent.change(screen.getByLabelText(/group price/i), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText(/one-on-one price/i), { target: { value: '60' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.conflict);
    expect(push).not.toHaveBeenCalled();
  });

  it('saves a music subject that has no session allowance', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ subject: { ...PIANO, monthlySessions: null } }));

    render(
      <SubjectForm mode="edit" subject={{ ...PIANO, monthlySessions: null }} labels={formLabels} />,
    );
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/subjects'));
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({ type: 'MUSIC', monthlySessions: null });
  });

  it('explains why a type change is locked', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { message: 'A subject with enrollments cannot change type.', code: 'SUBJECT_TYPE_LOCKED' },
        409,
      ),
    );

    render(<SubjectForm mode="edit" subject={PIANO} labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/^type/i), { target: { value: 'EDUCATION' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.typeLocked);
    expect(push).not.toHaveBeenCalled();
  });

  it('explains an invalid form', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 400));

    render(<SubjectForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/subject name/i), { target: { value: 'Piano' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.invalid);
    expect(push).not.toHaveBeenCalled();
  });

  it('returns to login when the session has expired', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401));

    render(<SubjectForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/subject name/i), { target: { value: 'Piano' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    render(<SubjectForm mode="create" labels={formLabels} />);
    fireEvent.change(screen.getByLabelText(/subject name/i), { target: { value: 'Piano' } });
    fireEvent.submit(screen.getByRole('button', { name: formLabels.save }).closest('form')!);

    expect((await screen.findByRole('alert')).textContent).toContain(formLabels.network);
  });
});
