'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Ban } from 'lucide-react';
import { EXPENSE_CATEGORIES, type ExpenseCategory, type ExpenseSummary } from '@mec/shared';
import { expenseInputFromForm, type ExpenseFormValues } from '@/lib/expenses';
import { formatDate, formatNumber } from '@/lib/format';
import type { Locale } from '@/i18n/config';
import { Alert, Badge, Button, EmptyState, FormField, Input, Select } from '@/components/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface TeacherOption {
  id: string;
  fullName: string;
}

interface Labels {
  add: string;
  caption: string;
  date: string;
  category: string;
  description: string;
  amount: string;
  usd: string;
  teacher: string;
  status: string;
  active: string;
  voided: string;
  edit: string;
  void: string;
  voidConfirm: string;
  emptyTitle: string;
  emptyBody: string;
  createTitle: string;
  editTitle: string;
  formCategory: string;
  formDescription: string;
  formDate: string;
  formTeacher: string;
  teacherNone: string;
  notes: string;
  formAmount: string;
  currency: string;
  lbpPerUsd: string;
  save: string;
  saving: string;
  cancel: string;
  createSuccess: string;
  updateSuccess: string;
  voidSuccess: string;
  saveError: string;
  voidError: string;
  categories: Record<string, string>;
  currencies: Record<string, string>;
}

interface Props {
  expenses: ExpenseSummary[];
  teachers: TeacherOption[];
  locale: Locale;
  labels: Labels;
}

const EMPTY: ExpenseFormValues = {
  category: 'RENT',
  description: '',
  date: '',
  teacherId: '',
  notes: '',
  amount: '',
  currency: 'USD',
  lbpPerUsd: '',
};

function formFromExpense(expense: ExpenseSummary): ExpenseFormValues {
  return {
    category: expense.category,
    description: expense.description,
    date: expense.date,
    teacherId: expense.teacherId ?? '',
    notes: expense.notes ?? '',
    amount: String(expense.amount),
    currency: expense.currency,
    lbpPerUsd: String(expense.lbpPerUsd),
  };
}

