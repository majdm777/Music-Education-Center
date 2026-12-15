import { getLocale, getTranslations } from 'next-intl/server';
import { CalendarView } from '@/components/admin/calendar-view';
import { PageHeader } from '@/components/ui';
import type { Locale } from '@/i18n/config';
import { getSettings, listTeachers } from './data';

export const dynamic = 'force-dynamic';

export default async function CalendarPage() {
  const t = await getTranslations('admin.calendar');
  const locale = (await getLocale()) as Locale;
  const [settings, teachersData] = await Promise.all([getSettings(), listTeachers()]);

  return (
    <>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
      <CalendarView
        settings={settings}
        teachers={(teachersData?.teachers ?? []).filter((teacher) => teacher.isActive)}
        locale={locale}
        labels={{
          today: t('today'),
          day: t('day'),
          week: t('week'),
          previous: t('previous'),
          next: t('next'),
          teacher: t('teacher'),
          allTeachers: t('allTeachers'),
          openHours: t('openHours'),
          noSlots: t('noSlots'),
          closed: t('closed'),
        }}
      />
    </>
  );
}
