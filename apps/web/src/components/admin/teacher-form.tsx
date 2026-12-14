'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { TeacherSummary } from '@mec/shared';
import { Alert, Button, Checkbox, FormField, Input, Label, Textarea } from '@/components/ui';
import { teacherInputFromForm } from '@/lib/teachers';

export interface TeacherFormLabels {
  fullName: string;
  phone: string;
  payNotes: string;
  payNotesHint: string;
  active: string;
  activeHint: string;
  save: string;
  saving: string;
  cancel: string;
  invalid: string;
  error: string;
  network: string;
}

export function TeacherForm({
  mode,
  teacher,
  labels,
}: {
  mode: 'create' | 'edit';
  teacher?: TeacherSummary;
  labels: TeacherFormLabels;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = teacherInputFromForm({
      fullName: String(formData.get('fullName') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      payNotes: String(formData.get('payNotes') ?? ''),
      isActive: formData.get('isActive') === 'on',
    });

    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        mode === 'create' ? '/api/teachers' : `/api/teachers/${teacher?.id ?? ''}`,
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
        setError(response.status === 400 ? labels.invalid : labels.error);
        return;
      }

      // Teachers have no profile page, so saving returns to the list.
      router.push('/teachers');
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
        <FormField id="teacher-fullName" label={labels.fullName} required className="sm:col-span-2">
          <Input
            name="fullName"
            defaultValue={teacher?.fullName ?? ''}
            autoComplete="name"
            required
          />
        </FormField>

        <FormField id="teacher-phone" label={labels.phone} className="sm:col-span-2">
          <Input
            name="phone"
            type="tel"
            defaultValue={teacher?.phone ?? ''}
            autoComplete="tel"
            dir="ltr"
          />
        </FormField>

        <FormField
          id="teacher-payNotes"
          label={labels.payNotes}
          hint={labels.payNotesHint}
          className="sm:col-span-2"
        >
          <Textarea name="payNotes" defaultValue={teacher?.payNotes ?? ''} rows={4} />
        </FormField>

        <div className="flex items-start gap-2 sm:col-span-2">
          <Checkbox
            id="teacher-isActive"
            name="isActive"
            defaultChecked={teacher?.isActive ?? true}
            className="mt-0.5"
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="teacher-isActive">{labels.active}</Label>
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
          onClick={() => router.push('/teachers')}
        >
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
