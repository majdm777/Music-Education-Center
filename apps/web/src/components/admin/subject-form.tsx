'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { SubjectSummary, SubjectType } from '@mec/shared';
import { Alert, Button, Checkbox, FormField, Input, Label, Select } from '@/components/ui';
import { subjectInputFromForm } from '@/lib/subjects';

export interface SubjectFormLabels {
  name: string;
  type: string;
  typeMusic: string;
  typeEducation: string;
  groupPrice: string;
  oneOnOnePrice: string;
  priceHint: string;
  monthlySessions: string;
  monthlySessionsHint: string;
  groupMinutes: string;
  oneOnOneMinutes: string;
  minutesHint: string;
  active: string;
  activeHint: string;
  save: string;
  saving: string;
  cancel: string;
  invalid: string;
  conflict: string;
  typeLocked: string;
  error: string;
  network: string;
}

export function SubjectForm({
  mode,
  subject,
  labels,
}: {
  mode: 'create' | 'edit';
  subject?: SubjectSummary;
  labels: SubjectFormLabels;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<SubjectType>(subject?.type ?? 'MUSIC');
  // Kept in state so an edited allowance survives switching to education and
  // back, instead of remounting with the stored value.
  const [monthlySessions, setMonthlySessions] = useState(
    subject?.monthlySessions != null ? String(subject.monthlySessions) : '',
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = subjectInputFromForm({
      name: String(formData.get('name') ?? ''),
      type,
      groupPrice: String(formData.get('groupPrice') ?? ''),
      oneOnOnePrice: String(formData.get('oneOnOnePrice') ?? ''),
      monthlySessions,
      groupMinutes: String(formData.get('groupMinutes') ?? ''),
      oneOnOneMinutes: String(formData.get('oneOnOneMinutes') ?? ''),
      isActive: formData.get('isActive') === 'on',
    });

    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        mode === 'create' ? '/api/subjects' : `/api/subjects/${subject?.id ?? ''}`,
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
          const body = (await response.json().catch(() => null)) as { code?: string } | null;
          setError(body?.code === 'SUBJECT_TYPE_LOCKED' ? labels.typeLocked : labels.conflict);
        } else {
          setError(response.status === 400 ? labels.invalid : labels.error);
        }
        return;
      }

      // Subjects have no profile page, so saving returns to the price book.
      router.push('/subjects');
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
        <FormField id="subject-name" label={labels.name} required className="sm:col-span-2">
          <Input name="name" defaultValue={subject?.name ?? ''} autoComplete="off" required />
        </FormField>

        <FormField id="subject-type" label={labels.type} required>
          <Select
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as SubjectType)}
          >
            <option value="MUSIC">{labels.typeMusic}</option>
            <option value="EDUCATION">{labels.typeEducation}</option>
          </Select>
        </FormField>

        <FormField id="subject-groupPrice" label={labels.groupPrice} required>
          <Input
            name="groupPrice"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={subject?.groupPrice ?? ''}
            dir="ltr"
            required
          />
        </FormField>

        <FormField
          id="subject-oneOnOnePrice"
          label={labels.oneOnOnePrice}
          hint={labels.priceHint}
          required
        >
          <Input
            name="oneOnOnePrice"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={subject?.oneOnOnePrice ?? ''}
            dir="ltr"
            required
          />
        </FormField>

        {type === 'MUSIC' ? (
          <FormField
            id="subject-monthlySessions"
            label={labels.monthlySessions}
            hint={labels.monthlySessionsHint}
          >
            <Input
              name="monthlySessions"
              type="number"
              min="1"
              max="60"
              step="1"
              inputMode="numeric"
              value={monthlySessions}
              onChange={(event) => setMonthlySessions(event.target.value)}
              dir="ltr"
            />
          </FormField>
        ) : null}

        <FormField id="subject-groupMinutes" label={labels.groupMinutes} hint={labels.minutesHint}>
          <Input
            name="groupMinutes"
            type="number"
            min="1"
            max="600"
            step="1"
            inputMode="numeric"
            defaultValue={subject?.groupMinutes ?? ''}
            dir="ltr"
          />
        </FormField>

        <FormField
          id="subject-oneOnOneMinutes"
          label={labels.oneOnOneMinutes}
          hint={labels.minutesHint}
        >
          <Input
            name="oneOnOneMinutes"
            type="number"
            min="1"
            max="600"
            step="1"
            inputMode="numeric"
            defaultValue={subject?.oneOnOneMinutes ?? ''}
            dir="ltr"
          />
        </FormField>

        <div className="flex items-start gap-2 sm:col-span-2">
          <Checkbox
            id="subject-isActive"
            name="isActive"
            defaultChecked={subject?.isActive ?? true}
            className="mt-0.5"
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="subject-isActive">{labels.active}</Label>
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
          onClick={() => router.push('/subjects')}
        >
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
