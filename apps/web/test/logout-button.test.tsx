// @vitest-environment jsdom
import { NextIntlClientProvider } from 'next-intl';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
}));

import { LogoutButton } from '@/components/admin/logout-button';
import en from '@/i18n/messages/en.json';

function renderButton() {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Beirut">
      <LogoutButton />
    </NextIntlClientProvider>,
  );
}

describe('logout button', () => {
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

  it('posts to the logout endpoint and returns to the login screen', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204 } as Response);

    renderButton();
    fireEvent.click(screen.getByRole('button', { name: en.admin.account.logout }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the session and explains the failure when logout does not succeed', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 } as Response);

    renderButton();
    fireEvent.click(screen.getByRole('button', { name: en.admin.account.logout }));

    expect((await screen.findByRole('alert')).textContent).toContain(en.admin.account.logoutError);
    expect(replace).not.toHaveBeenCalled();
  });

  it('handles a network failure the same way', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    renderButton();
    fireEvent.click(screen.getByRole('button', { name: en.admin.account.logout }));

    expect((await screen.findByRole('alert')).textContent).toContain(en.admin.account.logoutError);
  });
});
