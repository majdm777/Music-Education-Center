# Project Plan

# Music & Education Center Management System

This document is for the team. It covers what we build, in what order, who owns it, and how we know it is done. Product requirements live in `PRD_Center_Management_System.md`; architecture in `project_spec.md`; data in `schema.md` (v6).

**Client:** Abdullah Maatouk
**Team:** Majd Maatouk (Team Lead, design, engineering, DevOps), Mirna Derbieh (Product Manager, design, engineering, QA and handover)
**Stack:** TypeScript, Next.js (App Router), NestJS, Prisma 6, PostgreSQL 17 (Docker locally; Neon planned for staging/production), pnpm workspaces
**Target:** 14 Dec 2026 to 8 Jan 2027 (18 working days; 25 Dec and 1 Jan are holidays). **Buffer:** 11 Jan to 14 Jan 2027.
**Day 1:** Sunday 6 Dec 2026 — landing-page documents and PR #7.
**Environment setup:** 4 Nov to 8 Nov 2026, completed before kickoff.
**Sign-off:** client and team lead.

---

## Re-baseline note (4 Nov 2026, historical)

The original plan assumed a single React app with Prisma. The approved v6 scope adds a Next.js + NestJS monorepo, in-house authentication with 2FA, database constraints that Prisma cannot express, and a shared domain package. Those are real hours, so the estimate is restated rather than hidden.

| | Original | Revised | Why |
| --- | --- | --- | --- |
| Engineering effort (Majd + Mirna) | 142h (98-213) | **170h (125-240)** | Monorepo and two apps +8, in-house auth +6, v6 schema and constraints +3, shared Zod/domain package +5, Arabic PDF +2, QA across two apps +4 |
| DevOps effort | 40h (28-56) | **44h (30-60)** | Vercel/NestJS spike and Neon branching +4 |
| Total | 182h | **214h** | |

**Capacity (historical).** This estimate assumed a third team member with 70h: 44h of DevOps plus 26h for QA support, realistic test data, and the data-safety test. That assumption no longer holds. The 13 Dec 2026 note below restates the dates and capacity for the current two-person team.

**Consequence.** The **20 Nov** feature-complete target is at risk. **25 Nov remains the commitment.** We check for slip on **13 Nov** (client review). If we are behind, we cut in this order, with the Team Lead's agreement:

1. Reminders panel (10.4, -4h) - keep outstanding balances on the dashboard instead.
2. Dashboard breakdowns per subject/teacher (10.2, -2h) - keep the summary cards.
3. Bilingual PDF receipt (11.2, -3h) - fall back to a print-to-PDF HTML receipt.
4. Excel formatting polish (11.3, -2h) - raw sheets are acceptable; the data is what matters.

We do not cut authentication, backups, balance correctness, session counting, or RTL.

---

## Re-baseline note (6 Dec 2026, superseded by the 13 Dec note below)

Feature work did not start in November as originally planned. **Day 1 is Sunday
6 December 2026.** Day 1 covers the landing-page documents and the completion of
PR #7. Feature work then runs **Monday 7 December to Friday 18 December 2026**
(10 working days), with the buffer on **21–23 December 2026**. The tables
below use the 13 Dec 2026 baseline; the 4 Nov and 6 Dec notes are kept for the
estimate history.

The estimate and the cut list carried into this baseline. The landing page is a
design and implementation day outside the ten feature days, so it does not
consume feature capacity. The slip check moved to **11 December**, with
feature-complete planned for **18 December** and acceptance for **23 December**.
The team changed after this baseline; the 13 Dec 2026 note below supersedes
these dates and the capacity assumption.

Completed before Day 1:

