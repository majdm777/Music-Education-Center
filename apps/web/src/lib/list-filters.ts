/** Query parameters as Next passes them to a server page. */
export type ListSearchParams = Record<string, string | string[] | undefined>;

export interface ListFilters<Status extends string = string> {
  search: string;
  status: Status;
  page: number;
}

export function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads a search term, trimming it and capping its length. */
export function parseSearch(value: string | string[] | undefined, maxLength = 120): string {
  return (firstValue(value) ?? '').trim().slice(0, maxLength);
}

/** Reads a page number; anything missing or invalid falls back to page one. */
export function parsePage(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(firstValue(value) ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function isOneOf<T extends string>(
  value: string | undefined,
  options: readonly T[],
): value is T {
  return options.includes(value as T);
}

/**
 * Normalizes list query parameters. Unknown values fall back to the defaults
 * so a hand-edited URL cannot break the list.
 */
export function parseListFilters<Status extends string>(
  params: ListSearchParams,
  statuses: readonly Status[],
  defaultStatus: Status,
): ListFilters<Status> {
  const search = parseSearch(params.search);
  const statusValue = firstValue(params.status);
  const status = isOneOf(statusValue, statuses) ? statusValue : defaultStatus;

  return { search, status, page: parsePage(params.page) };
}

/** True when the filter differs from the default active-only view. */
export function hasListFilters(filters: ListFilters): boolean {
  return filters.search.length > 0 || filters.status !== 'active';
}

/** Builds a list URL that keeps the current filters when moving between pages. */
export function listHref(path: string, filters: ListFilters, page: number = filters.page): string {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set('search', filters.search);
  }
  if (filters.status !== 'active') {
    params.set('status', filters.status);
  }
  if (page > 1) {
    params.set('page', String(page));
  }

  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Trims a form value and turns an empty string into null. */
export function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
