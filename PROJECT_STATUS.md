# Ceyntics IMS — Project Status & Roadmap

**Project:** Inventory Management System
**Company:** Ceyntics Systems (Pvt) Ltd
**Deadline:** 06/03/2026 (3 days)
**Stack:** React + Vite + TypeScript + Tailwind (Frontend) · Laravel + PostgreSQL (Backend — to be built separately)

---

## 1. ✅ What's Done (Frontend Prototype)

The frontend is fully functional with a `localStorage`-backed mock API. It can be demoed end-to-end without a backend.

### 1.1 Authentication & Authorization
- [x] Login page (`/login`) — no public signup
- [x] Seeded admin: `admin@ceyntics.local` / `Admin@123`
- [x] Seeded staff: `staff@ceyntics.local` / `Staff@123`
- [x] `AuthContext` with token persistence in `localStorage`
- [x] `ProtectedRoute` redirects unauthenticated users
- [x] `RoleGate` hides Admin-only UI from Staff
- [x] Logout clears session

### 1.2 Storage Structure
- [x] Cupboards CRUD (name, location)
- [x] Places nested under cupboards (name, description)
- [x] Delete blocked when items still occupy storage
- [x] Cupboard detail page with inline Place management

### 1.3 Inventory Items
- [x] Items list with search + filters (status, cupboard, place)
- [x] Item create/edit form with zod validation
- [x] Unique `code` enforced client-side
- [x] Image upload (base64 in mock)
- [x] Item detail page with image preview
- [x] Quantity +/- controls (audited per change)
- [x] Status switcher: In-Store / Borrowed / Damaged / Missing
- [x] Per-item borrow history

### 1.4 Borrowing System
- [x] Borrow form supporting **internal staff** (dropdown) or **external party** (free text + contact)
- [x] Borrow date + expected return date
- [x] Auto-decrement item quantity on borrow
- [x] Auto status flip to `Borrowed` when stock hits 0
- [x] Borrows list with Active / Returned / Overdue filters
- [x] Return flow with partial-return support
- [x] Auto status restore to `In-Store` on full return

### 1.5 Audit Log
- [x] Central `audit.log()` helper called from every mutation
- [x] Tracks: item create/update/delete, quantity, status, borrow, return, user create, cupboard/place CRUD
- [x] Stores actor, timestamp, before/after JSON
- [x] Admin-only viewer with field-level **Previous → New** diff
- [x] Filters by actor, action, entity type, date range

### 1.6 User Management (Admin only)
- [x] Users list (name, email, role, created_at)
- [x] Create user form (name, email, temp password, role)
- [x] Toggle role / deactivate
- [x] Audit entry on each user mutation

### 1.7 UI / UX
- [x] Clean professional light theme (semantic Tailwind tokens)
- [x] Sidebar + topbar layout
- [x] Toasts on every mutation
- [x] Empty states, status badges, confirm dialogs
- [x] Responsive tables

### 1.8 Backend Readiness
- [x] Typed API layer in `src/api/*` (swap mock → real fetch in one file)
- [x] `API_CONTRACT.md` documenting every endpoint, DTO, and transaction requirement
- [x] Single env var switch: `VITE_API_BASE_URL` + `VITE_USE_MOCK`

---

## 2. 🔧 What's Pending (Laravel Backend)

These **cannot** be enforced from the frontend and must be implemented server-side.

### 2.1 Core Backend
- [ ] Laravel 11 project scaffold + PostgreSQL connection
- [ ] Sanctum personal access token setup
- [ ] CORS config for the React frontend origin
- [ ] `.env` template with DB + APP_KEY

### 2.2 Database (migrations)
- [ ] `users` (id, name, email unique, password hashed, role enum, active, timestamps)
- [ ] `cupboards` (id, name, location nullable, timestamps)
- [ ] `places` (id, cupboard_id FK cascade, name, description nullable, timestamps)
- [ ] `items` (id, name, code unique, quantity unsigned, serial_number nullable, image_path nullable, description nullable, place_id FK, status enum, timestamps)
- [ ] `borrows` (id, item_id FK, borrower_kind enum, borrower_user_id FK nullable, borrower_name, borrower_contact nullable, quantity, quantity_returned default 0, borrow_date, expected_return_date, returned_at nullable, status enum, timestamps)
- [ ] `audit_entries` (id, actor_user_id FK, actor_name snapshot, action, entity_type, entity_id, before json, after json, created_at)