- environment scaffold, v6 schema, migrations, seed, CI, and health check
  (PR #1);
- design tokens, UI primitives, and the style guide (PR #5);
- vendored IBM Plex Sans Arabic and the offline font build (PR #6);
- landing-page design documents and the PR #7 implementation.

---

## Re-baseline note (13 Dec 2026)

The team is now **Majd Maatouk** (Team Lead, design, engineering, DevOps) and
**Mirna Derbieh** (Product Manager, design, engineering, QA and handover). The
separate DevOps role is gone: deployment, environments, CI/CD, backups,
monitoring and the production release move to Majd, while QA, realistic test
data, and handover documentation move to Mirna.

**Remaining work at 13 Dec:** 126h of features (items 5-12) plus 44h of DevOps,
**170h** in total. The previous 18 Dec target had five working days left and is
not reachable.

**New baseline:** feature complete **Friday 8 January 2027**, buffer **11-14
January**, acceptance **Thursday 14 January 2027**. That is 18 working days
(25 Dec and 1 Jan are holidays), or 252h for two people at 7h a day, against
170h of work. The 82h difference covers reviews and client feedback; the four
buffer days are on top.

The pre-agreed cut list still applies if the schedule slips. No new scope enters
the plan.

**Ownership update (15 Dec 2026):** Item 2 (DevOps and deployment) moved from
Majd to Mirna. The high-level table, detailed 2.x rows, and work split below
reflect this. Repo-owner actions that need Majd's GitHub access (private repo,
`main` protection) remain called out separately.

---

## Foundation, landing page and admin status (13 Dec 2026)

The foundation is merged on `initial-setup`; feature work starts from that
branch. The landing page is the only public route in this phase.

| Area | Status |
| --- | --- |
| Local database | PostgreSQL 17 in Docker (`mec`), plus an isolated `mec_test` that the integration runner creates and resets |
| Schema | v6 with 43 `CHECK` constraints, partial unique indexes, a composite `(subjectId, type)` foreign key, case-insensitive subject and grade name indexes, `citext` email, `timestamptz` instants, and RESTRICT teacher deletes |
| Migrations | Four committed migrations; `pnpm db:verify` checks names and definitions, `pnpm db:drift` compares the database with `schema.prisma` |
| Tests | 34 shared unit tests, 188 web unit tests, 113 API unit tests, and 160 API integration tests that exercise every database invariant, the HTTP auth flow, and student, teacher, subject and grade-level CRUD against `mec_test` |
| CI | Format, lint, type check, unit tests, production dependency audit, build, and a PostgreSQL job that migrates, verifies, seeds, and runs the integration suite |
| Runtime | Startup environment validation with production guards, Helmet, global throttling, strict input whitelisting, request IDs, non-leaking errors, and hardened web headers |
| Onboarding | README covers a fresh clone, `db:up`, `db:deploy`, `db:verify`, `db:drift`, `db:seed`, tests, and the two-database layout |
| UI kit | Tailwind v4 tokens, CVA primitives, style guide, and health card (PR #5) |
| Fonts | IBM Plex Sans Arabic vendored locally; no build-time font fetch (PR #6) |
| Landing page | Arabic-first `/`, AR/EN dictionary, map facade, `/login` stub, tests, and design documents (PR #7) |
| Admin i18n foundation | `next-intl` in cookie mode (no URL prefix), AR/EN admin catalogs, language switcher, document `lang`/`dir` sync, `Intl` helpers, and an `(admin)` route group with `/dashboard` |
| Admin shell | Full-height sidebar from `lg`, focus-trapped drawer below it, planned-module navigation, and the RTL/375px checklist in `Docs/Admin_Shell.md` |
| Admin sign-in | Argon2id login, signed `HttpOnly` session cookie with 30-minute idle renewal, `tokenVersion` revocation, five-attempt lockout, login throttling, guarded `(admin)` routes, a real `/login` page, account panel, and sign-out |
| Admin 2FA | TOTP enrolment on `/security`, AES-256-GCM-encrypted secrets, ten single-use argon2id-hashed recovery codes, a second login step, recovery sign-in, and password-confirmed disable |
| Students master data | Guarded list/search/create/edit/archive/restore API with date and text validation; `/students` list with search, status and paging; create and edit forms; profile skeleton for enrollments, sessions and the ledger; AR/EN copy; 18 API unit and 23 web tests |
| Teachers master data | Guarded list/search/create/edit API with pay notes and an active flag; `/teachers` list with search, status and paging; create and edit forms; AR/EN copy; 13 API unit and 17 web tests |
| Subjects price book | Guarded list/search/create/edit API with type, group and one-on-one USD prices, music session allowance, per-format lesson minutes and an active flag; `/subjects` list with search, type filter and paging; create and edit forms that hide music fields for education subjects; AR/EN copy; 21 API unit and 21 web tests |
| Grade levels | Guarded list/search/create/edit API with a rate multiplier, display order, and an active flag; `/subjects/grades` list reached from the price book, with search, status and paging; create and edit forms; AR/EN copy; 17 API unit and 18 web tests |

Still open before deployment:

- Hosting is undecided. The Vercel/NestJS spike on 14 Dec (Mirna) decides between Vercel and the container-host fallback.
- Neon staging and production branches, secrets, backups, and monitoring belong to item 2, owned by Mirna.
- The repository is public and `main` is unprotected. Majd must make it private and protect `main` before real data exists (repo-owner access).

---

## Capacity check

| Resource | Hours |
| --- | --- |
| Majd capacity (18 working days x 7h) | 126 |
| Mirna capacity (18 working days x 7h) | 126 |
| Team capacity to 8 Jan 2027 | 252 |
| Remaining engineering (items 5-12) | 126 |
| Remaining DevOps (item 2) | 44 |
| Total remaining work | 170 |
| Cushion for reviews and client feedback | 82 |
| Buffer (4 working days x 2 people x 7h) | 56 |

---

## High-level plan

| Item | # | Description | Start | End | Original (h) | Revised (h) | Depends on | Owner | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Environment and project setup | 1 | WSL repo, monorepo, tooling, Prisma v6, migration, seed, design tokens | 2026-11-04 | 2026-11-08 | 10 | 14 | N/A | Majd, Mirna | Running app with the base schema |
| DevOps and deployment | 2 | Neon, Vercel, environments, CI/CD, secrets, backups, monitoring, runbook | 2026-12-14 | 2027-01-08 | 40 | 44 | N/A | Mirna | Reliable environments and deployments |
| Login and 2FA | 3 | Admin login, argon2id, TOTP, recovery codes, lockout, session expiry | 2026-12-08 | 2026-12-09 | 8 | 14 | 1 | Majd | Secured admin access |
| Language, RTL, layout shell | 4 | next-intl, Arabic/English dictionaries, RTL, responsive shell | 2026-12-08 | 2026-12-09 | 14 | 16 | 1 | Mirna | Bilingual, responsive shell |
| Master data | 5 | Students, teachers, subjects with prices and minutes, grade levels | 2026-12-14 | 2026-12-17 | 14 | 16 | 1, 3, 4 | Mirna | Core records and price book |
| Enrollments | 6 | Music/Education enrollment, price calculation, discount, status | 2026-12-18 | 2026-12-24 | 12 | 14 | 5 | Majd | Working enrollment flow |
| Calendar and sessions | 7 | Calendar, slot assignment, groups, repeats, session count, warnings | 2026-12-21 | 2026-12-31 | 20 | 22 | 5, 6 | Mirna, Majd | Calendar with session tracking |
| Ledger, payments, balance | 8 | Monthly charges, payments, refunds, currency, void, balance | 2026-12-28 | 2027-01-05 | 18 | 20 | 6, 9 | Majd, Mirna | Accurate balances |
| Expenses and exchange rates | 9 | Rate screen, expense entry, void | 2026-12-28 | 2027-01-04 | 8 | 9 | 1, 4 | Mirna | Expenses and rate management |
| Dashboard and reminders | 10 | Revenue, expenses, profit, outstanding, credits, breakdowns, filters, reminders | 2027-01-04 | 2027-01-06 | 14 | 15 | 7, 8, 9 | Majd, Mirna | Dashboard with all metrics |
| Receipts and export | 11 | PDF receipts (AR/EN), numbering, Excel export, 7-day reminder | 2027-01-05 | 2027-01-08 | 12 | 14 | 8 | Mirna, Majd | PDF and Excel outputs |
| QA, security, handover | 12 | Testing, bug fixes, RTL and mobile walkthroughs, data-safety test, docs | 2027-01-05 | 2027-01-08 | 12 | 16 | 1 to 11 | Majd, Mirna | Release candidate and handover docs |
| Buffer | 13 | Slip recovery, client feedback fixes, final acceptance | 2027-01-11 | 2027-01-14 | n/a | n/a | 12 | All | Accepted release |
| **Total** | | | | | **182** | **214** | | | |

---

## Detailed plan

### 1. Environment and project setup (14h, 4-8 Nov)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1.1 | Move repo to WSL ext4, repo hygiene, pnpm workspace, Node/pnpm pins, lint/format, env validation | 2026-11-04 | 2026-11-04 | 3 | N/A | Majd | Reproducible workspace |
| 1 | 1.2 | Prisma v6 schema, migrations with partial indexes/CHECKs/composite FK/sequence, seed (admin, grades, subjects, settings), constraint integration tests | 2026-11-05 | 2026-11-06 | 4 | 1.1 | Majd | Hardened, migrated, seeded Docker database |
| 1 | 1.3 | Design tokens (placeholder brand), base components, form patterns, Arabic font | 2026-11-05 | 2026-11-08 | 5 | 1.1 | Mirna | Base UI kit |
| 1 | 1.4 | Local/CI env docs, `.env.example`, health check, web-to-API rewrite verified, drift and audit checks | 2026-11-07 | 2026-11-08 | 2 | 1.1 | Majd | Fresh-clone setup works |

### 2. DevOps and deployment (44h, 14 Dec-8 Jan)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | 2.1 | Provision Neon (main/dev/staging branches) and Vercel projects | 2026-12-14 | 2026-12-14 | 4 | N/A | Mirna | Live database and hosting |
| 2 | 2.2 | Dev, staging, production environments and secrets matrix | 2026-12-15 | 2026-12-15 | 4 | 2.1 | Mirna | Three environments |
| 2 | 2.3 | CI: lint, typecheck, tests, build on every pull request | 2026-12-16 | 2026-12-17 | 6 | 1.1 | Mirna | Automated checks |
| 2 | 2.4 | CD: automatic staging deploy, controlled production deploy, migrations with a backup first | 2026-12-17 | 2026-12-18 | 6 | 2.3 | Mirna | Repeatable deployments |
| 2 | 2.5 | Daily encrypted `pg_dump` to R2 and a tested restore | 2026-12-21 | 2026-12-22 | 6 | 2.1 | Mirna | Verified backups |
| 2 | 2.6 | HTTPS, security headers, CSP, login rate limiting | 2027-01-04 | 2027-01-04 | 4 | 2.4 | Mirna | Hardened deployment |
| 2 | 2.7 | Monitoring, logs, alerts, free-tier usage watch | 2027-01-05 | 2027-01-05 | 4 | 2.4 | Mirna | Monitoring in place |
| 2 | 2.8 | Production release and deployment runbook | 2027-01-07 | 2027-01-08 | 6 | 2.4, 2.5 | Mirna | Live system and runbook |
| 2 | 2.9 | Vercel/NestJS spike: cached bootstrap handler, Prisma + Neon pooling, cold start, fallback host decision | 2026-12-14 | 2026-12-14 | 4 | 2.1 | Mirna | Decision record |

### 3. Login and 2FA (14h, 8-9 Dec)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 3.1 | Login page, argon2id, JWT cookie session, route protection, idle expiry | 2026-12-08 | 2026-12-08 | 6 | 1.2 | Majd | Working login |
| 3 | 3.2 | TOTP setup and verification, encrypted secret, recovery codes, lockout | 2026-12-09 | 2026-12-09 | 6 | 3.1 | Majd | 2FA enabled |
| 3 | 3.3 | Auth unit tests: hashing, token expiry, lockout, recovery codes | 2026-12-09 | 2026-12-09 | 2 | 3.2 | Majd | Covered auth logic |

### 4. Language, RTL, layout shell (16h, 8-9 Dec)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | 4.1 | next-intl setup, Arabic and English dictionaries, language switcher | 2026-12-08 | 2026-12-08 | 5 | 1.3 | Mirna | Language switching |
| 4 | 4.2 | RTL mirroring with logical CSS, Arabic font, number/date/currency formats | 2026-12-08 | 2026-12-09 | 6 | 4.1 | Mirna | Correct RTL layout |
| 4 | 4.3 | Responsive shell: sidebar on laptop, drawer on phone | 2026-12-09 | 2026-12-09 | 4 | 4.1 | Mirna | Responsive navigation |
| 4 | 4.4 | RTL and 375px checklist added to the test script | 2026-12-09 | 2026-12-09 | 1 | 4.3 | Mirna | Reusable checklist |

### 5. Master data (16h, 14-17 Dec)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5 | 5.1 | Students: list, search, create, edit, archive, restore, profile skeleton | 2026-12-14 | 2026-12-15 | 6 | 3.1, 4.3 | Mirna | Students module |
| 5 | 5.2 | Teachers: list, create, edit, pay notes, active status | 2026-12-15 | 2026-12-15 | 3 | 4.3 | Mirna | Teachers module |
| 5 | 5.3 | Subjects: type, group/one-on-one prices, monthly sessions, lesson minutes, active | 2026-12-16 | 2026-12-16 | 4 | 4.3 | Mirna | Subject price book |
| 5 | 5.4 | Grade levels with rates and order | 2026-12-17 | 2026-12-17 | 3 | 4.3 | Mirna | Grade rates |

### 6. Enrollments (14h, 18-24 Dec)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | 6.1 | Enrollment form: Music/Education switch, subject, grade, teacher, format, sessions, start date | 2026-12-18 | 2026-12-21 | 5 | 5.1, 5.3, 5.4 | Majd | Enrollments |
| 6 | 6.2 | Price calculation (subject price x grade rate), discount, clamping, unit tests | 2026-12-21 | 2026-12-23 | 4 | 6.1 | Majd | Correct saved price |
| 6 | 6.3 | Enrollment list, pause/resume/end, student profile view | 2026-12-23 | 2026-12-24 | 5 | 6.1 | Majd | Enrollment management |

### 7. Calendar and sessions (22h, 21-31 Dec)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | 7.1 | Calendar day/week views, today default on mobile, open hours from Settings | 2026-12-21 | 2026-12-23 | 7 | 5.2 | Mirna | Calendar UI |
| 7 | 7.2 | Assign a student to a slot; group = several students in one slot; weekly repeat with end date | 2026-12-23 | 2026-12-28 | 6 | 6.1, 7.1 | Mirna | Slot assignment |
| 7 | 7.3 | Remaining sessions per Beirut month, unit tests (DST and month boundary) | 2026-12-23 | 2026-12-28 | 4 | 6.1 | Majd | Session counting |
| 7 | 7.4 | Warnings with override: no sessions left, teacher overlap (group mates excluded) | 2026-12-29 | 2026-12-29 | 2 | 7.2, 7.3 | Mirna | Safe scheduling |
| 7 | 7.5 | Move (keeps count), delete (returns session), edit one/following, repeat end date | 2026-12-30 | 2026-12-31 | 3 | 7.2 | Mirna | Editable slots |

### 8. Ledger, payments, balance (20h, 28 Dec-5 Jan)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 | 8.1 | Charge proposal for a month (Active and final-month Ended enrollments), edit/skip, transactional confirm, duplicate protection, re-issue after void | 2026-12-28 | 2026-12-29 | 5 | 6.2 | Majd | Monthly charges |
| 8 | 8.2 | Payment entry (method, currency, rate, USD value, receipt number) and refund entry with cap | 2026-12-29 | 2026-12-31 | 6 | 9.1, 8.1 | Majd | Payments and refunds |
| 8 | 8.3 | Balance, void logic, refund cap, unit tests | 2026-12-31 | 2027-01-04 | 5 | 8.2 | Majd | Accurate balances |
| 8 | 8.4 | Ledger history and balance on the student profile | 2027-01-05 | 2027-01-05 | 4 | 8.3 | Mirna | Balance UI |

### 9. Expenses and exchange rates (9h, 28 Dec-4 Jan)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 9 | 9.1 | Exchange rate screen with effective dates | 2026-12-28 | 2026-12-28 | 3 | 4.3 | Mirna | Rate management |
| 9 | 9.2 | Expense entry: categories, currency, rate, USD value, optional teacher | 2026-12-29 | 2026-12-31 | 5 | 9.1 | Mirna | Expenses |
| 9 | 9.3 | Void expense and unit test | 2027-01-04 | 2027-01-04 | 1 | 9.2 | Mirna | Corrected costs |

### 10. Dashboard and reminders (15h, 4-6 Jan)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 10.1 | Summary: revenue, expenses, profit, outstanding, credits | 2027-01-04 | 2027-01-05 | 6 | 8.3, 9.2 | Majd | Core dashboard |
| 10 | 10.2 | Breakdowns: revenue per subject and per enrollment teacher, active students | 2027-01-06 | 2027-01-06 | 2 | 10.1 | Majd | Breakdown reports |
| 10 | 10.3 | Period filter and USD/LBP switch with the period-end rate label | 2027-01-05 | 2027-01-05 | 3 | 10.1 | Mirna | Filters |
| 10 | 10.4 | Reminders panel: outstanding/overdue, low or no sessions | 2027-01-06 | 2027-01-06 | 4 | 7.3, 8.3 | Mirna | Reminders |

### 11. Receipts and export (14h, PDF spike 18 Dec; receipts and export 5-8 Jan)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | 11.1 | Early Arabic PDF spike: library, font, RTL shaping, print fallback | 2026-12-18 | 2026-12-18 | 2 | 1.3 | Mirna | PDF decision |
| 11 | 11.2 | PDF receipt (AR/EN), receipt numbering, download | 2027-01-05 | 2027-01-07 | 5 | 8.2 | Mirna | PDF receipts |
| 11 | 11.3 | Excel export of all business tables (auth secrets excluded), last-export timestamp, 7-day reminder | 2027-01-06 | 2027-01-07 | 5 | 1.2 | Majd | Excel backup |
| 11 | 11.4 | Export/restore cross-check against a manual calculation | 2027-01-08 | 2027-01-08 | 2 | 11.3 | Majd, Mirna | Verified totals |

### 12. QA, security, handover (16h, 5-8 Jan)

| HL # | Item # | Description | Start | End | Effort (h) | Depends on | Engineer | Deliverable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 12 | 12.1 | Manual test script per module, bug fixing | 2027-01-05 | 2027-01-08 | 6 | 1 to 11 | Majd, Mirna | Bug list closed |
| 12 | 12.2 | Full Arabic/RTL and phone walkthroughs | 2027-01-07 | 2027-01-08 | 3 | 12.1 | Mirna | UI verified |
| 12 | 12.3 | Data-safety test: export, restore, figures vs manual | 2027-01-08 | 2027-01-08 | 3 | 11.3, 2.5 | Majd, Mirna | Verified backups and figures |
| 12 | 12.4 | Handover: README, setup, deployment, backup/restore, reset script | 2027-01-05 | 2027-01-08 | 4 | 12.1 | Majd, Mirna | Runbook delivered |

---

## Milestones

| Date | Milestone |
| --- | --- |
| 4-8 Nov (done) | Environment ready: WSL repo, monorepo, Docker Postgres, schema v6 and seed, CI skeleton, deployment spike |
| Sun 6 Dec (done) | **Day 1:** landing-page documents, Arabic-first page, tests, and PR #7 |
| 8-11 Dec (done) | Admin i18n and RTL, responsive shell, login and 2FA merged |
| Sun 13 Dec | **Re-baseline:** two-person team; DevOps to Majd, QA and handover to Mirna |
| Mon 14 Dec | Hosting spike; Neon and Vercel provisioned; master data starts |
| Fri 18 Dec | Environments, CI/CD and backups in place; master data done; enrollments under way |
| Thu 24 Dec | Enrollments, calendar and session counting working |
| Mon 4 Jan | Charges, payments, refunds, balances, expenses and rates working |
| Wed 6 Jan | Dashboard and reminders working |
| Fri 8 Jan | Feature complete; QA done; release candidate in production |
| Thu 14 Jan | Buffer ends; final acceptance and sign-off |

---

## Work split

- **Majd:** environment and schema, auth and 2FA, enrollments, session counting, charges, payments/refunds/balance, dashboard calculations, Excel export, and the restore half of the data-safety test.
- **Mirna:** design tokens, i18n and RTL, shell, students, teachers, subjects, grades, infrastructure and deployment (hosting, environments, CI/CD, backups, security hardening, monitoring, production release, admin reset script), calendar, balance/ledger UI, expenses and exchange rates, dashboard filters and reminders, PDF receipts, the manual test script and realistic test data, RTL and phone walkthroughs, handover documentation, and the figure-check half of the data-safety test.
- **Both:** design and engineering; each reviews the other's pull requests, including finance and RTL work; together they run the acceptance walkthrough.

---

## Technical approach

- **Monorepo:** `apps/web` (Next.js), `apps/api` (NestJS), `packages/shared` (Zod DTOs and pure domain math). Prisma lives in the API only.
- **Same-origin API:** Next.js rewrites `/api/*` to the NestJS API; the session cookie stays first-party and CORS stays minimal.
- **Pricing:** `monthly price = subject price for the format x grade rate` (rate = 1 for music), saved on the enrollment. Fixed discounts clamp at 0; percent is 0-100.
- **Computed, not stored:** balance, revenue, profit, outstanding and remaining sessions are all derived from rows.
- **Money:** Prisma `Decimal` and `decimal.js`, HALF_UP to 2 decimals, never floats.
- **Dates:** timestamps in UTC; month windows and "today" in `Asia/Beirut`; one shared date utility; DST and month-boundary tests.
- **Corrections:** money rows are voided, never deleted; refunds are separate rows capped at net paid.
- **Warnings, not blocks:** no sessions left and teacher overlap are warnings with an override; group mates in the same slot are not a conflict.
- **Auth:** argon2id, mandatory TOTP, encrypted secret, hashed recovery codes, 30-minute idle JWT session, lockout, `tokenVersion` revocation.
- **i18n:** every string through next-intl; logical CSS properties for RTL; Arabic font and number/date formatting verified per screen.
- **Database:** v6 schema plus the partial unique index, CHECK constraints and receipt sequence in the migration SQL (see `schema.md`).

---

## Definition of Done

- Works in Arabic (RTL) and English.
- Works on laptop and on a 375px phone.
- Calculations (price, discount, balance, refund cap, sessions, currency) have unit tests.
- No console errors; inputs validated on the server.
- Reviewed by the other developer.
- Deployed to staging by the pipeline; CI green.
- Migration applied to staging without manual steps.
- Arabic PDF receipt verified (or the documented print fallback used).
- Documented if it affects setup, backup or deployment.

## Scope-freeze rule

Scope is frozen on 7 Dec. New ideas go on a "Later" list in Notion. Anything added requires removing something of equal effort or moving the date, agreed with the Team Lead. The cut list in the re-baseline note is pre-agreed for schedule recovery.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Remaining work (170h) against a two-person team | High | Delay | Re-baselined to 8 Jan 2027; Majd owns DevOps, Mirna owns QA and docs; priority order; pre-agreed cut list; buffer 11-14 Jan |
| Calendar and session-count errors | Medium | High | Count from rows; Beirut month window; DST and boundary tests |
| Balance, refund or currency errors | Medium | High | Unit tests; refund cap; stored rates; manual cross-check; pair review |
| Arabic/RTL bugs found late | Medium | Medium | RTL from day 1; test each screen in both languages; checklist from 4.4 |
| Arabic text in PDFs | Medium | Medium | Day-1 spike; font verified; print-to-PDF fallback |
| Vercel Hobby cannot host NestJS cleanly | Medium | High | Day-1 spike; API kept host-agnostic; fallback container host |
| Free-tier database pauses or hits limits | Medium | High | Automated backups; weekly Excel export; usage monitoring |
| Pricing or session rules change mid-build | Medium | Medium | Rules live in Subject and GradeLevel data; price saved per enrollment |
| 2FA lockout of the sole admin | Low | High | Recovery codes; Team Lead runs the documented reset script |
| Team member unavailable | Low | High | Shared stack, pair reviews, documentation; both can deploy, with credentials in the shared vault |

## Testing and handover checklist

- [ ] All modules pass the manual test script
- [ ] Price, discount, balance, refund-cap, currency and session-count unit tests pass
- [ ] Arabic/RTL walkthrough done on laptop and phone
- [ ] Excel export verified; database restore test done
- [ ] 2FA and recovery codes tested; reset script documented
- [ ] Dashboard figures match a manual calculation in USD and LBP
- [ ] PDF receipts correct in Arabic and English
- [ ] CI/CD pipeline green; production deployed over HTTPS
- [ ] Production secrets secured; monitoring and alerts active
- [ ] Neon, Vercel, Sentry, R2 and Sonar owned by the current team; recovery codes in the shared vault
- [ ] Admin reset script tested by the Team Lead and documented for Mirna
- [ ] README and runbook delivered
- [ ] Client and team lead sign-off recorded
