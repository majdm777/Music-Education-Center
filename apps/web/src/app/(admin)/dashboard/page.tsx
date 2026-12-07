import { LayoutDashboard } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { EmptyState, PageHeader } from '@/components/ui';

export default async function DashboardPage() {
  const t = await getTranslations('admin.dashboard');

  return (
    <>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
      <EmptyState
        icon={LayoutDashboard}
        title={t('placeholderTitle')}
        description={t('placeholderBody')}
      />
    </>
  );
}
