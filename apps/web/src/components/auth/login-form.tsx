'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, FormField, Input } from '@/components/ui';

export interface LoginLabels {
  email: string;
  password: string;
  submit: string;
  submitting: string;
  invalid: string;
  throttled: string;
  network: string;
  twoFactorTitle: string;
  twoFactorDescription: string;
  code: string;
  verify: string;
  verifying: string;
  invalidCode: string;
  recoveryTitle: string;
  recoveryDescription: string;
  recoveryCode: string;
  recoverySubmit: string;
  invalidRecovery: string;
  useRecovery: string;
  useTotp: string;
}

interface LoginResponse {
  admin?: unknown;
  twoFactorRequired?: boolean;
  challengeToken?: string;
}

type Step = 'credentials' | 'code' | 'recovery';

export function LoginForm({ labels }: { labels: LoginLabels }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('credentials');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function finishSignIn() {
    router.replace('/dashboard');
    router.refresh();
  }

  function switchStep(next: Step) {
    setError(null);
    setStep(next);
  }

  async function onCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as LoginResponse;

        if (data.twoFactorRequired) {
          if (!data.challengeToken) {
            setError(labels.network);
            return;
          }

          setChallengeToken(data.challengeToken);
          setStep('code');
          return;
        }

        finishSignIn();
        return;
      }

      setError(response.status === 429 ? labels.throttled : labels.invalid);
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  async function onSecondFactor(
    event: FormEvent<HTMLFormElement>,
    path: '/api/auth/2fa/verify' | '/api/auth/recovery',
    field: 'code',
    invalidMessage: string,
  ) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    if (!challengeToken) {
      switchStep('credentials');
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken, [field]: String(form.get(field) ?? '') }),
      });

      if (response.ok) {
        finishSignIn();
        return;
      }

      setError(response.status === 429 ? labels.throttled : invalidMessage);
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {step === 'credentials' ? (
        <form className="flex flex-col gap-5" onSubmit={onCredentials} aria-busy={pending}>
          <FormField id="login-email" label={labels.email} required>
            <Input
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              dir="ltr"
              spellCheck={false}
              required
            />
          </FormField>

          <FormField id="login-password" label={labels.password} required>
            <Input
              name="password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              required
            />
          </FormField>

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? labels.submitting : labels.submit}
          </Button>
        </form>
      ) : null}

      {step === 'code' ? (
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) =>
            void onSecondFactor(event, '/api/auth/2fa/verify', 'code', labels.invalidCode)
          }
          aria-busy={pending}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-ink">{labels.twoFactorTitle}</h2>
            <p className="text-pretty text-sm leading-relaxed text-ink-muted">
              {labels.twoFactorDescription}
            </p>
          </div>

          <FormField id="login-code" label={labels.code} required>
            <Input
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              dir="ltr"
              autoFocus
              required
            />
          </FormField>

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? labels.verifying : labels.verify}
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => switchStep('recovery')}
          >
            {labels.useRecovery}
          </Button>
        </form>
      ) : null}

      {step === 'recovery' ? (
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) =>
            void onSecondFactor(event, '/api/auth/recovery', 'code', labels.invalidRecovery)
          }
          aria-busy={pending}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-ink">{labels.recoveryTitle}</h2>
            <p className="text-pretty text-sm leading-relaxed text-ink-muted">
              {labels.recoveryDescription}
            </p>
          </div>

          <FormField id="login-recovery" label={labels.recoveryCode} required>
            <Input
              name="code"
              type="text"
              autoComplete="off"
              dir="ltr"
              spellCheck={false}
              autoFocus
              required
            />
          </FormField>

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? labels.verifying : labels.recoverySubmit}
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => switchStep('code')}
          >
            {labels.useTotp}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
