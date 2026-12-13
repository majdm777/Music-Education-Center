import { getTranslations } from 'next-intl/server';
import type { StudentSummary } from '@mec/shared';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { StudentForm } from '@/components/admin/student-form';

interface StudentFormPageProps {
  mode: 'create' | 'edit';
  /** Present when editing an existing student. */
  student?: StudentSummary;
  /** Where the back link goes: the list on create, the profile on edit. */
  backHref: string;
  eyebrow: string;
  title: string;
  description: string;
}

async function studentFormLabels() {
  const t = await getTranslations('admin.students');

  return {
    fullName: t('form.fullName'),
    birthDate: t('form.birthDate'),
    birthDateHint: t('form.birthDateHint'),
    phone: t('form.phone'),
    parentName: t('form.parentName'),
    parentPhone: t('form.parentPhone'),
    school: t('form.school'),
    notes: t('form.notes'),
    save: t('form.save'),
    saving: t('form.saving'),
    cancel: t('form.cancel'),
    invalid: t('form.invalid'),
    error: t('form.error'),
    network: t('form.network'),
  };
}

/** The header and form shared by the create and edit student pages. */
export async function StudentFormPage({
  mode,
  student,
  backHref,
  eyebrow,
  title,
  description,
}: StudentFormPageProps) {
  const t = await getTranslations('admin.students');
  const labels = await studentFormLabels();

  return (
    <>
      <FormPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        backHref={backHref}
        backLabel={t('profile.back')}
      />
      <StudentForm mode={mode} student={student} labels={labels} />
    </>
  );
}
