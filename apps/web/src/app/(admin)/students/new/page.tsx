import { getTranslations } from 'next-intl/server';
import { StudentFormPage } from '../form-page';

export default async function NewStudentPage() {
  const t = await getTranslations('admin.students');

  return (
    <StudentFormPage
      mode="create"
      backHref="/students"
      eyebrow={t('form.createEyebrow')}
      title={t('form.createTitle')}
      description={t('form.createDescription')}
    />
  );
}
