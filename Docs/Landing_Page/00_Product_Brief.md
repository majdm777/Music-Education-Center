# Product Brief — تجاوز Landing Page

**Date:** 6 December 2026  
**Owner:** Mirna Derbieh  
**Status:** Locked for build

## 1. One line

A calm, credible Arabic-first landing page that tells parents in Chiyeh that
**تجاوز** is the place where their child can learn music and keep up with school,
and makes the first step — a free consultation or a phone call — obvious.

## 2. The problem

Parents of children and teenagers in Chiyeh are balancing several providers:

- one tutor for math or languages, another for music, often in different places
  and on different schedules;
- a child who is falling behind at school and needs steady follow-up, not a
  one-off lesson;
- a child who wants to learn an instrument, with no trusted nearby place the
  parent can evaluate;
- no clear answer to "what happens after the first lesson?"

The center already solves this in person. The page has to make that clear before
a parent calls, without inventing proof the center does not have yet.

## 3. Audience

| | |
| --- | --- |
| **Decision makers** | Parents of children and teenagers in Chiyeh and nearby |
| **Students** | KG1 to Grade 12 only; children and teenagers |
| **Language** | Arabic first, with a full English translation |
| **Device** | Mostly phone; laptop is secondary |
| **Mindset** | Cautious, comparing options, worried about trust and teacher quality |
| **Triggers** | New school year, exam period, a child asking for an instrument |
| **Secondary audience** | Other center owners and the developer's network, viewing the page as a work sample |

The page is not written for students as the buyer, and it is not a SaaS product
page. Parents are the buyers; the child is the student.

## 4. Positioning

**تجاوز** (Tajawaz, "overcoming") is a neighborhood center that combines music
and academic support for KG1–Grade 12 in one place, with a clear weekly schedule
and a teacher the parent can meet before enrolling.

Promise, in one sentence:

> Music and schoolwork in one place, with a plan the family can follow.

The name is used as a wordmark. The tagline is fixed:

> **تجاوز... تعلّم، أبدع، وتقدّم**  
> Tajawaz... learn, create, and move forward.

## 5. Offer

| Element | Detail |
| --- | --- |
| Music | Piano, guitar, violin |
| Academics | Math, Arabic, English, physics, chemistry, Agenda (school agenda and study-planning support) |
| Formats | Group and one-to-one |
| Ages | KG1 to Grade 12 |
| Hours | Monday to Saturday, 9:00–21:00; Sunday closed |
| Location | Chiyeh / شيّاح, Lebanon |
| First step | Free first consultation and teacher meeting, no obligation |
| Enrollment | Visit the center or call; no public signup or demo form |
| Payment | Cash or card in person; no prices on the page |
| Existing clients | Login CTA in the header |

## 6. What the page must achieve

1. Within ten seconds, a parent understands: music **and** academics, KG1–Grade
   12, in Chiyeh.
2. The parent can see the programs, the first-visit process, the free
   consultation, the hours, the phone number, and the map without hunting.
3. The parent can choose one of two clear actions: log in (existing clients) or
   explore programs (new families). Calling and visiting are always visible.
4. The page sounds like a real center: warm, respectful, specific, and modest.
5. Arabic is the primary experience. The layout, line breaks, numerals, and
   punctuation are correct in RTL. English is a complete translation, not a
   partial UI label set.

## 7. What the page must not do

- Publish prices, discounts, or payment plans.
- Promise results, guarantees, rankings, "best in Lebanon", "100%", or "number
  one".
- Invent testimonials, review counts, student numbers, success rates, teacher
  qualifications, or years of experience.
- Show student names, photos, grades, schedules, or any private record.
- Publish private contact details. The phone number is a clearly tracked dummy
  until the real one is supplied.
- Add a public signup, demo booking form, chat widget, popup, or autoplay media.
- Add a developer credit or portfolio framing.
- Use AI-generated images. Temporary photos are free-license stock, recorded in
  `apps/web/public/images/landing/CREDITS.txt`, and replaced with real center
  photos when available.

## 8. Success criteria

| Area | Done when |
| --- | --- |
| Clarity | A first-time parent can name the offer, ages, and location after ten seconds |
| Action | Login, explore programs, call, and directions are reachable on a 360px phone |
| Trust | Every claim is either a fact about the offer or a statement the center can stand behind; no invented proof |
| Arabic | No broken RTL, no Latin punctuation in Arabic sentences, no letter-spacing on Arabic, correct line height |
| English | Every section and every FAQ answer has a natural English translation |
| Contact | Dummy phone, address, hours, and map are present and consistent |
| Performance | Mobile Lighthouse ≥ 90; no layout shift from fonts or images; map loads only on request |
| Accessibility | WCAG 2.1 AA; keyboard complete; visible focus; reduced motion respected |
| Privacy | No analytics, cookies, or third-party requests before the map is opened |

## 9. Out of scope

- Authentication, client portal, or password reset.
- Online enrollment, payment, booking, or a contact form.
- Prices, offers, or discount codes.
- A blog, news, events, or gallery.
- Admin or API changes.
- Real testimonials or teacher profiles until verified material exists.
- Arabic SEO beyond a single indexable Arabic page.

## 10. Assumptions and open items

| Item | Current assumption | Owner |
| --- | --- | --- |
| Center name | تجاوز / Tajawaz | Confirmed |
| Tagline | `تجاوز... تعلّم، أبدع، وتقدّم` | Confirmed |
| Phone | `+961 03 123 456` (dummy) | Client |
| Address | `شيّاح، لبنان` | Client |
| Map pin | `Chiyeh, Lebanon` | Client |
| Login target | `/login` stub, overridable by `NEXT_PUBLIC_LOGIN_URL` | Client / engineering |
| Photos | Two CC0 images, temporary | Client |
| Brand colours | Existing teal/slate tokens | Client, optional |

## 11. Measures

No analytics in v1. Success is reviewed qualitatively:

- Can a parent explain the offer back after ten seconds?
- Can a parent find the phone, hours, and map on a phone without scrolling back?
- Does the Arabic read naturally to a native speaker?
- Does any sentence promise something the center cannot prove?

If analytics are added later, the minimum useful events are: phone tap, map
open, directions open, and login click. No personal data.
