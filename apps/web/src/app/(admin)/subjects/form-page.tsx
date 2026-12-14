import { getTranslations } from 'next-intl/server';
import type { SubjectSummary } from '@mec/shared';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { SubjectForm } from '@/components/admin/subject-form';

interface SubjectFormPageProps {
  mode: 'create' | 'edit';
  /** Present when editing an existing subject. */
  subject?: SubjectSummary;
  /** Where the back link goes. */
  backHref: string;
  eyebrow: string;
  title: string;
  description: string;
}

async function subjectFormLabels() {
  const t = await getTranslations('admin.subjects');

  return {
    name: t('form.name'),
    type: t('form.type'),
    typeMusic: t('types.MUSIC'),
    typeEducation: t('types.EDUCATION'),
    groupPrice: t('form.groupPrice'),
    oneOnOnePrice: t('form.oneOnOnePrice'),
    priceHint: t('form.priceHint'),
    monthlySessions: t('form.monthlySessions'),
    monthlySessionsHint: t('form.monthlySessionsHint'),
    groupMinutes: t('form.groupMinutes'),
    oneOnOneMinutes: t('form.oneOnOneMinutes'),
    minutesHint: t('form.minutesHint'),
    active: t('form.active'),
    activeHint: t('form.activeHint'),
    save: t('form.save'),
    saving: t('form.saving'),
    cancel: t('form.cancel'),
    invalid: t('form.invalid'),
    conflict: t('form.conflict'),
    typeLocked: t('form.typeLocked'),
    error: t('form.error'),
    network: t('form.network'),
  };
}

/** The header and form shared by the create and edit subject pages. */
export async function SubjectFormPage({
  mode,
  subject,
  backHref,
  eyebrow,
  title,
  description,
}: SubjectFormPageProps) {
  const t = await getTranslations('admin.subjects');
  const labels = await subjectFormLabels();

  return (
    <>
      <FormPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        backHref={backHref}
        backLabel={t('back')}
      />
      <SubjectForm mode={mode} subject={subject} labels={labels} />
    </>
  );
}
