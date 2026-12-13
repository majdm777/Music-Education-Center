'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from '@/components/ui';

export interface TwoFactorLabels {
  statusOn: string;
  statusOff: string;
  setup: string;
  setupTitle: string;
  setupDescription: string;
  secret: string;
  uri: string;
  copy: string;
  copied: string;
  code: string;
  enable: string;
  enabling: string;
  cancel: string;
  recoveryTitle: string;
  recoveryDescription: string;
  recoveryCodes: string;
  saved: string;
  disableTitle: string;
  disableDescription: string;
  password: string;
  disable: string;
  disabling: string;
  invalidCode: string;
  error: string;
  throttled: string;
  network: string;
}

interface SetupResponse {
  secret: string;
  otpauthUrl: string;
}

export function TwoFactorSettings({
  enabled,
  labels,
}: {
  enabled: boolean;
  labels: TwoFactorLabels;
}) {
  const router = useRouter();
  const [setup, setSetup] = useState<SetupResponse | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  function messageFor(status: number): string {
    return status === 429 ? labels.throttled : labels.error;
  }

  async function copy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
    } catch {
      setCopied(null);
    }
  }

  async function startSetup() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/2fa/setup', { method: 'POST' });
      if (!response.ok) {
        setError(messageFor(response.status));
        return;
      }
      setSetup((await response.json()) as SetupResponse);
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  async function onEnable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/2fa/enable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: String(form.get('code') ?? '') }),
      });

      if (!response.ok) {
        setError(response.status === 401 ? labels.invalidCode : messageFor(response.status));
        return;
      }

      const data = (await response.json()) as { recoveryCodes: string[] };
      setRecoveryCodes(data.recoveryCodes);
      setSetup(null);
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  async function onDisable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: String(form.get('password') ?? '') }),
      });

      if (!response.ok) {
        setError(response.status === 401 ? labels.error : messageFor(response.status));
        return;
      }

      router.refresh();
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  function finishRecoveryCodes() {
    setRecoveryCodes(null);
    router.refresh();
  }

  if (recoveryCodes) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{labels.recoveryTitle}</CardTitle>
          <CardDescription>{labels.recoveryDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Alert tone="warning" title={labels.recoveryCodes}>
            <ul className="grid gap-1 font-mono text-sm sm:grid-cols-2" dir="ltr">
              {recoveryCodes.map((code) => (
                <li key={code}>
                  <code>{code}</code>
                </li>
              ))}
            </ul>
          </Alert>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void copy(recoveryCodes.join('\n'), 'recovery')}
            >
              {copied === 'recovery' ? labels.copied : labels.copy}
            </Button>
            <Button type="button" onClick={finishRecoveryCodes}>
              {labels.saved}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (enabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{labels.statusOn}</CardTitle>
          <CardDescription>{labels.disableDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <form className="flex flex-col gap-4" onSubmit={onDisable} aria-busy={pending}>
            <FormField id="disable-password" label={labels.password} required>
              <Input
                name="password"
                type="password"
                autoComplete="current-password"
                dir="ltr"
                required
              />
            </FormField>

            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? labels.disabling : labels.disable}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{labels.statusOff}</CardTitle>
        <CardDescription>{labels.setupDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <Alert tone="danger">{error}</Alert> : null}

        {setup ? (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-ink">{labels.setupTitle}</p>
              <div className="flex flex-wrap items-center gap-2">
                <code dir="ltr" className="rounded-md bg-surface-muted px-3 py-2 font-mono text-sm">
                  {setup.secret}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copy(setup.secret, 'secret')}
                >
                  {copied === 'secret' ? labels.copied : labels.copy}
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-ink">{labels.uri}</p>
              <code
                dir="ltr"
                className="block overflow-x-auto rounded-md bg-surface-muted px-3 py-2 font-mono text-xs"
              >
                {setup.otpauthUrl}
              </code>
            </div>

            <form className="flex flex-col gap-4" onSubmit={onEnable} aria-busy={pending}>
              <FormField id="enable-code" label={labels.code} required>
                <Input
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  dir="ltr"
                  required
                />
              </FormField>

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={pending}>
                  {pending ? labels.enabling : labels.enable}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    setSetup(null);
                    setError(null);
                  }}
                >
                  {labels.cancel}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <Button type="button" onClick={() => void startSetup()} disabled={pending}>
            {labels.setup}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
