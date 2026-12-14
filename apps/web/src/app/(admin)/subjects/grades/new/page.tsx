import { getTranslations } from 'next-intl/server';
import { GradeFormPage } from '../form-page';

export default async function NewGradePage() {
  const t = await getTranslations('admin.grades');

  return (
    <GradeFormPage
      mode="create"
      backHref="/subjects/grades"
      eyebrow={t('form.createEyebrow')}
      title={t('form.createTitle')}
      description={t('form.createDescription')}
    />
  );
}
