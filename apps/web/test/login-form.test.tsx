// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
}));

import { LoginForm } from '@/components/auth/login-form';

const labels = {
  email: 'Email',
  password: 'Password',
  submit: 'Sign in',
  submitting: 'Signing in…',
  invalid: 'The email or password is incorrect.',
  throttled: 'Too many attempts. Wait a moment and try again.',
  network: 'Could not reach the server.',
  twoFactorTitle: 'Two-factor verification',
  twoFactorDescription: 'Open your authenticator app and enter the current code.',
  code: 'Authentication code',
  verify: 'Verify and sign in',
  verifying: 'Verifying…',
  invalidCode: 'That code is not valid.',
  recoveryTitle: 'Use a recovery code',
  recoveryDescription: 'Enter a saved recovery code.',
  recoveryCode: 'Recovery code',
  recoverySubmit: 'Use recovery code',
  invalidRecovery: 'That recovery code is not valid.',
  useRecovery: 'Use a recovery code instead',
  useTotp: 'Use the authenticator code instead',
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

function fillAndSubmit() {
  // The required marker is part of the label text, so match loosely.
  fireEvent.change(screen.getByLabelText(labels.email, { exact: false }), {
    target: { value: 'admin@example.com' },
  });
  fireEvent.change(screen.getByLabelText(labels.password, { exact: false }), {
    target: { value: 'correct-horse' },
  });
  fireEvent.click(screen.getByRole('button', { name: labels.submit }));
}

function submitSecondFactor(field: string, button: string, value: string) {
  fireEvent.change(screen.getByLabelText(field, { exact: false }), {
    target: { value },
  });
  fireEvent.click(screen.getByRole('button', { name: button }));
}

describe('login form', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  async function reachCodeStep() {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ twoFactorRequired: true, challengeToken: 'challenge-1' }),
    );

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    await screen.findByRole('heading', { name: labels.twoFactorTitle });
  }

  it('signs in and replaces the route with the dashboard', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ admin: { email: 'admin@example.com' } }));

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(refresh).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({ method: 'POST' }),
    );

    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<string, string>;
    expect(body).toEqual({ email: 'admin@example.com', password: 'correct-horse' });
  });

  it('stops at the two-factor step instead of creating a session', async () => {
    await reachCodeStep();

    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByLabelText(labels.code, { exact: false })).toBeDefined();
  });

  it('exchanges a valid code for a session', async () => {
    await reachCodeStep();
    fetchMock.mockResolvedValueOnce(jsonResponse({ admin: { email: 'admin@example.com' } }));

    submitSecondFactor(labels.code, labels.verify, '123456');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/auth/2fa/verify',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body as string) as Record<string, string>;
    expect(body).toEqual({ challengeToken: 'challenge-1', code: '123456' });
  });

  it('shows an invalid-code message at the second step', async () => {
    await reachCodeStep();
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 401));

    submitSecondFactor(labels.code, labels.verify, '000000');

    expect((await screen.findByRole('alert')).textContent).toContain(labels.invalidCode);
    expect(replace).not.toHaveBeenCalled();
  });

  it('allows switching to a recovery code and signs in with it', async () => {
    await reachCodeStep();
    fireEvent.click(screen.getByRole('button', { name: labels.useRecovery }));

    expect(await screen.findByRole('heading', { name: labels.recoveryTitle })).toBeDefined();
    fetchMock.mockResolvedValueOnce(jsonResponse({ admin: { email: 'admin@example.com' } }));

    submitSecondFactor(labels.recoveryCode, labels.recoverySubmit, 'ABCDE-FGHJK');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/auth/recovery',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body as string) as Record<string, string>;
    expect(body).toEqual({ challengeToken: 'challenge-1', code: 'ABCDE-FGHJK' });
  });

  it('shows an invalid-recovery message', async () => {
    await reachCodeStep();
    fireEvent.click(screen.getByRole('button', { name: labels.useRecovery }));
    await screen.findByRole('heading', { name: labels.recoveryTitle });
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 401));

    submitSecondFactor(labels.recoveryCode, labels.recoverySubmit, 'ZZZZZ-ZZZZZ');

    expect((await screen.findByRole('alert')).textContent).toContain(labels.invalidRecovery);
  });

  it('shows the invalid-credentials message on a 401', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Invalid' }, 401));

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    expect((await screen.findByRole('alert')).textContent).toContain(labels.invalid);
    expect(replace).not.toHaveBeenCalled();
  });

  it('shows the throttled message on a 429', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Slow down' }, 429));

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    expect((await screen.findByRole('alert')).textContent).toContain(labels.throttled);
  });

  it('shows the network message when the request throws', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    expect((await screen.findByRole('alert')).textContent).toContain(labels.network);
  });

  it('disables the button and shows progress while the request is in flight', async () => {
    let resolve!: (value: Response) => void;
    fetchMock.mockReturnValue(
      new Promise<Response>((done) => {
        resolve = done;
      }),
    );

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    const pendingButton = screen.getByRole('button', {
      name: labels.submitting,
    }) as HTMLButtonElement;
    expect(pendingButton.disabled).toBe(true);

    resolve(jsonResponse({ admin: {} }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
  });
});
