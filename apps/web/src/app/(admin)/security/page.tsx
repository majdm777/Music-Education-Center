import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { TwoFactorSettings } from '@/components/admin/two-factor-settings';
import { PageHeader } from '@/components/ui';
import { getAdminSession } from '@/lib/auth';

export default async function SecurityPage() {
  // The layout already guards every admin route; reading the session again
  // supplies the current 2FA state without a second client fetch.
  const admin = await getAdminSession();
  if (!admin) {
    redirect('/login');
  }

  const t = await getTranslations('admin.security');

  return (
    <>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
      <TwoFactorSettings
        enabled={admin.twoFactorEnabled}
        labels={{
          statusOn: t('statusOn'),
          statusOff: t('statusOff'),
          setup: t('setup'),
          setupTitle: t('setupTitle'),
          setupDescription: t('setupDescription'),
          secret: t('secret'),
          uri: t('uri'),
          copy: t('copy'),
          copied: t('copied'),
          code: t('code'),
          enable: t('enable'),
          enabling: t('enabling'),
          cancel: t('cancel'),
          recoveryTitle: t('recoveryTitle'),
          recoveryDescription: t('recoveryDescription'),
          recoveryCodes: t('recoveryCodes'),
          saved: t('saved'),
          disableTitle: t('disableTitle'),
          disableDescription: t('disableDescription'),
          password: t('password'),
          disable: t('disable'),
          disabling: t('disabling'),
          invalidCode: t('invalidCode'),
          error: t('error'),
          throttled: t('throttled'),
          network: t('network'),
        }}
      />
    </>
  );
}
