# StitchERP Web — Frontend

Vite + React 19 + TypeScript + Tailwind CSS v4 frontend for StitchERP, the
home-textile / garment manufacturing ERP. Desktop-first, dark-green identity
(`#0b4637`), static 230px sidebar on desktop, slide-in drawer below 768px.

## Run

```bash
/usr/bin/npm install
/usr/bin/npm run dev        # http://localhost:5173
/usr/bin/npm run build      # tsc + vite build (must be zero-error)
```

> Requires Node 24+ and npm. (On this build VM the working npm lives at
> `/opt/hatch-image/bin/npm`; on your own machine plain `npm` works.)

## Backend

The NestJS API is expected at `http://localhost:3000/api`
(see `src/services/api.ts`). All pages call the real API and show an honest
"Backend not connected" state when it is not reachable — no fake data is
ever presented as real.

## Structure

```
src/
  main.tsx            App entry (imports styles/index.css + theme.css)
  App.tsx             react-router; every page React.lazy + Suspense
  components/
    layout/           AppLayout, Sidebar, Topbar, MobileDrawer
    ui/               Button, Input, Select, Card, KpiCard, Badge, Modal,
                      Spinner, EmptyState, Pagination
    tables/           DataTable
  pages/              Login, Dashboard, Programs, ProgramDetail, BomWorkspace,
                      Accessories, CreateBom, PurchaseOrders, Approvals,
                      Reports, Masters
  services/           api.ts (axios + JWT interceptor, 401 -> /login),
                      auth.ts, programs.ts, dashboard.ts
  hooks/              useAuth.ts, usePagination.ts
  context/            AuthContext.tsx (token + user in localStorage)
  types/              index.ts
  utils/              format.ts (currency / date / initials / program name)
  styles/             index.css (@import "tailwindcss" + @theme tokens),
                      theme.css
  assets/
    icons/            index.ts (lucide-react re-exports)
    images/           logo.svg
```

## Routes

| Route | Page |
|---|---|
| `/login` | Sign in (POST /api/auth/login) |
| `/dashboard` | 4 KPIs, BOM/PO approval queues, recent programs, accessory breakdown |
| `/programs` | Paginated table (10/page), search, New Program modal |
| `/programs/new` | Opens the Create Program form |
| `/programs/:id` | Program detail |
| `/bom-workspace` | BOM list + line editor (in progress) |
| `/accessories` | Saved accessories list |
| `/boms/new` | Create BOM (in progress) |
| `/purchase-orders` | PO list |
| `/approvals` | Pending approvals queue |
| `/reports` | Reports (in progress) |
| `/masters` | Customers, vendors, materials |

## Status

- Scaffold, theme, layout, auth flow, Dashboard, Programs (+ create form
  with client-side validation and program-name preview), ProgramDetail,
  BomWorkspace, Accessories, PurchaseOrders, Approvals, Masters are built
  and wired to the API contract.
- Create BOM form, accessory type-driven form, PO builder, approve/reject
  actions and Reports are honest "in progress" empty states pending the
  matching backend endpoints.
- Verified: `npm run build` clean, `npx tsc --noEmit` clean, preview server
  serves the app (HTTP 200) with lazy chunks loading.
