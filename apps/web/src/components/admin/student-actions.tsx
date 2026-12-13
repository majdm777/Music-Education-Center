'use client';

import { Archive, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Button } from '@/components/ui';

export interface StudentActionsLabels {
  archive: string;
  archiving: string;
  restore: string;
  restoring: string;
  archiveTitle: string;
  archiveBody: string;
  confirmArchive: string;
  cancel: string;
  error: string;
  network: string;
}

export function StudentActions({
  id,
  archived,
  labels,
}: {
  id: string;
  archived: boolean;
  labels: StudentActionsLabels;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: 'archive' | 'restore') {
    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/students/${id}/${action}`, { method: 'POST' });

      if (response.status === 401) {
        router.replace('/login');
        return;
      }
      if (!response.ok) {
        setError(labels.error);
        return;
      }

      setConfirming(false);
      router.refresh();
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {archived ? (
        <Button variant="secondary" disabled={pending} onClick={() => void run('restore')}>
          <RotateCcw aria-hidden="true" className="size-4" />
          {pending ? labels.restoring : labels.restore}
        </Button>
      ) : confirming ? (
        <div className="flex max-w-sm flex-col gap-3 rounded-lg border border-line bg-surface-muted p-4">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-ink">{labels.archiveTitle}</p>
            <p className="text-sm text-ink-muted">{labels.archiveBody}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" disabled={pending} onClick={() => void run('archive')}>
              {pending ? labels.archiving : labels.confirmArchive}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
              {labels.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setConfirming(true)}>
          <Archive aria-hidden="true" className="size-4" />
          {labels.archive}
        </Button>
      )}
    </div>
  );
}
