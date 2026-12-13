# Tajawaz (تجاوز) — Music & Education Center Management System

A private, single-admin web application for running **تجاوز / Tajawaz**, a music
and education center, from one place: students, teachers, subjects and prices,
enrollments, a lesson calendar, monthly charges, payments and refunds, balances,
expenses, an exchange rate, a profit dashboard, PDF receipts, and Excel backups.
Arabic (RTL) and English, laptop first with a usable phone experience.

It also serves the center's public, Arabic-first landing page at `/`: an
informational page with a full English toggle, a click-to-load map, and a client
login CTA. The landing page publishes no prices, signup, or student data.

The center is launching with no historical records, so this system is the single
source of truth from day one.

## Status

The foundation is in place: pnpm workspace, Next.js web app, NestJS API,
PostgreSQL 17, a hardened Prisma v6 schema with the SQL constraints Prisma cannot
express, idempotent seed, health check, integration tests for every database
invariant, and CI with drift and dependency checks. The UI kit, vendored IBM Plex
Sans Arabic, and the Arabic-first landing page (PR #7) are also in place. The
admin shell has a cookie-based Arabic/English `next-intl` foundation, a language
switcher, `Intl` formatting helpers, and an `(admin)` route group with a
`/dashboard` placeholder; the landing page keeps its own typed dictionary. Admin
sign-in is implemented: argon2id passwords, a signed `HttpOnly` session cookie
with a 30-minute idle window, account lockout after five failed attempts, and a
guard on every admin route. Admin 2FA is also implemented: TOTP enrolment with an
AES-256-GCM-encrypted secret, ten single-use recovery codes, a second login step,
and a `/security` settings page.

- **Day 1:** 6 Dec 2026 (landing page and documented design lock)
- **Feature work:** 7 Dec to 18 Dec 2026 (10 working days)
- **Feature complete:** 18 Dec 2026 (at risk, see the plan)
- **Commitment / acceptance:** 23 Dec 2026

## Stack

TypeScript · Next.js (App Router) · NestJS · Prisma 6 · PostgreSQL 17 (Docker locally; Neon planned for staging and production) · pnpm workspaces · Tailwind CSS v4, CVA-based UI primitives, IBM Plex Sans Arabic, lucide-react · Vitest · Playwright (planned). The public landing page uses a typed local Arabic/English dictionary; `next-intl` is reserved for the admin shell.

## Prerequisites

- Node.js 22 (`.nvmrc`)
- pnpm 9.15.9 through Corepack: `corepack enable && corepack prepare pnpm@9.15.9 --activate`
- Docker with Compose

## First run

```bash
cp .env.example .env
# Edit .env:
#   JWT_SECRET             openssl rand -base64 48
#   TOTP_ENCRYPTION_KEY    openssl rand -base64 32
#   ADMIN_EMAIL, ADMIN_PASSWORD
#   NEXT_PUBLIC_LOGIN_URL  optional; omit to use the local /login page

pnpm install
pnpm db:up          # starts PostgreSQL and waits for it to be healthy
pnpm db:deploy      # applies the committed migrations
pnpm db:verify      # asserts the indexes, CHECKs, foreign keys and sequence exist
pnpm db:drift       # asserts the database matches prisma/schema.prisma
pnpm db:seed        # idempotent: admin, grades, subjects, settings
pnpm dev            # web on :3000, API on :3001
```

Then:

- Landing page: <http://localhost:3000> (Arabic by default, with an English toggle)
- Admin sign-in: <http://localhost:3000/login> (use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`), or `NEXT_PUBLIC_LOGIN_URL` when set
- UI kit style guide: <http://localhost:3000/style-guide> (development only; other environments return 404 unless `STYLE_GUIDE_ENABLED=true`)
- API health: <http://localhost:3001/api/health>
- The style guide includes a health card that fetches `/api/health` through the Next.js rewrite, so a green result proves the browser-to-web-to-API path.

IBM Plex Sans Arabic is vendored in `apps/web/src/fonts` under the SIL Open Font License (served at `/fonts/OFL.txt`), so builds never fetch fonts from Google.

The seed creates the admin only if it is missing. Re-running it never resets the password or overwrites edited settings.

## Scripts

| Script                              | What it does                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Builds `@mec/shared`, then runs web and API in watch mode                             |
| `pnpm build`                        | Builds shared, generates Prisma Client, builds API and web                            |
| `pnpm lint`                         | ESLint over the workspace                                                             |
| `pnpm typecheck`                    | Generates Prisma Client, then type-checks every package                               |
| `pnpm test`                         | Unit tests (shared, web UI kit, and landing page; API tests run here once they exist) |
| `pnpm test:coverage`                | Unit tests with lcov output for SonarQube Cloud                                       |
| `pnpm test:integration`             | Resets `mec_test` and runs the API database tests                                     |
| `pnpm format` / `pnpm format:check` | Prettier                                                                              |
| `pnpm db:up` / `pnpm db:down`       | Local PostgreSQL lifecycle                                                            |
| `pnpm db:migrate`                   | Create and apply a migration while changing the schema                                |
| `pnpm db:deploy`                    | Apply committed migrations (first run, staging, prod, CI)                             |
| `pnpm db:seed`                      | Seed local data                                                                       |
| `pnpm db:reset`                     | Drop and recreate the local database, then seed                                       |
| `pnpm db:verify`                    | Assert the indexes, CHECKs, foreign keys and sequence                                 |
| `pnpm db:drift`                     | Compare the live database with `prisma/schema.prisma`                                 |
| `pnpm db:studio`                    | Prisma Studio                                                                         |

## Layout

```
apps/
  web/        Next.js application
    src/
      app/            routes: / (landing), /login, /dashboard, /security, /style-guide
      components/
        admin/        shell, navigation, account panel, language switcher, 2FA settings
        auth/         login form with TOTP and recovery steps
        landing/      public landing-page sections and client islands
        ui/           CVA-based UI primitives
      content/
        landing.ts    typed Arabic/English landing dictionary
      lib/
        admin.ts      safe admin fields returned by the session endpoint
        auth.ts       server-side session lookup for route protection
        landing.ts    language storage and login-URL helpers
        session-activity.ts  activity threshold for cookie renewal
    public/images/landing/  placeholder photos and CREDITS.txt
  api/        NestJS REST API (owns Prisma)
    prisma/
      schema.prisma
      migrations/
      seed.ts
      verify.ts
packages/
  shared/     Zod environment schema, pure domain math, shared session constants
Docs/         Product, plan, architecture, schema and landing-page documents
```

## Database

- Schema v6, 11 tables. `Docs/schema.md` is the source of truth; `apps/api/prisma/schema.prisma` mirrors it.
- Two migrations are committed: the initial tables and base checks, then the hardening migration (`citext`, `timestamptz`, composite subject FK, unique active enrollment and session slots, stricter financial checks).
- `pnpm db:verify` fails if a required index, CHECK, foreign key, date/timestamp type, or the receipt sequence disappears.
- `pnpm db:drift` fails when the live database schema drifts from `prisma/schema.prisma`. It compares the live schema, not migration history or checksums, so editing a migration that was already applied can still pass when the live schema matches. `db:verify` and the integration tests cover the constraints themselves.
- Balance, revenue, profit and remaining sessions are computed from rows, never stored.
- Money is `Decimal` end to end; rounding is HALF_UP to two decimals.
- Timestamps are `timestamptz` in UTC; calendar dates stay `date`; month windows and "today" are `Asia/Beirut`.

## Testing

- `pnpm test` runs the unit tests.
- `pnpm test:coverage` runs the same tests and writes lcov reports for SonarQube Cloud. `packages/shared` and the web UI primitives report coverage; `apps/api` and web route wiring are still analysed for bugs, smells, security, and duplication.
- Most web component tests render to static markup in Node; the login form, 2FA settings, and logout button run under jsdom so their submit, error, and pending states are covered. The landing tests cover the Arabic and English copy, the click-to-load map facade, and the login CTA. The dev-only `/style-guide` route exercises the same primitives visually in both LTR and RTL.
- `pnpm test:integration` creates or resets a separate `mec_test` database, applies the migrations, and checks every database invariant: CHECKs, partial unique indexes, the composite subject FK, `citext`, RESTRICT deletes, and financial consistency. It also drives the HTTP auth flow: login, lockout, cookie attributes, session renewal, revocation, logout, 2FA enrolment, code verification, recovery-code use, and disable.
- The integration runner refuses any database whose name does not end in `_test`, so it cannot wipe development or production data.
- `TEST_DATABASE_URL` is optional locally; when omitted, it is derived from `DATABASE_URL` by appending `_test`.

## Conventions

- LF line endings, enforced by `.gitattributes` and `.editorconfig`.
- Prettier and ESLint are required checks.
- `.env` is never committed; `.env.example` documents every variable.
- Pull requests need green checks and one teammate's approval. Every review follows the [PR review process](Docs/PR_Review_Process.md) and posts the six required sections.

## Code review

Every pull request is reviewed in three layers:

| Layer           | Tool                                     | Role                                                                 |
| --------------- | ---------------------------------------- | -------------------------------------------------------------------- |
| LLM review      | [CodeRabbit](https://coderabbit.ai)      | Correctness, security, maintainability, missing tests                |
| Static analysis | [SonarQube Cloud](https://sonarcloud.io) | Bugs, code smells, duplication, coverage on new code, quality gate   |
| Human review    | A teammate                               | Product correctness, database guarantees, trade-offs, final approval |

The required checks are `Format, lint, types, tests, build`, `Apply migration, seed, health check`, and `SonarCloud Code Analysis`. Reviews must use the six-section format defined in [`Docs/PR_Review_Process.md`](Docs/PR_Review_Process.md). Configuration lives in [`.coderabbit.yaml`](.coderabbit.yaml), [`sonar-project.properties`](sonar-project.properties), and [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Documentation

| Document                                                      | Contents                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| [PRD](Docs/PRD_Center_Management_System.md)                   | Product requirements, business rules, acceptance criteria, KPIs    |
| [Project Plan](Docs/Project_Plan_Center_Management_System.md) | Schedule, effort, ownership, milestones, risks, Definition of Done |
| [Project Spec](Docs/project_spec.md)                          | Architecture, security, API outline, environments, decisions log   |
| [Schema](Docs/schema.md)                                      | Database v6, invariants, constraints, SQL appendix                 |
| [Landing Page](Docs/Landing_Page/README.md)                   | Brief, spec, UX, visual system, copy deck, OpenDesign prompt       |
| [PR Review Process](Docs/PR_Review_Process.md)                | Review layers, six-section format, severity, merge gates           |
| [Security Policy](SECURITY.md)                                | Private vulnerability reporting and secret handling                |

`project_spec.md` is the technical source of truth. `schema.md` is the database source of truth. The PRD is the product source of truth.
