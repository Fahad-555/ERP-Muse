# StitchERP — ERP Muse (coded rebuild)

A full coded rebuild of **StitchERP**, the home-textile / garment manufacturing
ERP (programs → article/color/size matrix → BOM → purchase orders → GRN →
invoicing → payments, with approval workflows, roles and a full audit trail).

The original system runs live in Oracle APEX (app 180084). This repository is
its from-scratch rebuild in modern TypeScript — same business rules, same
dark-green identity, a more polished UI, and a real relational database.

## Status (updated 2026-12-21)

Built and verified in this overnight slice:

- **Frontend** (`stitcherp-web/`): Vite + React + TypeScript + Tailwind CSS v4.
  Build passes clean; every page is its own lazy chunk. Login, Dashboard
  (4 KPIs + approval queues), Programs (paginated table + create form) are
  wired to the real API, with a demo-data fallback (localStorage) when the
  API is unreachable or `VITE_DEMO_MODE=true`. Create BOM, PO builder,
  approve/reject actions, accessory form, masters add-record and Reports
  are complete and usable standalone for hosting tests.
- **Backend** (`stitcherp-api/`): NestJS 12 on Node. Build passes clean;
  **85 unit tests pass (24 files)**. All 9 module groups are implemented:
  masters, programs, BOMs, purchase orders, purchase requisitions, GRNs +
  stock ledger, supplier invoices, vendor payments, approvals, dashboard.
- **Database**: Prisma schema with **all 39 `st_*` tables**, verified
  table-by-table against the Oracle DDL (`ddl_phase1.sql` /
  `ddl_phase2.sql`), including FK indexes and CHECK constraints. Initial
  migration SQL is in `stitcherp-api/prisma/migrations/0001_init/`.
- **Live end-to-end verified**: full O2C + P2P flow over HTTP against a
  real local PostgreSQL 16 — **46/46 checks passing** (see Testing below);
  frontend, backend and database all work together.
- **Auth**: JWT + RBAC with the same 4 roles as the APEX app
  (ADMIN / MANAGER / APPROVER / MERCHANDISER) + email verification flow.
  Approval guards enforced server-side (approver ≠ submitter, Submitted-only
  transitions, every transition written to the audit trail).

Not yet done (pending):

- Real email sending for verification (currently logged to console in dev).
- Production backend deployment needs DATABASE_URL (Supabase/PostgreSQL)
  and JWT_SECRET set by the owner; the static demo build needs neither.

## Stack

| Layer    | Technology |
|----------|------------|
| Frontend | Vite + React 19 + TypeScript + Tailwind CSS v4 + react-router + axios |
| Backend  | NestJS 12 (Node 24, ESM) + Prisma 6 + PostgreSQL |
| Auth     | JWT (passport-jwt) + bcryptjs + role guards |
| Tests    | Vitest (backend unit + e2e), tsc + vite build (frontend) |

## Structure

```
ERP-Muse/
  README.md                 # this file
  stitcherp-web/            # frontend (Vite React app)
    src/
      components/           # layout, ui, tables — one .tsx file per component
      pages/                # Login, Dashboard, Programs, BOM, PO, Approvals…
      services/             # API clients (axios + JWT)
      hooks/ context/ types/ utils/
      styles/               # Tailwind v4 theme + global styles
      assets/icons/         # icon re-exports (lucide)
      assets/images/        # logo
  stitcherp-api/            # backend (NestJS) + database (Prisma)
    src/
      auth/ users/          # JWT login, register, email verification, roles
      prisma/               # PrismaService / PrismaModule
      masters/              # customers, vendors, employees, articles…
      programs/             # programs + SKU matrix combos
      boms/                 # BOMs + lines + approval workflow
      purchase-orders/      # POs + lines + vendor splits + load-from-BOM
      purchase-requisitions/
      grns/ stock/          # goods receipt + stock ledger (idempotent posting)
      supplier-invoices/ vendor-payments/
      approvals/ dashboard/
      common/               # guards, decorators, utils (document numbers…)
    prisma/
      schema.prisma         # 39 models, @@map to st_* tables
      migrations/0001_init/ # generated migration SQL (39 CREATE TABLE)
      seed.ts               # customers, vendors, employees, masters, admin
```

Design: desktop-first. Static 230px dark-green sidebar
(`#0b4637` / `#1d7a5f` / `#14b8a6`), icons on every nav item, top bar with
notification bell + account chip. Below 768px the sidebar becomes a
slide-in drawer, forms stack, tables scroll horizontally.

## Quick start

Prerequisites: Node.js 20+ (24 recommended), npm, PostgreSQL 15+.

```bash
# 1. Database
createdb stitcherp
# copy env and set DATABASE_URL + JWT_SECRET
cp stitcherp-api/.env.example stitcherp-api/.env

# 2. Backend
cd stitcherp-api
npm install
npx prisma migrate deploy
npm run db:seed
npm run start:dev        # http://localhost:3000/api/health

# 3. Frontend (new terminal)
cd stitcherp-web
npm install
npm run dev              # http://localhost:5173
```

The seed creates the 6 customers, 8 vendors, employees, article/color/size
masters, the valid article matrix and materials from the APEX seed data, plus
one pre-verified ADMIN user (credentials are set via `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` in `stitcherp-api/.env` — local only, never committed).

