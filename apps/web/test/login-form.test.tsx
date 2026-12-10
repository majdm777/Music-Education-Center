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
  twoFactor: 'This account uses two-factor authentication.',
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
    fetchMock.mockResolvedValue(jsonResponse({ twoFactorRequired: true, challengeToken: 'token' }));

    render(<LoginForm labels={labels} />);
    fillAndSubmit();

    expect((await screen.findByRole('alert')).textContent).toContain(labels.twoFactor);
    expect(replace).not.toHaveBeenCalled();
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
