# Landing Page Specification

**Route:** `/`  
**Default language:** Arabic (`lang="ar"`, `dir="rtl"`)  
**Secondary language:** English (`lang="en"`, `dir="ltr"`), client-side toggle  
**Page type:** Informational, center-branded, no public signup

## 1. Page structure

| # | Section | Anchor | Purpose |
| --- | --- | --- | --- |
| 1 | Header | — | Identity, navigation, language toggle, login |
| 2 | Hero | `#top` | Tagline, offer summary, primary and secondary CTAs |
| 3 | Value strip | — | Three facts that answer "what is this place?" |
| 4 | Programs | `#programs` | Music and academic subjects, formats |
| 5 | Why تجاوز | `#why` | Parent pain points answered without hype |
| 6 | How it works | `#how` | Visit → free consultation → schedule and enroll |
| 7 | About | `#about` | Center values and teacher-meeting invitation |
| 8 | FAQ | `#faq` | Ages, teacher meeting, enrollment, programs, format, hours, location, payment |
| 9 | Location and contact | `#location` | Address, hours, phone, map, payment, enrollment |
| 10 | Final CTA | — | Call or get directions |
| 11 | Footer | — | Short navigation, contact, language, copyright |

## 2. Header

Required:

- Wordmark: Arabic `تجاوز` plus small English `Tajawaz` (or the reverse in
  English mode; the Arabic wordmark stays visible).
- Navigation: Programs, Why تجاوز, How to enroll, FAQ, Location.
- Language toggle with an accessible name, current language announced.
- Primary CTA: `تسجيل الدخول` / `Log in`, linking to
  `NEXT_PUBLIC_LOGIN_URL` or `/login`.
- Mobile: menu button that opens a full-height drawer; focus trapped; Escape
  closes; links close the drawer.
- Sticky on scroll, but not taller than ~64px.
- Skip link to `#main` as the first focusable element.

Not required: "Book a demo", "Sign up", search, social icons.

## 3. Hero

Content order:

1. Eyebrow: `KG1 – Grade 12 · شيّاح` / `KG1 – Grade 12 · Chiyeh`.
2. H1: the fixed tagline.
3. One short paragraph: music + academics, ages, location, one schedule.
4. Primary CTA `تسجيل الدخول` and secondary `استكشف البرامج`.
5. Note: free first consultation and teacher meeting, no obligation.
6. Image: temporary CC0 photo of piano keys; decorative but with meaningful
   Arabic alt text; no identifiable child.

Rules:

- H1 is the only H1 on the page.
- The tagline is not split into two headings.
- The primary CTA is not visually stronger than the offer explanation; the
  heading must win.
- No autoplay video, carousel, countdown, or animated text.

## 4. Value strip

Three items, each icon + short title + one sentence:

1. Music and academics in one place.
2. KG1 to Grade 12.
3. Free first consultation and teacher meeting.

On mobile, stack; on tablet and up, three columns. No cards with heavy shadows;
this is a quiet band.

## 5. Programs

Two labelled groups:

**Music** — piano, guitar, violin.  
**Academics** — math, Arabic, English, physics, chemistry, Agenda.

Each program card has:

- a line icon, `aria-hidden="true"`;
- the program name as a heading one level below the group heading;
- one sentence describing the teaching focus, not outcomes or prices.

Below the groups: `الدروس فردية أو جماعية حسب المادة وحاجة الطالب.` /
`Lessons are one-to-one or in groups, depending on the subject and the student.`

Rules:

- No tabs, accordions, or horizontal carousels; all nine programs visible.
- No prices, durations, session counts, or teacher names.
- "Agenda" is explained as school agenda / study-planning support, not a
  software product.
- Music and academics have equal visual weight.

## 6. Why تجاوز

Four cards, one per parent concern:

1. Music and schoolwork together, not split across providers.
2. Clear follow-up: the next step is explained to parents.
3. Meet the teacher before enrolling; the first consultation is free.
4. Close to home, with hours that work around parents' days.

A short values row: Trust, Progress, Consistency, Care, Craft. These are values,
not claims of awards.

Rules:

- No "we are the best", no rankings, no guarantees.
- Do not state a follow-up frequency (weekly, monthly) unless the center
  confirms it.
- Do not claim teacher qualifications, years of experience, or student results.

## 7. How it works

Three numbered steps:

1. Visit the center or call.
2. Free first consultation and teacher meeting.
3. Choose the weekly schedule and enroll; pay cash or card in person.

Rules:

- Numbered list uses `<ol>`.
- The free consultation is stated once here and once in the hero; not repeated
  in every section.
- No online form, no "book now" calendar.

## 8. About

Short center statement:

- Who it serves: children and teenagers, KG1–Grade 12, in Chiyeh.
- What it believes: learning needs time, a teacher who knows the student, and an
  environment that encourages trying.
- What it combines: music and academic subjects under one roof.
- Invitation: meet the teacher during the first consultation.

One temporary CC0 photo of instruments may be used here. No staff photos, no
student photos, no facility claims that cannot be verified.

## 9. FAQ

Accordion, one item open at a time, all closed on load. Each item is a button
with `aria-expanded` and `aria-controls`; the panel has `role="region"` and an
accessible label.

Required questions:

1. What ages do you accept? — KG1–Grade 12.
2. Can I meet the teacher before enrolling? — Yes, free and without obligation.
3. How do I enroll? — Visit or call; no online enrollment.
4. What programs are offered? — The nine programs.
5. Are lessons one-to-one or group? — Both.
6. What are your hours? — Mon–Sat 9:00–21:00; Sunday closed.
7. Where are you? — Chiyeh; map below.
8. Can I pay by card? — Cash or card in person.

Rules:

- Answers are two to three sentences; no prices.
- No question is used to smuggle in a marketing claim.
- The payment answer does not mention specific card networks or currencies.

## 10. Location and contact

Required:

- Address: `شيّاح، لبنان` / `Chiyeh, Lebanon` (exact street detail later).
- Hours: Monday–Saturday 9:00–21:00; Sunday closed.
- Phone: `+961 03 123 456` as a `tel:` link; dummy until replaced.
- Enrollment: visit or call.
- Payment: cash or card in person.
- Map: click-to-load facade with a static panel, a `عرض الخريطة` button, and an
  `افتح في خرائط Google` link. The Google iframe is not requested until the
  button is pressed.
- Iframe title in the current language; `loading="lazy"`; `allowfullscreen`.

Rules:

- Do not embed a live map on first paint; no third-party request before consent.
- Do not use a map screenshot that implies a real pin; the facade is a styled
  panel with the area name.
- The map link opens in a new tab with `rel="noopener noreferrer"`.
- The phone number is displayed as text as well as linked.

## 11. Final CTA

- Heading: start with the first consultation.
- One sentence: one visit or call is enough to meet the center and the teacher.
- Buttons: `اتصل بنا` (`tel:`) and `الحصول على الاتجاهات` (Google Maps link).
- No login button repeated here; login stays in the header.

## 12. Footer

- Wordmark and tagline.
- Short nav: Programs, FAQ, Location, Log in.
- Contact: phone, address, hours.
- Language toggle (same state as header) is optional but recommended.
- Font license link (`/fonts/OFL.txt`).
- Image credits link (`/images/landing/CREDITS.txt`).
- Copyright with the current year.
- No developer credit, no "built by", no portfolio link.

## 13. Language behaviour

- Default Arabic; server-rendered HTML is Arabic.
- Toggle switches all copy, `document.documentElement.lang` and `dir`, and the
  `aria-label` of the toggle.
- Choice stored in `localStorage` under `tajawaz.lang`; invalid values fall back
  to Arabic.
- Phone numbers, email-like strings, map links, and Latin program names stay LTR
  inside RTL text using `dir="ltr"` on the smallest wrapper.
- The toggle is a button, not a link; it does not change the URL.
- No language-specific routes in v1.

## 14. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| 360–639px | Single column; stacked value strip; drawer nav; full-width hero CTAs |
| 640–1023px | Two-column program grid; two-column FAQ; hero image below text |
| 1024px+ | Max width ~1200px; hero split; three-column programs; four-column why cards |
| 1280px+ | Slightly larger type scale; no new layout |

Tap targets ≥ 44px. No horizontal scroll at 320px.

## 15. Metadata and SEO

- `<title>`: `تجاوز | تعلّم، أبدع، وتقدّم` (Arabic).
- Description: one sentence with music, academics, KG1–Grade 12, Chiyeh.
- `lang="ar"`, `dir="rtl"` on `<html>`.
- Open Graph: title, description, type `website`, locale `ar_LB`, image only if a
  real or licensed image is available.
- No JSON-LD `LocalBusiness` until the real name, address, and phone exist.
- One indexable page; the English toggle is client-side and not separately
  indexed in v1.
- Canonical URL uses the production origin once known.

## 16. Security and privacy

- CSP adds `frame-src https://www.google.com https://maps.google.com`; no other
  third-party frame is allowed.
- `X-Frame-Options: DENY` and `frame-ancestors 'none'` stay: they prevent the
  site being framed, not the site framing the map.
- Images are local; no remote image hosts.
- No analytics, cookies, fonts, or scripts from third parties.
- `NEXT_PUBLIC_LOGIN_URL` is validated as an HTTP(S) URL at build time if set;
  otherwise the `/login` stub is used.

## 17. Testing and acceptance

| Check | Expected |
| --- | --- |
| Arabic static render | Contains `تجاوز`, the tagline, all nine programs, hours, phone, map facade |
| English static render | Contains `Tajawaz`, `Log in`, all nine programs, English FAQ |
| Login link | `/login` by default; configured URL when the env var is set |
| Map facade | No `<iframe>` before interaction; button and directions link present |
| FAQ | All eight questions rendered; buttons have `aria-expanded="false"` |
| Sections | `#programs`, `#why`, `#how`, `#about`, `#faq`, `#location` exist |
| Claims | No `#1`, `best`, `guarantee`, `100%`, prices, or currency amounts |
| Contact | `tel:+96103123456`, `شيّاح`, `9:00–21:00` |
| A11y | One H1, ordered headings, skip link, no positive tabindex, alt text |
| Build | Format, lint, typecheck, tests, production build all pass |

## 18. Definition of done

- All six landing-page documents are present and linked.
- Page is Arabic-first and fully translated.
- No prices, invented proof, student data, or developer credit.
- Login CTA works via env var or stub.
- Map loads only on request.
- Tests cover both languages and the no-hype rules.
- README, PRD, project plan, and spec reflect the landing page.
