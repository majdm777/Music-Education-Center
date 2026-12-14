'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { GradeSummary } from '@mec/shared';
import { Alert, Button, Checkbox, FormField, Input, Label } from '@/components/ui';
import { gradeInputFromForm } from '@/lib/grades';

export interface GradeFormLabels {
  name: string;
  rate: string;
  rateHint: string;
  sortOrder: string;
  sortOrderHint: string;
  active: string;
  activeHint: string;
  save: string;
  saving: string;
  cancel: string;
  invalid: string;
  conflict: string;
  error: string;
  network: string;
}

export function GradeForm({
  mode,
  grade,
  labels,
}: {
  mode: 'create' | 'edit';
  grade?: GradeSummary;
  labels: GradeFormLabels;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = gradeInputFromForm({
      name: String(formData.get('name') ?? ''),
      rate: String(formData.get('rate') ?? ''),
      sortOrder: String(formData.get('sortOrder') ?? ''),
      isActive: formData.get('isActive') === 'on',
    });

    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        mode === 'create' ? '/api/grades' : `/api/grades/${grade?.id ?? ''}`,
        {
          method: mode === 'create' ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        },
      );

      if (response.status === 401) {
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        if (response.status === 409) {
          setError(labels.conflict);
        } else {
          setError(response.status === 400 ? labels.invalid : labels.error);
        }
        return;
      }

      // Grades have no profile page, so saving returns to the list.
      router.push('/subjects/grades');
      router.refresh();
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="flex max-w-3xl flex-col gap-5" onSubmit={onSubmit} aria-busy={pending}>
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="grade-name" label={labels.name} required className="sm:col-span-2">
          <Input name="name" defaultValue={grade?.name ?? ''} maxLength={60} required />
        </FormField>

        <FormField id="grade-rate" label={labels.rate} hint={labels.rateHint} required>
          <Input
            name="rate"
            type="number"
            min="0.001"
            max="100"
            step="0.001"
            inputMode="decimal"
            defaultValue={grade?.rate ?? ''}
            dir="ltr"
            required
          />
        </FormField>

        <FormField id="grade-sortOrder" label={labels.sortOrder} hint={labels.sortOrderHint}>
          <Input
            name="sortOrder"
            type="number"
            min="0"
            max="1000"
            step="1"
            inputMode="numeric"
            defaultValue={grade?.sortOrder ?? 0}
            dir="ltr"
          />
        </FormField>

        <div className="flex items-start gap-2 sm:col-span-2">
          <Checkbox
            id="grade-isActive"
            name="isActive"
            defaultChecked={grade?.isActive ?? true}
            className="mt-0.5"
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="grade-isActive">{labels.active}</Label>
            <p className="text-xs text-ink-muted">{labels.activeHint}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? labels.saving : labels.save}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => router.push('/subjects/grades')}
        >
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