## API overview (base `/api`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/verify-email`, `POST /auth/login`, `GET /auth/me` |
| Dashboard | `GET /dashboard/summary` |
| Masters | `GET/POST/PATCH/DELETE /customers /vendors /employees /articles /colors /sizes /article-matrix /materials /accessories …` (paginated, `?q` search) |
| Programs | `GET/POST/PATCH/DELETE /programs`, `POST /programs/:id/generate-combos` |
| BOMs | `GET/POST /boms`, `POST /boms/:id/lines`, `POST /boms/:id/submit\|approve\|reject` |
| Purchase orders | `GET/POST /purchase-orders`, `POST /:id/load-from-bom`, `POST /:id/lines`, `POST /:id/lines/:lineId/splits`, `POST /:id/submit\|approve\|reject` |
| Requisitions | `GET/POST /purchase-requisitions`, `POST /:id/approve\|reject\|convert-to-po` |
| GRN / stock | `GET/POST /grns`, `POST /grns/:id/inspect`, `GET /stock-ledger`, `GET /stock-ledger/balance` |
| Invoices / payments | `GET/POST /supplier-invoices`, `POST /:id/match\|approve`, `GET/POST /vendor-payments` |
| Approvals | `GET /approvals/pending`, `GET /approval-history` |

Business rules enforced server-side: approval can only move
Draft → Submitted → Approved/Rejected; approver must differ from submitter;
BOM/PO lines need exactly one of material/accessory; waste 0–100%;
PO quantities are computed from the approved BOM
(`CEIL(consumption × (1+waste%) × total SO qty) − free − alloc`, rounded up
to MOQ); vendor payments can never exceed the invoice balance; GRN stock
posting is idempotent.

## Testing

```bash
cd stitcherp-api
npm test            # unit tests (Vitest, mocked Prisma)
npm run test:e2e    # e2e (health endpoint)
python3 test/e2e-live.py   # LIVE end-to-end flow vs a running API + Postgres
npm run build       # nest build, must be zero-error

cd stitcherp-web
npm run build       # tsc + vite build, must be zero-error
```

Live end-to-end test (`stitcherp-api/test/e2e-live.py`, needs the API
running on port 3000 and Postgres up with the migration + seed applied;
reads the seed admin login from `stitcherp-api/.env`): register → verify →
login → program → combos (article-matrix guard) → BOM → submit → approve
(incl. the −20002 self-approve guard) → PO → load-from-BOM (MOQ rounding)
→ submit → approve → GRN → inspect (idempotent stock posting) → supplier
invoice → match → approve → vendor payment (exceeds-invoice guard) →
approve → dashboard + approval history. **46/46 checks passing** (last run
2026-12-05, local PostgreSQL 16).

Testing policy for this project: test first, many times — no code is pushed
and nothing is called done without passing tests. Current counts:
backend 85 unit tests passing, live e2e 46/46 passing, frontend build clean
(main bundle 339 kB / 110.71 kB gzip).

## Verified live (2026-12-05, local PostgreSQL 16)

- Migration `0001_init` applied: 39 `st_*` tables, 15 enum types,
  65 FK constraints, 43 CHECK constraints; seed loaded (6 customers,
  8 vendors, 4 employees, 7 articles, 5 colors, 4 sizes, 4 matrix triples,
  5 materials, pre-verified ADMIN user).
- Full O2C + P2P flow verified end to end over HTTP (see the e2e script
  above): PO numbers sequential (`PO-2026-000001`…), GRN numbers
  sequential, payment numbers sequential; BOM/PO approval guards
  (`-20002` approver ≠ submitter) enforced; GRN stock posting idempotent;
  vendor payments can never exceed the invoice balance.
- Fixes found by live testing and applied: merchandisers can create
  programs/combos (matches APEX Pages 3/6); DTOs imported as values so
  the global ValidationPipe works (type-only imports rejected every
  property); combo SKU scoped per program (globally unique `sku_code`).

## Related repos

- **ERP-Muse** (this repo) — combined: frontend + backend + database.
- **ERP-Frontend-Muse** — frontend only (`stitcherp-web/` at its root).
- **ERP-Backend-Muse** — backend + database only (`stitcherp-api/` at its
  root).

All three carry the same code and stay in sync; each has its own README.

## Hosting test (cPanel, no new domain)

Upload the contents of `stitcherp-erp-hosting.zip` (built with
`VITE_DEMO_MODE=true`, hash routing, relative assets) into a folder such as
`iranova.online/erp/` or `wendysmenus.org/erp/`, extract, set files 0644.
Test login: `admin@stitcherp.local` / `demo1234` (demo data only, saved in
the browser). For the real backend, create a cPanel Node.js app from
`stitcherp-api/` (startup `dist/main.js` after `npm run build`) or deploy it
separately and rebuild the frontend with `VITE_API_URL=https://<api>/api`
and `VITE_DEMO_MODE=false`. Backend env names: `DATABASE_URL`,
`JWT_SECRET`, `PORT`, `FRONTEND_URL`, `SEED_ADMIN_EMAIL`,
`SEED_ADMIN_PASSWORD` (values are never committed).
