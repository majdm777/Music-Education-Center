import Link from 'next/link';
import { Button, FormField, Input, Select } from '@/components/ui';

export interface ListFilterOption {
  value: string;
  label: string;
}

export interface ListFiltersLabels {
  search: string;
  searchPlaceholder: string;
  status: string;
  filter: string;
  clear: string;
}

/**
 * A plain GET form, so filtering works before hydration and the browser keeps
 * the result in the URL for bookmarking and the back button.
 */
export function ListFilters({
  action,
  idPrefix,
  search,
  status,
  statusName = 'status',
  statusOptions,
  clearHref,
  showClear,
  labels,
}: {
  action: string;
  /** Prefixes the control ids so two lists on one page cannot clash. */
  idPrefix: string;
  search: string;
  status: string;
  /** Query parameter that carries the status; the subjects list uses `type`. */
  statusName?: string;
  statusOptions: readonly ListFilterOption[];
  clearHref: string;
  showClear: boolean;
  labels: ListFiltersLabels;
}) {
  return (
    <form
      action={action}
      method="get"
      className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end"
    >
      <FormField id={`${idPrefix}-search`} label={labels.search}>
        <Input
          name="search"
          type="search"
          defaultValue={search}
          placeholder={labels.searchPlaceholder}
          autoComplete="off"
        />
      </FormField>

      <FormField id={`${idPrefix}-status`} label={labels.status}>
        <Select name={statusName} defaultValue={status}>
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="flex items-center gap-2 pb-0.5">
        <Button type="submit">{labels.filter}</Button>
        {showClear ? (
          <Link
            href={clearHref}
            className="inline-flex h-10 items-center rounded-md px-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            {labels.clear}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
