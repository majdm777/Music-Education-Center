import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { landingContent } from '@/content/landing';
import './globals.css';

// Vendored so a build never reaches Google Fonts. See src/fonts/README.md.
const ibmPlexSansArabic = localFont({
  src: [
    { path: '../fonts/IBMPlexSansArabic-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/IBMPlexSansArabic-Medium.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/IBMPlexSansArabic-SemiBold.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/IBMPlexSansArabic-Bold.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-ibm-plex-sans-arabic',
});

const arabic = landingContent.ar;

export const metadata: Metadata = {
  title: arabic.meta.title,
  description: arabic.meta.description,
  openGraph: {
    type: 'website',
    locale: 'ar_LB',
    title: arabic.meta.title,
    description: arabic.meta.description,
    siteName: arabic.header.brand,
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={ibmPlexSansArabic.variable}>
      <body>{children}</body>
    </html>
  );
}
