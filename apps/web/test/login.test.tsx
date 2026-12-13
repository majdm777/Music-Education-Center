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
  twoFactorTitle: 'التحقق بخطوتين',
  twoFactorDescription: 'افتح تطبيق المصادقة وأدخل الرمز المكوّن من ستة أرقام.',
  code: 'رمز المصادقة',
  verify: 'تحقّق وسجّل الدخول',
  verifying: 'جارٍ التحقق…',
  invalidCode: 'هذا الرمز غير صالح.',
  recoveryTitle: 'استخدام رمز استرداد',
  recoveryDescription: 'أدخل أحد الرموز التي حفظتها.',
  recoveryCode: 'رمز الاسترداد',
  recoverySubmit: 'استخدام رمز الاسترداد',
  invalidRecovery: 'رمز الاسترداد هذا غير صالح.',
  useRecovery: 'استخدام رمز استرداد بدلاً من ذلك',
  useTotp: 'استخدام رمز المصادقة بدلاً من ذلك',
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
