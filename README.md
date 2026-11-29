# Pradhan's Cafe — Immersive 3D Commerce & Operations Platform

A full-stack commercial café platform combining an isolated Three.js / React Three Fiber + GSAP 3D customer experience with an authoritative NestJS + PostgreSQL + Prisma commerce and operations backend.

## Architecture

- **`apps/web`** — Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Three.js / R3F / Drei, GSAP ScrollTrigger
- **`apps/api`** — NestJS REST API (`/api/v1`), Prisma ORM, PostgreSQL, Razorpay adapter, RBAC, Swagger (`/api/docs`)
- **`packages/shared-types`** — Shared DTOs, enums, and order state-machine transitions
- **`docs/`** — Phase 0 audit, 3D asset inventory, architecture, roadmap, and operational runbooks
- **`infra/docker/`** — Production & local Dockerfiles and `docker-compose.yml`
- **`assets-source/`** — Original source 3D/brand files (untouched, unexposed)

## Quick Start (Local Development)

1. Copy `.env.example` to `.env` (already initialized for local dev).
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start PostgreSQL (via Docker `docker compose -f infra/docker/docker-compose.yml up -d postgres`, or embedded local PostgreSQL `node scripts/local-pg.mjs` when Docker is unavailable).
4. Generate Prisma client, run migrations, and seed placeholder data:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   ```
5. Build shared types and run dev servers:
   ```bash
   npm run build --workspace=packages/shared-types
   npm run dev
   ```
   - Storefront: `http://localhost:3000`
   - API: `http://localhost:4000/api/v1/health`
   - Swagger Docs: `http://localhost:4000/api/docs`
