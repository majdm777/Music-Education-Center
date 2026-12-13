import { getTranslations } from 'next-intl/server';
import { TeacherFormPage } from '../form-page';

export default async function NewTeacherPage() {
  const t = await getTranslations('admin.teachers');

  return (
    <TeacherFormPage
      mode="create"
      backHref="/teachers"
      eyebrow={t('form.createEyebrow')}
      title={t('form.createTitle')}
      description={t('form.createDescription')}
    />
  );
}
