# Visual Design System — تجاوز Landing Page

## 1. Direction

**Quiet confidence, warm precision.**

The page should feel like a well-kept neighborhood center, not a startup or a
children's party. Arabic typography carries the identity. The layout is calm,
the copy is short, and the only strong colour is a deep teal used for action and
emphasis. Warm sand replaces the cold grey that a default dashboard palette
would bring.

Three adjectives: **trustworthy, warm, crafted.**

Avoid: neon gradients, floating 3D shapes, glassmorphism, stock-photo children,
confetti, oversized emoji, "playful" rounded fonts, and animated illustrations.

## 2. Colour

The existing tokens remain the base. Two warm neutrals are added for the landing
page bands and image frames.

| Token | Value | Use |
| --- | --- | --- |
| `canvas` | `#f8fafc` | Page background base |
| `surface` | `#ffffff` | Cards, header, panels |
| `surface-muted` | `#f1f5f9` | Quiet bands, icon tiles |
| `ink` | `#0f172a` | Headings and body |
| `ink-muted` | `#475569` | Secondary text |
| `line` | `#e2e8f0` | Borders |
| `line-strong` | `#cbd5e1` | Input and outline borders |
| `brand` | `#0f766e` | Primary actions, links, accents |
| `brand-hover` | `#115e59` | Hover |
| `brand-soft` | `#ccfbf1` | Badges, icon backgrounds |
| `brand-ink` | `#134e4a` | Text on `brand-soft` |
| `sand` | `#f6f0e5` | Warm band / hero panel |
| `sand-strong` | `#e7d9c3` | Image frame, subtle borders |

Usage ratio: 70% neutral, 20% white, 8% teal, 2% sand. Teal is an accent, not a
wall colour.

Contrast:

- `ink` on `canvas` / `surface`: AAA.
- `ink-muted` on `canvas`: AA for normal text.
- White on `brand`: AA for normal text; verify at 14px before shipping.
- `brand-ink` on `brand-soft`: AA.

## 3. Typography

**Family:** IBM Plex Sans Arabic, vendored locally, weights 400, 500, 600, 700.
It covers Arabic and Latin, so the English page uses the same family. No second
font.

| Role | Size (mobile → desktop) | Weight | Line height |
| --- | --- | --- | --- |
| Hero H1 | 2.25rem → 4rem | 700 | 1.15 |
| Section H2 | 1.875rem → 2.5rem | 700 | 1.2 |
| Group H3 | 1.25rem → 1.5rem | 600 | 1.3 |
| Card H3 | 1rem → 1.125rem | 600 | 1.4 |
| Body | 1rem → 1.125rem | 400 | 1.7 |
| Small | 0.875rem | 400/500 | 1.6 |
| Eyebrow | 0.8125rem | 600 | 1.4 |
| Button | 0.9375rem | 600 | 1 |

Rules:

- No `letter-spacing` on Arabic. English eyebrows may use `0.08em` and uppercase.
- Arabic headings use `text-balance`; paragraphs use `text-pretty`.
- Do not use all-caps for Arabic labels.
- Keep Arabic sentences short; a long sentence at 18px is harder to scan.
- Latin fragments (`KG1`, `Grade 12`, phone) are isolated with `dir="ltr"`.
- Use Western digits consistently across both languages.

## 4. Spacing and layout

- Content width: `max-w-6xl` (72rem / 1152px), padding 1rem mobile, 1.5rem
  tablet, 2rem desktop.
- Section rhythm: 4rem mobile, 5rem tablet, 6rem desktop.
- Grid gap: 1rem mobile, 1.5rem tablet, 2rem desktop.
- Header height: 4rem; anchor offset 6rem.
- Card padding: 1.25rem mobile, 1.5rem desktop.
- Border radius: 0.75rem cards, 1rem panels, 1.5rem hero image, full pills.
- Shadows: one soft card shadow for the hero image and the map panel; flat
  borders elsewhere.

Breakpoints follow Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
The page is designed at 360px first.

## 5. Components

### 5.1 Header

- Surface with 80% opacity and backdrop blur; bottom border.
- Wordmark: a 2.5rem square tile with `ت` or a music glyph, next to `تجاوز` and
  a small `Tajawaz` line.
- Nav links: 0.875rem, medium, `ink-muted` → `ink` on hover.
- Language toggle: compact outline pill, 2.25rem tall.
- Login: primary button, small.
- Mobile: menu button 2.5rem square; drawer full height from the inline-start
  edge, surface background, large links, login and toggle at the bottom.

### 5.2 Hero

- Two columns at `lg`: text 55%, image 45%.
- Background: subtle radial wash from `sand` to `canvas`, no hard band.
- Eyebrow as a brand badge with a small icon.
- H1 with the word `تجاوز` in brand colour and the rest in ink.
- Two CTAs: primary login, outline explore.
- Note with a check icon, not a guarantee badge.
- Image: 4:3, rounded 1.5rem, ring 1px `sand-strong`, soft shadow, gradient
  overlay at the bottom for legibility of an optional caption.
