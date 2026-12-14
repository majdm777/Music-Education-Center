import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { Alert } from '@/components/ui';
import { StudentFormPage } from '../../form-page';
import { getStudent } from '../../data';

export const dynamic = 'force-dynamic';

export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getStudent(id);

  if (result.status === 'not-found') {
    notFound();
  }

  const t = await getTranslations('admin.students');

  if (result.status === 'error') {
    return (
      <>
        <FormPageHeader
          eyebrow={t('form.editEyebrow')}
          title={t('form.editTitle')}
          description={t('profile.loadError')}
          backHref="/students"
          backLabel={t('profile.back')}
        />
        <Alert tone="danger">{t('profile.loadError')}</Alert>
      </>
    );
  }

  return (
    <StudentFormPage
      mode="edit"
      student={result.student}
      backHref={`/students/${result.student.id}`}
      eyebrow={t('form.editEyebrow')}
      title={t('form.editTitle')}
      description={t('form.editDescription')}
    />
  );
}
