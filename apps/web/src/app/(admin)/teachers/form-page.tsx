import { getTranslations } from 'next-intl/server';
import type { TeacherSummary } from '@mec/shared';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { TeacherForm } from '@/components/admin/teacher-form';

interface TeacherFormPageProps {
  mode: 'create' | 'edit';
  /** Present when editing an existing teacher. */
  teacher?: TeacherSummary;
  /** Where the back link goes. */
  backHref: string;
  eyebrow: string;
  title: string;
  description: string;
}

async function teacherFormLabels() {
  const t = await getTranslations('admin.teachers');

  return {
    fullName: t('form.fullName'),
    phone: t('form.phone'),
    payNotes: t('form.payNotes'),
    payNotesHint: t('form.payNotesHint'),
    active: t('form.active'),
    activeHint: t('form.activeHint'),
    save: t('form.save'),
    saving: t('form.saving'),
    cancel: t('form.cancel'),
    invalid: t('form.invalid'),
    error: t('form.error'),
    network: t('form.network'),
  };
}

/** The header and form shared by the create and edit teacher pages. */
export async function TeacherFormPage({
  mode,
  teacher,
  backHref,
  eyebrow,
  title,
  description,
}: TeacherFormPageProps) {
  const t = await getTranslations('admin.teachers');
  const labels = await teacherFormLabels();

  return (
    <>
      <FormPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        backHref={backHref}
        backLabel={t('back')}
      />
      <TeacherForm mode={mode} teacher={teacher} labels={labels} />
    </>
  );
}
