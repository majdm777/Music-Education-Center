# UX Architecture — تجاوز Landing Page

## 1. Design principle

The page answers three questions in order:

1. **What is this?** Music and academic support for KG1–Grade 12 in Chiyeh.
2. **Can I trust it?** A real place, a teacher I can meet, a clear process, no
   inflated claims.
3. **What do I do next?** Log in if I am a client; explore programs, call, or
   visit if I am not.

Every section serves one of those questions. Anything that does not is removed.

## 2. Information architecture

```
/  (Arabic default; English toggle)
├── Header
│   ├── Wordmark → #top
│   ├── Primary nav → #programs, #why, #how, #faq, #location
│   ├── Language toggle
│   └── Log in → NEXT_PUBLIC_LOGIN_URL | /login
├── Hero (#top)
│   ├── Log in
│   └── Explore programs → #programs
├── Value strip
├── Programs (#programs)
│   ├── Music: piano, guitar, violin
│   └── Academics: math, Arabic, English, physics, chemistry, Agenda
├── Why (#why)
├── How it works (#how)
├── About (#about)
├── FAQ (#faq)
├── Location and contact (#location)
│   ├── Phone → tel:
│   ├── Map facade → Google Maps iframe on demand
│   └── Directions → Google Maps in a new tab
├── Final CTA
│   ├── Call
│   └── Directions
└── Footer
    ├── Short nav
    ├── Contact
    ├── Language toggle
    ├── Font license
    └── Image credits
```

## 3. Primary journeys

### 3.1 First-time parent, phone, Arabic

1. Lands on the hero; reads the tagline and the first sentence.
2. Sees "free first consultation" and taps `استكشف البرامج`.
3. Scans the nine programs; finds the subject or instrument.
4. Reads "How it works" and understands that enrollment is by visit or call.
5. Opens the FAQ; checks ages and teacher meeting.
6. Scrolls to location; taps the phone number or opens the map.
7. Calls or visits.

Success: the parent never needs to create an account or fill a form.

### 3.2 Parent comparing options, laptop, English

1. Switches to English in the header.
2. Reads the English hero and programs.
3. Checks the FAQ for ages and payment.
4. Opens the map and directions.
5. Calls.

Success: the English page is complete; no section falls back to Arabic except
the wordmark.

### 3.3 Existing client

1. Lands on the page.
2. Uses `تسجيل الدخول` in the sticky header.
3. Goes to the client portal or the `/login` stub.

Success: login is reachable at any scroll position on mobile and desktop.

### 3.4 Returning visitor who chose English

1. Returns; the page server-renders Arabic first.
2. The stored language preference is applied after hydration.
3. The toggle reflects English.

Accepted trade-off: a brief Arabic first paint for returning English visitors.
The alternative — a separate `/en` route — is deferred because the page is one
marketing page and the client wanted a single URL.

## 4. Interaction model

| Element | Behaviour | Fallback |
| --- | --- | --- |
| Language toggle | Switches copy and `lang`/`dir`; stores `tajawaz.lang` | Without JS, Arabic remains; the button is still focusable but does nothing |
| Mobile nav | Full-height drawer; focus trap; Escape closes; link closes | Without JS, the desktop nav is hidden; footer links remain |
| FAQ | One panel open at a time; `aria-expanded`; keyboard complete | Without JS, all answers are hidden. Acceptable for a marketing page but not ideal; keep the first answer visible if JS is off? Not required |
| Map | Facade with a button; iframe inserted after click | Without JS, the "open in Google Maps" link still works |
| Anchor links | Smooth scroll with sticky-header offset; `scroll-mt-24` | Native jump without JS |
| Motion | Fade/translate on section entry, 200–300ms, once | Disabled under `prefers-reduced-motion` |

### 4.1 Why a map facade

A live Google Maps iframe on first paint:

- makes a third-party request before the user asks;
- adds weight and can hurt mobile performance;
- sets cookies on Google's domain;
- is unnecessary for a parent who only wants the phone number.

The facade shows the area, a pin icon, a short line, and two actions. The iframe
is only created after `عرض الخريطة`.

### 4.2 Why no tabs

Parents scan on a phone. Tabs hide content and add state. Two labelled groups
with all nine programs visible are faster and easier to translate.

## 5. Language toggle

