# Manual QA Test Script (12.1 draft)

Owner: Mirna (draft). Run with Majd during 12.1 and acceptance walkthrough.
Status: draft (15 Dec 2026). Update as features land.

## Preconditions

- Staging environment with seeded admin user and realistic test data.
- Known admin credentials, 2FA device, and at least one unused recovery code.
- A configured exchange rate for the test day.
- Browser checks: desktop Chrome/Edge + phone-width viewport (375px). RTL pass in Arabic.

## Smoke / foundation

- [ ] Login page loads in Arabic by default; switch to English and back.
- [ ] Invalid login shows a generic error (no field-level credential leak).
- [ ] Valid login without 2FA lands on dashboard.
- [ ] Protected admin route redirects to `/login` when signed out.

## 2FA / security

- [ ] Enable TOTP from `/security`, confirm code, recovery codes shown once.
- [ ] Sign out, login with password + TOTP code.
- [ ] Login with a recovery code (code becomes invalid after use).
- [ ] Disable 2FA and confirm login returns to password-only.
- [ ] Lockout/rate limit triggers after repeated failed attempts (expected message).

## Master data

- [ ] Students: create, edit, search, status filter, pagination, validation errors.
- [ ] Teachers: create, edit, search, status filter, commission shown.
- [ ] Subjects: create Music and Education subjects; education hides music-only fields; group/one-on-one prices and minutes validate.
- [ ] Grades: create/edit, order/rate display, filter.

## Enrollments (when 6.x lands)

- [ ] Create music enrollment (subject + teacher + student + grade/rate/discount).
- [ ] Create education enrollment.
- [ ] Price/discount calculation matches expected USD total.
- [ ] Status transitions (active/paused/completed/cancelled) behave as specified.

## Calendar / sessions (when 7.x lands)

- [ ] Day/week views render; mobile defaults to day view.
- [ ] Open hours reflect settings.
- [ ] Assign slot to enrollment; group class shows multiple students same slot.
- [ ] Repeat sessions works; warnings for out-of-hours/overlap show as designed.
- [ ] Edit/move/delete session respects session-count rules.

## Finance

- [ ] Exchange rate: create rate, duplicate date rejected, newest-first list.
- [ ] Expense: create USD and LBP expense; USD amount is computed/stored correctly.
- [ ] Expense edit updates values; void marks expense voided and blocks re-void/edit.
- [ ] Expense filters (status/category) and pagination work; rate/expense paging preserve each other.
- [ ] Payment: record USD/LBP payment, rate stored, receipt generated (when 8.2 lands).
- [ ] Partial payment leaves balance due; overpayment/credit displays correctly.
- [ ] Refund respects cap; void reverses effect (when 8.2 lands).
- [ ] Student balance/ledger shows charges/payments/refunds/voids correctly.

## Dashboard / reports (when 10.x/11.x lands)

- [ ] Dashboard totals match ledger-derived figures for selected period.
- [ ] Reminders list shows unpaid/overdue students as specified.
- [ ] Filters (date range, teacher, subject, type) update results.
- [ ] Excel export downloads and figures match dashboard.

## RTL / phone / accessibility

- [ ] Arabic layout is RTL (nav, forms, tables, dialogs, calendar).
- [ ] English layout is LTR; language switch preserves route.
- [ ] Phone (375px): no horizontal overflow on key screens (login, lists, forms, calendar, finance).
- [ ] Keyboard focus visible; dialogs trap focus; labels/errors announced.

## Data safety

- [ ] `pnpm db:migrate:deploy` applies cleanly on staging.
- [ ] Backup created before migration/deploy.
- [ ] Restore test: restored DB matches expected records and totals (Majd + Mirna).

## Evidence to capture

- Screen recording or screenshots for acceptance walkthrough.
- Exported Excel/report sample.
- Backup + restore log.
- Issue list with severity and owner.
