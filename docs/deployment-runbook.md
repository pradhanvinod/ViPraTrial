# Deployment Runbook (Phase 7)

## 1. Environments
- **Local Development:** Node 22+, `.env`, local PostgreSQL (Docker `postgres:16-alpine` or `node scripts/local-pg.mjs`), Razorpay sandbox keys.
- **Staging:** Managed Next.js (`apps/web`) + containerized NestJS (`apps/api`) + managed PostgreSQL + S3/Cloudinary + Razorpay test keys.
- **Production:** HTTPS-only custom domain, managed PostgreSQL with automated daily snapshots + PITR, CDN-backed media storage, live Razorpay keys & webhook secret.

## 2. Pre-Deployment Checklist
1. Confirm owner-supplied brand assets, real menu items/prices, GST/tax rules, and legal policies (`BusinessSettings`).
2. Confirm `NODE_ENV=production`, `COOKIE_SECURE=true`, strong 64-char `SESSION_SECRET`, and live `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` stored in platform secret manager (never committed to Git).
3. Configure DNS & TLS certificates for storefront (`example.com`) and API (`api.example.com`), and set `CORS_ORIGIN` accordingly.
4. Register `https://api.example.com/api/v1/payments/webhook/razorpay` in Razorpay Dashboard for `payment.captured` and `payment.failed` events.

## 3. Release Sequence
1. Take pre-migration PostgreSQL backup (`pg_dump "$DATABASE_URL" -Fc -f pre-release.dump`).
2. Run Prisma migrations: `npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma`.
3. Build & deploy `apps/api` and `apps/web` containers (`infra/docker/Dockerfile.api`, `infra/docker/Dockerfile.web`).
4. Verify health endpoints:
   - `GET /api/v1/health` -> `200 OK`
   - `GET /api/v1/health/db` -> `200 OK` (`database: connected`)
5. Run smoke tests: public menu load, test reservation slot check, low-value live payment test & webhook confirmation, admin login & product availability toggle.

## 4. Rollback Procedure
1. Re-deploy previous immutable Docker image tags for `web` and `api`.
2. If a schema migration caused failure, restore the pre-release backup (`pg_restore --clean --if-exists -d "$DATABASE_URL" pre-release.dump`).
3. Verify `/api/v1/health/db` and storefront menu load cleanly.
