'use client';

import { Languages } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { landingContent, isLang, type Lang, type LandingContent } from '@/content/landing';
import { LANGUAGE_STORAGE_KEY } from '@/lib/landing';
import { cn } from '@/lib/utils';

interface LanguageContextValue {
  lang: Lang;
  content: LandingContent;
  setLang: (lang: Lang) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function persistLang(lang: Lang) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Storage can be blocked (private mode, embedded frames). The choice still
    // applies for the current page view.
  }
}

/**
 * Keeps the document language and direction in sync with the visible copy.
 * Exported so the mapping can be tested without a DOM.
 */
export function applyDocumentLanguage(lang: Lang, root: Pick<HTMLElement, 'lang' | 'dir'>): void {
  root.lang = lang;
  root.dir = landingContent[lang].dir;
}

export function LanguageProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    persistLang(next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLangState((current) => {
      const next: Lang = current === 'ar' ? 'en' : 'ar';
      persistLang(next);
      return next;
    });
  }, []);

  // Apply a stored preference after hydration. The server always renders
  // Arabic first, so this is the only place the saved choice takes effect.
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    } catch {
      stored = null;
    }

    if (isLang(stored)) {
      setLangState((current) => (current === stored ? current : stored));
    }
  }, []);

  // Keep the document language and direction in sync with the visible copy.
  useEffect(() => {
    applyDocumentLanguage(lang, document.documentElement);
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      content: landingContent[lang],
      setLang,
      toggleLanguage,
    }),
    [lang, setLang, toggleLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used inside a LanguageProvider');
  }
  return context;
}

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, content, toggleLanguage } = useLanguage();
  const labelLang = lang === 'ar' ? 'en' : 'ar';
  const labelDir = lang === 'ar' ? 'ltr' : 'rtl';

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={content.header.languageAria}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted',
        className,
      )}
    >
      <Languages aria-hidden="true" className="size-4 text-brand" />
      <span lang={labelLang} dir={labelDir}>
        {content.header.languageLabel}
      </span>
    </button>
  );
}