### 2.3 Endpoints (per `API_CONTRACT.md`)
- [ ] `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- [ ] `GET/POST/PATCH /users` (Admin policy)
- [ ] `GET/POST/PATCH/DELETE /cupboards`, `/places`
- [ ] `GET/POST/PATCH/DELETE /items` (multipart for image)
- [ ] `GET /borrows`, `POST /borrows`, `POST /borrows/:id/return`
- [ ] `GET /audit` (Admin policy, paginated)

### 2.4 Server-Side Logic
- [ ] Password hashing (bcrypt/argon2)
- [ ] Server-side uniqueness on `users.email` and `items.code`
- [ ] Spatie Permissions or policy classes for RBAC
- [ ] File storage for item images (`storage/app/public/items` + symlink)
- [ ] **DB transactions** wrapping borrow/return so stock + status + audit are atomic
- [ ] **Immutable audit writes** inside the same transaction as the mutation
- [ ] Overdue computed server-side (`expected_return_date < now() AND status = Active`)
- [ ] Soft delete consideration for items with historical borrows

### 2.5 Seeders
- [ ] Seed first Admin from `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`)
- [ ] Optional: demo cupboards/places/items for QA

### 2.6 Frontend Integration
- [ ] Set `VITE_USE_MOCK=false`, point `VITE_API_BASE_URL` to Laravel
- [ ] Replace mock bodies in `src/api/*.ts` with `request(...)` calls
- [ ] Swap base64 image upload for `multipart/form-data`
- [ ] Remove demo-account hint from Login page
- [ ] End-to-end smoke test of every flow against the real API

---

## 3. 🚀 Possible Improvements (Post-MVP)

Nice-to-haves that would strengthen the system but are **out of the 3-day scope**.

### 3.1 Functional
- **Bulk operations** — CSV import/export of items, bulk status updates
- **Barcode / QR codes** — generate per item, scan to look up or borrow
- **Low-stock alerts** — threshold per item, dashboard widget + email
- **Borrow approvals** — Staff requests, Admin approves before stock leaves
- **Email notifications** — borrow confirmation, return reminders, overdue alerts
- **Reservations** — book an item for a future date range
- **Item categories / tags** — beyond cupboard/place hierarchy
- **Maintenance log** — track repairs, calibration dates for tools/electronics
- **Depreciation tracking** — purchase date, value, depreciation schedule
- **Supplier / purchase order** module — link items back to vendors

### 3.2 UX
- **Dashboard analytics** — items by status (donut), top borrowers, overdue count, recent activity feed
- **Saved filters / views** on the items list
- **Keyboard shortcuts** for power users (search, new item, new borrow)
- **Dark mode** toggle (tokens already support it)
- **Print-friendly** borrow receipts and item labels
- **Multilingual** (i18n) — English + Sinhala/Tamil for local staff
- **Mobile-optimized** borrow flow for warehouse use

### 3.3 Security & Ops
- **2FA** for Admin accounts (TOTP)
- **Password reset** flow with signed email links
- **Rate limiting** on `/auth/login`
- **Audit log immutability** — append-only table, DB trigger blocks UPDATE/DELETE
- **Audit log export** to CSV/PDF for compliance
- **Session management** — list active tokens, revoke per device
- **Role granularity** — beyond Admin/Staff, e.g. Viewer, Manager
- **Activity-based account lockout** after N failed logins
- **Backups** — automated daily PostgreSQL dumps to S3

### 3.4 Engineering
- **E2E tests** with Playwright covering login → borrow → return → audit
- **API tests** in Laravel (PestPHP) for every endpoint and policy
- **CI/CD** — GitHub Actions running lint + tests + build on PRs
- **Docker Compose** for local dev (Laravel + Postgres + frontend)
- **OpenAPI / Swagger** generated from Laravel routes
- **Structured logging** + Sentry for error tracking
- **React Query** for server-state caching (currently direct calls)
- **Optimistic updates** on quantity +/- and status changes
- **Image optimization** — resize/compress on upload, serve WebP

### 3.5 Reporting
- **PDF reports** — current stock, borrow history per period, overdue list
- **Scheduled reports** emailed weekly to Admin
- **Custom date-range** dashboards

---

## 4. 📋 Suggested 3-Day Plan

| Day | Focus |
|---|---|
| **Day 1** | Laravel scaffold + migrations + Sanctum auth + Users/Cupboards/Places endpoints + seeder |
| **Day 2** | Items + Borrows endpoints with transactions + Audit middleware + image storage |
| **Day 3** | Frontend swap (`VITE_USE_MOCK=false`), end-to-end testing, polish, deploy |

---

## 5. 📁 Reference Files

- [`API_CONTRACT.md`](./API_CONTRACT.md) — endpoint specs for the Laravel team
- [`.lovable/plan.md`](./.lovable/plan.md) — original frontend architecture plan
- `src/api/types.ts` — DTOs the Laravel resources must match
- `src/api/mock/db.ts` — reference implementation of business rules (transactions, status flips)
