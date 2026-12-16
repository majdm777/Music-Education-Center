# Deployment Runbook

Short operational note for the Music & Education Center deployment (item 2).
This is a spike/decision record; update it as environments are provisioned.

## Chosen shape (spike)

- **Web:** Next.js app in `apps/web`, deployed as a Vercel project (root
  directory `apps/web`). Standard Next.js build.
- **API:** NestJS app in `apps/api`, deployable as either:
  - **Primary (spike):** a Vercel project (root directory `apps/api`) using the
    cached serverless handler in `apps/api/src/serverless.ts` and the thin
    function bridge in `apps/api/api/index.js`. `apps/api/vercel.json` rewrites
    all requests to that function.
  - **Fallback:** a long-lived Node container running `pnpm --filter @mec/api
    build` then `pnpm --filter @mec/api start` (uses `apps/api/src/main.ts`).
    Use this if Vercel serverless limits, cold starts, or Prisma connection
    behavior are not acceptable.
- **API routing:** the web app proxies browser calls through same-origin
  `/api/*` rewrites to `${API_URL}/api/:path*` (`apps/web/next.config.ts`).
  `API_URL` is the API origin (no trailing `/api`), for example
  `https://mec-api.vercel.app` or `https://api.example.com`.
- **Portability:** no Vercel-only runtime features are required. The API runs
  the same Nest app in both shapes; only the entry point differs (`main.ts`
  listens, `serverless.ts` handles requests).

## Environments / projects

| Environment | Web | API | Database |
| --- | --- | --- | --- |
| Local | `pnpm dev` (`localhost:3000`) | `pnpm --filter @mec/api dev` (`localhost:4000`) | Docker Postgres 17 (`mec`) |
| Dev/preview | Vercel preview (PR) | Vercel preview or shared dev API | Neon `dev` branch |
| Staging | Vercel staging project/env | Vercel staging project/env | Neon `staging` branch |
| Production | Vercel production | Vercel production / container fallback | Neon `main` branch |

Decide during provisioning whether staging/production use separate Vercel
projects or one project with environment-specific variables.

## Environment matrix

Set secrets in Vercel/GitHub environment secrets, never in the repo.

| Variable | Web | API | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | yes | yes | `production` in staging/production. |
| `API_PORT` | no | local/container | Ignored by Vercel serverless handler. |
| `WEB_ORIGIN` | no | yes | Exact web origin, e.g. `https://app.example.com`. Used for CORS. |
| `API_URL` | yes | no | API origin used by Next rewrite, e.g. `https://api.example.com`. |
| `DATABASE_URL` | no | yes | Neon **pooled** connection string for runtime/serverless. |
| `DIRECT_URL` | no | yes (CI/migrate) | Neon **direct** connection string for Prisma migrations. |
| `JWT_SECRET` | no | yes | Long random secret (min 32 chars). |
| `TOTP_ENCRYPTION_KEY` | no | yes | 32-byte key for TOTP secret encryption. |
| `APP_TIMEZONE` | no | yes | `Asia/Beirut` (default). |
| `R2_*` / backup keys | no | backup job | R2 endpoint/bucket/access keys for DB backups (item 2.5). |
| `SENTRY_*` / monitor keys | as needed | as needed | Monitoring/alerts (item 2.7). |

## Database (Neon)

- Runtime uses `DATABASE_URL` (pooled). Serverless deployments must use the
  pooled connection to avoid exhausting connections.
- Migrations use `DIRECT_URL` (direct, non-pooled):
  `pnpm db:deploy` / `prisma migrate deploy`.
- Before every production migration: take/verify a backup and confirm restore
  path (see item 2.5).
- Local development keeps Docker Postgres (`docker-compose.yml`), with `mec`
  for dev and `mec_test` for integration tests.

## Deploy flow

1. PR opens -> CI runs (`.github/workflows/ci.yml`): format, lint, typecheck,
   unit tests, build, DB migrate/verify/drift/seed/integration.
2. Merge to the release branch -> staging deploy (automatic, once CD is wired).
3. Production deploy is manual/controlled after staging verification.
4. Run migrations with `DIRECT_URL` before/with the API deploy; never edit
   production data by hand.

## Vercel API notes

- The serverless entry caches the Nest app across warm invocations.
- Set Vercel project root to `apps/api` (or adjust commands). The committed
  `apps/api/vercel.json` assumes that root and runs install/build from the
  monorepo root.
- Ensure `prisma generate` runs during build (included in `vercel.json` build
  command).
- Confirm the health check at `/api/health` after deploy.
- If cold starts or connection limits are problematic, switch the API to the
  container fallback without changing the web app (only `API_URL` changes).

## Backup / restore (to implement in 2.5)

- Daily encrypted `pg_dump` to R2.
- Test restore into a scratch database and verify with `pnpm db:verify` and a
  manual figure check.
- Keep backups outside Vercel/Neon provider-only restore.

## GitHub Actions CD (draft)

Workflows (manual dispatch, require GitHub environment secrets):

- `.github/workflows/deploy-staging.yml` — apply staging migrations, deploy API + web to Vercel preview.
- `.github/workflows/deploy-production.yml` — requires `DEPLOY` confirmation; apply production migrations, deploy API + web to Vercel production.

Required GitHub secrets (staging/production environments as appropriate):

- `STAGING_DATABASE_URL`, `STAGING_DIRECT_URL`
- `PROD_DATABASE_URL`, `PROD_DIRECT_URL`
- `VERCEL_TOKEN`, `VERCEL_ORG_ID`
- `VERCEL_API_PROJECT_ID`, `VERCEL_WEB_PROJECT_ID`

Validate these workflows against real Vercel projects/secrets before relying on them.
