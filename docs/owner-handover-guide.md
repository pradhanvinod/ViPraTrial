# Owner & Staff Handover Guide (Phase 8)

## 1. Roles & Access Control
| Role | Capabilities |
| :--- | :--- |
| **ADMIN (Owner)** | Full access: analytics, menu/product/price editing, order queue, reservations, coupons, business settings/hours/fees, staff permission management, audit logs. |
| **MANAGER** | Manage categories, products, prices, 3D model uploads, orders, reservations, coupons, and view analytics/audit logs. Cannot modify global business settings or staff permissions. |
| **STAFF (Barista / Front Desk)** | View analytics summary, progress orders (`PLACED -> ACCEPTED -> PREPARING -> READY -> COMPLETED`), toggle product `In Stock / Sold Out`, and confirm/decline reservations. Cannot alter prices, coupons, or settings. |
| **CUSTOMER** | Browse menu, customize items, checkout, track own orders, request table reservations. Blocked from all `/admin` APIs. |

> **Important Security Action Before Launch:** Rotate all seeded passwords (`admin@pradhanscafe.local`, `manager@pradhanscafe.local`, `staff@pradhanscafe.local`) and create individual staff accounts under **Admin > Settings & Staff**.

## 2. Daily Operations Without Code Changes
1. **Mark Item Sold Out:** Go to `/admin/menu` -> click **In Stock / Sold Out** on any item. Updates reflect immediately on `/menu` and checkout validation.
2. **Update Prices or Upload Photos / 3D `.glb` Models:** On `/admin/menu`, click **Edit Price**, **Upload Photo**, or **Assign GLB**.
3. **Kitchen Order Queue:** On `/admin/orders`, filter by `PLACED` or `ACCEPTED` and advance orders step-by-step.
4. **Reservations:** On `/admin/reservations`, confirm or decline incoming `REQUESTED` bookings.
5. **Coupons & Cafe Hours:** Manage promo codes at `/admin/promotions` and update cafe contact details, story text, capacity, and hours at `/admin/settings`.

## 3. Database Backup & Restoration
- **Automated Daily Backup (Production PostgreSQL):**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file="backup_$(date +%F).dump"
  ```
- **Restore Command:**
  ```bash
  pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" backup_YYYY-MM-DD.dump
  ```
- Always test restoration on a staging database quarterly.
