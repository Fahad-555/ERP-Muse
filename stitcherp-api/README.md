# StitchERP API — Backend + Database

NestJS 12 (Node 24, ESM) + Prisma 6 + PostgreSQL backend for StitchERP, the
home-textile / garment manufacturing ERP. Serves the REST API used by the
Vite React frontend (`stitcherp-web/` in the combined repo).

## Run

```bash
npm install
cp .env.example .env        # set DATABASE_URL + JWT_SECRET (+ seed admin creds)
npx prisma migrate deploy   # applies prisma/migrations/0001_init (39 tables)
npm run db:seed             # customers, vendors, employees, masters, admin user
npm run start:dev           # http://localhost:3000/api/health
npm run start:prod          # after npm run build
```

Environment (see `.env.example`): `DATABASE_URL`
(`postgresql://<user>:<password>@localhost:5432/stitcherp`),
`JWT_SECRET` (generate a random one — never commit a real value),
`PORT` (3000), `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (local seed only,
kept in `.env`, never committed).

## Structure

```
src/
  main.ts               # global prefix 'api', CORS for :5173, ValidationPipe
  app.controller.ts     # GET /api/health
  auth/                 # register, verify-email, login, me; JwtStrategy
  users/                # user lookup / verification state
  prisma/               # PrismaService / PrismaModule (global)
  masters/              # customers, vendors, employees, articles, colors,
                        # sizes, article-matrix, materials, accessories,
                        # material-vendors, accessory-vendors
  programs/             # programs + SKU matrix combos
  boms/                 # BOMs + lines + approval workflow
  purchase-orders/      # POs + lines + vendor splits + load-from-BOM
  purchase-requisitions/
  grns/                 # goods receipt notes
  stock/                # stock ledger + balances (idempotent GRN posting)
  supplier-invoices/    # 3-way match + approve
  vendor-payments/      # payments + PAYMENT_EXCEEDS_INVOICE guard
  approvals/            # pending queue + approval history
  dashboard/            # GET /dashboard/summary
  common/
    decorators/         # @Roles, @CurrentUser
    guards/             # JwtAuthGuard, RolesGuard (ADMIN bypass)
    utils/              # document-number, pagination, approval helpers
prisma/
  schema.prisma         # 39 models, @@map to st_* tables (Oracle DDL port)
  migrations/0001_init/ # generated migration SQL
  seed.ts               # idempotent seed (npm run db:seed)
```

## API (base `/api`)

Auth: `POST /auth/register`, `POST /auth/verify-email`,
`POST /auth/login`, `GET /auth/me` (JWT). Roles: ADMIN, MANAGER,
MERCHANDISER, APPROVER, USER — ADMIN everything; MANAGER approve + masters;
APPROVER approve; MERCHANDISER create/edit (cannot approve own submissions);
USER read-only.

Business endpoints: masters CRUD (paginated `?page&limit&q`), programs
(+ `POST /programs/:id/generate-combos`), BOMs (`submit/approve/reject`),
purchase orders (`load-from-bom`, lines, splits, `submit/approve/reject`),
purchase requisitions (`approve/reject/convert-to-po`), GRNs (`inspect`),
stock ledger + balances, supplier invoices (`match/approve`), vendor
payments, approvals pending/history, dashboard summary.

Server-side rules: Draft → Submitted → Approved/Rejected only; approver ≠
submitter (error `-20002`); BOM/PO lines need exactly one of
material/accessory; waste 0–100%; PO qty from approved BOM
(`CEIL(consumption × (1+waste%) × total SO qty) − free − alloc`, rounded up
to MOQ); payments never exceed the invoice balance; GRN stock posting is
idempotent; totals are grouped by currency, never summed across currencies.

## Database

PostgreSQL via Prisma 6. The schema is a table-by-table port of the Oracle
DDL (`ddl_phase1.sql` / `ddl_phase2.sql`): all 39 `st_*` tables with the
same columns, uniques, FKs, FK indexes and CHECK constraints (the CHECKs
live in the migration SQL and in service-layer validation). Document numbers
are generated in the service layer (`PO-YYYY-NNNNNN`, `PR-…`, `GRN-…` …).

## Tests

```bash
npm test            # unit tests, Vitest, PrismaService mocked — 85 passing
npm run test:e2e    # e2e (health endpoint)
python3 test/e2e-live.py   # LIVE full flow vs running API + Postgres — 46/46 passing
npm run build       # nest build, must be zero-error
```

The live e2e test needs the API running on port 3000 and PostgreSQL up
with the migration + seed applied; it reads the seed admin login from
`.env`. It covers register → verify → login → program → combos → BOM →
approve → PO → load-from-BOM → GRN → inspect → supplier invoice → match →
vendor payment → dashboard + approval history, including the negative
guards (−20002 self-approve, payment-exceeds-invoice, matrix guard,
idempotent GRN posting).

Note: `prisma generate` needs the Prisma engines. If the engine download
fails with `ECONNRESET` (Node fetch through a proxy), retry — or fetch the
binaries with curl into `node_modules/@prisma/engines/` and
`node_modules/prisma/` and re-run generate.

## Status

- Build clean; 85/85 unit tests + 1 e2e test passing.
- Migration `0001_init` applied to local PostgreSQL 16: 39 `st_*` tables;
  seed loaded; **live end-to-end flow 46/46 checks passing**
  (`python3 test/e2e-live.py`).
- Email verification link is logged to console in dev; real email sending
  is stubbed.
