# System Architecture Proposal

**Workspace:** `c:\VinodAI\3DWebsite_22Nov26_Eve\PradhansCafe`  
**Phase:** Phase 0 — Architecture Proposal (Awaiting Owner Approval)

---

## 1. Architectural Strategy

The platform separates **visual/3D presentation** from **authoritative commercial state** while preserving a clean, maintainable monorepo without unnecessary microservices:

- **Frontend (`apps/web`):** Next.js (App Router), React, TypeScript (strict), Tailwind CSS, Three.js, React Three Fiber, `@react-three/drei`, GSAP + ScrollTrigger. Responsible for SSR/SEO pages, responsive UI, isolated lazy-loaded 3D scenes, cart state persistence, checkout UI, order tracking, reservations UI, and admin dashboard UI.
- **Backend (`apps/api`):** NestJS, TypeScript, REST APIs (`/api/v1/*`), Prisma ORM, PostgreSQL. Sole source of truth for menu catalog, pricing calculations, coupon validation, inventory/availability, order state machine, Razorpay payment sessions & webhook verification, reservation concurrency control, authentication, RBAC, and audit logging.
- **Shared Contracts (`packages/shared-types`):** Shared TypeScript interfaces, enums (order status, roles, fulfilment types), and Zod/validation schemas shared safely between `web` and `api`.

> **Core Isolation Rule:** A WebGL crash, missing 3D model, or slow mobile GPU must never interrupt menu browsing, cart edits, checkout, payment, or reservations.

---

## 2. Proposed Repository Layout

```text
PradhansCafe/
├── apps/
│   ├── web/                       # Next.js (App Router) customer storefront + admin UI
│   │   ├── public/
│   │   │   ├── models/            # Optimized runtime GLB assets only (never raw sources)
│   │   │   ├── posters/           # Static WebP 3D fallbacks
│   │   │   └── images/            # Optimized brand & fallback photography
│   │   └── src/
│   │       ├── app/               # App Router pages (public + /admin)
│   │       └── modules/
│   │           ├── layout/        # Navbar, footer, responsive shells
│   │           ├── homepage/      # Hero, story preview, featured menu, visit section
│   │           ├── menu/          # Category filters, dietary tags, search
│   │           ├── product/       # Product detail, modifier selector
│   │           ├── cart/          # Cart state, drawer, summary
│   │           ├── checkout/      # Fulfilment, address/slot, payment trigger
│   │           ├── reservations/  # Slot availability & booking form
│   │           ├── 3d/            # Isolated R3F Canvas, loaders, error boundaries, fallbacks
│   │           ├── admin/         # Protected dashboard, menu, orders, reservations, analytics
│   │           └── authentication/# Login, session handling, route guards
│   └── api/                       # NestJS REST API
│       ├── prisma/
│       │   ├── schema.prisma      # PostgreSQL schema
│       │   ├── migrations/        # Versioned Prisma migrations
│       │   └── seed.ts            # Configurable sample/dev seed data
│       └── src/
│           └── modules/
│               ├── authentication/# Session/JWT + HTTP-only cookie auth, Argon2/bcrypt hashing
│               ├── users/         # User profile management
│               ├── roles/         # RBAC guards (CUSTOMER, STAFF, MANAGER, ADMIN)
│               ├── products/      # Products, modifier groups, modifier options
│               ├── categories/    # Menu categories & ordering
│               ├── orders/        # Server quote validation, order creation, state machine
│               ├── payments/      # Razorpay session creation, HMAC webhook verification
│               ├── reservations/  # Slot generation & concurrency-safe booking
│               ├── coupons/       # Promo rules, validity, usage caps
│               ├── business-settings/ # Hours, timezone, fees, contact, hero copy
│               ├── media/         # Cloudinary / S3 presigned uploads & MediaAsset records
│               ├── analytics/     # Sales totals, AOV, popular products, order counts
│               └── audit-logs/    # Immutable log of admin & payment actions
├── packages/
│   └── shared-types/              # Shared DTOs, enums, status transition helpers
├── assets-source/                 # Original untouched 3D/brand files (gitignored/unexposed)
├── docs/                          # Audit, 3D inventory, architecture, roadmap, runbooks
├── infra/
│   └── docker/                    # Dockerfiles & docker-compose.yml for dev/staging
├── .env.example                   # Documented environment variable template
└── README.md
```

---

## 3. High-Level System Architecture

```mermaid
flowchart LR
    C["Customer Browser<br/>Next.js + Lazy R3F 3D"] -->|HTTPS REST| API["NestJS API (/api/v1)"]
    A["Staff / Owner Browser<br/>Protected /admin UI"] -->|HTTPS REST + RBAC| API
    API -->|Prisma ORM| DB[("PostgreSQL")]
    API -->|Upload / Sign| MEDIA["Cloudinary / S3 + CDN"]
    API -->|Create Order / Verify| PAY["Razorpay (Sandbox/Live)"]
    PAY -->|Signed Webhook HMAC-SHA256| API
    CDN["CDN / Static Assets"] -->|Optimized GLB + Images| C
```

---

## 4. Database Schema Design (PostgreSQL + Prisma)

All monetary values stored as **integer minor units** (e.g., paise) to prevent floating-point drift; all timestamps stored in **UTC** and rendered in the café's configured timezone (`BusinessSettings.timezone`).

