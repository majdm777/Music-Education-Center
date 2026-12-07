# Landing Page Documentation

Design and delivery documents for the public **تجاوز / Tajawaz** landing page.

| Field | Value |
| --- | --- |
| Status | Merged in PR #7 (6 December 2026) |
| Day 1 | 6 December 2026 |
| Owner | Mirna Derbieh |
| Route | `/` (Arabic by default, English toggle) |
| Primary CTA | `تسجيل الدخول` → `NEXT_PUBLIC_LOGIN_URL`, fallback `/login` |
| Secondary CTA | `استكشف البرامج` → `#programs` |
| Related | `../PRD_Center_Management_System.md`, `../Project_Plan_Center_Management_System.md`, `../project_spec.md` |

## Documents

| # | Document | What it covers |
| --- | --- | --- |
| 00 | [Product Brief](00_Product_Brief.md) | Problem, audience, positioning, offer, constraints, success criteria |
| 01 | [Specification](01_Specification.md) | Section-by-section requirements, acceptance criteria, SEO, CSP, testing |
| 02 | [UX Architecture](02_UX_Architecture.md) | Information architecture, parent journeys, interaction model, RTL, accessibility |
| 03 | [Visual Design System](03_Visual_Design_System.md) | Type, colour, layout, RTL rules, imagery, components, motion |
| 04 | [Copywriting Guide](04_Copywriting_Guide.md) | Voice, Arabic and English copy deck, FAQ, microcopy, banned claims |
| 05 | [OpenDesign Prompt](05_OpenDesign_Prompt.md) | Consolidated prompt used to produce and review the page |

## Summary

The page is center-branded, Arabic-first, and written for parents of children and
teenagers from KG1 to Grade 12 in Chiyeh (شيّاح). It presents music lessons and
academic support as one offer, explains how enrollment works, answers the main
hesitations, and gives a phone number, opening hours, and an embedded map. It
does not publish prices, guarantees, rankings, testimonials, student data, or
teacher credentials.

The site is also an indirect showcase of the developer's work. There is no
developer credit, portfolio language, or footer attribution.

## Source of truth

1. This folder for landing-page product, UX, visual, and copy decisions.
2. `../PRD_Center_Management_System.md` for product scope shared with the
   management system. The landing page is an informational public page; it is
   not a public enrollment system.
3. `../Project_Plan_Center_Management_System.md` for dates, ownership, and
   delivery status.
4. `../project_spec.md` for technical architecture and infrastructure.

If a document here disagrees with the PRD on product behaviour, the PRD wins. If
it disagrees on implementation, `project_spec.md` wins.

## Content that must be replaced before launch

| Placeholder | Current value | Needed |
| --- | --- | --- |
| Phone | `+961 03 123 456` | Real center phone |
| Address detail | `شيّاح، لبنان` | Street / building detail, if published |
| Map query | `Chiyeh, Lebanon` | Exact pin |
| Photos | Two CC0 Wikimedia Commons images | Real photos of the center, instruments, or empty rooms; no student faces |
| Login URL | `/login` stub | Real client portal URL via `NEXT_PUBLIC_LOGIN_URL` |
| Logo / colours | Text wordmark and existing teal tokens | Final brand assets, if supplied |

## Change log

| Date | Change |
| --- | --- |
| 6 Dec 2026 | Initial design lock: Arabic-first page, six documents, timeline re-baselined |
| 6 Dec 2026 | Implementation complete: route, bilingual content, components, tests, images, credits |
| 6 Dec 2026 | Merged to `initial-setup` via PR #7 (squash `5d137bf`) |
