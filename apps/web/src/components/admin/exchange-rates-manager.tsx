'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil } from 'lucide-react';
import type { ExchangeRateSummary } from '@mec/shared';
import { exchangeRateInputFromForm, type ExchangeRateFormValues } from '@/lib/exchange-rates';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import type { Locale } from '@/i18n/config';
import { Alert, Button, EmptyState, FormField, Input } from '@/components/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface Labels {
  add: string;
  caption: string;
  date: string;
  rate: string;
  updated: string;
  edit: string;
  emptyTitle: string;
  emptyBody: string;
  createTitle: string;
  editTitle: string;
  effectiveDate: string;
  lbpPerUsd: string;
  save: string;
  saving: string;
  cancel: string;
  createSuccess: string;
  updateSuccess: string;
  saveError: string;
  duplicateDate: string;
  invalidDate: string;
}

interface Props {
  rates: ExchangeRateSummary[];
  locale: Locale;
  labels: Labels;
}

const EMPTY_FORM: ExchangeRateFormValues = { lbpPerUsd: '', effectiveDate: '' };

function formFromRate(rate: ExchangeRateSummary): ExchangeRateFormValues {
  return { lbpPerUsd: String(rate.lbpPerUsd), effectiveDate: rate.effectiveDate };
}

export function ExchangeRatesManager({ rates, locale, labels }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<ExchangeRateSummary | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState<ExchangeRateFormValues>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setValues(EMPTY_FORM);
    setError(null);
    setNotice(null);
    setShowForm(true);
  }

  function openEdit(rate: ExchangeRateSummary) {
    setEditing(rate);
    setValues(formFromRate(rate));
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
    const url = isCreate ? '/api/exchange-rates' : `/api/exchange-rates/${editing.id}`;

    try {
      const response = await fetch(url, {
        method: isCreate ? 'POST' : 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(exchangeRateInputFromForm(values)),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        const message = body?.message ?? '';
        if (response.status === 409 || message.toLowerCase().includes('already exists')) {
          setError(labels.duplicateDate);
        } else if (response.status === 400 && message.toLowerCase().includes('date')) {
          setError(labels.invalidDate);
        } else {
          setError(labels.saveError);
        }
        return;
      }

      setShowForm(false);
      setEditing(null);
      setValues(EMPTY_FORM);
      setNotice(isCreate ? labels.createSuccess : labels.updateSuccess);
      router.refresh();
    } catch {
      setError(labels.saveError);
    } finally {
      setSaving(false);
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

      {showForm ? (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card"
        >
          <h2 className="text-base font-semibold text-ink">
            {editing ? labels.editTitle : labels.createTitle}
          </h2>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={labels.effectiveDate} id="exchange-rate-date">
              <Input
                type="date"
                required
                value={values.effectiveDate}
                onChange={(event) =>
                  setValues((current) => ({ ...current, effectiveDate: event.target.value }))
                }
              />
            </FormField>
            <FormField label={labels.lbpPerUsd} id="exchange-rate-lbp">
              <Input
                type="number"
                inputMode="decimal"
                min={1}
                step="0.01"
                required
                value={values.lbpPerUsd}
                onChange={(event) =>
                  setValues((current) => ({ ...current, lbpPerUsd: event.target.value }))
                }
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

      {rates.length === 0 ? (
        <EmptyState title={labels.emptyTitle} description={labels.emptyBody} />
      ) : (
        <Table scrollLabel={labels.caption}>
          <TableHeader>
            <TableRow>
              <TableHead>{labels.date}</TableHead>
              <TableHead>{labels.rate}</TableHead>
              <TableHead>{labels.updated}</TableHead>
              <TableHead className="w-24">{labels.edit}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rates.map((rate) => (
              <TableRow key={rate.id}>
                <TableCell className="font-medium text-ink">
                  {formatDate(rate.effectiveDate, locale)}
                </TableCell>
                <TableCell>{formatNumber(rate.lbpPerUsd, locale)}</TableCell>
                <TableCell className="text-ink-muted">
                  {formatDateTime(rate.updatedAt, locale)}
                </TableCell>
                <TableCell>
                  <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(rate)}>
                    <Pencil aria-hidden="true" className="size-4" />
                    {labels.edit}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
