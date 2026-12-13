import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { Alert } from '@/components/ui';
import { TeacherFormPage } from '../../form-page';
import { getTeacher } from '../../data';

export const dynamic = 'force-dynamic';

export default async function EditTeacherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getTeacher(id);

  if (result.status === 'not-found') {
    notFound();
  }

  const t = await getTranslations('admin.teachers');

  if (result.status === 'error') {
    return (
      <>
        <FormPageHeader
          eyebrow={t('form.editEyebrow')}
          title={t('form.editTitle')}
          description={t('loadError')}
          backHref="/teachers"
          backLabel={t('back')}
        />
        <Alert tone="danger">{t('loadError')}</Alert>
      </>
    );
  }

  return (
    <TeacherFormPage
      mode="edit"
      teacher={result.teacher}
      backHref="/teachers"
      eyebrow={t('form.editEyebrow')}
      title={t('form.editTitle')}
      description={t('form.editDescription')}
    />
  );
}
