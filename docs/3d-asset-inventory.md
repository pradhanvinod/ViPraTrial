# 3D Asset & Visual Reference Inventory

**Workspace:** `c:\VinodAI\3DWebsite_22Nov26_Eve\PradhansCafe`  
**Updated:** 2026-11-29 (Post-Update Audit of `3dImages/` + `seed.ts`)  
**Status:** `0` 3D mesh files found; `22` 2D JPEG files inspected in `3dImages/`; unwatermarked assets integrated into `apps/web/public/images/`

---

## 1. Workspace Scan Summary

- **3D Geometry Assets (`.glb`, `.gltf`, `.fbx`, `.obj`, `.blend`, `.usdz`):** **0 files found.**
- **2D Image Assets (`3dImages/`):** **22 JPEG files** currently present (`ArtBake3..6`, `Cafe1..4`, `Coffee1,3,4`, `ColdCoffee2,4`, `Espresso1..3,5,6`, `PourCof1,2,4,6`). All originals in `3dImages/` are preserved untouched.
- **Commercial License & Quality Screening:**
  - **Excluded (Watermarked / Unusable):**
    - `Cafe1.jpg` (`Rendered with Nolli`)
    - `Cafe4.jpg` (`Dreamstime`)
    - `Coffee3.jpg` (`VectorStock.com/44175545`)
    - `Coffee4.jpg` (`Alamy`, 195×259 thumbnail)
    - `Espresso1.jpg` (`pngtree` / watermark)
    - `Espresso2.jpg` (`Dreamstime`)
    - `Espresso3.jpg` (`Dreamstime` + text overlay)
    - `Espresso6.jpg` (`Dreamstime`)
    - `PourCof1.jpg` (`Dreamstime`)
    - `ArtBake3.jpg` (fake PNG transparency checkerboard background)
  - **Integrated Clean Assets (`apps/web/public/images/`):** Mapped by category and section below.

---

## 2. Asset Inventory & Website Section Mapping

| Asset | Format | Size | Intended usage | Optimization | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `3dImages/Espresso5.jpg` → `/images/espresso-extraction.jpg` | JPG (2D) | 14,473 B (331×250) | **Espresso & Milk** (`House Velvet Flat White` card & PDP fallback) + Homepage Gallery | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/ColdCoffee2.jpg` → `/images/cold-brew-glass.jpg` | JPG (2D) | 29,318 B (547×365) | **Cold Brew & Signatures** (`18-Hour Slow Cold Brew` card & PDP fallback) + Homepage Gallery | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/ArtBake6.jpg` → `/images/artisan-bakery-slate.jpg` | JPG (2D) | 8,227 B (221×228) | **Artisan Bakery** (`Cultured Butter Croissant` card & PDP fallback) + Homepage Gallery | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/ArtBake4.jpg` → `/images/artisan-bread-board.jpg` | JPG (2D) | 32,510 B (554×554) | **Artisan Bakery** (`Chocolate Tart` / bakery card) | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/ArtBake5.jpg` → `/images/butter-croissant.jpg` | JPG (2D) | 7,438 B (259×194) | **Artisan Bakery** cutout reference | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/Coffee1.jpg` → `/images/coffee-pourover.jpg` | JPG (2D) | 25,375 B (387×516) | **Pour-Over & Filter** (`V60 Pour-Over` card) + Brand Story 3D poster fallback | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/PourCof2.jpg` → `/images/v60-pourover-brewing.jpg` | JPG (2D) | 6,058 B (195×259) | **Pour-Over & Filter** reference | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/PourCof6.jpg` → `/images/chemex-pourover.jpg` | JPG (2D) | 25,762 B (393×508) | **Pour-Over & Filter** carafe reference | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/Cafe2.jpg` → `/images/cafe-interior-modern.jpg` | JPG (2D) | 43,159 B (447×447) | **Homepage Atmosphere Gallery** + Contact page | Served via Next.js `<Image>` | **INTEGRATED** |
| `3dImages/Cafe3.jpg` → `/images/cafe-interior-classic.jpg` | JPG (2D) | 41,312 B (415×739) | **Story Interior Gallery** | Served via Next.js `<Image>` | **INTEGRATED** |
| `[Procedural R3F + GLB-ready]` Hero Cup / Beans / Bar | Three.js R3F + `useGLTF` | Runtime procedural | **Hero / Story / PDP / Cafe Experience** 3D layers with static photo poster fallbacks | Lazy-loaded, `dpr={[1,1.5]}`, off-screen pause | **ACTIVE (Awaiting optional `.glb` uploads)** |
