import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { StudentForm } from '@/components/admin/student-form';
import { Alert, PageHeader, buttonVariants } from '@/components/ui';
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
        <PageHeader
          eyebrow={t('form.editEyebrow')}
          title={t('form.editTitle')}
          description={t('profile.loadError')}
          actions={
            <Link href="/students" className={buttonVariants({ variant: 'outline' })}>
              <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
              {t('profile.back')}
            </Link>
          }
        />
        <Alert tone="danger">{t('profile.loadError')}</Alert>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={t('form.editEyebrow')}
        title={t('form.editTitle')}
        description={t('form.editDescription')}
        actions={
          <Link
            href={`/students/${result.student.id}`}
            className={buttonVariants({ variant: 'outline' })}
          >
            <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
            {t('profile.back')}
          </Link>
        }
      />
      <StudentForm
        mode="edit"
        student={result.student}
        labels={{
          fullName: t('form.fullName'),
          birthDate: t('form.birthDate'),
          birthDateHint: t('form.birthDateHint'),
          phone: t('form.phone'),
          parentName: t('form.parentName'),
          parentPhone: t('form.parentPhone'),
          school: t('form.school'),
          notes: t('form.notes'),
          save: t('form.save'),
          saving: t('form.saving'),
          cancel: t('form.cancel'),
          invalid: t('form.invalid'),
          error: t('form.error'),
          network: t('form.network'),
        }}
      />
    </>
  );
}
