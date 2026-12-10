'use client';

import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function LogoutButton({ className }: { className?: string }) {
  const t = useTranslations('admin.account');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setFailed(false);

    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      startTransition(() => {
        router.replace('/login');
        router.refresh();
      });
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <Button
        type="button"
        variant="outline"
        onClick={signOut}
        disabled={pending}
        className="justify-start"
      >
        <LogOut aria-hidden="true" className="size-4" />
        <span>{t('logout')}</span>
      </Button>
      {failed ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {t('logoutError')}
        </p>
      ) : null}
    </div>
  );
}
