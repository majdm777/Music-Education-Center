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
  twoFactor: string;
}

interface LoginResponse {
  admin?: unknown;
  twoFactorRequired?: boolean;
}

export function LoginForm({ labels }: { labels: LoginLabels }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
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

        // The TOTP step arrives with the 2FA work. Until then an account with
        // 2FA enabled never receives a session from the password step alone.
        if (data.twoFactorRequired) {
          setError(labels.twoFactor);
          return;
        }

        router.replace('/dashboard');
        router.refresh();
        return;
      }

      setError(response.status === 429 ? labels.throttled : labels.invalid);
    } catch {
      setError(labels.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit} aria-busy={pending}>
      {error ? <Alert tone="danger">{error}</Alert> : null}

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
        <Input name="password" type="password" autoComplete="current-password" dir="ltr" required />
      </FormField>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? labels.submitting : labels.submit}
      </Button>
    </form>
  );
}
