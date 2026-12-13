import { getTranslations } from 'next-intl/server';
import { SubjectFormPage } from '../form-page';

export default async function NewSubjectPage() {
  const t = await getTranslations('admin.subjects');

  return (
    <SubjectFormPage
      mode="create"
      backHref="/subjects"
      eyebrow={t('form.createEyebrow')}
      title={t('form.createTitle')}
      description={t('form.createDescription')}
    />
  );
}
