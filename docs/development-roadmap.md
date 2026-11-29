# Development Roadmap & Phase Backlog

**Workspace:** `c:\VinodAI\3DWebsite_22Nov26_Eve\PradhansCafe`  
**Specification:** Master Development Prompt + Blueprints (`cafe_3d_website_development_blueprint.html`, `immersive_3d_cafe_website_blueprint.docx`)

Execution follows a strict phase-gated workflow. No phase begins without owner approval of the preceding phase report.

---

## Phase Overview

| Phase | Name | Primary Goal | Gate / Verification |
| :--- | :--- | :--- | :--- |
| **0** | Discovery & Repository Audit | Audit repo, tools, assets, risks, architecture, backlog | Audit docs delivered; owner confirms decisions & assets |
| **1** | Project Foundation | Monorepo (`apps/web`, `apps/api`, `packages/shared-types`), TS, lint, PostgreSQL, Prisma, Docker, CI | Web & API boot, DB connects, migrations run, `/health` 200 |
| **2** | UI/UX Implementation | Design tokens, responsive nav/footer, Home, Menu, PDP, Story, Contact (with placeholders if real info pending) | Typecheck, lint, responsive visual check across breakpoints |
| **3** | 3D Integration | Inspect/optimize downloaded assets, R3F scenes, GSAP ScrollTrigger, fallbacks, reduced motion | Desktop & mobile FPS/payload check, WebGL-disabled fallback test |
| **4** | Backend & Admin Dashboard | Auth + RBAC, Menu/Product/Category CRUD, Media upload, Orders, Reservations, Settings, Analytics, Audit logs | Supertest integration tests for RBAC & CRUD |
| **5** | Commerce Integration | Cart, server quote API, Checkout, Razorpay sandbox, signed webhooks, order tracking, reservation concurrency | Payment signature, duplicate webhook, & concurrency tests pass |
| **6** | QA & Hardening | Unit, integration, Playwright E2E, security, accessibility (axe/keyboard), Lighthouse, DB backup/restore test | All 15 mandatory test scenarios pass; 0 critical/high issues |
| **7** | Deployment | Provision prod infra, DNS/HTTPS, DB, CDN/storage, prod secrets, migrations, smoke tests, monitoring, backups | Prod smoke tests pass; backup restore verified |
| **8** | Owner Handover | Admin/staff training, deployment/ops runbook, backup & payment reconciliation guide, maintenance plan | Owner sign-off |

---

## Detailed Actionable Backlog

### Phase 0 — Discovery & Repository Audit (Current)
- [x] Scan `PradhansCafe` workspace and parent directory context.
- [x] Read HTML and DOCX blueprints completely.
- [x] Scan for downloaded 3D assets (`0` found; documented gap).
- [x] Audit local dev environment (Node `v24.20.0`, npm `12.2.1`, Git `2.56.1`; Docker/Postgres/Blender missing).
- [x] Produce `docs/project-audit.md`, `docs/3d-asset-inventory.md`, `docs/architecture.md`, `docs/development-roadmap.md`.
- [ ] **Exit Gate:** Owner approves audit/architecture and supplies missing business info, 3D assets, and local DB preference.

### Phase 1 — Project Foundation
- [ ] Initialize Git repository and root `.gitignore`, `.env.example`, npm workspaces (`apps/web`, `apps/api`, `packages/shared-types`).
- [ ] Scaffold `apps/web` (Next.js, React, TypeScript strict, Tailwind CSS, ESLint/Prettier).
- [ ] Scaffold `apps/api` (NestJS, TypeScript strict, ConfigModule, ValidationPipe, Swagger/OpenAPI, ESLint/Prettier).
- [ ] Configure Prisma ORM in `apps/api/prisma/schema.prisma` with initial relational schema and first migration.
- [ ] Create `infra/docker/docker-compose.yml` (PostgreSQL + app containers) and Dockerfiles.
- [ ] Configure GitHub Actions CI (`.github/workflows/ci.yml`: install, lint, typecheck, test, build).
- [ ] **Verification:** Web starts, API starts, PostgreSQL connects, Prisma migration executes, `GET /api/v1/health` and `GET /api/v1/health/db` return OK.

### Phase 2 — UI/UX Implementation
- [ ] Define brand design tokens in Tailwind (using owner-supplied palette/fonts, or clearly marked placeholder tokens until supplied).
- [ ] Build accessible, mobile-responsive `Navbar` (with cart badge & mobile drawer) and `Footer`.
- [ ] Build public pages with API-ready typed interfaces and loading/empty/error states:
  - Homepage (`/`)
  - Menu & category/dietary filters (`/menu`)
  - Product detail & customization UI (`/product/[slug]`)
  - About / Story (`/story`)
  - Contact, location & opening hours (`/contact`)
