import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { StudentActions } from '@/components/admin/student-actions';
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  buttonVariants,
} from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/format';
import { getStudent } from '../data';

export const dynamic = 'force-dynamic';

function Detail({ label, value, ltr }: { label: string; value: string | null; ltr?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd
        className={value ? 'text-sm text-ink' : 'text-sm text-ink-muted'}
        dir={ltr ? 'ltr' : undefined}
      >
        {value ?? '—'}
      </dd>
    </div>
  );
}

export default async function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getStudent(id);

  if (result.status === 'not-found') {
    notFound();
  }

  const t = await getTranslations('admin.students');
  const backAction = (
    <Link href="/students" className={buttonVariants({ variant: 'ghost' })}>
      {t('profile.back')}
    </Link>
  );

  if (result.status === 'error') {
    return (
      <>
        <PageHeader
          eyebrow={t('eyebrow')}
          title={t('title')}
          description={t('profile.loadError')}
          actions={backAction}
        />
        <Alert tone="danger">{t('profile.loadError')}</Alert>
      </>
    );
  }

  const { student } = result;
  const locale = await getLocale();

  return (
    <>
      <PageHeader
        eyebrow={t('profile.eyebrow')}
        title={student.fullName}
        description={t('profile.description')}
        actions={
          <>
            {backAction}
            <Link
              href={`/students/${student.id}/edit`}
              className={buttonVariants({ variant: 'outline' })}
            >
              <Pencil aria-hidden="true" className="size-4" />
              {t('profile.edit')}
            </Link>
            <StudentActions
              id={student.id}
              archived={student.isArchived}
              labels={{
                archive: t('profile.archive'),
                archiving: t('profile.archiving'),
                restore: t('profile.restore'),
                restoring: t('profile.restoring'),
                archiveTitle: t('profile.archiveTitle'),
                archiveBody: t('profile.archiveBody'),
                confirmArchive: t('profile.confirmArchive'),
                cancel: t('profile.cancel'),
                error: t('profile.actionError'),
                network: t('profile.actionNetwork'),
              }}
            />
          </>
        }
      />

      {student.isArchived ? <Alert tone="warning">{t('profile.archivedNote')}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('profile.detailsTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail
                label={t('profile.birthDate')}
                value={
                  student.birthDate
                    ? formatDate(student.birthDate, locale, { dateStyle: 'long' })
                    : null
                }
              />
              <Detail label={t('profile.phone')} value={student.phone} ltr />
              <Detail label={t('profile.parentName')} value={student.parentName} />
              <Detail label={t('profile.parentPhone')} value={student.parentPhone} ltr />
              <Detail label={t('profile.school')} value={student.school} />
              <Detail label={t('profile.notes')} value={student.notes} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('table.status')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {t('status')}
                </dt>
                <dd>
                  <Badge variant={student.isArchived ? 'warning' : 'success'}>
                    {student.isArchived ? t('statusArchived') : t('statusActive')}
                  </Badge>
                </dd>
              </div>
              <Detail
                label={t('profile.addedOn')}
                value={formatDateTime(student.createdAt, locale)}
              />
              <Detail
                label={t('profile.updatedOn')}
                value={formatDateTime(student.updatedAt, locale)}
              />
            </dl>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t('profile.enrollmentsTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-muted">{t('profile.enrollmentsEmpty')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('profile.sessionsTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-muted">{t('profile.sessionsEmpty')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('profile.ledgerTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-muted">{t('profile.ledgerEmpty')}</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
