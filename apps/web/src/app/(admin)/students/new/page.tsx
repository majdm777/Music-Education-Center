import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { StudentForm } from '@/components/admin/student-form';
import { PageHeader, buttonVariants } from '@/components/ui';

export default async function NewStudentPage() {
  const t = await getTranslations('admin.students');

  return (
    <>
      <PageHeader
        eyebrow={t('form.createEyebrow')}
        title={t('form.createTitle')}
        description={t('form.createDescription')}
        actions={
          <Link href="/students" className={buttonVariants({ variant: 'outline' })}>
            <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
            {t('profile.back')}
          </Link>
        }
      />
      <StudentForm
        mode="create"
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
