# OpenDesign Prompt — تجاوز Landing Page

Use this prompt as the single source of truth for design and implementation.
It assumes the decisions in `00_Product_Brief.md` through
`04_Copywriting_Guide.md`.

---

## Prompt

Design and implement the public landing page for **تجاوز** (Tajawaz, "overcoming"),
a music and education center in Chiyeh (شيّاح), Lebanon.

### Product

- Center-branded, not a SaaS or product page. The developer's work is showcased
  only indirectly; no developer credit, portfolio language, or "built by" line.
- Audience: parents of children and teenagers, KG1 to Grade 12. Parents decide;
  students attend. The page speaks to parents.
- Offer: music (piano, guitar, violin) and academic support (math, Arabic,
  English, physics, chemistry, Agenda / school study-planning) in one place.
  Group and one-to-one lessons. Monday–Saturday, 9:00–21:00. Sunday closed.
- First step: a free first consultation and teacher meeting, no obligation.
  Enrollment is by visiting the center or calling. No public signup, demo form,
  or online payment.
- Existing clients log in. Primary CTA: `تسجيل الدخول`. Secondary CTA:
  `استكشف البرامج`.
- Location: Chiyeh. Phone is a dummy `+961 03 123 456` until the real one is
  supplied. Address detail and map pin will be replaced later.
- No prices on the page. No guarantees, rankings, "#1", "best", "100%", invented
  testimonials, metrics, student data, or teacher credentials. No AI images.

### Language and layout

- Arabic first, full RTL. `<html lang="ar" dir="rtl">` by default.
- A header language toggle switches all copy to English in place, flips
  `lang`/`dir`, and stores the choice in `localStorage`. Default Arabic.
- English is a complete, natural translation — not partial labels.
- Arabic typography quality is the priority. Use the vendored IBM Plex Sans
  Arabic (400/500/600/700). No letter-spacing or uppercase on Arabic. Body line
  height ≥ 1.6. Correct Arabic punctuation (`،`, `؟`).
- Use logical CSS properties and mirror directional icons. Phone numbers, map
  links, `KG1`, `Grade 12`, and Latin names stay LTR with `dir="ltr"`.
- Mobile-first from 360px. One column on phones; two columns for program cards
  above 640px; hero split and three/four-column sections at 1024px. Max width
  about 1200px.

### Page structure

1. **Header** — wordmark `تجاوز` with small `Tajawaz`; nav (البرامج، لماذا تجاوز،
   كيف نسجّل، الأسئلة الشائعة، الموقع); language toggle; login button. Sticky.
   Mobile drawer with focus trap, Escape to close, links close it.
2. **Hero** — badge `KG1 – Grade 12 · شيّاح`; H1 exactly
   `تجاوز... تعلّم، أبدع، وتقدّم`; one short subhead about music + academics,
   ages, location, one schedule; primary login and secondary explore; note
   `الاستشارة الأولى ولقاء الأستاذ مجانيان، دون التزام.`; one CC0 photo of piano
   keys with Arabic alt text.
3. **Value strip** — three items: music and schoolwork together; KG1–Grade 12;
   free first consultation.
4. **Programs** (`#programs`) — two labelled groups, all nine programs visible, no
   tabs or carousels. Music: piano, guitar, violin. Academics: math, Arabic,
   English, physics, chemistry, Agenda. Each card: line icon, name, one sentence.
5. **Why تجاوز** (`#why`) — four parent concerns answered: one place, clear
   follow-up, meet the teacher first, close to home with useful hours. Values
   row: trust, progress, consistency, care, craft.
6. **How it works** (`#how`) — three numbered steps: visit or call; free
   consultation and teacher meeting; choose schedule and enroll (cash or card in
   person).
7. **About** (`#about`) — short center statement; values; invite parents to meet
   the teacher during the consultation. One CC0 still-life photo of string
   instruments. No staff or student photos.
8. **FAQ** (`#faq`) — accessible accordion, one open at a time, all closed on
   load. Eight questions: ages; meeting the teacher; enrollment; programs;
   one-to-one vs group; hours; location; card payment.
9. **Location and contact** (`#location`) — address, hours, phone, payment,
   enrollment; click-to-load Google Map facade (no iframe until the user asks);
   `افتح في خرائط Google` link; directions.
10. **Final CTA** — start with the first consultation; call and directions.
11. **Footer** — wordmark, tagline, short nav, contact, language toggle, font
    license, image credits, copyright. No developer credit.

### Visual direction

Quiet confidence, warm precision. Deep teal (`#0f766e`) as the only strong
colour, warm sand (`#f6f0e5`) for bands and image frames, slate ink on a pale
canvas. Generous white space, short line lengths, flat cards with 1px borders,
one soft shadow for the hero image and map. Rounded 0.75–1.5rem. No neon
gradients, glassmorphism, 3D blobs, confetti, or stock photos of children.

Iconography: Lucide line icons, 1.5–2px stroke, decorative icons
`aria-hidden`. No icon-only actions.

Motion: subtle hero entrance, 150–200ms hover transitions, 200ms accordion and
drawer. Respect `prefers-reduced-motion`. No scroll-jacking, parallax, autoplay,
or loops.

### Technical constraints

- Next.js App Router, existing repo. One route `/`.
- Typed Arabic/English content dictionary in one module. Client-side language
  provider; no new i18n library. Server-rendered HTML is Arabic.
- Page shell is a server component; client islands for the language toggle,
  mobile nav, FAQ, and map facade. No animation library.
- `NEXT_PUBLIC_LOGIN_URL` for the login CTA; fall back to a minimal `/login`
  stub. Validate as HTTP(S) if set.
- Images: two temporary CC0 Wikimedia Commons photos stored locally under
  `apps/web/public/images/landing/`; no remote image hosts; record source,
  author, license, and URL in `CREDITS.txt`. Replace with real photos later. No
  AI images.
- CSP: add `frame-src https://www.google.com https://maps.google.com` only for
  the map. Keep `X-Frame-Options: DENY` and `frame-ancestors 'none'`.
- Metadata: Arabic title `تجاوز | تعلّم، أبدع، وتقدّم`, Arabic description with
  music, academics, KG1–Grade 12, Chiyeh; `lang="ar" dir="rtl"`; Open Graph
  `ar_LB`. No JSON-LD until the real name, address, and phone exist.
- No analytics, cookies, third-party fonts, or scripts.

### Copy

Use the exact copy deck in `04_Copywriting_Guide.md`. The tagline is fixed:
`تجاوز... تعلّم، أبدع، وتقدّم`. The tone is clear, warm, and confident without
hype. Do not add claims, prices, testimonials, or credentials. Keep the Arabic
and English versions in sync.

### Accessibility and quality

- WCAG 2.1 AA. One H1, ordered headings, skip link, landmarks, visible focus,
  44px tap targets, alt text in the current language.
- FAQ buttons with `aria-expanded`/`aria-controls`; drawer with
  `role="dialog"`, focus trap, Escape, focus return.
- No horizontal scroll at 320px; 200% zoom works.
- Mobile Lighthouse ≥ 90; no layout shift; images lazy below the fold; map only
  on demand.
- Tests cover Arabic default, English render, all programs, sections, contact,
  map facade, login fallback, and the absence of prices/claims. Format, lint,
  typecheck, tests, and production build must pass.

### Deliverables

Implement the page, the `/login` stub, the content dictionary, the local images
and credits, the CSP change, the metadata, and the tests. Update the README and
the related docs. Keep the change scoped to the landing page; do not touch auth,
pricing, the admin app, or the API.