- A segmented control or a compact button labelled with the **other** language:
  `English` in Arabic mode, `العربية` in English mode.
- `aria-label`: `Switch to English` / `التبديل إلى العربية`.
- `aria-pressed` is not appropriate for a two-language switch; use a button with
  a clear label and `lang` attribute on the label itself.
- The Arabic label uses `lang="ar"` and `dir="rtl"`; the English label uses
  `lang="en"` and `dir="ltr"`.
- The toggle is available in the header and footer; both use the same state.

## 6. RTL rules

- Use CSS logical properties (`ms`, `me`, `ps`, `pe`, `start`, `end`, `text-start`,
  `text-end`) instead of left/right.
- Mirror directional icons: arrows that mean "next" point left in RTL.
- Do not mirror the phone icon, map pin, or instrument icons.
- Arabic body line-height ≥ 1.6; headings 1.2–1.3.
- No `letter-spacing` or `uppercase` on Arabic text.
- Use Arabic-Indic or Western digits consistently. The page uses Western digits
  for phone and hours, which is common in Lebanon; keep them `dir="ltr"`.
- Phone numbers, map URLs, and Latin names are wrapped in `dir="ltr"` with
  `inline-block` where needed.
- Punctuation follows the language: Arabic comma `،` and question mark `؟` in
  Arabic; English punctuation in English.
- Mixed phrases such as `KG1 – Grade 12` keep Latin order and are isolated with
  `dir="ltr"`.

## 7. Accessibility

Target: WCAG 2.1 AA.

- One `<h1>`; sections use `<h2>`; cards use `<h3>`; no skipped levels.
- Skip link first in the tab order.
- Landmarks: `<header>`, `<nav aria-label>`, `<main id="main">`, `<footer>`.
- FAQ buttons control panels with `aria-expanded` and `aria-controls`; panels
  have `role="region"` and `aria-labelledby`.
- Mobile drawer: `role="dialog"`, `aria-modal="true"`, labelled by its title;
  focus moves in, Tab cycles, Escape closes, focus returns to the trigger.
- Map facade button has a clear label; after load, the iframe has a title.
- Phone link has an accessible name that includes the number.
- Focus visible on all interactive elements; 2px outline, 2px offset.
- Contrast: body text `ink-muted` on `canvas` and `surface` meets AA; brand text
  on `brand-soft` is checked.
- Images: meaningful alt in the current language; decorative images use empty
  alt.
- Motion respects `prefers-reduced-motion`.
- No content is conveyed by colour alone.

## 8. Error and edge cases

| Case | Behaviour |
| --- | --- |
| JavaScript disabled | Arabic content, anchors, phone, directions, and login work; FAQ answers and map iframe do not. The map link still works |
| Slow connection | Text and layout first; images lazy below the fold; map only on demand |
| Stored language invalid | Falls back to Arabic |
| `NEXT_PUBLIC_LOGIN_URL` invalid | Build fails validation; fallback is not used silently |
| Missing image | `alt` still describes the subject; layout reserves aspect ratio |
| Long Arabic string | Text wraps; no fixed-width buttons; `text-balance` on headings |
| User zooms to 200% | No horizontal scroll; drawer remains usable |
| Map blocked by CSP/network | The facade shows the address and the external link; no blank box |
| Phone link unsupported | The number remains selectable text |

## 9. Content hierarchy and scanning

- Hero: 1 heading, 1 paragraph, 2 CTAs, 1 note.
- Each section: eyebrow (optional), heading, one intro paragraph, then content.
- No section has more than four cards except the program grid.
- FAQ answers are short; the longest is the programs answer.
- The final CTA repeats only the phone and directions, not the whole offer.

## 10. Navigation behaviour

- Sticky header on all breakpoints; height ~56–64px.
- Active section highlighting is not required; it adds JS without user value.
- Anchor offsets: `scroll-mt-24` (96px) to clear the header.
- The footer repeats the primary links so a user who reaches the bottom does not
  scroll up.
- The logo links to `#top`, not to `/`, to avoid a full reload.

## 11. Privacy and consent

- No analytics, advertising, or tracking scripts.
- No cookies.
- No third-party request until the user opens the map.
- The map iframe is Google's; the facade states that the map opens Google Maps.
- No contact form, so no personal data is collected by the page.
