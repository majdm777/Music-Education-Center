import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'تسجيل الدخول | تجاوز',
  robots: { index: false, follow: false },
};

export default function LoginStubPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-16">
      <div className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand text-lg font-bold text-white">
          ت
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-ink">تسجيل الدخول</h1>
          <p className="text-pretty text-sm leading-relaxed text-ink-muted">
            بوابة العملاء قيد الإعداد. سيُضاف رابط تسجيل الدخول الرسمي هنا عند جهوزه.
          </p>
          <p lang="en" dir="ltr" className="text-xs text-ink-muted">
            The client portal is not connected yet.
          </p>
        </div>
        <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'min-h-11')}>
          العودة إلى الصفحة الرئيسية
        </Link>
      </div>
    </main>
  );
}
