import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { FormPageHeader } from '@/components/admin/form-page-header';
import { Alert } from '@/components/ui';
import { SubjectFormPage } from '../../form-page';
import { getSubject } from '../../data';

export const dynamic = 'force-dynamic';

export default async function EditSubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getSubject(id);

  if (result.status === 'not-found') {
    notFound();
  }

  const t = await getTranslations('admin.subjects');

  if (result.status === 'error') {
    return (
      <>
        <FormPageHeader
          eyebrow={t('form.editEyebrow')}
          title={t('form.editTitle')}
          description={t('loadError')}
          backHref="/subjects"
          backLabel={t('back')}
        />
        <Alert tone="danger">{t('loadError')}</Alert>
      </>
    );
  }

  return (
    <SubjectFormPage
      mode="edit"
      subject={result.subject}
      backHref="/subjects"
      eyebrow={t('form.editEyebrow')}
      title={t('form.editTitle')}
      description={t('form.editDescription')}
    />
  );
}
