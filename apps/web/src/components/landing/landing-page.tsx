'use client';

import type { Lang } from '@/content/landing';
import { FinalCta, Footer } from './closing';
import { Faq } from './faq';
import { Header } from './header';
import { Hero } from './hero';
import { LanguageProvider, useLanguage } from './language';
import { Location } from './location';
import { Programs } from './programs';
import { About, How, ValueStrip, Why } from './sections';

function LandingShell() {
  const { content } = useLanguage();

  return (
    <div id="top" className="min-h-screen">
      <a
        href="#main"
        className="sr-only rounded-md bg-surface px-4 py-2 text-sm font-semibold text-brand focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:ring-2 focus:ring-brand"
      >
        {content.skipLink}
      </a>

      <Header />

      <main
        id="main"
        className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:gap-20 sm:px-6 sm:py-16 lg:px-8"
      >
        <Hero />
        <ValueStrip />
        <Programs />
        <Why />
        <How />
        <About />
        <Faq />
        <Location />
        <FinalCta />
      </main>

      <Footer />
    </div>
  );
}

export function LandingPage({ initialLang = 'ar' }: { initialLang?: Lang }) {
  return (
    <LanguageProvider initialLang={initialLang}>
      <LandingShell />
    </LanguageProvider>
  );
}
