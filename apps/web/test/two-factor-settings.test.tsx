// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace: vi.fn() }),
}));

import { TwoFactorSettings } from '@/components/admin/two-factor-settings';

const labels = {
  statusOn: 'Two-factor authentication is on',
  statusOff: 'Two-factor authentication is off',
  setup: 'Set up two-factor authentication',
  setupTitle: 'Add this secret to your authenticator app',
  setupDescription: 'Scan the URI or enter the secret.',
  secret: 'Secret key',
  uri: 'Setup URI',
  copy: 'Copy',
  copied: 'Copied',
  code: 'Six-digit code',
  enable: 'Turn on two-factor',
  enabling: 'Turning on…',
  cancel: 'Cancel',
  recoveryTitle: 'Recovery codes',
  recoveryDescription: 'Store these codes somewhere safe.',
  recoveryCodes: 'Your recovery codes',
  saved: 'I saved these codes',
  disableTitle: 'Two-factor authentication is on',
  disableDescription: 'Enter your password to turn it off.',
  password: 'Password',
  disable: 'Turn off two-factor',
  disabling: 'Turning off…',
  invalidCode: 'That code is not valid.',
  error: 'Could not update two-factor authentication.',
  throttled: 'Too many attempts.',
  network: 'Could not reach the server.',
};

const SECRET = 'JBSWY3DPEHPK3PXP';
const URI = `otpauth://totp/Tajawaz:admin%40example.com?secret=${SECRET}&issuer=Tajawaz`;
const RECOVERY_CODES = Array.from({ length: 10 }, (_, index) => `ABCDE-FGHJ${String(index)}`);

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

async function reachSetupForm() {
  render(<TwoFactorSettings enabled={false} labels={labels} />);
  fireEvent.click(screen.getByRole('button', { name: labels.setup }));

  await screen.findByText(SECRET);
}

function submitCode(code: string) {
  fireEvent.change(screen.getByLabelText(labels.code, { exact: false }), {
    target: { value: code },
  });
  fireEvent.click(screen.getByRole('button', { name: labels.enable }));
}

describe('two-factor settings', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    refresh.mockReset();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the off state and starts enrolment', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ secret: SECRET, otpauthUrl: URI }));

    render(<TwoFactorSettings enabled={false} labels={labels} />);
    expect(screen.getByText(labels.statusOff)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: labels.setup }));

    expect(await screen.findByText(SECRET)).toBeDefined();
    expect(screen.getByText(URI)).toBeDefined();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/2fa/setup',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('copies the secret and shows confirmation', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    fetchMock.mockResolvedValueOnce(jsonResponse({ secret: SECRET, otpauthUrl: URI }));

    await reachSetupForm();
    fireEvent.click(screen.getByRole('button', { name: labels.copy }));

    expect(await screen.findByRole('button', { name: labels.copied })).toBeDefined();
    expect(writeText).toHaveBeenCalledWith(SECRET);
  });

  it('enables 2FA and shows the recovery codes once', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ secret: SECRET, otpauthUrl: URI }))
      .mockResolvedValueOnce(jsonResponse({ recoveryCodes: RECOVERY_CODES }));

    await reachSetupForm();
    submitCode('123456');

    expect(await screen.findByText(labels.recoveryTitle)).toBeDefined();
    expect(screen.getByText(RECOVERY_CODES[0] ?? '')).toBeDefined();
    expect(screen.getByText(RECOVERY_CODES[9] ?? '')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: labels.saved }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it('reports an invalid code while enabling', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ secret: SECRET, otpauthUrl: URI }))
      .mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 401));

    await reachSetupForm();
    submitCode('000000');

    expect((await screen.findByRole('alert')).textContent).toContain(labels.invalidCode);
  });

  it('reports a network failure when starting enrolment', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));

    render(<TwoFactorSettings enabled={false} labels={labels} />);
    fireEvent.click(screen.getByRole('button', { name: labels.setup }));

    expect((await screen.findByRole('alert')).textContent).toContain(labels.network);
  });

  it('turns 2FA off after the password is confirmed', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ admin: {} }));

    render(<TwoFactorSettings enabled labels={labels} />);
    expect(screen.getByText(labels.statusOn)).toBeDefined();

    fireEvent.change(screen.getByLabelText(labels.password, { exact: false }), {
      target: { value: 'correct-horse' },
    });
    fireEvent.click(screen.getByRole('button', { name: labels.disable }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<string, string>;
    expect(body).toEqual({ password: 'correct-horse' });
  });

  it('reports a wrong password when turning 2FA off', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Invalid' }, 401));

    render(<TwoFactorSettings enabled labels={labels} />);
    fireEvent.change(screen.getByLabelText(labels.password, { exact: false }), {
      target: { value: 'wrong' },
    });
    fireEvent.click(screen.getByRole('button', { name: labels.disable }));

    expect((await screen.findByRole('alert')).textContent).toContain(labels.error);
    expect(refresh).not.toHaveBeenCalled();
  });
});