export function ExpensesManager({ expenses, teachers, locale, labels }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<ExpenseSummary | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState<ExpenseFormValues>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setValues(EMPTY);
    setError(null);
    setNotice(null);
    setShowForm(true);
  }
  function openEdit(expense: ExpenseSummary) {
    setEditing(expense);
    setValues(formFromExpense(expense));
    setError(null);
    setNotice(null);
    setShowForm(true);
  }
  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditing(null);
    setError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    const isCreate = editing === null;
    const url = isCreate ? '/api/expenses' : `/api/expenses/${editing.id}`;
    try {
      const response = await fetch(url, {
        method: isCreate ? 'POST' : 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(expenseInputFromForm(values)),
      });
      if (!response.ok) {
        setError(labels.saveError);
        return;
      }
      setShowForm(false);
      setEditing(null);
      setValues(EMPTY);
      setNotice(isCreate ? labels.createSuccess : labels.updateSuccess);
      router.refresh();
    } catch {
      setError(labels.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function voidExpense(expense: ExpenseSummary) {
    if (!window.confirm(labels.voidConfirm)) return;
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/expenses/${expense.id}/void`, { method: 'POST' });
      if (!response.ok) {
        setError(labels.voidError);
        return;
      }
      setNotice(labels.voidSuccess);
      router.refresh();
    } catch {
      setError(labels.voidError);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button type="button" onClick={openCreate}>
          <Plus aria-hidden="true" className="size-4" />
          {labels.add}
        </Button>
      </div>

      {notice ? <Alert tone="success">{notice}</Alert> : null}
      {error && !showForm ? <Alert tone="danger">{error}</Alert> : null}

      {showForm ? (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card"
        >
          <h2 className="text-base font-semibold text-ink">
            {editing ? labels.editTitle : labels.createTitle}
          </h2>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label={labels.formCategory} id="expense-category">
              <Select
                value={values.category}
                onChange={(e) =>
                  setValues((c) => ({ ...c, category: e.target.value as ExpenseCategory }))
                }
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {labels.categories[cat] ?? cat}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label={labels.formDate} id="expense-date">
              <Input
                type="date"
                required
                value={values.date}
                onChange={(e) => setValues((c) => ({ ...c, date: e.target.value }))}
              />
            </FormField>
            <FormField label={labels.formDescription} id="expense-description">
              <Input
                required
                value={values.description}
                onChange={(e) => setValues((c) => ({ ...c, description: e.target.value }))}
              />
            </FormField>
            <FormField label={labels.formAmount} id="expense-amount">
              <Input
                type="number"
                inputMode="decimal"
                min={0.01}
                step="0.01"
                required
                value={values.amount}
                onChange={(e) => setValues((c) => ({ ...c, amount: e.target.value }))}
              />
            </FormField>
            <FormField label={labels.currency} id="expense-currency">
              <Select
                value={values.currency}
                onChange={(e) =>
                  setValues((c) => ({ ...c, currency: e.target.value as 'USD' | 'LBP' }))
                }
              >
                <option value="USD">{labels.currencies.USD}</option>
                <option value="LBP">{labels.currencies.LBP}</option>
              </Select>
            </FormField>
            <FormField label={labels.lbpPerUsd} id="expense-rate">
              <Input
                type="number"
                inputMode="decimal"
                min={1}
                step="0.01"
                required
                value={values.lbpPerUsd}
                onChange={(e) => setValues((c) => ({ ...c, lbpPerUsd: e.target.value }))}
              />
            </FormField>
            <FormField label={labels.formTeacher} id="expense-teacher">
              <Select
                value={values.teacherId}
                onChange={(e) => setValues((c) => ({ ...c, teacherId: e.target.value }))}
              >
                <option value="">{labels.teacherNone}</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.fullName}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label={labels.notes} id="expense-notes">
              <Input
                value={values.notes}
                onChange={(e) => setValues((c) => ({ ...c, notes: e.target.value }))}
              />
            </FormField>
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? labels.saving : labels.save}
            </Button>
            <Button type="button" variant="outline" onClick={closeForm} disabled={saving}>
              {labels.cancel}
            </Button>
          </div>
        </form>
      ) : null}

      {expenses.length === 0 ? (
        <EmptyState title={labels.emptyTitle} description={labels.emptyBody} />
      ) : (
        <Table scrollLabel={labels.caption}>
          <TableHeader>
            <TableRow>
              <TableHead>{labels.date}</TableHead>
              <TableHead>{labels.category}</TableHead>
              <TableHead>{labels.description}</TableHead>
              <TableHead>{labels.amount}</TableHead>
              <TableHead>{labels.usd}</TableHead>
              <TableHead>{labels.teacher}</TableHead>
              <TableHead>{labels.status}</TableHead>
              <TableHead className="w-32">{labels.edit}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell>{formatDate(expense.date, locale)}</TableCell>
                <TableCell>{labels.categories[expense.category] ?? expense.category}</TableCell>
                <TableCell className="font-medium text-ink">{expense.description}</TableCell>
                <TableCell>
                  {formatNumber(expense.amount, locale)} {labels.currencies[expense.currency]}
                </TableCell>
                <TableCell>{formatNumber(expense.amountUsd, locale)} USD</TableCell>
                <TableCell>{expense.teacherName ?? '—'}</TableCell>
                <TableCell>
                  <Badge variant={expense.voidedAt ? 'danger' : 'success'}>
                    {expense.voidedAt ? labels.voided : labels.active}
                  </Badge>
                </TableCell>
                <TableCell>
                  {!expense.voidedAt ? (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(expense)}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        {labels.edit}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => voidExpense(expense)}
                      >
                        <Ban aria-hidden="true" className="size-4" />
                        {labels.void}
                      </Button>
                    </div>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