- [ ] **Verification:** Responsive layout checks (mobile 375px, tablet 768px, desktop 1440px), keyboard navigation, zero horizontal overflow, lint/typecheck/build pass.

### Phase 3 — 3D Integration
- [ ] Inspect, verify licenses, and optimize owner-supplied 3D assets in `assets-source/` -> `apps/web/public/models/` (`.glb` + Draco + resized WebP/KTX2 + static `.webp` posters).
- [ ] Update `docs/3d-asset-inventory.md` with exact measured file sizes, poly counts, textures, animations, and licenses.
- [ ] Build reusable `apps/web/src/modules/3d/` components (`CafeCanvas`, `ErrorBoundary`, `CanvasFallback`, `HeroScene`, `ProductViewer3D`, `CafeEnvironmentScene`).
- [ ] Implement GSAP + ScrollTrigger choreography (desktop-calibrated, reduced-motion safe) and `IntersectionObserver` off-screen pause.
- [ ] **Verification:** Profile FPS/memory on desktop & mobile throttling; confirm site works cleanly with WebGL disabled or missing `.glb`.

### Phase 4 — Backend & Admin Dashboard
- [ ] Implement `AuthenticationModule` (Argon2/bcrypt password hashing, HTTP-only cookie sessions) and `RolesGuard` (`CUSTOMER`, `STAFF`, `MANAGER`, `ADMIN`).
- [ ] Implement CRUD APIs + admin UI for Categories, Products, Modifiers, and 3D model / photo media uploads (Cloudinary or S3 signed URLs).
- [ ] Implement `OrdersModule` (admin queue, validated status transitions), `ReservationsModule` (admin confirmation/decline), `CouponsModule`, `BusinessSettingsModule`, `AnalyticsModule`, and `AuditLogsModule`.
- [ ] Build protected `/admin` UI (dashboard metrics, menu manager, order queue, reservation manager, coupons, settings, staff permissions).
- [ ] **Verification:** Supertest integration tests confirming staff vs admin vs customer RBAC boundaries and audit log creation.

### Phase 5 — Commerce Integration
- [ ] Implement persistent cart (`CartContext` + drawer) with modifier selection and client preview.
- [ ] Implement `POST /api/v1/orders/quote` and `POST /api/v1/orders` with server-side price, availability, coupon, tax, and fee validation + idempotency key.
- [ ] Integrate Razorpay sandbox checkout session creation and `POST /api/v1/payments/webhook/razorpay` (HMAC-SHA256 verification + `PaymentWebhookEvent` deduplication).
- [ ] Build Checkout (`/checkout`), Order Confirmation, and Live Order Tracking (`/order/[orderNumber]`).
- [ ] Build public Table Reservations (`/reservations`) backed by transactional capacity checking (`SELECT ... FOR UPDATE`).
- [ ] **Verification:** End-to-end sandbox purchase, failed payment retry, duplicate webhook deduplication, and concurrent reservation test.

### Phase 6 — QA & Hardening
- [ ] Run Jest/Vitest unit tests (pricing, coupons, state machine, slot math).
- [ ] Run Supertest API integration tests (all 15 mandatory scenarios).
- [ ] Run Playwright E2E + responsive + keyboard accessibility (`axe`) + 3D WebGL fallback tests.
- [ ] Run Lighthouse Core Web Vitals audit (LCP `<= 2.5s`, INP `<= 200ms`, CLS `<= 0.1`).
- [ ] Execute database backup (`pg_dump`) and restoration (`pg_restore`) test.
- [ ] **Verification:** All 15 mandatory scenarios pass; zero unresolved critical/high security or functional defects.

### Phase 7 — Deployment
- [ ] Provision production hosting, managed PostgreSQL, object storage/CDN, domain DNS, and TLS/HTTPS.
- [ ] Configure production environment secrets, Razorpay live keys, and webhook URL.
- [ ] Take pre-deploy backup, execute `prisma migrate deploy`, deploy `api` and `web`, run production smoke tests, enable monitoring/alerts.

### Phase 8 — Owner Handover
- [ ] Deliver admin/staff training guide, deployment & rollback runbook, database backup/restore instructions, payment reconciliation guide, and final asset license register.
