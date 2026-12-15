import Link from 'next/link';
import { EXPENSE_CATEGORIES } from '@mec/shared';
import { Button, FormField, Select } from '@/components/ui';
import { expensesHref, type ExpenseFilters } from '@/lib/expenses';

interface Labels {
  status: string;
  statusActive: string;
  statusVoided: string;
  statusAll: string;
  category: string;
  categoryAll: string;
  filter: string;
  clear: string;
  categories: Record<string, string>;
}

export function ExpensesFilters({
  filters,
  labels,
  ratePage = 1,
}: {
  filters: ExpenseFilters;
  labels: Labels;
  ratePage?: number;
}) {
  const showClear = filters.status !== 'active' || Boolean(filters.category);
  return (
    <form
      action="/expenses"
      method="get"
      className="grid gap-3 sm:grid-cols-[12rem_12rem_auto] sm:items-end"
    >
      {ratePage > 1 ? <input type="hidden" name="ratePage" value={ratePage} /> : null}
      <FormField id="expense-status" label={labels.status}>
        <Select name="status" defaultValue={filters.status}>
          <option value="active">{labels.statusActive}</option>
          <option value="voided">{labels.statusVoided}</option>
          <option value="all">{labels.statusAll}</option>
        </Select>
      </FormField>

      <FormField id="expense-category" label={labels.category}>
        <Select name="category" defaultValue={filters.category ?? ''}>
          <option value="">{labels.categoryAll}</option>
          {EXPENSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {labels.categories[cat] ?? cat}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="flex items-center gap-2 pb-0.5">
        <Button type="submit">{labels.filter}</Button>
        {showClear ? (
          <Link
            href={expensesHref({ status: 'active', page: 1 }, 1, ratePage)}
            className="inline-flex h-10 items-center rounded-md px-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            {labels.clear}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
