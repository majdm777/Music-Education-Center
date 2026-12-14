import { getTranslations } from 'next-intl/server';
import type { GradeSummary } from '@mec/shared';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { GradeForm } from '@/components/admin/grade-form';

interface GradeFormPageProps {
  mode: 'create' | 'edit';
  /** Present when editing an existing grade level. */
  grade?: GradeSummary;
  /** Where the back link goes. */
  backHref: string;
  eyebrow: string;
  title: string;
  description: string;
}

async function gradeFormLabels() {
  const t = await getTranslations('admin.grades');

  return {
    name: t('form.name'),
    rate: t('form.rate'),
    rateHint: t('form.rateHint'),
    sortOrder: t('form.sortOrder'),
    sortOrderHint: t('form.sortOrderHint'),
    active: t('form.active'),
    activeHint: t('form.activeHint'),
    save: t('form.save'),
    saving: t('form.saving'),
    cancel: t('form.cancel'),
    invalid: t('form.invalid'),
    conflict: t('form.conflict'),
    error: t('form.error'),
    network: t('form.network'),
  };
}

/** The header and form shared by the create and edit grade pages. */
export async function GradeFormPage({
  mode,
  grade,
  backHref,
  eyebrow,
  title,
  description,
}: GradeFormPageProps) {
  const t = await getTranslations('admin.grades');
  const labels = await gradeFormLabels();

  return (
    <>
      <FormPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        backHref={backHref}
        backLabel={t('back')}
      />
      <GradeForm mode={mode} grade={grade} labels={labels} />
    </>
  );
}