- A small floating fact card ("KG1 – Grade 12" / "شيّاح") may overlap the image
  corner on desktop only.

### 5.3 Value strip

- Warm sand band, no cards.
- Three columns with icon tiles; titles 0.9375rem semibold; body 0.875rem.
- Dividers between columns on desktop only.

### 5.4 Program cards

- White surface, 1px line, 0.75rem radius, no heavy shadow.
- Icon tile 2.5rem, `brand-soft` background, `brand` icon.
- Name and one sentence.
- Hover: border darkens and shadow appears; no transform.
- Music and academics group headings include a small count badge ("3" / "6").

### 5.5 Why cards

- Four cards in a 2×2 grid on tablet, 4×1 on desktop.
- A thin top accent line in teal on hover only.
- Icon, title, body. Values row below as outline pills.

### 5.6 Steps

- Ordered list with large numerals in `brand-soft` circles.
- Connector line on desktop behind the circles, 1px `line`.
- Each step: title, two lines of body.

### 5.7 FAQ

- One bordered panel, divided by 1px lines.
- Button row: question, chevron at the inline-end; 1rem semibold.
- Open panel: answer 0.9375rem `ink-muted`, padding bottom.
- No card per question; it reads as a single document.

### 5.8 Location

- Two columns at `lg`: details 45%, map 55%.
- Details: definition list with icons (address, hours, phone, payment,
  enrollment).
- Map facade: sand panel with a large pin, area name, "Map opens Google Maps"
  note, and two actions.
- Loaded iframe: 16:10, rounded, no border, fills the panel.
- Directions link opens Google Maps in a new tab.

### 5.9 Final CTA

- Deep teal panel with white text, rounded 1.5rem.
- Heading, one sentence, two buttons: white primary (call), outline white
  (directions).
- No pattern or illustration; the colour is enough.

### 5.10 Footer

- Surface background, top border.
- Wordmark and tagline; short nav; contact; language toggle.
- Small links: font license, image credits.
- Copyright line, `ink-muted`, 0.75rem.
- No developer credit.

## 6. Imagery

Temporary assets, both CC0 from Wikimedia Commons:

| Use | File | Source | Notes |
| --- | --- | --- | --- |
| Hero | `hero-piano.jpg` | "Fingers on the piano keys (Unsplash)" | Close-up hands on keys; crop to 4:3; no face |
| About | `music-room.jpg` | "Čelo and Violin with bow on the small table" | Still life; crop to 3:2 |

Rules:

- No AI-generated images.
- No identifiable children.
- No image that implies a specific center room or teacher.
- Alt text describes the subject, not a marketing claim.
- Record source, author, license, and URL in
  `apps/web/public/images/landing/CREDITS.txt`.
- Replace with real photos before launch; keep the same aspect ratios.
- Use `next/image` with `unoptimized` until the repository adds sharp, or enable
  optimization when the deployment supports it. Explicit width/height prevents
  layout shift.

## 7. Iconography

- Lucide line icons, 1.5–2px stroke, `currentColor`.
- 1rem inline, 1.25rem in cards, 1.5rem in value strip.
- Decorative icons use `aria-hidden="true"`.
- Do not use an icon as the only label for an action.

## 8. Motion

- Hero entrance: 300ms fade + 8px rise on load.
- Hover: 150ms colour and border transitions.
- Accordion: 200ms height/opacity; if height animation is fragile, use an
  instant show/hide with a chevron rotation.
- Drawer: 200ms slide; backdrop fade.
- All motion disabled under `prefers-reduced-motion: reduce`.
- No scroll-jacking, parallax, autoplay, or looping animation.

## 9. RTL visual rules

- Mirror the header order, card icon placement, and chevrons.
- Keep the phone, map pin, and instrument icons unmirrored.
- Use `border-s` / `border-e`, `ps` / `pe`, `ms` / `me`.
- Hero image sits on the inline-end side in Arabic and inline-end in English;
  the text always starts on the inline-start.
- Numbered steps keep Western numerals but the circle order follows the reading
  direction.
- Avoid asymmetry that only works in LTR.

## 10. Do and do not

**Do**

- Let Arabic type breathe: generous line height, short lines, clear hierarchy.
- Use one strong colour and warm neutrals.
- Keep cards flat; reserve shadow for the hero image and map.
- Repeat the same section header pattern.
- Use real, specific nouns: piano, guitar, math, Chiyeh, Monday–Saturday.

**Do not**

- Use gradients on text or buttons.
- Use more than two font weights in one section.
- Use uppercase or letter-spacing on Arabic.
- Use stock photos of children, classrooms with faces, or graduation imagery.
- Use badges that look like verified awards.
- Add decorative blobs, waves, or musical-note confetti.
- Add a developer logo or "made by" line.
