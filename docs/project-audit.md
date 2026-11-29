# Phase 0 — Project Audit

**Workspace:** `c:\VinodAI\3DWebsite_22Nov26_Eve\PradhansCafe`  
**Audit Date:** 2026-11-28  
**Phase:** Phase 0 — Discovery and Repository Audit

---

## 1. Executive Summary

The active workspace (`PradhansCafe`) is currently a **greenfield directory** containing the project prompt, blueprint specifications, and a folder of 12 2D JPEG images:
- `prompt.docx` (231,854 bytes)
- `cafe_3d_website_development_blueprint.html` (46,344 bytes, 616 lines)
- `immersive_3d_cafe_website_blueprint.docx` (354,344 bytes, 575 paragraphs)
- `3dImages/` (`Cafe1.jpg`–`Cafe7.jpg` and `Coffee1.jpg`–`Coffee5.jpg` — 12 `.jpg` files, all 2D images)

No application source code, package manifest, database schema, Git repository, or 3D mesh files (`.glb`, `.gltf`, `.fbx`, `.obj`, `.blend`, `.usdz`) exist inside `PradhansCafe`.

In the parent directory (`c:\VinodAI\3DWebsite_22Nov26_Eve`), a sibling prototype directory (`Cafe_Folder`) was also found — an earlier Next.js 14.2.15 prototype ("Velvet & Steam") that uses Next.js API routes + an in-memory store rather than NestJS + PostgreSQL + Prisma, and likewise contains **zero** 3D mesh files (as recorded in `Cafe_Folder/docs/3D_ASSET_INVENTORY.md`).

Because no `immersive_3d_cafe_website_blueprint.html` file exists by that exact filename, no 3D mesh models exist yet (only 12 2D `.jpg` images, 5 of which carry stock/tool watermarks and show conflicting café interior styles), and café branding, real photos, menu, and business policies are missing, Phase 1 foundation should only begin after owner confirmation of the unresolved decisions below.

---

## 2. What Was Inspected

