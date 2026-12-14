import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { Alert } from '@/components/ui';
import { GradeFormPage } from '../../form-page';
import { getGrade } from '../../data';

export const dynamic = 'force-dynamic';

export default async function EditGradePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getGrade(id);

  if (result.status === 'not-found') {
    notFound();
  }

  const t = await getTranslations('admin.grades');

  if (result.status === 'error') {
    return (
      <>
        <FormPageHeader
          eyebrow={t('form.editEyebrow')}
          title={t('form.editTitle')}
          description={t('loadError')}
          backHref="/subjects/grades"
          backLabel={t('back')}
        />
        <Alert tone="danger">{t('loadError')}</Alert>
      </>
    );
  }

  return (
    <GradeFormPage
      mode="edit"
      grade={result.grade}
      backHref="/subjects/grades"
      eyebrow={t('form.editEyebrow')}
      title={t('form.editTitle')}
      description={t('form.editDescription')}
    />
  );
}
