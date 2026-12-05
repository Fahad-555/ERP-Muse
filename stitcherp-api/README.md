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
kept in `.env`, never committed). `FRONTEND_URL` is optional: the browser
frontend origin allowed by CORS (production Vercel URL); defaults to
`http://localhost:5173`.

## Deploying the API to Vercel (serverless, free Hobby tier)

The API also runs as a single Vercel serverless function — no card needed
(Render requires one; Koyeb dropped its free tier for new users).
`api/index.ts` re-exports the compiled handler `dist/serverless.js`
(`src/serverless.ts`, built by `nest build`) and `vercel.json` rewrites
every `/api/*` request to it; the Nest app is created once per warm
function instance and cached. The handler is imported from `dist/`, not
from `src/`, on purpose: Vercel bundles functions with esbuild, which
does not emit TypeScript's `emitDecoratorMetadata`, and NestJS dependency
injection relies on that metadata — importing raw `src/` would boot the
app with every injected service `undefined`. `nest build` emits the
metadata, so the compiled output is safe to run.

Vercel project settings (dashboard, combined repo `Fahad-555/ERP-Muse`):

- Root Directory: `stitcherp-api`
- Framework Preset: Other
- Build Command: `npx prisma generate && npm run build` (from `vercel.json`)
- Install Command: `npm install` (default)
- Environment variables: `DATABASE_URL` (Supabase transaction pooler,
  port 6543, with `?pgbouncer=true`), `JWT_SECRET` (fresh random value),
  `FRONTEND_URL` (the deployed frontend origin)
- No migration or seed runs on Vercel: apply them once from a machine with
  the database password (`npx prisma migrate deploy && npm run db:seed`).

Result: `https://<project>.vercel.app/api/health` → `{ "status": "ok" }`.
The frontend then uses `VITE_API_URL=https://<project>.vercel.app/api`.

Notes: functions are stateless — every cold start boots Nest once and
reuses it while warm; Prisma connects through the Supabase transaction
pooler, so concurrent function instances share pooled connections. The
function max duration is 60s (set in `vercel.json`, within the Hobby
limit). There are no scheduled jobs or websockets in this API, so nothing
else needs a serverless rework.

## Structure

```
src/
  main.ts               # long-running server: createApp() + listen (PORT)
  create-app.ts         # shared bootstrap: global prefix 'api', CORS
                        # (FRONTEND_URL or :5173), ValidationPipe
  serverless.ts         # Vercel handler (cached app + Express instance);
                        # compiled to dist/serverless.js, re-exported by
                        # api/index.ts — see the Vercel section below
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
