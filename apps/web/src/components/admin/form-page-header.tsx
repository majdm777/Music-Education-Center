import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { PageHeader, buttonVariants } from '@/components/ui';

/** The page header with a back link, shared by the master-data form pages. */
export function FormPageHeader({
  eyebrow,
  title,
  description,
  backHref,
  backLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <PageHeader
      eyebrow={eyebrow}
      title={title}
      description={description}
      actions={
        <Link href={backHref} className={buttonVariants({ variant: 'outline' })}>
          <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          {backLabel}
        </Link>
      }
    />
  );
}