### 2.1 Active Workspace (`c:\VinodAI\3DWebsite_22Nov26_Eve\PradhansCafe`)
- Recursive directory listing (`Get-ChildItem -Force -Recurse`):
  - `prompt.docx` — 231,854 bytes (468 extracted text paragraphs; contains Prompts 1–4 and the Master Development Prompt).
  - `cafe_3d_website_development_blueprint.html` — 46,344 bytes (616 lines, read in full).
  - `immersive_3d_cafe_website_blueprint.docx` — 354,344 bytes (575 paragraphs, read in full).
  - `3dImages/` — 12 `.jpg` files (`Cafe1.jpg`–`Cafe7.jpg`, `Coffee1.jpg`–`Coffee5.jpg`), all visually inspected and measured (`7.5 KB`–`51.5 KB`, `195×259` to `738×414` px). Zero `.glb`/`.gltf`/`.fbx`/`.obj`/`.blend`/`.usdz` 3D files. Five files carry visible watermarks (`Nolli`, `Dreamstime`, `Getty Images`, `VectorStock`, `Alamy`); the 7 café interiors depict inconsistent architectural styles. See [3d-asset-inventory.md](file:///c:/VinodAI/3DWebsite_22Nov26_Eve/PradhansCafe/docs/3d-asset-inventory.md).
  - `docs/` — Phase 0 audit and planning deliverables (`project-audit.md`, `3d-asset-inventory.md`, `architecture.md`, `development-roadmap.md`).
  - No `.git` directory, `package.json`, `src/`, `apps/`, `packages/`, `public/`, or `assets-source/`.

### 2.2 Parent Directory (`c:\VinodAI\3DWebsite_22Nov26_Eve`)
- `Vin_Prompt.docx` (25,239 bytes, 283 paragraphs) — read in full (earlier single-repo Next.js/Supabase prompt).
- `Cafe_Folder/` — directory listing (excluding `node_modules`, `.next`, `.git`) and inspection of `package.json`, `README.md`, `docs/PROJECT_AUDIT.md`, and `docs/3D_ASSET_INVENTORY.md`.
- 3D asset scan across `c:\VinodAI\3DWebsite_22Nov26_Eve` (`*.glb`, `*.gltf`, `*.fbx`, `*.obj`, `*.blend`, `*.usdz`, `*.stl`, `*.dae`, `*.ktx2`, `*.hdr`, `*.exr`, excluding `node_modules`): **0 files found**.

---

## 3. What Was Verified (Development Environment)

Executed direct CLI and filesystem checks on the Windows x64 host:

| Tool / Runtime | Status | Observed Version / Path | Notes |
| :--- | :--- | :--- | :--- |
| **Node.js** | Installed | `v24.20.0` (`C:\Program Files\nodejs\node.exe`, `x64`, `win32`) | Ready for Next.js, NestJS, Prisma, and TypeScript. |
| **npm / npx** | Installed | `12.2.1` | Available for workspace package management. |
| **Git** | Installed | `2.56.1.windows.1` (`C:\Program Files\Git\bin\git.exe`) | No `.git` repo initialized in `PradhansCafe` yet. |
| **Corepack** | Installed | `0.35.0` | Offline/sandboxed `corepack pnpm --version` failed (`ENOTFOUND registry.npmjs.org`); `pnpm` is not installed globally. |
| **VS Code** | Installed | `C:\Users\pradh\AppData\Local\Programs\Microsoft VS Code\bin\code.cmd` | Available. |
| **pnpm** | Missing | Not found on `PATH` | Use npm workspaces, or install `pnpm` outside sandbox if preferred. |
| **Docker / Compose** | Missing | Not on `PATH`; `C:\Program Files\Docker\...` not found | Blocks local `docker compose` PostgreSQL unless Docker Desktop is installed or a managed/local DB is used. |
| **PostgreSQL (`psql`)** | Missing | Not on `PATH`; `C:\Program Files\PostgreSQL` not found | Local Postgres or Docker Postgres or managed Neon/Supabase DB required for Phase 1. |
| **Blender** | Missing | `C:\Program Files\Blender Foundation` not found | Needed only if raw `.blend`/`.fbx`/`.obj` models require manual conversion/inspection. |
| **Python** | Unavailable | `python.exe` / `python3.exe` inaccessible; `py` reports no installed Python | `gltf-transform` / Node tooling can handle GLB/Draco optimization without Python. |

---

## 4. Specification Conflicts & Gaps Identified

1. **Blueprint Filename Discrepancy**
   - The prompt specifies reading `immersive_3d_cafe_website_blueprint.html`.
   - That exact HTML file does not exist in `PradhansCafe` or `c:\VinodAI\3DWebsite_22Nov26_Eve`.
   - Instead, the parent directory has `cafe_3d_website_development_blueprint.html` and `immersive_3d_cafe_website_blueprint.docx`.

2. **Backend Stack Conflict Between the Two Blueprints**
   - `cafe_3d_website_development_blueprint.html` (Section 5) recommends a single **Next.js + TypeScript + Supabase/PostgreSQL** application to minimize operational overhead for a single café.
   - `immersive_3d_cafe_website_blueprint.docx` (Section 7) and the **Master Prompt** (Sections 3 & 6) explicitly require a monorepo with **Next.js (`apps/web`) + NestJS REST API (`apps/api`) + PostgreSQL + Prisma ORM** (`packages/shared-types`, `assets-source/`, `docs/`, `infra/`).
   - **Recommendation:** Follow the Master Prompt + `.docx` architecture (`apps/web` + `apps/api` with NestJS & Prisma), pending owner confirmation.

3. **Sibling `Cafe_Folder` Prototype**
   - `..\Cafe_Folder` contains an earlier Next.js 14.2.15 build ("Velvet & Steam") using in-memory storage and procedural Three.js geometry (no NestJS, no Prisma, no GSAP, no downloaded 3D models).
   - **Recommendation:** Build `PradhansCafe` cleanly from Phase 1 per the Master Prompt rather than mutating `..\Cafe_Folder`, unless the owner explicitly asks to port specific UI components.

4. **Missing 3D Assets**
   - Zero 3D files exist in the workspace or parent directory. No asset inspection, optimization, or commercial license verification can occur until assets are supplied.

---

## 5. Technical Risks & Mitigations

| Risk | Severity | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| **Missing / Unlicensed / Heavy 3D Assets** | High | Unknown file formats (`.fbx`/`.blend` without Blender installed), oversized textures, high draw calls, or missing commercial licenses. | Inspect assets first upon delivery; convert/compress to Draco GLB + WebP/KTX2; enforce < 2.5 MB hero / < 800 KB product budgets; provide static WebP fallbacks. |
| **No Local Docker / PostgreSQL Installed** | High | Phase 1 requires PostgreSQL + Prisma migrations + Docker dev setup, which cannot run locally without Docker Desktop or Postgres. | Confirm in Phase 0 exit gate whether owner will install Docker Desktop / PostgreSQL locally or provide a cloud PostgreSQL `DATABASE_URL` (e.g., Neon/Supabase). |
| **Client-Side Price or Payment Tampering** | Critical | Customers could submit modified prices or spoof payment success redirects. | All quote totals, discounts, taxes, and stock checks computed exclusively in NestJS from PostgreSQL; Razorpay HMAC-SHA256 signature verification + idempotent webhook log table. |
| **Reservation Double-Booking** | Medium | Simultaneous requests for the last table/seats in a slot could exceed capacity. | PostgreSQL serializable/row-locked transaction (`SELECT ... FOR UPDATE` or atomic capacity check) inside NestJS reservation service. |
| **WebGL Failures / Mobile GPU Throttling** | Medium | Crashes or low FPS on mid-range Android/iOS or WebGL-disabled browsers. | Isolate 3D in lazy-loaded `apps/web/src/modules/3d` behind React Error Boundaries, `IntersectionObserver` pause, `prefers-reduced-motion`, and non-WebGL poster fallbacks. |

---

## 6. Missing Business & Owner Information (Questions Before Phase 1 / Phase 2)

Please confirm or provide the following before broad implementation (do not invent):

1. **Source of Truth Confirmation:** Confirm that `immersive_3d_cafe_website_blueprint.docx` + `cafe_3d_website_development_blueprint.html` serve as the specification (or provide `immersive_3d_cafe_website_blueprint.html` if a separate file exists), and confirm the **Next.js + NestJS + PostgreSQL + Prisma** architecture.
2. **Downloaded 3D Assets:** Provide the folder path or copy the downloaded 3D files (and any license/readme files) into `PradhansCafe/assets-source/`.
3. **Brand Identity & Visual References:**
   - Official café name (confirm whether it is **Pradhan's Cafe** or another name), tagline, and brand story.
   - Logo files (SVG/PNG), brand color palette, typography guidelines, and real interior/exterior/product photographs.
4. **Menu & Pricing Rules:**
   - Categories, items, base prices, currency (assumed INR if using Razorpay—please confirm), tax rate (e.g., 5% GST vs included in price), packaging/service fees, and modifier groups (sizes, milk types, syrups, add-ons).
5. **Commerce & Fulfilment Policy:**
   - Supported modes: Pickup, Dine-in, and/or Local Delivery (if delivery: radius, fee structure, minimum order).
   - Payment gateway confirmation (Razorpay sandbox/live vs Stripe/other) and refund/cancellation policy.
6. **Reservations & Operations:**
   - Opening hours, weekly off-days, timezone, slot duration, total seat/table capacity per slot, max party size, and whether bookings require manual staff approval or instant confirmation.
7. **Staff Roles & Infrastructure:**
   - Initial admin/manager/staff accounts and permission boundaries.
   - Local database preference (Docker Desktop vs local PostgreSQL vs managed cloud PostgreSQL) and media storage preference (Cloudinary vs S3/R2).
