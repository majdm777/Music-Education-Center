import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

import { LoginForm } from '@/components/auth/login-form';

const labels = {
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  submit: 'تسجيل الدخول',
  submitting: 'جارٍ تسجيل الدخول…',
  invalid: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  throttled: 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.',
  network: 'تعذّر الاتصال بالخادم.',
  twoFactor: 'هذا الحساب محمي بالتحقق بخطوتين.',
};

describe('login form', () => {
  it('renders accessible email and password fields', () => {
    const html = renderToStaticMarkup(<LoginForm labels={labels} />);

    expect(html).toContain('type="email"');
    expect(html).toMatch(/autocomplete="username"/i);
    expect(html).toMatch(/autocomplete="current-password"/i);
    expect(html).toContain('type="password"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('required');
    expect(html).toContain(labels.email);
    expect(html).toContain(labels.password);
    expect(html).toContain(labels.submit);
  });

  it('is not busy or showing an error before submission', () => {
    const html = renderToStaticMarkup(<LoginForm labels={labels} />);

    expect(html).toContain('aria-busy="false"');
    expect(html).not.toContain('role="alert"');
  });
});