### Core Entities & Relationships
- **`User` & `UserRole`**: `id`, `name`, `email` (unique), `phone`, `passwordHash`, `role` (`CUSTOMER | STAFF | MANAGER | ADMIN`), `isActive`, `createdAt`, `updatedAt`.
- **`Session` / `RefreshToken`**: Secure HTTP-only cookie session tracking with revocation support.
- **`Category`**: `id`, `name`, `slug` (unique), `description`, `sortOrder`, `isActive`.
- **`Product`**: `id`, `categoryId`, `name`, `slug` (unique), `description`, `basePriceMinor`, `imageUrl`, `modelUrl` (nullable), `posterUrl` (nullable), `dietaryTags[]`, `isAvailable`, `isActive`, `archivedAt` (soft delete to preserve order history).
- **`ModifierGroup` & `ModifierOption`**: Required/optional rules (`minSelect`, `maxSelect`), option `priceDeltaMinor`, `isAvailable`, `sortOrder`.
- **`Order` & `OrderItem` & `OrderItemModifier`**:
  - `orderNumber` (unique human-readable ID), `userId` (nullable for guest checkout if enabled), `customerName`, `customerPhone`, `customerEmail`, `fulfilmentType` (`PICKUP | DINE_IN | DELIVERY`), `status` (`PENDING_PAYMENT | PLACED | ACCEPTED | PREPARING | READY | COMPLETED | CANCELLED | PAYMENT_FAILED`), `paymentStatus`, `subtotalMinor`, `discountMinor`, `taxMinor`, `feeMinor`, `totalMinor`, `idempotencyKey` (unique), `couponCode`, `notes`.
  - `OrderItem` stores immutable **snapshots** (`productNameSnapshot`, `unitPriceMinor`, `modifiersSnapshotJson`, `lineTotalMinor`) so historical orders never shift when menu prices change.
- **`Payment` & `PaymentWebhookEvent`**:
  - `orderId`, `provider` (`RAZORPAY`), `providerOrderId`, `providerPaymentId`, `amountMinor`, `currency`, `status`, `verifiedAt`.
  - `PaymentWebhookEvent`: `providerEventId` (unique) for strict webhook idempotency.
- **`Reservation` & `ReservationBlackout`**:
  - `reservationCode` (unique), `customerName`, `customerEmail`, `customerPhone`, `partySize`, `slotStartUtc`, `slotEndUtc`, `status` (`REQUESTED | CONFIRMED | DECLINED | CANCELLED | COMPLETED | NO_SHOW`), `specialRequest`, `decidedById`, `createdAt`.
- **`Coupon`**: `code` (unique), `type` (`PERCENT | FIXED`), `value`, `minOrderMinor`, `maxDiscountMinor`, `startsAt`, `endsAt`, `usageLimit`, `usedCount`, `isActive`.
- **`BusinessSettings`**: Singleton/keyed configuration for café name, tagline, address, opening hours JSON, timezone, tax rate (bps), packaging/delivery fees, reservation capacity & slot duration, and story/hero copy.
- **`MediaAsset`**: `storageKey`, `url`, `mimeType`, `bytes`, `altText`, `licenseNote`, `createdAt`.
- **`AuditLog`**: `actorId`, `action`, `entityType`, `entityId`, `metadataJson`, `ipAddress`, `createdAt`.

---

## 5. REST API Surface Outline (`/api/v1`)

| Group | Endpoints | Access / Security |
| :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /health/db` | Public |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Public / Rate-limited / Cookie Session |
| **Public Storefront** | `GET /menu`, `GET /products/:slug`, `GET /settings/public` | Public |
| **Checkout & Orders** | `POST /orders/quote`, `POST /orders`, `GET /orders/:orderNumber` | Rate-limited; order lookup scoped by auth or signed tracking token |
| **Payments** | `POST /payments/webhook/razorpay` | Raw body HMAC-SHA256 signature verification + idempotency |
| **Reservations** | `GET /reservations/availability`, `POST /reservations` | Public / Rate-limited + DB transaction capacity check |
| **Admin Operations** | `CRUD /admin/categories`, `CRUD /admin/products`, `PATCH /admin/orders/:id/status`, `GET/PATCH /admin/reservations/:id`, `CRUD /admin/coupons`, `GET/PATCH /admin/settings`, `POST /admin/media/sign`, `GET /admin/analytics`, `GET /admin/audit-logs`, `CRUD /admin/staff` | JWT/Session + NestJS `@Roles(...)` RBAC Guard |

---

## 6. Security, Performance & Validation Principles

- **Zero Client Trust:** Frontend sends `{ items: [{ productId, quantity, modifierOptionIds }], couponCode, fulfilmentType }`. NestJS recalculates all line totals, discounts, taxes, and fees from PostgreSQL.
- **Validated Order State Machine:** Enforced transition table in `OrdersService` (`PENDING_PAYMENT -> PLACED -> ACCEPTED -> PREPARING -> READY -> COMPLETED`; `PENDING_PAYMENT -> PAYMENT_FAILED | CANCELLED`; `PLACED/ACCEPTED -> CANCELLED`), rejecting invalid backward/illegal jumps.
- **Secrets & Cookies:** HTTP-only `Secure`, `SameSite=Lax` cookies; secrets in server `.env` only; strict DTO validation via `class-validator` / `zod`; `helmet` headers and endpoint rate limiting (`@nestjs/throttler`).
- **Core Web Vitals Targets:** LCP `<= 2.5s`, INP `<= 200ms`, CLS `<= 0.1` via SSR public pages, responsive Next.js `<Image>`, font optimization, and deferred non-blocking 3D canvases.
