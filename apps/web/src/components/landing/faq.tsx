'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { SectionHeading } from './section-heading';
import { useLanguage } from './language';

export function Faq() {
  const { content } = useLanguage();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 flex flex-col gap-8">
      <SectionHeading eyebrow={content.faq.eyebrow} title={content.faq.title} titleId="faq-title" />

      <div
        aria-label={content.faq.listLabel}
        className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface"
      >
        {content.faq.items.map((item, index) => {
          const isOpen = openIndex === index;
          const buttonId = `faq-question-${index}`;
          const panelId = `faq-answer-${index}`;

          return (
            <div key={item.question}>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-center justify-between gap-4 px-4 py-4 text-start text-base font-semibold text-ink transition-colors hover:bg-surface-muted"
              >
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`size-5 shrink-0 text-brand transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="px-4 pb-4 text-sm leading-relaxed text-ink-muted"
              >
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
