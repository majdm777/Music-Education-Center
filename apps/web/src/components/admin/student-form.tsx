'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { StudentDetailResponse, StudentSummary } from '@mec/shared';
import { Alert, Button, FormField, Input, Textarea } from '@/components/ui';
import { studentInputFromForm } from '@/lib/students';

export interface StudentFormLabels {
  fullName: string;
  birthDate: string;
  birthDateHint: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  school: string;
  notes: string;
  save: string;
  saving: string;
  cancel: string;
  invalid: string;
  error: string;
  network: string;
}

export function StudentForm({
  mode,
  student,
  labels,
}: {
  mode: 'create' | 'edit';
  student?: StudentSummary;
  labels: StudentFormLabels;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = studentInputFromForm({
      fullName: String(formData.get('fullName') ?? ''),
      birthDate: String(formData.get('birthDate') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      parentName: String(formData.get('parentName') ?? ''),
      parentPhone: String(formData.get('parentPhone') ?? ''),
      school: String(formData.get('school') ?? ''),
      notes: String(formData.get('notes') ?? ''),
    });

    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        mode === 'create' ? '/api/students' : `/api/students/${student?.id ?? ''}`,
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

      const data = (await response.json()) as StudentDetailResponse;
      router.push(`/students/${data.student.id}`);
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
        <FormField id="student-fullName" label={labels.fullName} required className="sm:col-span-2">
          <Input
            name="fullName"
            defaultValue={student?.fullName ?? ''}
            autoComplete="name"
            required
          />
        </FormField>

        <FormField id="student-birthDate" label={labels.birthDate} hint={labels.birthDateHint}>
          <Input name="birthDate" type="date" defaultValue={student?.birthDate ?? ''} dir="ltr" />
        </FormField>

        <FormField id="student-phone" label={labels.phone}>
          <Input
            name="phone"
            type="tel"
            defaultValue={student?.phone ?? ''}
            autoComplete="tel"
            dir="ltr"
          />
        </FormField>

        <FormField id="student-parentName" label={labels.parentName}>
          <Input name="parentName" defaultValue={student?.parentName ?? ''} autoComplete="off" />
        </FormField>

        <FormField id="student-parentPhone" label={labels.parentPhone}>
          <Input
            name="parentPhone"
            type="tel"
            defaultValue={student?.parentPhone ?? ''}
            autoComplete="off"
            dir="ltr"
          />
        </FormField>

        <FormField id="student-school" label={labels.school} className="sm:col-span-2">
          <Input name="school" defaultValue={student?.school ?? ''} autoComplete="off" />
        </FormField>

        <FormField id="student-notes" label={labels.notes} className="sm:col-span-2">
          <Textarea name="notes" defaultValue={student?.notes ?? ''} rows={4} />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? labels.saving : labels.save}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => router.push('/students')}
        >
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
