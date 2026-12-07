import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { Header } from '@/components/landing/header';
import { LandingPage } from '@/components/landing/landing-page';
import {
  applyDocumentLanguage,
  LanguageProvider,
  useLanguage,
} from '@/components/landing/language';
import { landingContent, mapEmbedUrl, mapLinkUrl } from '@/content/landing';
import { DEFAULT_LOGIN_URL, resolveLoginUrl } from '@/lib/landing';

function render(lang: 'ar' | 'en') {
  return renderToStaticMarkup(<LandingPage initialLang={lang} />);
}

function LanguageConsumer() {
  useLanguage();
  return null;
}

const arabicPrograms = [
  'بيانو',
  'غيتار',
  'كمان',
  'رياضيات',
  'عربي',
  'إنكليزي',
  'فيزياء',
  'كيمياء',
  'أجندة',
];
const englishPrograms = [
  'Piano',
  'Guitar',
  'Violin',
  'Math',
  'Arabic',
  'English',
  'Physics',
  'Chemistry',
  'Agenda',
];

describe('landing page: Arabic (default)', () => {
  const html = render('ar');

  it('leads with the center name and the fixed tagline', () => {
    expect(html).toContain('تجاوز');
    expect(html).toContain('تجاوز... تعلّم، أبدع، وتقدّم');
    expect(html).toContain('مركز تجاوز');
  });

  it('lists every program', () => {
    for (const program of arabicPrograms) {
      expect(html).toContain(`>${program}<`);
    }
  });

  it('renders the contact details and opening hours', () => {
    expect(html).toContain('href="tel:+96103123456"');
    expect(html).toContain('+961 03 123 456');
    expect(html).toContain('شيّاح');
    expect(html).toContain('9:00–21:00');
    expect(html).toContain('الأحد مغلق');
  });

  it('shows the map facade without loading a third-party frame', () => {
    expect(html).toContain('عرض الخريطة');
    expect(html).toContain('افتح في خرائط Google');
    expect(html).not.toContain('<iframe');
  });

  it('renders every FAQ question, closed by default', () => {
    for (const item of landingContent.ar.faq.items) {
      expect(html).toContain(item.question);
    }

    expect(html.match(/id="faq-question-/g)?.length).toBe(8);
    expect(html.match(/aria-controls="faq-answer-/g)?.length).toBe(8);
  });

  it('links the in-page sections and the language toggle target', () => {
    for (const anchor of ['#programs', '#why', '#how', '#faq', '#location']) {
      expect(html).toContain(`href="${anchor}"`);
    }

    for (const id of ['programs', 'why', 'how', 'about', 'faq', 'location', 'main']) {
      expect(html).toContain(`id="${id}"`);
    }

    expect(html).toContain('>English<');
  });

  it('keeps one H1 and uses the Arabic direction', () => {
    expect(html.match(/<h1/g)?.length).toBe(1);
    expect(landingContent.ar.dir).toBe('rtl');
  });
});

describe('landing page: English', () => {
  const html = render('en');

  it('switches the copy to English while keeping the brand name', () => {
    expect(html).toContain('Tajawaz');
    expect(html).toContain('Tajawaz... learn, create, and move forward.');
    expect(html).toContain('Log in');
  });

  it('lists every program in English', () => {
    for (const program of englishPrograms) {
      expect(html).toContain(`>${program}<`);
    }
  });

  it('translates the FAQ and the map facade', () => {
    expect(html).toContain('What ages do you accept?');
    expect(html).toContain('Can I pay by card?');
    expect(html).toContain('Show map');
    expect(html).toContain('Open in Google Maps');
    expect(html).toContain('Monday to Saturday');
  });

  it('uses the English direction and does not render a live map', () => {
    expect(landingContent.en.dir).toBe('ltr');
    expect(html).not.toContain('<iframe');
  });
});

describe('landing page: language shell', () => {
  it('renders the mobile drawer and its controls when opened', () => {
    const html = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <Header initialOpen />
      </LanguageProvider>,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('id="landing-mobile-menu"');
    expect(html).toContain('aria-label="Close"');
    expect(html).toContain('href="#programs"');
  });

  it('requires a language provider', () => {
    expect(() => renderToStaticMarkup(<LanguageConsumer />)).toThrow(
      'useLanguage must be used inside a LanguageProvider',
    );
  });

  it('maps each language to its document direction', () => {
    const root = { lang: '', dir: '' };

    applyDocumentLanguage('ar', root);
    expect(root).toEqual({ lang: 'ar', dir: 'rtl' });

    applyDocumentLanguage('en', root);
    expect(root).toEqual({ lang: 'en', dir: 'ltr' });
  });
});

describe('landing page: safety and claims', () => {
  for (const lang of ['ar', 'en'] as const) {
    const html = render(lang);

    it(`publishes no prices or currency amounts (${lang})`, () => {
      expect(html).not.toMatch(/\$\s*\d/);
      expect(html).not.toMatch(/\bUSD\b|\bLBP\b/);
      expect(html).not.toMatch(/سعر|أسعار|خصم|عرض خاص/);
    });

    it(`makes no unverifiable claims (${lang})`, () => {
      expect(html).not.toMatch(/#1|number one|world-class/i);
      expect(html).not.toMatch(/\bbest\b/i);
      expect(html).not.toMatch(/guarantee/i);
      expect(html).not.toContain('mailto:');

      // Check the copy itself, so inline styles (e.g. height: 100%) do not
      // produce a false positive.
      const copy = JSON.stringify(landingContent[lang]);
      expect(copy).not.toMatch(/100%|الأفضل|رقم ١|ضمان|مضمون/);
    });

    it(`does not collect data or frame the site (${lang})`, () => {
      expect(html).not.toContain('<form');
      expect(html).not.toContain('developer');
      expect(html).not.toContain('portfolio');
    });
  }
});

describe('login target', () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_LOGIN_URL;
  });

  it('falls back to the /login stub when the URL is missing', () => {
    delete process.env.NEXT_PUBLIC_LOGIN_URL;
    const html = render('ar');

    expect(resolveLoginUrl(undefined)).toBe(DEFAULT_LOGIN_URL);
    expect(html).toContain('href="/login"');
  });

  it('uses NEXT_PUBLIC_LOGIN_URL when it is a valid HTTP(S) URL', () => {
    process.env.NEXT_PUBLIC_LOGIN_URL = 'https://portal.example.com/login';
    const html = render('en');

    expect(html).toContain('href="https://portal.example.com/login"');
  });

  it('ignores an invalid URL at runtime instead of emitting it', () => {
    expect(resolveLoginUrl('javascript:alert(1)')).toBe(DEFAULT_LOGIN_URL);
    expect(resolveLoginUrl('not a url')).toBe(DEFAULT_LOGIN_URL);
  });

  it('canonicalises a single-slash login URL to its parsed form', () => {
    expect(resolveLoginUrl('https:/portal.example.com/login')).toBe(
      'https://portal.example.com/login',
    );
  });
});

describe('map URLs', () => {
  it('builds an embed URL and a deep link for the configured area', () => {
    expect(mapEmbedUrl()).toContain('https://www.google.com/maps?q=Chiyeh%2C%20Lebanon');
    expect(mapEmbedUrl()).toContain('output=embed');
    expect(mapLinkUrl()).toContain('https://www.google.com/maps/search/?api=1&query=');
  });
});

describe('opening hours', () => {
  it('isolates the clock range so it stays left-to-right in Arabic', () => {
    const html = render('ar');
    expect(html).toContain('<bdi dir="ltr">9:00–21:00</bdi>');
  });

  it('leaves the English hours readable left-to-right', () => {
    const html = render('en');
    expect(html).toContain('<bdi dir="ltr">9:00–21:00</bdi>');
  });
});
